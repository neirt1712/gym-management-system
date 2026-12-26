/**
 * Danh mục mã lỗi và HTTP status. Nguồn: docs/api/error-codes.md, bỏ các mã theo CR-001 (rút còn 20 UC).
 * Thêm mã mới ở file đó trước (Hồng Anh), rồi chép sang đây; Triển cập nhật openapi.yaml.
 */
export const ERROR_HTTP_STATUS = {
  VALIDATION_ERROR: 400,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  INVALID_CREDENTIALS: 401,
  ACCOUNT_LOCKED: 403,
  ACCOUNT_TEMPORARILY_LOCKED: 429,
  ACTIVATION_REQUIRED: 409,
  PHONE_DUPLICATED: 409,
  EMAIL_DUPLICATED: 409,
  PENDING_ORDER_EXISTS: 409,
  ORDER_NOT_PENDING: 409,
  CASH_AMOUNT_MISMATCH: 422,
  NO_ACTIVE_SUBSCRIPTION: 422,
  SUBSCRIPTION_EXPIRED: 422,
  ALREADY_CHECKED_IN: 409,
  SCHEDULE_CONFLICT: 409,
  NO_SESSIONS_AVAILABLE: 422,
  OUTSIDE_SUBSCRIPTION_PERIOD: 422,
  SESSION_NOT_ENDED: 422,
  CANCELLATION_WINDOW_PASSED: 422,
  RATE_LIMITED: 429,
  INTERNAL_ERROR: 500,
} as const;

export type ErrorCode = keyof typeof ERROR_HTTP_STATUS;

/**
 * Câu mặc định cho `message` (tiếng Việt, cho dev đọc; FE xử lý theo `code`), lấy từ cột "Khi nào"
 * của docs/api/error-codes.md. Nơi ném lỗi muốn câu cụ thể hơn thì truyền `message` riêng.
 */
export const ERROR_MESSAGES: Record<ErrorCode, string> = {
  VALIDATION_ERROR: 'Dữ liệu không hợp lệ',
  UNAUTHENTICATED: 'Chưa đăng nhập hoặc phiên đã hết hạn',
  FORBIDDEN: 'Không có quyền',
  NOT_FOUND: 'Không tìm thấy',
  INVALID_CREDENTIALS: 'Sai số điện thoại hoặc mật khẩu',
  ACCOUNT_LOCKED: 'Tài khoản đã bị khóa',
  ACCOUNT_TEMPORARILY_LOCKED: 'Đăng nhập sai quá 5 lần, tạm khóa',
  ACTIVATION_REQUIRED: 'SĐT thuộc hồ sơ tại quầy chưa kích hoạt',
  PHONE_DUPLICATED: 'SĐT đã được dùng',
  EMAIL_DUPLICATED: 'Email đã được dùng',
  PENDING_ORDER_EXISTS: 'Đã có đơn chờ thanh toán cho gói này',
  ORDER_NOT_PENDING: 'Đơn không còn chờ thanh toán',
  CASH_AMOUNT_MISMATCH: 'Số tiền nhận khác số tiền cần thu',
  NO_ACTIVE_SUBSCRIPTION: 'Không có gói còn hiệu lực',
  SUBSCRIPTION_EXPIRED: 'Gói đã hết hạn',
  ALREADY_CHECKED_IN: 'Hội viên còn lượt chưa check-out',
  SCHEDULE_CONFLICT: 'Trùng lịch',
  NO_SESSIONS_AVAILABLE: 'Hết buổi có thể đặt',
  OUTSIDE_SUBSCRIPTION_PERIOD: 'Giờ đề xuất ngoài thời hạn gói',
  SESSION_NOT_ENDED: 'Buổi tập chưa kết thúc',
  CANCELLATION_WINDOW_PASSED: 'Đã quá hạn hủy đăng ký lớp',
  RATE_LIMITED: 'Gọi quá nhiều lần',
  INTERNAL_ERROR: 'Lỗi hệ thống',
};
