import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, unwrap } from '../../api/client';
import { queryKeys } from '../../api/queryKeys';
import type { components, paths } from '../../api/schema';

type SchemaAppointment = components['schemas']['Appointment'];

/**
 * Lịch PT theo CR-001 (rút gọn 20 UC, docs/handoff/api-change-requests/CR-001-rut-gon-20uc.md):
 * bỏ `version`, `awaitingRole`, đề xuất; hành động chỉ còn ACCEPT, REJECT, CANCEL, COMPLETE.
 * openapi.yaml chưa cập nhật (Triển sửa lên 0.3.0), nên kiểu ở đây khai tay; có bản mới thì đổi về `components`.
 */
export type AppointmentAction = 'ACCEPT' | 'REJECT' | 'CANCEL' | 'COMPLETE';
export type Appointment = Pick<
  SchemaAppointment,
  'id' | 'member' | 'status' | 'startsAt' | 'endsAt' | 'note' | 'completedBy' | 'completedAt'
> & {
  trainer: { id: string; fullName: string };
  subscription: { id: string; packageName: string };
  allowedActions: AppointmentAction[];
};
export type AppointmentPage = { data: Appointment[]; meta: components['schemas']['PageMeta'] };
export type CreateAppointmentRequest = components['schemas']['CreateAppointmentRequest'];
export type AppointmentListQuery = NonNullable<paths['/appointments']['get']['parameters']['query']>;

/** Gọi endpoint lịch PT mà openapi hiện tại chưa có hoặc có body khác (CR-001). */
type LooseResult = { data?: unknown; error?: unknown; response: Response };
const postAction = api.POST as unknown as (
  path: string,
  init: { params: { path: { id: string } }; body: object },
) => Promise<LooseResult>;
const act = async (id: string, action: AppointmentAction, body: object = {}) =>
  unwrap(
    await postAction(`/appointments/{id}/${action.toLowerCase()}`, { params: { path: { id } }, body }),
  ) as Appointment;

/** UC17 Lịch tập của tôi (hội viên, PT) hoặc lọc theo hội viên, PT (Staff, Admin). */
export const useAppointments = (params: AppointmentListQuery) =>
  useQuery({
    queryKey: queryKeys.appointments(params),
    queryFn: async () =>
      unwrap(await api.GET('/appointments', { params: { query: params } })) as unknown as AppointmentPage,
    placeholderData: keepPreviousData,
  });

/** UC17 Chi tiết lịch; `allowedActions` tính cho người gọi. */
export const useAppointment = (id: string) =>
  useQuery({
    queryKey: queryKeys.appointment(id),
    queryFn: async () =>
      unwrap(await api.GET('/appointments/{id}', { params: { path: { id } } })) as unknown as Appointment,
    enabled: !!id,
  });

/**
 * Sau mỗi hành động: chi tiết lấy luôn từ kết quả BE trả về (đã có allowedActions mới),
 * chỉ làm mới các danh sách lịch và số buổi trong gói.
 */
const useRefreshAfterAction = () => {
  const qc = useQueryClient();
  return (appointment?: Appointment) => {
    if (appointment) qc.setQueryData(queryKeys.appointment(appointment.id), appointment);
    void qc.invalidateQueries({
      queryKey: queryKeys.appointments(),
      predicate: (q) => q.queryKey[1] === 'list',
    });
    void qc.invalidateQueries({ queryKey: queryKeys.subscriptions() });
  };
};

/** UC15 Hội viên đặt lịch với PT; lịch ở trạng thái chờ PT đồng ý. */
export const useCreateAppointment = () => {
  const refresh = useRefreshAfterAction();
  return useMutation({
    mutationFn: async (body: CreateAppointmentRequest) =>
      unwrap(await api.POST('/appointments', { body })) as unknown as Appointment,
    onSuccess: refresh,
  });
};

/** UC16 PT đồng ý lịch đang chờ. */
export const useAcceptAppointment = () => {
  const refresh = useRefreshAfterAction();
  return useMutation({ mutationFn: (id: string) => act(id, 'ACCEPT'), onSuccess: refresh });
};

/** UC16 PT từ chối lịch đang chờ, bắt buộc lý do. */
export const useRejectAppointment = () => {
  const refresh = useRefreshAfterAction();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => act(id, 'REJECT', { reason }),
    onSuccess: refresh,
  });
};

/** UC16 Hủy trước giờ bắt đầu: hội viên (lịch chờ hoặc đã chốt), PT (lịch đã chốt). */
export const useCancelAppointment = () => {
  const refresh = useRefreshAfterAction();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string | null }) =>
      act(id, 'CANCEL', reason ? { reason } : {}),
    onSuccess: refresh,
  });
};

/** UC18 PT hoặc Admin xác nhận buổi đã qua giờ kết thúc: COMPLETED hoặc NO_SHOW, cả hai đều trừ 1 buổi. */
export const useCompleteAppointment = () => {
  const refresh = useRefreshAfterAction();
  return useMutation({
    mutationFn: ({
      id,
      result,
      note,
    }: {
      id: string;
      result: 'COMPLETED' | 'NO_SHOW';
      note: string | null;
    }) => act(id, 'COMPLETE', { result, ...(note ? { note } : {}) }),
    onSuccess: refresh,
  });
};
