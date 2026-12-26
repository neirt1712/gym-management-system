import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import type { AccessTokenPayload } from '../src/common/auth/jwt-auth.guard';
import { AppointmentsService } from '../src/modules/appointments/appointments.service';
import { PrismaService } from '../src/prisma/prisma.service';

/*
 * Test tích hợp: tài khoản nhân viên (UC19), lịch PT (UC15–UC18), thông báo (UC20). Bản rút gọn 20 UC.
 * Check-in và PT có e2e riêng của Hồng Anh (check-ins.e2e-spec.ts, trainers.e2e-spec.ts).
 * DB riêng `gym_test` (cách chuẩn bị: xem đầu test/packages.e2e-spec.ts); test xóa sạch dữ liệu trước mỗi ca.
 */
const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgresql://gym:gym@localhost:5432/gym_test?schema=public';
if (!new URL(TEST_DATABASE_URL).pathname.endsWith('_test')) {
  throw new Error('TEST_DATABASE_URL phải trỏ tới DB tên *_test');
}
process.env.DATABASE_URL = TEST_DATABASE_URL;

const ID = {
  admin: '00000000-0000-4000-8000-000000000001',
  staff: '00000000-0000-4000-8000-000000000002',
  trainerUser: '00000000-0000-4000-8000-000000000003',
  otherTrainerUser: '00000000-0000-4000-8000-000000000004',
  anUser: '00000000-0000-4000-8000-000000000005',
  binhUser: '00000000-0000-4000-8000-000000000006',
  trainer: '20000000-0000-4000-8000-000000000003',
  otherTrainer: '20000000-0000-4000-8000-000000000004',
  an: '10000000-0000-4000-8000-000000000005',
  binh: '10000000-0000-4000-8000-000000000006',
  ptPackage: '30000000-0000-4000-8000-000000000001',
  gymPackage: '30000000-0000-4000-8000-000000000002',
  ptOrder: '40000000-0000-4000-8000-000000000001',
  gymOrder: '40000000-0000-4000-8000-000000000002',
  ptSub: '50000000-0000-4000-8000-000000000001',
  gymSub: '50000000-0000-4000-8000-000000000002',
};
const DAY = 24 * 60 * 60 * 1000;
const dateOnly = (offsetDays: number) =>
  new Date(`${new Date(Date.now() + 7 * 3600_000 + offsetDays * DAY).toISOString().slice(0, 10)}T00:00:00Z`);
/** 18:00 giờ VN của ngày cách hôm nay `offsetDays` ngày. */
const at18 = (offsetDays: number) =>
  `${new Date(Date.now() + 7 * 3600_000 + offsetDays * DAY).toISOString().slice(0, 10)}T18:00:00+07:00`;

