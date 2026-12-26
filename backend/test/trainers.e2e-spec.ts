import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import type { AccessTokenPayload } from '../src/common/auth/jwt-auth.guard';
import { PrismaService } from '../src/prisma/prisma.service';

/*
 * Test tích hợp trên DB riêng `gym_test` (cách chuẩn bị: xem đầu test/packages.e2e-spec.ts).
 * Test xóa sạch dữ liệu trước khi chạy nên tên DB bắt buộc kết thúc bằng `_test`.
 */
const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgresql://gym:gym@localhost:5432/gym_test?schema=public';
if (!new URL(TEST_DATABASE_URL).pathname.endsWith('_test')) {
  throw new Error(`TEST_DATABASE_URL phải trỏ tới DB tên *_test, đang là ${TEST_DATABASE_URL}`);
}
process.env.DATABASE_URL = TEST_DATABASE_URL;

const ID = {
  admin: '00000000-0000-4000-8000-000000000001',
  cuongUser: '00000000-0000-4000-8000-000000000003',
  dungUser: '00000000-0000-4000-8000-000000000004',
  oldPtUser: '00000000-0000-4000-8000-000000000007',
  anUser: '00000000-0000-4000-8000-000000000005',
  binhUser: '00000000-0000-4000-8000-000000000006',
  an: '10000000-0000-4000-8000-000000000005',
  binh: '10000000-0000-4000-8000-000000000006',
  cuong: '20000000-0000-4000-8000-000000000003',
  dung: '20000000-0000-4000-8000-000000000004',
  oldPt: '20000000-0000-4000-8000-000000000007',
  ptPackage: '30000000-0000-4000-8000-000000000001',
  anOrder: '40000000-0000-4000-8000-000000000001',
  binhOrder: '40000000-0000-4000-8000-000000000002',
  anSub: '50000000-0000-4000-8000-000000000001',
  binhSub: '50000000-0000-4000-8000-000000000002',
};
const UNKNOWN_ID = '99999999-9999-4999-8999-999999999999';

/** Ngày giờ Việt Nam cách hôm nay `days` ngày, dạng YYYY-MM-DD. */
const vnDay = (days: number): string =>
  new Date(Date.now() + 7 * 3600_000 + days * 86400_000).toISOString().slice(0, 10);
const at = (day: string, hhmm: string) => `${day}T${hhmm}:00+07:00`;

