import type { Order } from '../purchase/api';

/** Thanh toán tiền mặt đang chờ thu của một đơn, nếu có. */
export const pendingCashOf = (order: Order) =>
  order.status === 'PENDING'
    ? order.payments.find((p) => p.method === 'CASH' && p.status === 'PENDING')
    : undefined;
