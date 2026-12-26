import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, unwrap } from '../../api/client';
import { queryKeys } from '../../api/queryKeys';
import type { components, paths } from '../../api/schema';

export type Package = components['schemas']['Package'];
export type OrderRequest = components['schemas']['OrderRequest'];
export type OrderQuote = components['schemas']['OrderQuote'];
/**
 * CR-001 (rút gọn 20 UC): chỉ thanh toán tiền mặt, bỏ `method` và các field VNPay.
 * openapi.yaml chưa cập nhật (Triển sửa lên 0.3.0), nên bỏ các field đó ở đây; kiểu sinh tự động vẫn gán được vào.
 */
export type Payment = Omit<
  components['schemas']['Payment'],
  'method' | 'merchantRef' | 'gatewayTxnId' | 'checkoutUrl'
>;
export type Receipt = Omit<components['schemas']['Receipt'], 'method'>;
export type OrderPayment = Omit<components['schemas']['PaymentSummary'], 'method'>;
export type Order = Omit<components['schemas']['Order'], 'payments' | 'receipt'> & {
  payments: OrderPayment[];
  receipt: Receipt | null;
};
export type OrderPage = { data: Order[]; meta: components['schemas']['PageMeta'] };
export type PaymentPage = { data: Payment[]; meta: components['schemas']['PageMeta'] };

export type OrderListQuery = NonNullable<paths['/orders']['get']['parameters']['query']>;
/** CR-001: `GET /payments` không còn lọc theo phương thức. */
export type PaymentListQuery = Omit<NonNullable<paths['/payments']['get']['parameters']['query']>, 'method'>;

/** UC04 Chi tiết gói (công khai). */
export const usePackage = (id: string) =>
  useQuery({
    queryKey: queryKeys.package(id),
    queryFn: async () => unwrap(await api.GET('/packages/{id}', { params: { path: { id } } })),
  });

/** UC06 Báo giá: BE tính tổng tiền và ngày kết thúc (quyết định 12, Q9). Không tạo gì trong DB. */
export const useQuote = () =>
  useMutation({
    mutationFn: async (body: OrderRequest) => unwrap(await api.POST('/orders/quote', { body })),
  });

/**
 * UC06 Tạo đơn PENDING, BE tạo luôn khoản tiền mặt chờ thu (CR-001).
 * Đã có đơn chờ cùng gói: 409 PENDING_ORDER_EXISTS kèm `details.orderId`.
 */
export const useCreateOrder = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: OrderRequest): Promise<Order> => unwrap(await api.POST('/orders', { body })),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.orders() }),
  });
};

/**
 * UC09 Chi tiết đơn, kèm biên lai khi PAID. Nguồn duy nhất để biết đã trả xong.
 * `pollMs`: hỏi lại định kỳ khi đơn còn PENDING (chờ quầy xác nhận tiền mặt), dừng khi đơn đổi trạng thái.
 */
export const useOrder = (id: string, pollMs: number | false = false) =>
  useQuery({
    queryKey: queryKeys.order(id),
    queryFn: async (): Promise<Order> => unwrap(await api.GET('/orders/{id}', { params: { path: { id } } })),
    refetchInterval: (query) => (query.state.data?.status === 'PENDING' ? pollMs : false),
  });

/** UC09 Hủy đơn chưa thanh toán. */
export const useCancelOrder = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string): Promise<Order> =>
      unwrap(await api.POST('/orders/{id}/cancel', { params: { path: { id } }, body: {} })),
    onSuccess: (order) => {
      qc.setQueryData(queryKeys.order(order.id), order);
      void qc.invalidateQueries({ queryKey: queryKeys.orders() });
    },
  });
};

/** UC09 Lịch sử đơn (hội viên xem của mình; quầy, Admin lọc theo hội viên). */
export const useOrders = (params: OrderListQuery) =>
  useQuery({
    queryKey: queryKeys.orders(params),
    queryFn: async (): Promise<OrderPage> => unwrap(await api.GET('/orders', { params: { query: params } })),
    placeholderData: keepPreviousData,
  });

/**
 * UC08 Quầy xác nhận đã nhận tiền mặt. `receivedAmount` phải bằng số cần thu (422 CASH_AMOUNT_MISMATCH).
 * Thành công thì đơn PAID và gói hội viên được tạo, nên làm mới đơn, giao dịch và hồ sơ hội viên.
 */
export const useConfirmCash = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, receivedAmount }: { id: string; receivedAmount: number }) =>
      unwrap(
        await api.POST('/payments/{id}/confirm-cash', { params: { path: { id } }, body: { receivedAmount } }),
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.orders() });
      void qc.invalidateQueries({ queryKey: queryKeys.payments() });
      void qc.invalidateQueries({ queryKey: queryKeys.members() });
      void qc.invalidateQueries({ queryKey: queryKeys.subscriptions() });
    },
  });
};

/** UC08, UC09 Lịch sử giao dịch (hội viên xem của mình; quầy, Admin xem tất cả, lọc theo trạng thái, ngày). */
export const usePayments = (params: PaymentListQuery) =>
  useQuery({
    queryKey: queryKeys.payments(params),
    queryFn: async (): Promise<PaymentPage> =>
      unwrap(await api.GET('/payments', { params: { query: params } })),
    placeholderData: keepPreviousData,
  });
