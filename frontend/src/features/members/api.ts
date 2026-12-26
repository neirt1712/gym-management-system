import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, unwrap } from '../../api/client';
import { queryKeys } from '../../api/queryKeys';
import type { components, paths } from '../../api/schema';

export type Member = components['schemas']['Member'];
export type MemberDetail = components['schemas']['MemberDetail'];
/** CR-001: quầy đặt mật khẩu ban đầu khi thêm hội viên (bỏ kích hoạt, đặt lại mật khẩu tại quầy); openapi chưa cập nhật. */
export type CreateMemberRequest = components['schemas']['CreateMemberRequest'] & { password: string };
export type MemberListQuery = NonNullable<paths['/members']['get']['parameters']['query']>;

/** UC12 Tìm hội viên (quầy, Admin): theo tên không dấu, SĐT hoặc mã. */
export const useMembers = (params: MemberListQuery) =>
  useQuery({
    queryKey: queryKeys.members(params),
    queryFn: async () => unwrap(await api.GET('/members', { params: { query: params } })),
    placeholderData: keepPreviousData,
  });

/** UC12 Chi tiết hội viên: gói đang hiệu lực và lượt đang trong phòng. */
export const useMember = (id: string) =>
  useQuery({
    queryKey: queryKeys.member(id),
    queryFn: async () => unwrap(await api.GET('/members/{id}', { params: { path: { id } } })),
  });

/** UC13 Thêm hội viên tại quầy, kèm mật khẩu ban đầu. SĐT đã dùng: 409 PHONE_DUPLICATED kèm `details.memberId`. */
export const useCreateMember = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateMemberRequest) => unwrap(await api.POST('/members', { body })),
    onSuccess: (member) => {
      qc.setQueryData(queryKeys.member(member.id), member);
      void qc.invalidateQueries({ queryKey: queryKeys.members() });
    },
  });
};

export type UpdateMemberRequest = components['schemas']['UpdateMemberRequest'];

/** UC13 Quầy sửa thông tin hội viên. Đổi SĐT thì SĐT mới là định danh đăng nhập. SĐT, email trùng: 409. */
export const useUpdateMember = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: string; body: UpdateMemberRequest }) =>
      unwrap(await api.PATCH('/members/{id}', { params: { path: { id } }, body })),
    onSuccess: (member) => {
      qc.setQueryData(queryKeys.member(member.id), member);
      void qc.invalidateQueries({ queryKey: queryKeys.members() });
    },
  });
};
