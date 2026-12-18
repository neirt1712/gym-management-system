/**
 * Tham số nghiệp vụ dùng chung. Chủ file: Hồng Anh.
 * Mỗi con số ghi nguồn. Con số chưa có tài liệu chốt thì để TODO, KHÔNG tự đặt.
 * Module đọc qua `import { BUSINESS } from '../config/business.config'`.
 */
export const BUSINESS = {
  timezone: 'Asia/Ho_Chi_Minh',

  auth: {
    /** ADR 0001 / .claude/rules/backend.md */
    accessTokenMinutes: 15,
    bcryptCost: 10,
    /** be-plan tuần 2: khóa tạm sau 5 lần sai */
    maxFailedLogins: 5,
    /** OPEN_QUESTIONS Q22: khóa tạm 15 phút */
    tempLockMinutes: 15,
    /** decisions.md #1: link đặt lại mật khẩu hạn 30 phút */
    passwordResetTokenMinutes: 30,
  },

  orders: {
    /** decisions.md #9: đơn VNPay hết hạn sau 30 phút */
    vnpayPendingMinutes: 30,
    /** decisions.md #9: đơn tiền mặt hết hạn cuối ngày (giờ VN) */
    cashExpiresAtEndOfDay: true,
  },

  freeze: {
    /** decisions.md #10: tối đa 1 lần mỗi gói, 30 ngày */
    maxTimesPerSubscription: 1,
    maxDays: 30,
  },

  classes: {
    /** decisions.md #11: hạn hủy đăng ký lớp mặc định 120 phút */
    defaultCancelBeforeMinutes: 120,
  },

  security: {
    /** be-plan tuần 8: giới hạn request chung theo IP. Con số Triển chọn 28/11; đổi bằng biến RATE_LIMIT_PER_MINUTE */
    rateLimitPerMinute: 300,
  },

  pagination: {
    /** .claude/rules/backend.md */
    defaultPageSize: 20,
    maxPageSize: 100,
  },

  /** decisions.md #17: mốc job nền (giờ VN) */
  jobs: {
    expiringSubscriptionNoticeDays: 7,
    expiringSubscriptionNoticeCron: '0 8 * * *',
    appointmentReminderHoursBefore: 2,
    autoCheckoutCron: '59 23 * * *',
    trainerConfirmReminderHours: 24,
    expirePendingOrdersCron: '*/5 * * * *',
    /** Q20b (tự mở lại gói hết kỳ bảo lưu). Quyết định 17 chưa có mốc; Triển chọn 00:05 ngày 23/11 */
    autoUnfreezeCron: '5 0 * * *',
    /** Gói qua ngày kết thúc chuyển EXPIRED. Quyết định 17 chưa có mốc; Triển chọn 00:10 ngày 28/11 */
    expireSubscriptionsCron: '10 0 * * *',
    /** Quét lịch CONFIRMED để nhắc trước 2 giờ. Tần suất Triển chọn 28/11 (mỗi 10 phút) */
    appointmentReminderCron: '*/10 * * * *',
    /** Quét buổi chưa xác nhận quá 24 giờ. Tần suất Triển chọn 28/11 (mỗi giờ, phút 15) */
    trainerConfirmReminderCron: '15 * * * *',
  },
} as const;
