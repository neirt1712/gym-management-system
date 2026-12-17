import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, unwrap } from '../../api/client';
import { queryKeys } from '../../api/queryKeys';
import type { components, paths } from '../../api/schema';

export type TrainerMember = components['schemas']['TrainerMember'];
export type TrainingPlan = components['schemas']['TrainingPlan'];
export type TrainingNote = components['schemas']['TrainingNote'];
export type Exercise = components['schemas']['Exercise'];
export type CreateTrainingPlanRequest = components['schemas']['CreateTrainingPlanRequest'];
export type UpdateTrainingPlanRequest = components['schemas']['UpdateTrainingPlanRequest'];
export type CreateTrainingNoteRequest = components['schemas']['CreateTrainingNoteRequest'];
export type TrainerMemberQuery = NonNullable<paths['/trainers/{id}/members']['get']['parameters']['query']>;
export type TrainingNoteQuery = NonNullable<
  paths['/members/{id}/training-notes']['get']['parameters']['query']
>;

/** UC28 Hội viên PT đang phụ trách, kèm gói PT và buổi sắp tới. `trainerId` lấy từ `GET /me` (`trainer.id`). */
export const useTrainerMembers = (trainerId: string | undefined, params: TrainerMemberQuery) =>
  useQuery({
    queryKey: queryKeys.trainerMembers(trainerId ?? '', params),
    queryFn: async () =>
      unwrap(
        await api.GET('/trainers/{id}/members', { params: { path: { id: trainerId! }, query: params } }),
      ),
    enabled: !!trainerId,
    placeholderData: keepPreviousData,
  });

/** UC30 Kế hoạch tập của hội viên (`members.id`). Lấy tối đa 50 kế hoạch, mới cập nhật trước. */
export const useTrainingPlans = (memberId: string | undefined) =>
  useQuery({
    queryKey: queryKeys.trainingPlans(memberId ?? ''),
    queryFn: async () =>
      unwrap(
        await api.GET('/members/{id}/training-plans', {
          params: { path: { id: memberId! }, query: { page: 1, pageSize: 50 } },
        }),
      ),
    enabled: !!memberId,
  });

/** UC29 Ghi chú tình trạng, tiến độ; mới nhất trước. */
export const useTrainingNotes = (memberId: string | undefined, params: TrainingNoteQuery) =>
  useQuery({
    queryKey: queryKeys.trainingNotes(memberId ?? '', params),
    queryFn: async () =>
      unwrap(
        await api.GET('/members/{id}/training-notes', {
          params: { path: { id: memberId! }, query: params },
        }),
      ),
    enabled: !!memberId,
    placeholderData: keepPreviousData,
  });

const useInvalidateTraining = (memberId: string) => {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: queryKeys.trainingPlans(memberId) });
    void qc.invalidateQueries({ queryKey: queryKeys.trainingNotes(memberId) });
  };
};

/** UC30 PT lập kế hoạch (Admin chỉ xem, Q20h). */
export const useCreateTrainingPlan = (memberId: string) => {
  const invalidate = useInvalidateTraining(memberId);
  return useMutation({
    mutationFn: async (body: CreateTrainingPlanRequest) =>
      unwrap(await api.POST('/members/{id}/training-plans', { params: { path: { id: memberId } }, body })),
    onSuccess: invalidate,
  });
};

/** UC30 PT sửa kế hoạch; gửi `exercises` là thay cả danh sách. */
export const useUpdateTrainingPlan = (memberId: string) => {
  const invalidate = useInvalidateTraining(memberId);
  return useMutation({
    mutationFn: async ({ id, body }: { id: string; body: UpdateTrainingPlanRequest }) =>
      unwrap(await api.PATCH('/training-plans/{id}', { params: { path: { id } }, body })),
    onSuccess: invalidate,
  });
};

/** UC29 PT ghi chú; có `planId` và `progressPercent` thì BE cập nhật tiến độ kế hoạch luôn. */
export const useCreateTrainingNote = (memberId: string) => {
  const invalidate = useInvalidateTraining(memberId);
  return useMutation({
    mutationFn: async (body: CreateTrainingNoteRequest) =>
      unwrap(await api.POST('/members/{id}/training-notes', { params: { path: { id: memberId } }, body })),
    onSuccess: invalidate,
  });
};
