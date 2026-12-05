import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, unwrap } from '../../api/client';
import { queryKeys } from '../../api/queryKeys';
import type { components, paths } from '../../api/schema';

export type GymClass = components['schemas']['GymClass'];
export type ClassListQuery = NonNullable<paths['/classes']['get']['parameters']['query']>;

/** UC37 Danh sách lớp. Hội viên đăng nhập thì mỗi lớp có `myEnrollment`; `mine=true` chỉ lớp tôi đã đăng ký. */
export const useClasses = (params: ClassListQuery) =>
  useQuery({
    queryKey: queryKeys.classes(params),
    queryFn: async () => unwrap(await api.GET('/classes', { params: { query: params } })),
    placeholderData: keepPreviousData,
  });

/** UC37 Đăng ký lớp (không có body). Gửi lặp thì BE trả lại đăng ký hiện tại. */
export const useEnrollClass = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) =>
      unwrap(await api.POST('/classes/{id}/enrollments', { params: { path: { id } } })),
    onSuccess: () => void qc.invalidateQueries({ queryKey: queryKeys.classes() }),
  });
};

/** UC37 Hủy đăng ký lớp của tôi, chỉ trước `cancelDeadline` (BE trả 204). */
export const useCancelClassEnrollment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await api.DELETE('/classes/{id}/enrollments/me', { params: { path: { id } } });
      if (error) throw error;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: queryKeys.classes() }),
  });
};
