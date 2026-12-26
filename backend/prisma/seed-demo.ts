/**
 * Seed dữ liệu demo, chạy SAU `npm run seed` (cần tài khoản và gói mẫu của seed.ts).
 * Chạy: `npm run seed:demo`. Idempotent: id, mã đơn, biên lai, dedup_key cố định nên chạy lại không sinh trùng.
 *
 * Tạo cho buổi demo:
 * - Hội viên 0910000001: gói Gym + gói PT 12 buổi đang hiệu lực (đơn PAID tiền mặt), 4 lịch PT với PT 0900000021
 *   (1 đã tập, 1 hôm qua đã chốt chờ PT xác nhận buổi, 1 đã chốt sắp tới, 1 đang chờ PT trả lời), 1 lượt check-in đã ra, thông báo.
 * - Hội viên 0910000002: gói Gym đang hiệu lực, đang trong phòng (lượt chưa check-out).
 * - Hội viên 0910000003: gói Gym còn 5 ngày (để thấy cảnh báo sắp hết hạn khi check-in).
 * - Hội viên 0910000004: gói Gym 12 tháng đang hiệu lực.
 * - Hội viên 0910000005: chưa có gói (khách hàng), dùng để thử mua gói tại quầy.
 */
import { PrismaClient, type Package } from '@prisma/client';

const prisma = new PrismaClient();
const DAY_MS = 24 * 60 * 60 * 1000;
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

const todayVn = (): string => new Date(Date.now() + VN_OFFSET_MS).toISOString().slice(0, 10);
const addDays = (day: string, n: number): string =>
  new Date(new Date(`${day}T00:00:00Z`).getTime() + n * DAY_MS).toISOString().slice(0, 10);
const dateOnly = (day: string): Date => new Date(`${day}T00:00:00.000Z`);
/** Giờ VN của một ngày, ví dụ at('2026-11-10', 18) = 18:00 ngày 10/11 giờ VN. */
const at = (day: string, hour: number, minute = 0): Date =>
  new Date(`${day}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00+07:00`);

/** Id cố định cho bản ghi demo: 'de000000-0000-4000-8000-0000000000NN'. */
const demoId = (n: number): string => `de000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

const need = <T>(value: T | null, what: string): T => {
  if (!value) throw new Error(`Thiếu ${what}. Chạy \`npm run seed\` trước.`);
  return value;
};

async function memberByPhone(phone: string) {
  const user = need(
    await prisma.user.findUnique({ where: { phone }, include: { member: true } }),
    `hội viên ${phone}`,
  );
  return { user, member: need(user.member, `hồ sơ hội viên ${phone}`) };
}

/** Một đơn PAID tiền mặt + payment SUCCESS + gói hội viên ACTIVE, như sau khi quầy xác nhận tiền mặt. */
async function paidSubscription(opts: {
  n: number;
  memberId: string;
  pkg: Package;
  startsOn: string;
  endsOn: string;
  staffId: string;
}) {
  const { n, memberId, pkg, startsOn, endsOn, staffId } = opts;
  const paidAt = at(startsOn, 9);
  const receiptNo = `BL-DEMO-${String(n).padStart(4, '0')}`;
  const order = await prisma.order.upsert({
    where: { receiptNo },
    update: {},
    create: {
      id: demoId(100 + n),
      memberId,
      packageId: pkg.id,
      priceSnapshot: pkg.price,
      durationValueSnapshot: pkg.durationValue,
      durationUnitSnapshot: pkg.durationUnit,
      totalSessionsSnapshot: pkg.totalSessions,
      sessionMinutesSnapshot: pkg.sessionMinutes,
      startsOn: dateOnly(startsOn),
      total: pkg.price,
      status: 'PAID',
      expiresAt: at(startsOn, 23, 59),
      receiptNo,
      paidAt,
      createdBy: staffId,
    },
  });
  // Mỗi đơn đã trả có đúng một payment SUCCESS (unique trong DB), nên chỉ tạo khi đơn chưa có
  const paid = await prisma.payment.findFirst({ where: { orderId: order.id, status: 'SUCCESS' } });
  if (!paid) {
    await prisma.payment.create({
      data: { orderId: order.id, amount: pkg.price, status: 'SUCCESS', confirmedBy: staffId, paidAt },
    });
  }
  return prisma.subscription.upsert({
    where: { orderId: order.id },
    update: { endsOn: dateOnly(endsOn), status: 'ACTIVE' },
    create: {
      memberId,
      packageId: pkg.id,
      orderId: order.id,
      packageName: pkg.name,
      totalSessions: pkg.totalSessions,
      sessionMinutes: pkg.sessionMinutes,
      startsOn: dateOnly(startsOn),
      endsOn: dateOnly(endsOn),
    },
  });
}

