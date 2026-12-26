# CR-001: Rút gọn API theo 20 use case

- **Người tạo / ngày:** Sơn (cùng Claude), 26/12/2026
- **Endpoint:** nhiều, xem bảng dưới
- **UC liên quan:** toàn bộ, theo `docs/handoff/rut-gon-20uc.md`
- **Mức:** Đổi bản chuẩn (bỏ endpoint, đổi use case)
- **Trạng thái:** Đã duyệt, đã cập nhật `openapi.yaml` 0.3.0 (26/12, nhánh `trienw11-openapi-030`) · **Người duyệt:** Triển

## Hiện tại

`docs/api/openapi.yaml` 0.2.3: 60 path, phục vụ 44 UC.

## Đề xuất (openapi 0.3.0)

### Bỏ endpoint

| Endpoint | UC cũ bị bỏ |
| --- | --- |
| `POST /auth/forgot-password`, `POST /auth/reset-password` | UC04 |
| `POST /me/qr-token/regenerate` | UC15 |
| `POST /uploads/avatar` | ảnh đại diện trong UC05 |
| `POST /orders/{id}/payments` | VNPay UC12 (đơn tiền mặt tạo payment PENDING ngay khi tạo đơn, xem dưới) |
| `GET /payments/vnpay/ipn` | UC12 |
| `POST /subscriptions/{id}/freeze`, `POST /subscriptions/{id}/unfreeze` | UC11 |
| `POST /members/{id}/reset-password` | Q15 (thay bằng mật khẩu ban đầu khi tạo) |
| `GET, PUT /trainers/{id}/availability` | UC22 |
| `GET /trainers/{id}/members` | UC28 |
| `POST /appointments/{id}/proposals` | UC24 (đề xuất lại), UC25 |
| `GET, POST /members/{id}/training-notes`, `GET, POST /members/{id}/training-plans`, `PATCH /training-plans/{id}` | UC29, UC30 |
| `PATCH /users/{id}/role` | UC35 |
| `GET, POST /classes`, `GET, PATCH /classes/{id}`, `GET, POST /classes/{id}/enrollments`, `DELETE /classes/{id}/enrollments/me` | UC36–UC38 |
| `GET /reports/expiring-subscriptions`, `GET /reports/export` | UC41 (số gói sắp hết hạn vẫn nằm trong `/reports/overview`) |
| `POST /notifications/broadcast` | UC43 |

### Đổi endpoint

| Endpoint | Đổi |
| --- | --- |
| `POST /orders` | Đơn luôn trả tiền mặt: tạo kèm một `payment` PENDING. Bỏ field chọn phương thức. |
| `POST /payments/{id}/confirm-cash` | Giữ nguyên. |
| `POST /members` | Thêm `password` (bắt buộc, cùng luật mật khẩu như đăng ký). Bỏ trạng thái "chưa kích hoạt". |
| `POST /appointments` | Bỏ kiểm khung giờ rảnh của PT. Chỉ hội viên tạo. Lịch mới ở `PENDING`, chờ PT. Trùng lịch PENDING/CONFIRMED của PT hoặc của hội viên: `409 SCHEDULE_CONFLICT`. |
| `POST /appointments/{id}/accept`, `/reject` | Chỉ PT phụ trách gọi, chỉ khi `PENDING`. Bỏ `expectedVersion`. `reject` cần `reason`. |
| **Thêm** `POST /appointments/{id}/cancel` | Hội viên hủy khi `PENDING` hoặc `CONFIRMED`; PT hủy khi `CONFIRMED`; chỉ trước giờ bắt đầu. Body `{ reason? }`. Quá giờ: `CANCELLATION_WINDOW_PASSED`. Sai trạng thái: Triển chọn mã có sẵn trong `error-codes.md`, không thêm mã mới. |
| `GET /appointments`, `GET /appointments/{id}` | Bỏ `proposals`, `awaitingRole`, `version`. `allowedActions` chỉ còn `ACCEPT`, `REJECT`, `CANCEL`, `COMPLETE`. |
| `PATCH /users/{id}/status` | `reason` không bắt buộc. |

