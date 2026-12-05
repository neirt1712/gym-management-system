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

export type ClassEnrollment = components['schemas']['ClassEnrollment'];
export type CreateClassRequest = components['schemas']['CreateClassRequest'];
export type UpdateClassRequest = components['schemas']['UpdateClassRequest'];
export type ClassEnrollmentListQuery = NonNullable<
  paths['/classes/{id}/enrollments']['get']['parameters']['query']
>;

/** UC36 Admin tạo một buổi lớp. PT trùng lịch: `409 SCHEDULE_CONFLICT`. */
export const useCreateClass = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateClassRequest) => unwrap(await api.POST('/classes', { body })),
    onSuccess: () => void qc.invalidateQueries({ queryKey: queryKeys.classes() }),
  });
};

/** UC36 Admin sửa lớp, đổi PT, sức chứa hoặc hủy lớp (`status: CANCELLED`). Chỉ gửi field muốn đổi. */
export const useUpdateClass = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: string; body: UpdateClassRequest }) =>
      unwrap(await api.PATCH('/classes/{id}', { params: { path: { id } }, body })),
    onSuccess: () => void qc.invalidateQueries({ queryKey: queryKeys.classes() }),
  });
};

/** UC38 Danh sách đăng ký của một lớp (Admin, Staff, PT dạy lớp). Không gửi `status` thì gồm cả đăng ký đã hủy. */
export const useClassEnrollments = (id: string | undefined, params: ClassEnrollmentListQuery) =>
  useQuery({
    queryKey: queryKeys.classEnrollments(id ?? '', params),
    queryFn: async () =>
      unwrap(
        await api.GET('/classes/{id}/enrollments', { params: { path: { id: id ?? '' }, query: params } }),
      ),
    enabled: !!id,
    placeholderData: keepPreviousData,
  });
