import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, unwrap } from '../../api/client';
import { queryKeys } from '../../api/queryKeys';
import type { components, paths } from '../../api/schema';

export type Notification = components['schemas']['Notification'];
export type NotificationListQuery = NonNullable<paths['/notifications']['get']['parameters']['query']>;

/** Hỏi lại số chưa đọc mỗi phút để chuông cập nhật. */
const POLL_MS = 60_000;

/** UC42 Thông báo của tôi; `meta.unreadCount` là tổng chưa đọc. */
export const useNotifications = (params: NotificationListQuery, options: { poll?: boolean } = {}) =>
  useQuery({
    queryKey: queryKeys.notifications(params),
    queryFn: async () => unwrap(await api.GET('/notifications', { params: { query: params } })),
    placeholderData: keepPreviousData,
    refetchInterval: options.poll ? POLL_MS : false,
  });

/** UC42 Đánh dấu một thông báo đã đọc. */
export const useMarkNotificationRead = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) =>
      unwrap(await api.PATCH('/notifications/{id}/read', { params: { path: { id } } })),
    onSuccess: () => void qc.invalidateQueries({ queryKey: queryKeys.notifications() }),
  });
};

export type BroadcastRequest = components['schemas']['BroadcastRequest'];

/**
 * UC43 Admin gửi thông báo trong ứng dụng cho mọi tài khoản ACTIVE thuộc các vai trò đã chọn (Q20g).
 * BE trả 202 kèm `recipientCount`.
 */
export const useBroadcastNotification = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: BroadcastRequest) =>
      unwrap(await api.POST('/notifications/broadcast', { body })),
    // Admin cũng có thể là người nhận: tải lại chuông.
    onSuccess: () => void qc.invalidateQueries({ queryKey: queryKeys.notifications() }),
  });
};
