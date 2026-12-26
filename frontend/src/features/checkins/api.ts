import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, unwrap } from '../../api/client';
import { queryKeys } from '../../api/queryKeys';
import type { components, paths } from '../../api/schema';

/** CR-001: chỉ check-in bằng SĐT nên bỏ `method`; openapi chưa cập nhật. */
export type CheckIn = Omit<components['schemas']['CheckIn'], 'method'>;
export type CheckInPage = { data: CheckIn[]; meta: components['schemas']['PageMeta'] };
export type CheckInListQuery = NonNullable<paths['/check-ins']['get']['parameters']['query']>;

/** UC10, UC11 Lượt ra vào; `present=true` là đang trong phòng. */
export const useCheckIns = (params: CheckInListQuery) =>
  useQuery({
    queryKey: queryKeys.checkIns(params),
    queryFn: async (): Promise<CheckInPage> =>
      unwrap(await api.GET('/check-ins', { params: { query: params } })),
    placeholderData: keepPreviousData,
  });

const useInvalidateCheckIns = () => {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: queryKeys.checkIns() });
    void qc.invalidateQueries({ queryKey: queryKeys.members() });
  };
};

/** UC10 Check-in bằng SĐT của hội viên. Không trừ buổi PT. */
export const useCreateCheckIn = () => {
  const invalidate = useInvalidateCheckIns();
  return useMutation({
    mutationFn: async (body: { phone: string }): Promise<CheckIn> =>
      unwrap(await api.POST('/check-ins', { body })),
    onSuccess: invalidate,
  });
};

/** UC11 Check-out (Staff làm hộ hoặc hội viên tự bấm). Gửi lặp trả lượt hiện tại. */
export const useCheckOut = () => {
  const invalidate = useInvalidateCheckIns();
  return useMutation({
    mutationFn: async (id: string) =>
      unwrap(await api.POST('/check-ins/{id}/checkout', { params: { path: { id } } })),
    onSuccess: invalidate,
  });
};