describe('Việc nợ tuần 1–5 (e2e)', () => {
  let app: INestApplication;
  let jwt: JwtService;
  let prisma: PrismaService;
  const bearer = (sub: string, role: AccessTokenPayload['role']) =>
    `Bearer ${jwt.sign({ sub, role, tv: 0 })}`;
  const admin = () => bearer(ID.admin, 'ADMIN');
  const staff = () => bearer(ID.staff, 'STAFF');
  const trainer = () => bearer(ID.trainerUser, 'TRAINER');
  const an = () => bearer(ID.anUser, 'MEMBER');
  const binh = () => bearer(ID.binhUser, 'MEMBER');
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    process.env.JWT_SECRET = 'test-secret';
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    // Mở cổng một lần: để supertest tự mở rồi đóng server giữa các request thì có lúc request mới tới
    // đúng lúc server vừa đóng (lỗi "reading 'address'" trên CI)
    await app.listen(0, '127.0.0.1');
    jwt = moduleRef.get(JwtService);
    prisma = moduleRef.get(PrismaService);
  });

  beforeEach(async () => {
    await prisma.$executeRawUnsafe('TRUNCATE packages, users RESTART IDENTITY CASCADE');
    await prisma.user.createMany({
      data: [
        { id: ID.admin, phone: '0900000001', fullName: 'Admin', role: 'ADMIN' },
        { id: ID.staff, phone: '0900000002', fullName: 'Staff', role: 'STAFF' },
        { id: ID.trainerUser, phone: '0900000003', fullName: 'PT Tăng Cơ', role: 'TRAINER' },
        { id: ID.otherTrainerUser, phone: '0900000004', fullName: 'PT Yoga', role: 'TRAINER' },
        { id: ID.anUser, phone: '0900000005', fullName: 'Nguyễn Văn An', role: 'MEMBER' },
        { id: ID.binhUser, phone: '0900000006', fullName: 'Trần Bình', role: 'MEMBER' },
      ],
    });
    await prisma.trainer.createMany({
      data: [
        { id: ID.trainer, userId: ID.trainerUser, specialties: ['Tăng cơ'] },
        { id: ID.otherTrainer, userId: ID.otherTrainerUser, specialties: ['Yoga'] },
      ],
    });
    await prisma.member.createMany({
      data: [
        { id: ID.an, userId: ID.anUser, memberCode: 'HV000005' },
        { id: ID.binh, userId: ID.binhUser, memberCode: 'HV000006' },
      ],
    });
    await prisma.package.createMany({
      data: [
        {
          id: ID.ptPackage,
          name: 'PT 2 buổi',
          type: 'PT',
          price: 1000000,
          durationValue: 1,
          durationUnit: 'MONTH',
          totalSessions: 2,
          sessionMinutes: 60,
        },
        {
          id: ID.gymPackage,
          name: 'Gym 1 tháng',
          type: 'GYM',
          price: 300000,
          durationValue: 1,
          durationUnit: 'MONTH',
        },
      ],
    });
    const order = (id: string, packageId: string, memberId: string) => ({
      id,
      memberId,
      packageId,
      priceSnapshot: 1,
      durationValueSnapshot: 1,
      durationUnitSnapshot: 'MONTH' as const,
      startsOn: dateOnly(-1),
      total: 1,
      status: 'PAID' as const,
      expiresAt: new Date(),
      createdBy: ID.staff,
    });
    await prisma.order.createMany({
      data: [order(ID.ptOrder, ID.ptPackage, ID.an), order(ID.gymOrder, ID.gymPackage, ID.binh)],
    });
    await prisma.subscription.createMany({
      data: [
        {
          id: ID.ptSub,
          memberId: ID.an,
          packageId: ID.ptPackage,
          orderId: ID.ptOrder,
          packageName: 'PT 2 buổi',
          totalSessions: 2,
          sessionMinutes: 60,
          startsOn: dateOnly(-1),
          endsOn: dateOnly(29),
        },
        {
          id: ID.gymSub,
          memberId: ID.binh,
          packageId: ID.gymPackage,
          orderId: ID.gymOrder,
          packageName: 'Gym 1 tháng',
          startsOn: dateOnly(-1),
          endsOn: dateOnly(5),
        },
      ],
    });
  });

  afterAll(async () => {
    await app.close();
  });

  const book = (startsAt = at18(2), token = an()) =>
    http()
      .post('/api/v1/appointments')
      .set('Authorization', token)
      .send({ subscriptionId: ID.ptSub, trainerId: ID.trainer, startsAt });

  describe('UC19 tài khoản nhân viên', () => {
    it('Admin tạo PT kèm hồ sơ; vai trò khác 403', async () => {
      const body = {
        role: 'TRAINER',
        fullName: 'PT Mới',
        phone: '0900000099',
        password: 'matkhau123',
        trainer: { specialties: ['Cardio'] },
      };
      await http().post('/api/v1/users').set('Authorization', staff()).send(body).expect(403);
      const res = await http().post('/api/v1/users').set('Authorization', admin()).send(body).expect(201);
      expect(res.body).toMatchObject({ role: 'TRAINER', trainer: { specialties: ['Cardio'] } });
      expect(res.body).not.toHaveProperty('passwordHash');
    });

    it('khóa tài khoản thu hồi phiên; không tự khóa mình', async () => {
      await http()
        .patch(`/api/v1/users/${ID.staff}/status`)
        .set('Authorization', admin())
        .send({ status: 'LOCKED', reason: 'Nghỉ việc' })
        .expect(200);
      await http().get('/api/v1/me').set('Authorization', staff()).expect(401);
      await http()
        .patch(`/api/v1/users/${ID.admin}/status`)
        .set('Authorization', admin())
        .send({ status: 'LOCKED', reason: 'x' })
        .expect(403);
    });
  });

  describe('UC15–UC18 lịch PT', () => {
    const act = (id: string, action: string, token: string, body: object = {}) =>
      http().post(`/api/v1/appointments/${id}/${action}`).set('Authorization', token).send(body);
    /** Dời lịch về hôm qua 18:00–19:00 (đã qua giờ kết thúc), vẫn trong thời hạn gói. */
    const moveToYesterday = (id: string) =>
      prisma.appointment.update({
        where: { id },
        data: { startsAt: new Date(at18(-1)), endsAt: new Date(new Date(at18(-1)).getTime() + 3600_000) },
      });

    it('UC15 hội viên đặt: PENDING, PT có thông báo; UC16 PT đồng ý thì CONFIRMED, hội viên có thông báo', async () => {
      const created = await book().expect(201);
      expect(created.body).toMatchObject({
        status: 'PENDING',
        trainer: { id: ID.trainer, fullName: 'PT Tăng Cơ' },
        subscription: { id: ID.ptSub, packageName: 'PT 2 buổi' },
        allowedActions: ['CANCEL'],
      });
      expect(created.body).not.toHaveProperty('version');
      expect(created.body).not.toHaveProperty('awaitingRole');
      expect(
        await prisma.notification.count({ where: { userId: ID.trainerUser, type: 'APPOINTMENT_REQUESTED' } }),
      ).toBe(1);

      const detail = await http()
        .get(`/api/v1/appointments/${created.body.id}`)
        .set('Authorization', trainer())
        .expect(200);
      expect(detail.body.allowedActions).toEqual(['ACCEPT', 'REJECT']);

      const accepted = await act(created.body.id, 'accept', trainer()).expect(200);
      expect(accepted.body).toMatchObject({ status: 'CONFIRMED', allowedActions: ['CANCEL'] });
      expect(
        await prisma.notification.count({ where: { userId: ID.anUser, type: 'APPOINTMENT_CONFIRMED' } }),
      ).toBe(1);
    });

    it('UC16 PT từ chối kèm lý do: REJECTED, nhả buổi đang giữ; thiếu lý do 400; hội viên không đồng ý được', async () => {
      const created = await book().expect(201);
      await act(created.body.id, 'accept', an()).expect(403);
      await act(created.body.id, 'reject', trainer()).expect(400);
      await act(created.body.id, 'reject', trainer(), { reason: '   ' }).expect(400);
      const rejected = await act(created.body.id, 'reject', trainer(), { reason: 'Bận việc riêng' }).expect(
        200,
      );
      expect(rejected.body).toMatchObject({
        status: 'REJECTED',
        note: 'Lý do từ chối: Bận việc riêng',
        allowedActions: [],
      });
      // Gói 2 buổi: lịch bị từ chối không giữ chỗ nên vẫn đặt được 2 buổi
      await book(at18(3)).expect(201);
      await book(at18(4)).expect(201);
    });

    it('UC16 hủy: hội viên hủy lịch chờ, PT hủy lịch đã chốt, bên kia có thông báo; PT không hủy lịch chờ', async () => {
      const first = await book(at18(2)).expect(201);
      await act(first.body.id, 'cancel', trainer()).expect(403);
      const cancelled = await act(first.body.id, 'cancel', an(), {}).expect(200);
      expect(cancelled.body.status).toBe('CANCELLED');
      expect(
        await prisma.notification.count({ where: { userId: ID.trainerUser, type: 'APPOINTMENT_CANCELLED' } }),
      ).toBe(1);

      const second = await book(at18(3)).expect(201);
      await act(second.body.id, 'accept', trainer()).expect(200);
      await act(second.body.id, 'cancel', trainer(), { reason: 'Ốm' }).expect(200);
      expect(
        await prisma.notification.count({ where: { userId: ID.anUser, type: 'APPOINTMENT_CANCELLED' } }),
      ).toBe(1);
    });

    it('UC16 hủy sau giờ bắt đầu thì CANCELLATION_WINDOW_PASSED', async () => {
      const created = await book().expect(201);
      await act(created.body.id, 'accept', trainer()).expect(200);
      await moveToYesterday(created.body.id);
      const res = await act(created.body.id, 'cancel', an()).expect(422);
      expect(res.body.error.code).toBe('CANCELLATION_WINDOW_PASSED');
    });

    it('đặt trùng giờ với lịch đang giữ chỗ thì SCHEDULE_CONFLICT', async () => {
      await book(at18(2)).expect(201);
      const second = await book(at18(2).replace('T18:00', 'T18:30')).expect(409);
      expect(second.body.error.code).toBe('SCHEDULE_CONFLICT');
    });

    it('hết buổi có thể đặt thì NO_SESSIONS_AVAILABLE', async () => {
      await book(at18(2)).expect(201);
      await book(at18(3)).expect(201);
      const res = await book(at18(4)).expect(422);
      expect(res.body.error.code).toBe('NO_SESSIONS_AVAILABLE');
    });

    it('giờ ngoài thời hạn gói thì OUTSIDE_SUBSCRIPTION_PERIOD; Staff không đặt được', async () => {
      const res = await book(at18(40)).expect(422);
      expect(res.body.error.code).toBe('OUTSIDE_SUBSCRIPTION_PERIOD');
      await book(at18(2), staff()).expect(403);
    });

    it('UC18 xác nhận trước giờ kết thúc thì SESSION_NOT_ENDED; sau giờ thì COMPLETED, trừ 1 buổi', async () => {
      const created = await book().expect(201);
      await act(created.body.id, 'accept', trainer()).expect(200);
      const early = await act(created.body.id, 'complete', trainer(), { result: 'COMPLETED' }).expect(422);
      expect(early.body.error.code).toBe('SESSION_NOT_ENDED');

      await moveToYesterday(created.body.id);
      await act(created.body.id, 'complete', an(), { result: 'COMPLETED' }).expect(403);
      const done = await act(created.body.id, 'complete', trainer(), { result: 'COMPLETED' }).expect(200);
      expect(done.body).toMatchObject({ status: 'COMPLETED', completedBy: { id: ID.trainerUser } });

      const sub = await http()
        .get(`/api/v1/subscriptions/${ID.ptSub}`)
        .set('Authorization', an())
        .expect(200);
      expect(sub.body.sessions).toEqual({ total: 2, used: 1, held: 0, remaining: 1, bookable: 1 });
    });

    it('từ chối giữ ghi chú hội viên đã viết, ghi thêm lý do', async () => {
      const created = await http()
        .post('/api/v1/appointments')
        .set('Authorization', an())
        .send({ subscriptionId: ID.ptSub, trainerId: ID.trainer, startsAt: at18(2), note: 'Tập chân' })
        .expect(201);
      const rejected = await act(created.body.id, 'reject', trainer(), { reason: 'Bận' }).expect(200);
      expect(rejected.body.note).toBe('Tập chân\nLý do từ chối: Bận');
    });

    it('lịch chờ đã qua giờ bắt đầu: PT không đồng ý được; job tự từ chối, nhả buổi, báo hội viên', async () => {
      const created = await book(at18(2)).expect(201);
      const confirmed = await book(at18(3)).expect(201);
      await act(confirmed.body.id, 'accept', trainer()).expect(200);
      await moveToYesterday(created.body.id);

      const detail = await http()
        .get(`/api/v1/appointments/${created.body.id}`)
        .set('Authorization', trainer())
        .expect(200);
      expect(detail.body.allowedActions).toEqual(['REJECT']);
      await act(created.body.id, 'accept', trainer()).expect(403);

      const service = app.get(AppointmentsService);
      expect(await service.rejectStalePending()).toBe(1);
      // Chạy lại không đổi thêm; lịch CONFIRMED sắp tới không bị đụng
      expect(await service.rejectStalePending()).toBe(0);
      const after = await prisma.appointment.findUniqueOrThrow({ where: { id: created.body.id } });
      expect(after).toMatchObject({
        status: 'REJECTED',
        note: 'Lý do từ chối: PT không phản hồi trước giờ tập',
      });
      expect((await prisma.appointment.findUniqueOrThrow({ where: { id: confirmed.body.id } })).status).toBe(
        'CONFIRMED',
      );
      expect(
        await prisma.notification.count({ where: { userId: ID.anUser, type: 'APPOINTMENT_REJECTED' } }),
      ).toBe(1);
      const sub = await http()
        .get(`/api/v1/subscriptions/${ID.ptSub}`)
        .set('Authorization', an())
        .expect(200);
      expect(sub.body.sessions).toMatchObject({ used: 0, held: 1, bookable: 1 });
    });

    it('hai hội viên đặt cùng PT, cùng giờ, cùng lúc: chỉ một lịch được tạo', async () => {
      // Bình có thêm gói PT để đặt cùng PT với An
      await prisma.order.create({
        data: {
          id: '40000000-0000-4000-8000-000000000003',
          memberId: ID.binh,
          packageId: ID.ptPackage,
          priceSnapshot: 1,
          durationValueSnapshot: 1,
          durationUnitSnapshot: 'MONTH',
          startsOn: dateOnly(-1),
          total: 1,
          status: 'PAID',
          expiresAt: new Date(),
          createdBy: ID.staff,
        },
      });
      const binhPtSub = '50000000-0000-4000-8000-000000000003';
      await prisma.subscription.create({
        data: {
          id: binhPtSub,
          memberId: ID.binh,
          packageId: ID.ptPackage,
          orderId: '40000000-0000-4000-8000-000000000003',
          packageName: 'PT 2 buổi',
          totalSessions: 2,
          sessionMinutes: 60,
          startsOn: dateOnly(-1),
          endsOn: dateOnly(29),
        },
      });
      const results = await Promise.all([
        book(at18(2)),
        http()
          .post('/api/v1/appointments')
          .set('Authorization', binh())
          .send({ subscriptionId: binhPtSub, trainerId: ID.trainer, startsAt: at18(2) }),
      ]);
      expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
      expect(results.find((r) => r.status === 409)?.body.error.code).toBe('SCHEDULE_CONFLICT');
      expect(await prisma.appointment.count({ where: { trainerId: ID.trainer } })).toBe(1);
    });

    it('hội viên khác không xem được lịch (404); danh sách chỉ có lịch của mình', async () => {
      const created = await book().expect(201);
      await http().get(`/api/v1/appointments/${created.body.id}`).set('Authorization', binh()).expect(404);
      const list = await http().get('/api/v1/appointments').set('Authorization', binh()).expect(200);
      expect(list.body.meta.total).toBe(0);
    });
  });

  describe('UC20 thông báo', () => {
    it('chỉ thấy của mình, unreadCount; đánh dấu đã đọc; của người khác 404', async () => {
      const mine = await prisma.notification.create({
        data: { userId: ID.anUser, type: 'BROADCAST', title: 'A', body: 'a' },
      });
      await prisma.notification.create({
        data: { userId: ID.binhUser, type: 'BROADCAST', title: 'B', body: 'b' },
      });
      const list = await http().get('/api/v1/notifications').set('Authorization', an()).expect(200);
      expect(list.body.meta).toMatchObject({ total: 1, unreadCount: 1 });
      await http().patch(`/api/v1/notifications/${mine.id}/read`).set('Authorization', an()).expect(200);
      const after = await http().get('/api/v1/notifications').set('Authorization', an()).expect(200);
      expect(after.body.meta.unreadCount).toBe(0);
      await http().patch(`/api/v1/notifications/${mine.id}/read`).set('Authorization', binh()).expect(404);
    });
  });
});
