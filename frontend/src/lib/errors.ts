/**
 * Thông điệp tiếng Việt theo error.code. Nguồn: docs/api/error-codes.md (cột "Thông điệp FE"),
 * đã bỏ các mã của tính năng bị lược theo CR-001 (docs/handoff/api-change-requests/CR-001-rut-gon-20uc.md).
 * Thêm mã mới ở file đó trước, rồi chép sang đây. Không viết chuỗi lỗi rời trong component.
 */
export const ERROR_MESSAGES: Record<string, string> = {
  VALIDATION_ERROR: 'Thông tin chưa hợp lệ. Kiểm tra các ô được đánh dấu.',
  FORBIDDEN: 'Bạn không có quyền thực hiện thao tác này.',
  NOT_FOUND: 'Không tìm thấy dữ liệu. Có thể đã bị xóa hoặc bạn không có quyền xem.',
  INVALID_CREDENTIALS: 'Sai tài khoản hoặc mật khẩu.',
  ACCOUNT_LOCKED: 'Tài khoản đã bị khóa. Liên hệ quầy để được hỗ trợ.',
  ACCOUNT_TEMPORARILY_LOCKED: 'Bạn đăng nhập sai nhiều lần. Thử lại sau ít phút.',
  PHONE_DUPLICATED: 'Số điện thoại đã được dùng.',
  EMAIL_DUPLICATED: 'Email đã được dùng.',
  PENDING_ORDER_EXISTS: 'Bạn đang có đơn chờ thanh toán cho gói này. Mở lại đơn đó để thanh toán.',
  ORDER_NOT_PENDING: 'Đơn này không còn chờ thanh toán. Tải lại để xem trạng thái mới.',
  CASH_AMOUNT_MISMATCH: 'Số tiền nhận phải bằng số tiền cần thanh toán.',
  NO_ACTIVE_SUBSCRIPTION: 'Hội viên chưa có gói còn hiệu lực. Mua hoặc gia hạn gói để check-in.',
  SUBSCRIPTION_EXPIRED: 'Gói đã hết hạn. Gia hạn để check-in.',
  ALREADY_CHECKED_IN: 'Hội viên đang trong phòng tập. Check-out lượt trước trước.',
  SCHEDULE_CONFLICT: 'Khung giờ này bị trùng lịch. Chọn giờ khác.',
  NO_SESSIONS_AVAILABLE: 'Gói đã hết buổi có thể đặt.',
  OUTSIDE_SUBSCRIPTION_PERIOD: 'Giờ chọn nằm ngoài thời hạn gói. Chọn ngày khác.',
  SESSION_NOT_ENDED: 'Buổi tập chưa kết thúc nên chưa xác nhận được.',
  CANCELLATION_WINDOW_PASSED: 'Buổi tập đã bắt đầu nên không hủy được nữa.',
  RATE_LIMITED: 'Bạn thao tác quá nhanh. Thử lại sau ít phút.',
  INTERNAL_ERROR: 'Có lỗi xảy ra. Thử lại sau.',
};

const FALLBACK = 'Có lỗi xảy ra. Thử lại sau.';

type FieldDetail = { field?: string; messages?: string[] };

type ApiError = { error?: { code?: string; message?: string; details?: unknown; requestId?: string } };

export const getErrorCode = (err: unknown): string | undefined => (err as ApiError)?.error?.code;

/** Hiện trong phần "Chi tiết lỗi" (chữ nhỏ) để người dùng gửi cho nhóm khi báo lỗi. */
export const getRequestId = (err: unknown): string | undefined => (err as ApiError)?.error?.requestId;

export const getErrorMessage = (err: unknown): string => {
  const code = getErrorCode(err);
  return (code && ERROR_MESSAGES[code]) || FALLBACK;
};

/** `error.details` của lỗi (ví dụ `{ retryAfterSeconds }`, `{ status }`). Không có thì trả undefined. */
export const getErrorDetails = <T = Record<string, unknown>>(err: unknown): T | undefined => {
  const details = (err as ApiError)?.error?.details;
  return details && typeof details === 'object' && !Array.isArray(details) ? (details as T) : undefined;
};

/**
 * `VALIDATION_ERROR` kèm `details: [{ field, messages }]` → dạng `form.setFields` của Ant Design.
 * Chỉ lấy các ô có trong form (`fields`); ô lạ thì bỏ, thông điệp chung vẫn hiện ở Alert đầu form.
 */
export const getFieldErrors = <F extends string>(
  err: unknown,
  fields: readonly F[],
): { name: F; errors: string[] }[] => {
  if (getErrorCode(err) !== 'VALIDATION_ERROR') return [];
  const details = (err as ApiError)?.error?.details;
  if (!Array.isArray(details)) return [];
  const isField = (f: string | undefined): f is F => !!f && (fields as readonly string[]).includes(f);
  return (details as FieldDetail[]).flatMap((d) =>
    isField(d.field) && Array.isArray(d.messages) ? [{ name: d.field, errors: d.messages }] : [],
  );
};
