import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, unwrap } from '../../api/client';
import { queryKeys } from '../../api/queryKeys';
import type { components, paths } from '../../api/schema';

/** CR-001 bỏ ảnh đại diện; openapi chưa cập nhật. */
export type Trainer = Omit<components['schemas']['Trainer'], 'avatarUrl'>;
export type TrainerListQuery = NonNullable<paths['/trainers']['get']['parameters']['query']>;

/** UC14 Danh sách PT (công khai). */
export const useTrainers = (params: TrainerListQuery) =>
  useQuery({
    queryKey: queryKeys.trainers(params),
    queryFn: async () => unwrap(await api.GET('/trainers', { params: { query: params } })),
    placeholderData: keepPreviousData,
  });

/** UC14 Hồ sơ PT (công khai, không có SĐT, email). */
export const useTrainer = (id: string) =>
  useQuery({
    queryKey: queryKeys.trainer(id),
    queryFn: async () => unwrap(await api.GET('/trainers/{id}', { params: { path: { id } } })),
    enabled: !!id,
  });

export type UpdateTrainerRequest = components['schemas']['UpdateTrainerRequest'];

/** UC19 Admin sửa hồ sơ, chuyên môn PT hoặc cho ngừng nhận lịch (`status: INACTIVE`). */
export const useUpdateTrainer = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: string; body: UpdateTrainerRequest }) =>
      unwrap(await api.PATCH('/trainers/{id}', { params: { path: { id } }, body })),
    onSuccess: (trainer) => {
      qc.setQueryData(queryKeys.trainer(trainer.id), trainer);
      void qc.invalidateQueries({ queryKey: queryKeys.trainers() });
      void qc.invalidateQueries({ queryKey: queryKeys.users() });
    },
  });
};