describe('PT (e2e)', () => {
  let app: INestApplication;
  let jwt: JwtService;
  let prisma: PrismaService;
  const tokenFor = (payload: AccessTokenPayload) => `Bearer ${jwt.sign(payload)}`;
  const admin = () => tokenFor({ sub: ID.admin, role: 'ADMIN', tv: 0 });
  const cuong = () => tokenFor({ sub: ID.cuongUser, role: 'TRAINER', tv: 0 });
  const member = () => tokenFor({ sub: ID.anUser, role: 'MEMBER', tv: 0 });
  const http = () => request(app.getHttpServer());

  const d1 = vnDay(1);
  const d2 = vnDay(2);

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

    await prisma.$executeRawUnsafe('TRUNCATE packages, users RESTART IDENTITY CASCADE');
    await prisma.user.createMany({
      data: [
        { id: ID.admin, phone: '0900000001', fullName: 'Quản trị', role: 'ADMIN' },
        {
          id: ID.cuongUser,
          phone: '0900000021',
          fullName: 'Lê Minh Cường',
          role: 'TRAINER',
          email: 'c@gym.local',
        },
        { id: ID.dungUser, phone: '0900000022', fullName: 'Phạm Dũng', role: 'TRAINER' },
        // Từng là PT, nay là Staff: hồ sơ INACTIVE, khách không thấy, Admin và link cũ vẫn xem được
        { id: ID.oldPtUser, phone: '0900000023', fullName: 'An Cũ', role: 'STAFF' },
        { id: ID.anUser, phone: '0901234567', fullName: 'Nguyễn Văn An', role: 'MEMBER' },
        { id: ID.binhUser, phone: '0912345678', fullName: 'Trần Thị Bình', role: 'MEMBER' },
      ],
    });
    await prisma.member.createMany({
      data: [
        { id: ID.an, userId: ID.anUser, memberCode: 'HV000001' },
        { id: ID.binh, userId: ID.binhUser, memberCode: 'HV000002' },
      ],
    });
    await prisma.trainer.createMany({
      data: [
        { id: ID.cuong, userId: ID.cuongUser, specialties: ['Giảm mỡ', 'Tăng cơ'], experienceYears: 5 },
        { id: ID.dung, userId: ID.dungUser, specialties: ['Yoga'], status: 'INACTIVE' },
        { id: ID.oldPt, userId: ID.oldPtUser, status: 'INACTIVE' },
      ],
    });
    await prisma.package.create({
      data: {
        id: ID.ptPackage,
        name: 'PT 12 buổi',
        type: 'PT',
        price: 3600000,
        durationValue: 2,
        durationUnit: 'MONTH',
        totalSessions: 12,
        sessionMinutes: 60,
      },
    });
    const order = (id: string, memberId: string) => ({
      id,
      memberId,
      packageId: ID.ptPackage,
      priceSnapshot: 3600000,
      durationValueSnapshot: 2,
      durationUnitSnapshot: 'MONTH' as const,
      totalSessionsSnapshot: 12,
      sessionMinutesSnapshot: 60,
      startsOn: new Date(vnDay(-10)),
      total: 3600000,
      status: 'PAID' as const,
      expiresAt: new Date(),
      createdBy: ID.admin,
    });
    await prisma.order.createMany({ data: [order(ID.anOrder, ID.an), order(ID.binhOrder, ID.binh)] });
    const sub = (id: string, memberId: string, orderId: string) => ({
      id,
      memberId,
      packageId: ID.ptPackage,
      orderId,
      packageName: 'PT 12 buổi',
      totalSessions: 12,
      sessionMinutes: 60,
      startsOn: new Date(vnDay(-10)),
      endsOn: new Date(vnDay(50)),
    });
    await prisma.subscription.createMany({
      data: [sub(ID.anSub, ID.an, ID.anOrder), sub(ID.binhSub, ID.binh, ID.binhOrder)],
    });
    const appt = (
      memberId: string,
      subscriptionId: string,
      status: 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED',
      day: string,
    ) => ({
      memberId,
      subscriptionId,
      trainerId: ID.cuong,
      status,
      startsAt: new Date(at(day, '09:00')),
      endsAt: new Date(at(day, '10:00')),
    });
    await prisma.appointment.createMany({
      data: [
        // An: 1 buổi đã tập, 1 buổi CONFIRMED ngày mốt
        appt(ID.an, ID.anSub, 'COMPLETED', vnDay(-3)),
        appt(ID.an, ID.anSub, 'CONFIRMED', d2),
        // Bình: 1 buổi PENDING ngày mai (sắp tới gần hơn An)
        appt(ID.binh, ID.binhSub, 'PENDING', d1),
      ],
    });
  });

  afterAll(async () => {
    await app.close();
  });

  describe('UC14 GET /trainers', () => {
    it('khách chỉ thấy PT ACTIVE, không có SĐT, email', async () => {
      const res = await http().get('/api/v1/trainers').expect(200);
      expect(res.body.meta).toEqual({ page: 1, pageSize: 20, total: 1, totalPages: 1 });
      expect(res.body.data).toEqual([
        {
          id: ID.cuong,
          userId: ID.cuongUser,
          fullName: 'Lê Minh Cường',
          specialties: ['Giảm mỡ', 'Tăng cơ'],
          bio: null,
          experienceYears: 5,
          status: 'ACTIVE',
        },
      ]);
    });

    it('Admin thấy cả INACTIVE, tên A→Z, lọc status; hội viên gửi status bị bỏ qua', async () => {
      const all = await http().get('/api/v1/trainers').set('Authorization', admin()).expect(200);
      expect(all.body.data.map((t: { id: string }) => t.id)).toEqual([ID.oldPt, ID.cuong, ID.dung]);
      const inactive = await http()
        .get('/api/v1/trainers?status=INACTIVE')
        .set('Authorization', admin())
        .expect(200);
      expect(inactive.body.data.map((t: { id: string }) => t.id)).toEqual([ID.oldPt, ID.dung]);
      const asMember = await http()
        .get('/api/v1/trainers?status=INACTIVE')
        .set('Authorization', member())
        .expect(200);
      expect(asMember.body.data.map((t: { id: string }) => t.id)).toEqual([ID.cuong]);
    });

    it('tìm tên không dấu và theo chuyên môn', async () => {
      const byName = await http().get('/api/v1/trainers?q=cuong').expect(200);
      expect(byName.body.meta.total).toBe(1);
      const bySpecialty = await http()
        .get(`/api/v1/trainers?specialty=${encodeURIComponent('Yoga')}`)
        .set('Authorization', admin())
        .expect(200);
      expect(bySpecialty.body.data.map((t: { id: string }) => t.id)).toEqual([ID.dung]);
    });

    it('status sai giá trị: 400 VALIDATION_ERROR', async () => {
      const res = await http().get('/api/v1/trainers?status=X').expect(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('UC14 GET /trainers/{id}', () => {
    it('xem được cả hồ sơ INACTIVE', async () => {
      const res = await http().get(`/api/v1/trainers/${ID.dung}`).expect(200);
      expect(res.body).toMatchObject({ id: ID.dung, status: 'INACTIVE', fullName: 'Phạm Dũng' });
    });

    it('không có: 404 NOT_FOUND; người đã thôi làm PT vẫn xem được (INACTIVE)', async () => {
      const res = await http().get(`/api/v1/trainers/${UNKNOWN_ID}`).expect(404);
      expect(res.body.error.code).toBe('NOT_FOUND');
      const old = await http().get(`/api/v1/trainers/${ID.oldPt}`).expect(200);
      expect(old.body.status).toBe('INACTIVE');
    });
  });

  describe('UC19 PATCH /trainers/{id}', () => {
    it('Admin sửa tên (lưu ở users) và chuyên môn', async () => {
      const res = await http()
        .patch(`/api/v1/trainers/${ID.dung}`)
        .set('Authorization', admin())
        .send({ fullName: 'Phạm Văn Dũng', specialties: ['Yoga', 'Giãn cơ'], experienceYears: 6 })
        .expect(200);
      expect(res.body).toMatchObject({
        fullName: 'Phạm Văn Dũng',
        specialties: ['Yoga', 'Giãn cơ'],
        experienceYears: 6,
      });
      expect((await prisma.user.findUniqueOrThrow({ where: { id: ID.dungUser } })).fullName).toBe(
        'Phạm Văn Dũng',
      );
    });

    it('body rỗng, kinh nghiệm âm: 400 VALIDATION_ERROR', async () => {
      await http().patch(`/api/v1/trainers/${ID.dung}`).set('Authorization', admin()).send({}).expect(400);
      await http()
        .patch(`/api/v1/trainers/${ID.dung}`)
        .set('Authorization', admin())
        .send({ experienceYears: -1 })
        .expect(400);
    });

    it('PT tự sửa: 403 FORBIDDEN; không có: 404; không token: 401', async () => {
      const res = await http()
        .patch(`/api/v1/trainers/${ID.cuong}`)
        .set('Authorization', cuong())
        .send({ bio: 'x' })
        .expect(403);
      expect(res.body.error.code).toBe('FORBIDDEN');
      await http()
        .patch(`/api/v1/trainers/${UNKNOWN_ID}`)
        .set('Authorization', admin())
        .send({ bio: 'x' })
        .expect(404);
      await http().patch(`/api/v1/trainers/${ID.cuong}`).send({ bio: 'x' }).expect(401);
    });
  });
});