async function main() {
  const today = todayVn();
  const staff = need(await prisma.user.findUnique({ where: { phone: '0900000011' } }), 'Staff 0900000011');
  const trainerUser = need(
    await prisma.user.findUnique({ where: { phone: '0900000021' }, include: { trainer: true } }),
    'PT 0900000021',
  );
  const trainer = need(trainerUser.trainer, 'hồ sơ PT 0900000021');
  const gym = need(await prisma.package.findFirst({ where: { name: 'Gym 1 tháng' } }), 'gói Gym 1 tháng');
  const pt = need(await prisma.package.findFirst({ where: { name: 'PT 12 buổi' } }), 'gói PT 12 buổi');
  const an = await memberByPhone('0910000001');
  const binh = await memberByPhone('0910000002');
  const chi = await memberByPhone('0910000003');

  // ---------- Gói hội viên ----------
  await paidSubscription({
    n: 1,
    memberId: an.member.id,
    pkg: gym,
    startsOn: addDays(today, -10),
    endsOn: addDays(today, 19),
    staffId: staff.id,
  });
  const anPt = await paidSubscription({
    n: 2,
    memberId: an.member.id,
    pkg: pt,
    startsOn: addDays(today, -14),
    endsOn: addDays(today, 45),
    staffId: staff.id,
  });
  await paidSubscription({
    n: 3,
    memberId: binh.member.id,
    pkg: gym,
    startsOn: addDays(today, -5),
    endsOn: addDays(today, 24),
    staffId: staff.id,
  });
  await paidSubscription({
    n: 4,
    memberId: chi.member.id,
    pkg: gym,
    startsOn: addDays(today, -25),
    endsOn: addDays(today, 4),
    staffId: staff.id,
  });

  // ---------- Lịch PT của hội viên An với PT ----------
  const appointments = [
    { n: 1, day: addDays(today, -3), status: 'COMPLETED' as const },
    // Buổi hôm qua đã chốt nhưng PT chưa xác nhận: dùng để demo UC18 (xác nhận đã tập / vắng mặt)
    { n: 4, day: addDays(today, -1), status: 'CONFIRMED' as const },
    { n: 2, day: addDays(today, 2), status: 'CONFIRMED' as const },
    { n: 3, day: addDays(today, 4), status: 'PENDING' as const },
  ];
  for (const a of appointments) {
    const startsAt = at(a.day, 18);
    const endsAt = at(a.day, 19);
    await prisma.appointment.upsert({
      where: { id: demoId(200 + a.n) },
      update: {},
      create: {
        id: demoId(200 + a.n),
        subscriptionId: anPt.id,
        memberId: an.member.id,
        trainerId: trainer.id,
        status: a.status,
        startsAt,
        endsAt,
        completedBy: a.status === 'COMPLETED' ? trainerUser.id : null,
        completedAt: a.status === 'COMPLETED' ? endsAt : null,
      },
    });
  }

  // ---------- Check-in ----------
  await prisma.checkIn.upsert({
    where: { id: demoId(401) },
    update: {},
    create: {
      id: demoId(401),
      memberId: an.member.id,
      subscriptionId: anPt.id,
      checkedInAt: at(addDays(today, -1), 7),
      checkedOutAt: at(addDays(today, -1), 8, 30),
      checkoutType: 'SELF',
      checkedInBy: staff.id,
    },
  });
  const binhSub = need(
    await prisma.subscription.findFirst({ where: { memberId: binh.member.id, status: 'ACTIVE' } }),
    'gói của Bình',
  );
  const binhOpen = await prisma.checkIn.findFirst({
    where: { memberId: binh.member.id, checkedOutAt: null },
  });
  // Lượt 402 có thể đã được đóng (job 23:59); chỉ tạo khi chưa có, để chạy lại không trùng id
  const old402 = await prisma.checkIn.findUnique({ where: { id: demoId(402) } });
  if (!binhOpen) {
    await prisma.checkIn.create({
      data: {
        ...(old402 ? {} : { id: demoId(402) }),
        memberId: binh.member.id,
        subscriptionId: binhSub.id,
        checkedInBy: staff.id,
      },
    });
  }

  // ---------- Hội viên 0910000004: gói Gym 12 tháng; 0910000005 để trống (khách hàng) ----------
  const gym12 = need(await prisma.package.findFirst({ where: { name: 'Gym 12 tháng' } }), 'gói Gym 12 tháng');
  const dung = await memberByPhone('0910000004');
  await paidSubscription({
    n: 5,
    memberId: dung.member.id,
    pkg: gym12,
    startsOn: addDays(today, -20),
    endsOn: addDays(today, 344),
    staffId: staff.id,
  });

  // ---------- Thông báo ----------
  const notifications = [
    {
      key: 'demo-an-payment',
      userId: an.user.id,
      type: 'PAYMENT_SUCCESS',
      title: 'Thanh toán thành công',
      body: 'Gói PT 12 buổi đã được kích hoạt.',
      targetType: 'ORDER',
      targetId: demoId(102),
    },
    {
      key: 'demo-an-confirmed',
      userId: an.user.id,
      type: 'APPOINTMENT_CONFIRMED',
      title: 'Lịch tập đã được xác nhận',
      body: 'Buổi tập lúc 18:00 đã được xác nhận.',
      targetType: 'APPOINTMENT',
      targetId: demoId(202),
    },
    {
      key: 'demo-trainer-requested',
      userId: trainerUser.id,
      type: 'APPOINTMENT_REQUESTED',
      title: 'Có yêu cầu đặt lịch mới',
      body: 'Hội viên đặt buổi tập lúc 18:00, chờ bạn đồng ý.',
      targetType: 'APPOINTMENT',
      targetId: demoId(203),
    },
  ];
  for (const { key, ...data } of notifications) {
    await prisma.notification.upsert({
      where: { dedupKey: key },
      update: {},
      create: { ...data, dedupKey: key },
    });
  }

  process.stdout.write(
    'Seed demo xong: hội viên 0910000001 (Gym + PT, 4 lịch PT), 0910000002 (đang trong phòng), ' +
      '0910000003 (gói sắp hết hạn), 0910000004 (Gym 12 tháng), 0910000005 (chưa có gói).\n',
  );
}

main()
  .catch((e: unknown) => {
    process.stderr.write(`${e instanceof Error ? e.message : String(e)}\n`);
    process.exitCode = 1;
  })
  .finally(() => void prisma.$disconnect());
