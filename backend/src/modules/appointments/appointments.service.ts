import { Injectable } from '@nestjs/common';
import { Prisma, type AppointmentStatus } from '@prisma/client';
import { isUUID } from 'class-validator';
import { AppError } from '../../common/errors/app-error';
import type { AuthUser } from '../../common/http/request-context';
import { isExclusionViolation, notify, pageMeta } from '../../common/notify';
import { assertFound, assertOwnership } from '../../common/ownership/ownership';
import { vnDayEnd, vnDayStart } from '../../common/time/vn-date';
import { PrismaService } from '../../prisma/prisma.service';
import { toDateOnly, toSessionCounts } from '../members/member.response';
import { allowedActions, type AppointmentAction } from './allowed-actions';
import { APPOINTMENT_INCLUDE, toAppointmentResponse, type AppointmentEntity } from './appointment.response';
import type {
  CancelAppointmentDto,
  CompleteAppointmentDto,
  CreateAppointmentDto,
  ListAppointmentsQueryDto,
  RejectAppointmentDto,
} from './dto/appointment.dto';

type Tx = Prisma.TransactionClient;

const fieldError = (field: string, message: string) =>
  new AppError('VALIDATION_ERROR', [{ field, messages: [message] }], message);

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const vnDate = (d: Date) => new Date(d.getTime() + VN_OFFSET_MS).toISOString().slice(0, 10);
/** Lịch còn giữ chỗ: đang chờ PT hoặc đã chốt. */
const HOLDING: AppointmentStatus[] = ['PENDING', 'CONFIRMED'];
/** Lý do PT từ chối, hủy hoặc job tự từ chối: ghi thêm vào `note`, không xóa ghi chú hội viên đã viết. */
const withReason = (note: string | null, label: string, reason: string) =>
  note ? `${note}\n${label}: ${reason}` : `${label}: ${reason}`;
const AUTO_REJECT_REASON = 'PT không phản hồi trước giờ tập';

/**
 * Lịch PT sau khi rút gọn (rut-gon-20uc.md mục 4):
 * hội viên đặt (PENDING) → PT đồng ý (CONFIRMED) hoặc từ chối (REJECTED) → hủy trước giờ tập (CANCELLED)
 * → PT hoặc Admin xác nhận sau giờ tập (COMPLETED hoặc NO_SHOW, đều trừ 1 buổi).
 */
@Injectable()
export class AppointmentsService {
  constructor(private readonly prisma: PrismaService) {}

