import { useMutation } from '@tanstack/react-query';
import { api } from '../../api/client';
import type { components } from '../../api/schema';

export type ForgotPasswordRequest = components['schemas']['ForgotPasswordRequest'];
export type ResetPasswordRequest = components['schemas']['ResetPasswordRequest'];

/**
 * UC04 Quên mật khẩu, cũng dùng để kích hoạt tài khoản tạo tại quầy. BE luôn trả `202` (không lộ SĐT đã đăng ký);
 * gọi quá nhiều lần thì `429 RATE_LIMITED`. Gọi API thật ở cả chế độ `fake` vì không thuộc `AuthApi`.
 * `parseAs: 'text'`: `202` không có thân, đọc JSON sẽ lỗi (openapi-fetch chỉ bỏ qua thân với `204`).
 */
export const useForgotPassword = () =>
  useMutation({
    mutationFn: async (body: ForgotPasswordRequest) => {
      const { error } = await api.POST('/auth/forgot-password', { body, parseAs: 'text' });
      if (error) throw error;
    },
  });

/** UC04 Đặt mật khẩu mới bằng token trong link email (`204`). Token sai, hết hạn, đã dùng: `400 TOKEN_EXPIRED`. */
export const useResetPassword = () =>
  useMutation({
    mutationFn: async (body: ResetPasswordRequest) => {
      const { error } = await api.POST('/auth/reset-password', { body, parseAs: 'text' });
      if (error) throw error;
    },
  });
