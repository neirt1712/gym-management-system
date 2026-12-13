import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, unwrap } from '../../api/client';
import { queryKeys } from '../../api/queryKeys';
import type { components, paths } from '../../api/schema';

export type Subscription = components['schemas']['Subscription'];
export type SubscriptionDetail = components['schemas']['SubscriptionDetail'];
export type SubscriptionListQuery = NonNullable<paths['/subscriptions']['get']['parameters']['query']>;
export type FreezeSubscriptionRequest = components['schemas']['FreezeSubscriptionRequest'];

/** UC10 Gói của tôi. MEMBER chỉ thấy gói của mình; số buổi PT do BE tính sẵn trong `sessions`. */
export const useSubscriptions = (params: SubscriptionListQuery = {}) =>
  useQuery({
    queryKey: queryKeys.subscriptions(params),
    queryFn: async () => unwrap(await api.GET('/subscriptions', { params: { query: params } })),
  });

/** UC10 Chi tiết gói: số buổi theo tháng, thông tin bảo lưu. */
export const useSubscription = (id: string) =>
  useQuery({
    queryKey: queryKeys.subscription(id),
    queryFn: async () => unwrap(await api.GET('/subscriptions/{id}', { params: { path: { id } } })),
  });

/** Sau bảo lưu hoặc mở lại: cập nhật chi tiết gói, làm mới danh sách gói và chi tiết hội viên ở quầy. */
const useRefreshSubscription = () => {
  const qc = useQueryClient();
  return (sub: SubscriptionDetail) => {
    qc.setQueryData(queryKeys.subscription(sub.id), sub);
    void qc.invalidateQueries({ queryKey: queryKeys.subscriptions() });
    void qc.invalidateQueries({ queryKey: queryKeys.members() });
  };
};

/**
 * UC11 Bảo lưu gói (Staff, Admin): 1–30 ngày, tối đa 1 lần mỗi gói, bắt đầu từ hôm nay.
 * Còn lịch PT sắp tới: `409 FREEZE_BLOCKED_BY_APPOINTMENTS` kèm `details.appointmentIds`.
 */
export const useFreezeSubscription = () => {
  const refresh = useRefreshSubscription();
  return useMutation({
    mutationFn: async ({ id, body }: { id: string; body: FreezeSubscriptionRequest }) =>
      unwrap(await api.POST('/subscriptions/{id}/freeze', { params: { path: { id } }, body })),
    onSuccess: refresh,
  });
};

/** UC11 Mở lại gói đang bảo lưu; BE cộng số ngày bảo lưu thực tế vào `endsOn` (Q20b). */
export const useUnfreezeSubscription = () => {
  const refresh = useRefreshSubscription();
  return useMutation({
    mutationFn: async (id: string) =>
      unwrap(await api.POST('/subscriptions/{id}/unfreeze', { params: { path: { id } } })),
    onSuccess: refresh,
  });
};
