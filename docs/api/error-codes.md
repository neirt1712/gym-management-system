# Danh mục mã lỗi

- **Ai sở hữu:** Hồng Anh (thêm mã mới qua PR; Triển cập nhật openapi.yaml cùng lúc).
- **Ai đọc:** BE (`common/errors/codes.ts`), FE (`frontend/src/lib/errors.ts`), Huy Trường (test case).
- **Nguyên tắc:**
  - FE xử lý theo `code`, không theo `message`.
  - Câu cho người dùng nằm ở cột "Thông điệp FE"; câu luôn nói người dùng làm gì tiếp.
  - Mọi lỗi có `requestId`; FE hiện mã này trong phần chi tiết lỗi để truy vết.

| code | HTTP | Khi nào | Thông điệp FE |
| --- | --- | --- | --- |
| VALIDATION_ERROR | 400 | Sai cú pháp hoặc thiếu field (`details` liệt kê field) | Thông tin chưa hợp lệ. Kiểm tra các ô được đánh dấu. |
| UNAUTHENTICATED | 401 | Chưa đăng nhập hoặc token hết hạn | (FE tự gọi refresh; thất bại thì về trang đăng nhập) |
| FORBIDDEN | 403 | Sai vai trò (không sở hữu tài nguyên thì trả NOT_FOUND, Q21). Lịch PT: hành động không có trong `allowedActions` (`details.allowedActions`) | Bạn không có quyền thực hiện thao tác này. |
| NOT_FOUND | 404 | Không thấy tài nguyên, hoặc tài nguyên không thuộc về người gọi (không lộ là có tồn tại) | Không tìm thấy dữ liệu. Có thể đã bị xóa hoặc bạn không có quyền xem. |
| INVALID_CREDENTIALS | 401 | Sai tài khoản hoặc mật khẩu | Sai tài khoản hoặc mật khẩu. |
| ACCOUNT_LOCKED | 403 | Admin đã khóa tài khoản | Tài khoản đã bị khóa. Liên hệ quầy để được hỗ trợ. |
| ACCOUNT_TEMPORARILY_LOCKED | 429 | Đăng nhập sai 5 lần (`details.retryAfterSeconds`) | Bạn đăng nhập sai nhiều lần. Thử lại sau ít phút. |
| PHONE_DUPLICATED | 409 | SĐT đã dùng (`details.memberId` nếu là hội viên) | Số điện thoại đã được dùng. |
| EMAIL_DUPLICATED | 409 | Email đã dùng | Email đã được dùng. |
| PENDING_ORDER_EXISTS | 409 | Đã có đơn PENDING cùng gói (`details.orderId`) | Bạn đang có đơn chờ thanh toán cho gói này. Mở lại đơn đó để thanh toán. |
| ORDER_NOT_PENDING | 409 | Hủy đơn hoặc xác nhận tiền mặt cho đơn không còn PENDING: đã PAID, CANCELLED, EXPIRED (`details.status`) (Q16) | Đơn này không còn chờ thanh toán. Tải lại để xem trạng thái mới. |
| CASH_AMOUNT_MISMATCH | 422 | Tiền nhận khác số tiền cần thu (`details.expectedAmount`) | Số tiền nhận phải bằng số tiền cần thanh toán. |
| NO_ACTIVE_SUBSCRIPTION | 422 | Check-in khi không có gói có quyền vào phòng | Hội viên chưa có gói còn hiệu lực. Mua hoặc gia hạn gói để check-in. |
| SUBSCRIPTION_EXPIRED | 422 | Gói đã hết hạn | Gói đã hết hạn. Gia hạn để check-in. |
| ALREADY_CHECKED_IN | 409 | Hội viên còn lượt chưa check-out (`details.checkInId`) | Hội viên đang trong phòng tập. Check-out lượt trước trước. |
| SCHEDULE_CONFLICT | 409 | Trùng giờ với lịch PENDING/CONFIRMED của PT hoặc hội viên (khi đặt), hoặc lịch CONFIRMED (khi PT đồng ý) | Khung giờ này bị trùng lịch. Chọn giờ khác. |
| NO_SESSIONS_AVAILABLE | 422 | Hết buổi có thể đặt | Gói đã hết buổi có thể đặt. |
| OUTSIDE_SUBSCRIPTION_PERIOD | 422 | Giờ đặt lịch ngoài thời hạn gói | Giờ đặt lịch nằm ngoài thời hạn gói. |
| SESSION_NOT_ENDED | 422 | Xác nhận buổi khi chưa qua giờ kết thúc | Buổi tập chưa kết thúc nên chưa xác nhận được. |
| CANCELLATION_WINDOW_PASSED | 422 | Hủy lịch PT khi đã tới giờ bắt đầu (`POST /appointments/{id}/cancel`) | Đã tới giờ tập nên không hủy được lịch này. |
| RATE_LIMITED | 429 | Gọi quá nhiều lần (`details.retryAfterSeconds`) | Bạn thao tác quá nhanh. Thử lại sau ít phút. |
| INTERNAL_ERROR | 500 | Lỗi không lường trước | Có lỗi xảy ra. Thử lại sau. |

## Ghi chú 0.3.0 (CR-001, 26/12)

- Bỏ 14 mã theo bản rút gọn 20 UC: `ACTIVATION_REQUIRED`, `TOKEN_EXPIRED`, `INVALID_FILE`, `INVALID_QR`,
  `SUBSCRIPTION_FROZEN`, `SUBSCRIPTION_NOT_ACTIVE`, `SUBSCRIPTION_NOT_FROZEN`, `FREEZE_BLOCKED_BY_APPOINTMENTS`,
  `FREEZE_LIMIT_REACHED`, `STALE_VERSION`, `NO_CLASS_BENEFIT`, `CLASS_FULL`, `CLASS_NOT_OPEN`, `ROLE_CHANGE_NOT_ALLOWED`.
  Bảng trên khớp 22 mã trong `backend/src/common/errors/codes.ts`. CR-001 liệt kê 13 mã; `SUBSCRIPTION_NOT_ACTIVE`
  (chỉ dùng cho bảo lưu) cũng đã bỏ khỏi code nên bỏ luôn.
- `CANCELLATION_WINDOW_PASSED` đổi nghĩa: từ hủy đăng ký lớp sang hủy lịch PT.
- Người sửa: Triển (theo yêu cầu của Sơn); Hồng Anh review PR.

## Ghi chú Q16, Q21 (Hồng Anh, 18/10)

- Thêm 3 mã: `ORDER_NOT_PENDING` (Q16.2), `FREEZE_LIMIT_REACHED` (Q21.1), `CLASS_NOT_OPEN` (Q21.2). Sau khi merge: chép sang `backend/src/common/errors/codes.ts` (Triển) và `frontend/src/lib/errors.ts` (Sơn).
- Ghi `details` openapi đang dùng (Q16.3): `checkInId`, `expectedAmount`, `retryAfterSeconds`.
- Q16.4: thêm `orders.created_at`, `payments.created_at` trong `schema.prisma`; Huy Trường cập nhật `erd-v3.md`.
- Q16.1 (quên mật khẩu khi tài khoản không có email): **chưa thêm mã**, chờ Huy Trường chốt Q17(a). Nếu chọn "luôn trả 202" thì không cần mã mới.
- Q21: tạo lịch PT với gói không phải PT, gói không ACTIVE hoặc PT INACTIVE giữ `VALIDATION_ERROR` kèm field, không thêm mã riêng.
- Q21.3: dòng FORBIDDEN sửa thành "sai vai trò"; không sở hữu thì NOT_FOUND, khớp helper `common/ownership`.
