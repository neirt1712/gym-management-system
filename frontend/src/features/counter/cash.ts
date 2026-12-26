import type { Order } from '../purchase/api';

/** Khoản tiền mặt đang chờ thu của một đơn, nếu có (CR-001: mọi thanh toán đều là tiền mặt). */
export const pendingCashOf = (order: Order) =>
  order.status === 'PENDING' ? order.payments.find((p) => p.status === 'PENDING') : undefined;
