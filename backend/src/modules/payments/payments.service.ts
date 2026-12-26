import { Injectable } from '@nestjs/common';
import { Prisma, type Order } from '@prisma/client';
import { isUUID } from 'class-validator';
import { AppError } from '../../common/errors/app-error';
import type { AuthUser } from '../../common/http/request-context';
import { assertFound, assertOwnership } from '../../common/ownership/ownership';
import { todayVn, vnDayEnd, vnDayStart } from '../../common/time/vn-date';
import { PrismaService } from '../../prisma/prisma.service';
import type { ConfirmCashDto, ListPaymentsQueryDto } from './dto/payment.dto';
import { activateOrder } from './payment-activation';
import { PAYMENT_INCLUDE, toPaymentResponse } from './payment.response';

@Injectable()
export class PaymentsService {
  constructor(private readonly prisma: PrismaService) {}

  /** UC09. MEMBER chỉ thấy của mình; STAFF chỉ thấy trong ngày (quyết định 19). */
  async list(query: ListPaymentsQueryDto, user: AuthUser) {
    const today = todayVn();
    const from = user.role === 'STAFF' ? today : query.from;
    const to = user.role === 'STAFF' ? today : query.to;

    const where: Prisma.PaymentWhereInput = {
      status: query.status,
      order:
        user.role === 'MEMBER'
          ? { member: { userId: user.id } }
          : query.memberId
            ? { memberId: query.memberId }
            : undefined,
      ...(from || to
        ? {
            createdAt: {
              ...(from ? { gte: vnDayStart(from) } : {}),
              ...(to ? { lte: vnDayEnd(to) } : {}),
            },
          }
        : {}),
    };

    const { page, pageSize } = query;
    const [total, payments] = await this.prisma.$transaction([
      this.prisma.payment.count({ where }),
      this.prisma.payment.findMany({
        where,
        include: PAYMENT_INCLUDE,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);
    return {
      data: payments.map((p) => toPaymentResponse(p)),
      meta: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
    };
  }

  /** UC09. */
  async get(id: string, user: AuthUser) {
    const payment = await this.load(id);
    assertOwnership(user, { memberUserId: payment.order.member.userId });
    if (user.role === 'STAFF' && todayVn(payment.createdAt) !== todayVn()) throw new AppError('NOT_FOUND');
    return toPaymentResponse(payment);
  }

  /** UC08. Mọi thứ trong một transaction; gửi lặp trả kết quả cũ, không tạo gói lần hai. */
  async confirmCash(id: string, dto: ConfirmCashDto, user: AuthUser) {
    const payment = await this.load(id);
    if (payment.status === 'SUCCESS') return toPaymentResponse(payment);
    if (dto.receivedAmount !== payment.amount) {
      throw new AppError('CASH_AMOUNT_MISMATCH', { expectedAmount: payment.amount });
    }

    await this.prisma.$transaction(async (tx) => {
      const order = await this.lockOrder(tx, payment.orderId);
      const current = await tx.payment.findUniqueOrThrow({ where: { id } });
      if (current.status === 'SUCCESS') return;

      const now = new Date();
      this.assertPayable(order, now);
      if (current.status !== 'PENDING') {
        const message = 'Thanh toán này đã bị thay bằng lần khác';
        throw new AppError('VALIDATION_ERROR', [{ field: 'id', messages: [message] }], message);
      }

      await activateOrder(tx, order, current, { paidAt: now, confirmedBy: user.id });
    });
    return toPaymentResponse(await this.load(id));
  }

  /** Khóa dòng đơn để hai thanh toán cùng lúc không kích hoạt gói hai lần. */
  private async lockOrder(tx: Prisma.TransactionClient, orderId: string): Promise<Order> {
    await tx.$queryRaw`SELECT id FROM orders WHERE id = ${orderId}::uuid FOR UPDATE`;
    return tx.order.findUniqueOrThrow({ where: { id: orderId } });
  }

  /** Đơn quá hạn mà job chưa kịp đóng cũng coi như EXPIRED. */
  private assertPayable(order: Order, now: Date): void {
    if (order.status !== 'PENDING') throw new AppError('ORDER_NOT_PENDING', { status: order.status });
    if (order.expiresAt < now) throw new AppError('ORDER_NOT_PENDING', { status: 'EXPIRED' });
  }

  private async load(id: string) {
    if (!isUUID(id)) throw new AppError('NOT_FOUND');
    const payment = await this.prisma.payment.findUnique({ where: { id }, include: PAYMENT_INCLUDE });
    assertFound(payment);
    return payment;
  }
}
