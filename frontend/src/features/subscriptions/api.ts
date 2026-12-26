import { useQuery } from '@tanstack/react-query';
import { api, unwrap } from '../../api/client';
import { queryKeys } from '../../api/queryKeys';
import type { components, paths } from '../../api/schema';

export type Subscription = components['schemas']['Subscription'];
export type SubscriptionDetail = components['schemas']['SubscriptionDetail'];
export type SubscriptionListQuery = NonNullable<paths['/subscriptions']['get']['parameters']['query']>;

/** UC07 Gói của tôi. MEMBER chỉ thấy gói của mình; số buổi PT do BE tính sẵn trong `sessions`. */
export const useSubscriptions = (params: SubscriptionListQuery = {}) =>
  useQuery({
    queryKey: queryKeys.subscriptions(params),
    queryFn: async () => unwrap(await api.GET('/subscriptions', { params: { query: params } })),
  });

/** UC07 Chi tiết gói: thời hạn, số buổi PT. */
export const useSubscription = (id: string) =>
  useQuery({
    queryKey: queryKeys.subscription(id),
    queryFn: async () => unwrap(await api.GET('/subscriptions/{id}', { params: { path: { id } } })),
  });
