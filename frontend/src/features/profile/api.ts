import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, unwrap } from '../../api/client';
import { queryKeys } from '../../api/queryKeys';
import type { components } from '../../api/schema';

export type Me = components['schemas']['Me'];
export type UpdateMeInput = components['schemas']['UpdateMeRequest'];

/** UC03 Xem hồ sơ của tôi (`GET /me`). Hội viên có thêm `member` (mã hội viên), PT có `trainer`. */
export const useMe = () =>
  useQuery({
    queryKey: queryKeys.me,
    queryFn: async () => unwrap(await api.GET('/me')),
  });

/** UC03 Sửa hồ sơ (`PATCH /me`). Không đổi được SĐT (dùng để đăng nhập). */
export const useUpdateMe = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: UpdateMeInput) => unwrap(await api.PATCH('/me', { body })),
    onSuccess: (me) => qc.setQueryData(queryKeys.me, me),
  });
};
