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
  },

  orders: {
    /** decisions.md #9: đơn tiền mặt hết hạn cuối ngày (giờ VN) */
    cashExpiresAtEndOfDay: true,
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
    autoCheckoutCron: '59 23 * * *',
    expirePendingOrdersCron: '*/5 * * * *',
    /** Gói qua ngày kết thúc chuyển EXPIRED. Quyết định 17 chưa có mốc; Triển chọn 00:10 ngày 28/11 */
    expireSubscriptionsCron: '10 0 * * *',
  },
} as const;