### Bỏ field trong schema

- `Package.includesClass`, `Order.includesClass`, `Subscription.includesClass`.
- `Subscription.freeze*`, giá trị `FROZEN` của `SubscriptionStatus`.
- `Me.qrToken`, `Me.avatarUrl`, `Member.qrToken`.
- `Payment.method`, `Payment.merchantRef`, `Payment.gatewayTxnId`; enum `PaymentMethod`.
- `CheckIn.method`; `POST /check-ins` chỉ nhận `phone`.
- `Appointment.awaitingRole`, `Appointment.version`, `Appointment.proposals`; schema `AppointmentProposal`.

### Bỏ mã lỗi

`STALE_VERSION`, `NO_CLASS_BENEFIT`, `CLASS_FULL`, `CLASS_NOT_OPEN`, `FREEZE_LIMIT_REACHED`, `FREEZE_BLOCKED_BY_APPOINTMENTS`, `SUBSCRIPTION_FROZEN`, `SUBSCRIPTION_NOT_FROZEN`, `TOKEN_EXPIRED`, `ACTIVATION_REQUIRED`, `INVALID_QR`, `INVALID_FILE`, `ROLE_CHANGE_NOT_ALLOWED`. Hồng Anh đối chiếu lại với `error-codes.md` và code.

## Lý do

Nhóm giao Sơn rút hệ thống còn 20 UC cho vừa sức trình bày (Q29). Chi tiết UC, bảng, luồng lịch PT: `docs/handoff/rut-gon-20uc.md`.

## Ảnh hưởng

- **FE:** xóa màn lớp học, kế hoạch tập, khung giờ rảnh, hội viên phụ trách, gửi thông báo, quên mật khẩu, quét QR, bảo lưu, VNPay; làm lại chi tiết lịch PT (bỏ dòng thời gian đề xuất); `gen:api`.
- **BE:** xóa module `classes`, `training`; bỏ phần availability, proposals, freeze, VNPay, password reset, audit; migration xóa 8 bảng và các cột; seed mới; sửa e2e.
- **Test:** Postman bỏ các request của endpoint bị bỏ; test case của Huy Trường viết lại theo 20 UC.
- **Dữ liệu:** migration phá dữ liệu của bảng và cột bị xóa; DB demo nạp lại bằng seed.

## Kết luận

**Duyệt** (Triển, 26/12/2026). Đã cập nhật `openapi.yaml` lên 0.3.0, `CHANGELOG.md` và `error-codes.md` trên nhánh
`trienw11-openapi-030`. Đối chiếu bằng script: 48/48 route trong code có trong yaml và ngược lại; Redocly lint hợp lệ.

Khác với đề xuất ở trên:

- Bỏ **14** mã lỗi, không phải 13: thêm `SUBSCRIPTION_NOT_ACTIVE` (chỉ dùng cho bảo lưu, code đã bỏ).
- Bỏ thêm field cùng lý do: `SessionUser/Member/User/MemberRef/TrainerRef/Trainer.avatarUrl`,
  `Member.accountActivated`, `Payment.checkoutUrl`, `Receipt.method`, `PaymentSummary.method`.
- `POST /appointments` chỉ còn MEMBER (code đã vậy); trước đây Staff/Admin đặt hộ được.
- Sau review PR #44, lịch PT sửa thêm 3 lỗi (commit `955fb95`): PT không đồng ý được lịch `PENDING` đã tới giờ, job
  10 phút tự từ chối lịch đó; khóa dòng PT khi đặt để không trùng; lý do từ chối/hủy ghi thêm vào `note`. Ghi trong
  CHANGELOG 0.3.0.

Vẫn lệch tài liệu nguồn: `docs/spec/*-v3.md` còn 44 UC, 18 bảng cho tới khi Huy Trường viết spec v4 (Q29).