  /** UC17. MEMBER, TRAINER chỉ thấy lịch của mình; lọc ngày theo startsAt giờ VN; sớm nhất trước. */
  async list(query: ListAppointmentsQueryDto, user: AuthUser) {
    const where: Prisma.AppointmentWhereInput = {
      status: query.status ? { in: query.status } : undefined,
      memberId: user.role === 'MEMBER' ? undefined : query.memberId,
      trainerId: user.role === 'TRAINER' ? undefined : query.trainerId,
      ...(user.role === 'MEMBER' ? { member: { userId: user.id } } : {}),
      ...(user.role === 'TRAINER' ? { trainer: { userId: user.id } } : {}),
      ...(query.from || query.to
        ? {
            startsAt: {
              ...(query.from ? { gte: vnDayStart(query.from) } : {}),
              ...(query.to ? { lte: vnDayEnd(query.to) } : {}),
            },
          }
        : {}),
    };
    const { page, pageSize } = query;
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.appointment.count({ where }),
      this.prisma.appointment.findMany({
        where,
        include: APPOINTMENT_INCLUDE,
        orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);
    const now = new Date();
    return {
      data: rows.map((a) => toAppointmentResponse(a, user, now)),
      meta: pageMeta(page, pageSize, total),
    };
  }

  /** UC17. */
  async get(id: string, user: AuthUser) {
    return toAppointmentResponse(await this.loadVisible(id, user), user);
  }

  /** UC15. Hội viên đặt lịch với PT; lịch ở PENDING chờ PT đồng ý. */
  async create(dto: CreateAppointmentDto, user: AuthUser) {
    const sub = await this.prisma.subscription.findUnique({
      where: { id: dto.subscriptionId },
      include: { package: true, member: true },
    });
    if (!sub || sub.member.userId !== user.id)
      throw fieldError('subscriptionId', 'Không tìm thấy gói của bạn');
    if (sub.package.type !== 'PT' || sub.status !== 'ACTIVE' || !sub.sessionMinutes || !sub.totalSessions) {
      throw fieldError('subscriptionId', 'Gói phải là gói PT đang hiệu lực');
    }
    const trainer = await this.prisma.trainer.findUnique({ where: { id: dto.trainerId } });
    if (!trainer || trainer.status !== 'ACTIVE') throw fieldError('trainerId', 'PT không nhận lịch');

    const startsAt = new Date(dto.startsAt);
    if (startsAt <= new Date()) throw fieldError('startsAt', 'Giờ bắt đầu phải ở tương lai');
    const endsAt = new Date(startsAt.getTime() + sub.sessionMinutes * 60_000);
    this.assertInPeriod(sub, startsAt, endsAt);

    const created = await this.prisma.$transaction(async (tx) => {
      // Khóa gói để hai lần đặt cùng lúc không vượt số buổi; khóa PT để hai hội viên đặt cùng giờ cùng lúc
      // không cùng ra PENDING (ràng buộc EXCLUDE trong DB chỉ áp cho CONFIRMED). Luôn khóa gói rồi tới PT.
      await tx.$queryRaw`SELECT id FROM subscriptions WHERE id = ${sub.id}::uuid FOR UPDATE`;
      await tx.$queryRaw`SELECT id FROM trainers WHERE id = ${trainer.id}::uuid FOR UPDATE`;
      const counts = await this.countByStatus(tx, sub.id);
      if (toSessionCounts(sub.totalSessions ?? 0, counts).bookable < 1)
        throw new AppError('NO_SESSIONS_AVAILABLE');
      await this.assertNoConflict(tx, { trainerId: trainer.id, memberId: sub.memberId, startsAt, endsAt });

      const appointment = await tx.appointment.create({
        data: {
          subscriptionId: sub.id,
          memberId: sub.memberId,
          trainerId: trainer.id,
          status: 'PENDING',
          startsAt,
          endsAt,
          note: dto.note ?? null,
        },
      });
      await notify(tx, {
        userId: trainer.userId,
        type: 'APPOINTMENT_REQUESTED',
        title: 'Có lịch tập mới cần xác nhận',
        body: `Hội viên đặt buổi tập lúc ${this.formatTime(startsAt)}.`,
        targetType: 'APPOINTMENT',
        targetId: appointment.id,
      });
      return appointment;
    });
    return toAppointmentResponse(await this.load(created.id), user);
  }

  /** UC16. PT của lịch đồng ý lịch PENDING; kiểm lại trùng giờ với lịch đã chốt. */
  async accept(id: string, user: AuthUser) {
    await this.loadVisible(id, user);
    try {
      await this.prisma.$transaction(async (tx) => {
        const a = await this.lockAndCheck(tx, id, user, 'ACCEPT');
        await this.assertNoConflict(tx, {
          trainerId: a.trainerId,
          memberId: a.memberId,
          startsAt: a.startsAt,
          endsAt: a.endsAt,
          exceptId: a.id,
          statuses: ['CONFIRMED'],
        });
        await tx.appointment.update({ where: { id }, data: { status: 'CONFIRMED' } });
        await notify(tx, {
          userId: a.member.userId,
          type: 'APPOINTMENT_CONFIRMED',
          title: 'Lịch tập đã được xác nhận',
          body: `PT đã nhận buổi tập lúc ${this.formatTime(a.startsAt)}.`,
          targetType: 'APPOINTMENT',
          targetId: a.id,
        });
      });
    } catch (e) {
      if (isExclusionViolation(e)) throw new AppError('SCHEDULE_CONFLICT');
      throw e;
    }
    return toAppointmentResponse(await this.load(id), user);
  }

  /** UC16. PT của lịch từ chối lịch PENDING, kèm lý do; buổi đang giữ được nhả. */
  async reject(id: string, dto: RejectAppointmentDto, user: AuthUser) {
    await this.loadVisible(id, user);
    await this.prisma.$transaction(async (tx) => {
      const a = await this.lockAndCheck(tx, id, user, 'REJECT');
      await tx.appointment.update({
        where: { id },
        data: { status: 'REJECTED', note: withReason(a.note, 'Lý do từ chối', dto.reason) },
      });
      await notify(tx, {
        userId: a.member.userId,
        type: 'APPOINTMENT_REJECTED',
        title: 'Lịch tập bị từ chối',
        body: `PT từ chối buổi ${this.formatTime(a.startsAt)}: ${dto.reason}`,
        targetType: 'APPOINTMENT',
        targetId: a.id,
      });
    });
    return toAppointmentResponse(await this.load(id), user);
  }

  /** UC16. Hủy trước giờ bắt đầu: hội viên khi PENDING hoặc CONFIRMED, PT khi CONFIRMED. Báo cho bên kia. */
  async cancel(id: string, dto: CancelAppointmentDto, user: AuthUser) {
    const current = await this.loadVisible(id, user);
    if (HOLDING.includes(current.status) && new Date() >= current.startsAt) {
      throw new AppError('CANCELLATION_WINDOW_PASSED');
    }
    await this.prisma.$transaction(async (tx) => {
      const a = await this.lockAndCheck(tx, id, user, 'CANCEL');
      await tx.appointment.update({
        where: { id },
        data: {
          status: 'CANCELLED',
          ...(dto.reason ? { note: withReason(a.note, 'Lý do hủy', dto.reason) } : {}),
        },
      });
      const byMember = user.id === a.member.userId;
      await notify(tx, {
        userId: byMember ? a.trainer.userId : a.member.userId,
        type: 'APPOINTMENT_CANCELLED',
        title: 'Lịch tập đã hủy',
        body: `${byMember ? 'Hội viên' : 'PT'} đã hủy buổi ${this.formatTime(a.startsAt)}.`,
        targetType: 'APPOINTMENT',
        targetId: a.id,
      });
    });
    return toAppointmentResponse(await this.load(id), user);
  }

  /** UC18, quyết định 3. PT của lịch hoặc Admin, chỉ sau giờ kết thúc; COMPLETED và NO_SHOW đều trừ 1 buổi. */
  async complete(id: string, dto: CompleteAppointmentDto, user: AuthUser) {
    const current = await this.loadVisible(id, user);
    if (current.status === 'CONFIRMED' && new Date() < current.endsAt)
      throw new AppError('SESSION_NOT_ENDED');
    await this.prisma.$transaction(async (tx) => {
      await this.lockAndCheck(tx, id, user, 'COMPLETE');
      await tx.appointment.update({
        where: { id },
        data: {
          status: dto.result,
          completedBy: user.id,
          completedAt: new Date(),
          ...(dto.note !== undefined ? { note: dto.note } : {}),
        },
      });
    });
    return toAppointmentResponse(await this.load(id), user);
  }

  /**
   * Job mỗi 10 phút: lịch PENDING đã tới giờ bắt đầu mà PT chưa trả lời thì chuyển REJECTED, nhả buổi đang giữ
   * và báo hội viên. Trả số lịch đã đổi. Chỉ đổi dòng còn PENDING, nên chạy song song với PT bấm cũng an toàn.
   */
  async rejectStalePending(now: Date = new Date()): Promise<number> {
    const stale = await this.prisma.appointment.findMany({
      where: { status: 'PENDING', startsAt: { lte: now } },
      include: { member: { select: { userId: true } } },
    });
    let changed = 0;
    for (const a of stale) {
      await this.prisma.$transaction(async (tx) => {
        const res = await tx.appointment.updateMany({
          where: { id: a.id, status: 'PENDING' },
          data: { status: 'REJECTED', note: withReason(a.note, 'Lý do từ chối', AUTO_REJECT_REASON) },
        });
        if (res.count === 0) return;
        changed += 1;
        await notify(tx, {
          userId: a.member.userId,
          type: 'APPOINTMENT_REJECTED',
          title: 'Lịch tập không được xác nhận',
          body: `PT chưa xác nhận buổi ${this.formatTime(a.startsAt)} trước giờ tập, buổi đã được trả lại cho bạn.`,
          targetType: 'APPOINTMENT',
          targetId: a.id,
        });
      });
    }
    return changed;
  }

  /** Khóa dòng lịch rồi kiểm hành động có trong `allowedActions` của người gọi. */
  private async lockAndCheck(tx: Tx, id: string, user: AuthUser, action: AppointmentAction) {
    await tx.$queryRaw`SELECT id FROM appointments WHERE id = ${id}::uuid FOR UPDATE`;
    const a = await tx.appointment.findUniqueOrThrow({ where: { id }, include: APPOINTMENT_INCLUDE });
    const allowed = allowedActions(user, {
      status: a.status,
      startsAt: a.startsAt,
      endsAt: a.endsAt,
      memberUserId: a.member.userId,
      trainerUserId: a.trainer.userId,
    });
    if (!allowed.includes(action)) throw new AppError('FORBIDDEN', { allowedActions: allowed });
    return a;
  }

  private async load(id: string): Promise<AppointmentEntity> {
    return this.prisma.appointment.findUniqueOrThrow({ where: { id }, include: APPOINTMENT_INCLUDE });
  }

  /** MEMBER, TRAINER chỉ thấy lịch của mình (khác thì 404); STAFF, ADMIN thấy mọi lịch. */
  private async loadVisible(id: string, user: AuthUser): Promise<AppointmentEntity> {
    if (!isUUID(id)) throw new AppError('NOT_FOUND');
    const a = await this.prisma.appointment.findUnique({ where: { id }, include: APPOINTMENT_INCLUDE });
    assertFound(a);
    assertOwnership(user, { memberUserId: a.member.userId, trainerUserId: a.trainer.userId });
    return a;
  }

  /** Giờ nằm trong startsOn..endsOn của gói (theo ngày giờ VN). */
  private assertInPeriod(sub: { startsOn: Date; endsOn: Date }, startsAt: Date, endsAt: Date): void {
    if (vnDate(startsAt) < toDateOnly(sub.startsOn) || vnDate(endsAt) > toDateOnly(sub.endsOn)) {
      throw new AppError('OUTSIDE_SUBSCRIPTION_PERIOD', {
        startsOn: toDateOnly(sub.startsOn),
        endsOn: toDateOnly(sub.endsOn),
      });
    }
  }

  /** Trùng giờ với lịch còn giữ chỗ của PT hoặc của hội viên → SCHEDULE_CONFLICT. */
  private async assertNoConflict(
    db: Tx,
    r: {
      trainerId: string;
      memberId: string;
      startsAt: Date;
      endsAt: Date;
      exceptId?: string;
      statuses?: AppointmentStatus[];
    },
  ): Promise<void> {
    const count = await db.appointment.count({
      where: {
        status: { in: r.statuses ?? HOLDING },
        id: r.exceptId ? { not: r.exceptId } : undefined,
        OR: [{ trainerId: r.trainerId }, { memberId: r.memberId }],
        startsAt: { lt: r.endsAt },
        endsAt: { gt: r.startsAt },
      },
    });
    if (count > 0) throw new AppError('SCHEDULE_CONFLICT');
  }

  /** Đếm lịch theo trạng thái của một gói (số buổi không lưu cột, domain.md). */
  private async countByStatus(db: Tx, subscriptionId: string) {
    const rows = await db.appointment.groupBy({
      by: ['status'],
      where: { subscriptionId },
      _count: { _all: true },
    });
    const counts: Partial<Record<AppointmentStatus, number>> = {};
    for (const row of rows) counts[row.status] = row._count._all;
    return counts;
  }

  private formatTime(d: Date): string {
    const local = new Date(d.getTime() + VN_OFFSET_MS).toISOString();
    return `${local.slice(11, 16)} ${local.slice(8, 10)}/${local.slice(5, 7)}`;
  }
}
