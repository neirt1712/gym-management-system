import { Injectable } from '@nestjs/common';
import { Prisma, type Trainer, type User } from '@prisma/client';
import { isUUID } from 'class-validator';
import { AppError } from '../../common/errors/app-error';
import type { AuthUser } from '../../common/http/request-context';
import { assertFound } from '../../common/ownership/ownership';
import { PrismaService } from '../../prisma/prisma.service';
import type { ListTrainersQueryDto, UpdateTrainerDto } from './dto/trainer.dto';

/** Ký tự đặc biệt của LIKE phải thoát để tìm đúng chữ người dùng gõ. */
const escapeLike = (s: string): string => s.replace(/[\\%_]/g, (c) => `\\${c}`);

const fieldError = (field: string, message: string) =>
  new AppError('VALIDATION_ERROR', [{ field, messages: [message] }]);

/** Schema `Trainer` trong openapi: hồ sơ công khai, không có SĐT, email. */
export type TrainerResponse = {
  id: string;
  userId: string;
  fullName: string;
  specialties: string[];
  bio: string | null;
  experienceYears: number | null;
  status: Trainer['status'];
};

const toTrainerResponse = (t: Trainer & { user: User }): TrainerResponse => ({
  id: t.id,
  userId: t.userId,
  fullName: t.user.fullName,
  specialties: t.specialties,
  bio: t.bio,
  experienceYears: t.experienceYears,
  status: t.status,
});

@Injectable()
export class TrainersService {
  constructor(private readonly prisma: PrismaService) {}

  /** UC14. Khách, hội viên chỉ thấy ACTIVE; Admin thấy cả INACTIVE và lọc status. Tên A→Z. */
  async list(query: ListTrainersQueryDto, user?: AuthUser) {
    // Người thôi làm PT có hồ sơ INACTIVE , nên khách không thấy; Admin thấy như PT ngừng nhận lịch
    const conditions: Prisma.TrainerWhereInput[] = [];
    if (user?.role === 'ADMIN') {
      if (query.status) conditions.push({ status: query.status });
    } else {
      conditions.push({ status: 'ACTIVE' });
    }
    if (query.specialty) conditions.push({ specialties: { has: query.specialty } });
    if (query.q) {
      const pattern = `%${escapeLike(query.q)}%`;
      const rows = await this.prisma.$queryRaw<{ id: string }[]>`
        SELECT t.id FROM trainers t JOIN users u ON u.id = t.user_id
        WHERE immutable_unaccent(lower(u.full_name)) LIKE immutable_unaccent(lower(${pattern}))`;
      conditions.push({ id: { in: rows.map((r) => r.id) } });
    }

    const where: Prisma.TrainerWhereInput = { AND: conditions };
    const { page, pageSize } = query;
    const [total, trainers] = await this.prisma.$transaction([
      this.prisma.trainer.count({ where }),
      this.prisma.trainer.findMany({
        where,
        include: { user: true },
        orderBy: [{ user: { fullName: 'asc' } }, { id: 'asc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);
    return {
      data: trainers.map(toTrainerResponse),
      meta: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
    };
  }

  /** UC14. Hồ sơ INACTIVE vẫn xem được. */
  async get(id: string): Promise<TrainerResponse> {
    return toTrainerResponse(await this.findOrThrow(id));
  }

  /** UC19. fullName lưu ở users; còn lại ở trainers. Cập nhật hai bảng trong một transaction. */
  async update(id: string, dto: UpdateTrainerDto): Promise<TrainerResponse> {
    // DTO có sẵn mọi field (giá trị undefined), nên đếm field được gửi chứ không đếm key
    if (Object.values(dto).every((v) => v === undefined)) {
      throw fieldError('body', 'Cần ít nhất một field');
    }
    const existing = await this.findOrThrow(id);
    const updated = await this.prisma.$transaction(async (tx) => {
      if (dto.fullName !== undefined) {
        await tx.user.update({ where: { id: existing.userId }, data: { fullName: dto.fullName } });
      }
      return tx.trainer.update({
        where: { id: existing.id },
        data: {
          specialties: dto.specialties,
          bio: dto.bio,
          experienceYears: dto.experienceYears,
          status: dto.status,
        },
        include: { user: true },
      });
    });
    return toTrainerResponse(updated);
  }

  private async findOrThrow(id: string) {
    if (!isUUID(id)) throw new AppError('NOT_FOUND');
    const trainer = await this.prisma.trainer.findFirst({
      where: { id },
      include: { user: true },
    });
    assertFound(trainer);
    return trainer;
  }
}
