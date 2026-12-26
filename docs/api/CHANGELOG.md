# Lịch sử thay đổi hợp đồng API (`openapi.yaml`)

- **Ai sửa:** Triển. Mỗi lần đổi `openapi.yaml` thêm một mục ở đầu file và báo Sơn.
- **Ai đọc:** Sơn, Bằng (FE), Hồng Anh (BE), Huy Trường (test).
- Ký hiệu: **Thêm** · **Đổi** (có thể làm hỏng code đang dùng) · **Bỏ**.

## 0.3.0 — 26/12/2026

Rút gọn còn **20 UC, 48 endpoint, 10 bảng** theo CR-001 (`docs/handoff/api-change-requests/CR-001-rut-gon-20uc.md`,
Q29). Code backend đã làm trước (PR #44); bản này đưa hợp đồng về khớp code. Mã UC trong yaml đổi sang mã mới UC01–UC20
(`docs/handoff/rut-gon-20uc.md` mục 1). Đã đối chiếu: 48/48 route trong code có trong yaml và ngược lại.

**Bỏ (29 endpoint)**
- Xác thực, hồ sơ: `POST /auth/forgot-password`, `POST /auth/reset-password`, `POST /me/qr-token/regenerate`,
  `POST /uploads/avatar`.
- Thanh toán: `POST /orders/{id}/payments`, `GET /payments/vnpay/ipn` (bỏ VNPay, chỉ tiền mặt).
- Gói hội viên: `POST /subscriptions/{id}/freeze`, `POST /subscriptions/{id}/unfreeze`.
- Hội viên, PT: `POST /members/{id}/reset-password`, `GET` + `PUT /trainers/{id}/availability`, `GET /trainers/{id}/members`.
- Lịch PT: `POST /appointments/{id}/proposals`.
- Theo dõi tập: `/members/{id}/training-notes`, `/members/{id}/training-plans`, `/training-plans/{id}` (mọi method).
- Tài khoản: `PATCH /users/{id}/role`.
- Lớp học: `/classes`, `/classes/{id}`, `/classes/{id}/enrollments`, `/classes/{id}/enrollments/me` (mọi method).
- Báo cáo, thông báo: `GET /reports/expiring-subscriptions`, `GET /reports/export`, `POST /notifications/broadcast`.

**Thêm**
- `POST /appointments/{id}/cancel` (UC16): hội viên hủy lịch `PENDING`/`CONFIRMED`, PT hủy lịch `CONFIRMED`, chỉ trước giờ
  bắt đầu (`422 CANCELLATION_WINDOW_PASSED`). Body `{ reason? }`. Không cần bên kia đồng ý.
- Schema `RejectAppointmentRequest`, `CancelAppointmentRequest`.

**Đổi (làm hỏng code đang dùng)**
- `POST /orders`: BE tạo luôn 1 payment `PENDING` (tiền mặt) cùng đơn; `expiresAt` là hết ngày tạo đơn.
  Quầy thu bằng `POST /payments/{id}/confirm-cash` với id payment trong `order.payments`.
- `POST /members`: thêm `password` **bắt buộc** (8–72 ký tự, mật khẩu ban đầu); hội viên đăng nhập được ngay.
- `POST /check-ins`: chỉ nhận `{ phone }`; bỏ `qrToken`.
- `POST /appointments`: chỉ MEMBER (bỏ Staff/Admin đặt hộ); trùng với lịch `PENDING` hoặc `CONFIRMED` của PT hoặc hội viên
  là `409 SCHEDULE_CONFLICT`; không kiểm khung rảnh.
- `POST /appointments/{id}/accept`, `/reject`, `/complete`: bỏ `expectedVersion`. Accept không có body; reject chỉ
  `{ reason }` (bắt buộc, không được chỉ khoảng trắng); complete `{ result, note? }`. Chỉ PT của lịch accept/reject.
  Sai trạng thái hoặc sai người: `403 FORBIDDEN` kèm `details.allowedActions`.
- `PATCH /users/{id}/status`: `reason` không bắt buộc.
- Response `Appointment`: bỏ `awaitingRole`, `version`, `openProposal`; `GET /appointments/{id}` không còn `proposals`
  (bỏ schema `AppointmentDetail`, `Proposal`). `AppointmentAction` còn `ACCEPT`, `REJECT`, `CANCEL`, `COMPLETE`.
- Bỏ field: `Package/OrderQuote/OrderTerms/SubscriptionSummary/Subscription.includesClass`, `Subscription.freeze`,
  `SubscriptionStatus.FROZEN`, `Me.avatarUrl`, `Me.member.qrToken`, `SessionUser.avatarUrl`, `Member.avatarUrl`,
  `Member.accountActivated`, `User.avatarUrl`, `MemberRef/TrainerRef/Trainer.avatarUrl`, `Payment.method/merchantRef/gatewayTxnId/checkoutUrl`,
  `PaymentSummary.method`, `Receipt.method`, `CheckIn.method`. Bỏ enum `PaymentMethod`, `CheckInMethod`, `PartyRole`,
  `ProposalKind`, `ProposalStatus`, `ClassStatus`, `EnrollmentStatus`; bỏ tham số `method` của `GET /payments`.
- `ErrorCode` bỏ 14 mã: `ACTIVATION_REQUIRED`, `TOKEN_EXPIRED`, `INVALID_FILE`, `INVALID_QR`, `SUBSCRIPTION_FROZEN`,
  `SUBSCRIPTION_NOT_ACTIVE`, `SUBSCRIPTION_NOT_FROZEN`, `FREEZE_BLOCKED_BY_APPOINTMENTS`, `FREEZE_LIMIT_REACHED`,
  `STALE_VERSION`, `NO_CLASS_BENEFIT`, `CLASS_FULL`, `CLASS_NOT_OPEN`, `ROLE_CHANGE_NOT_ALLOWED` (khớp `common/errors/codes.ts`).
- `Notification.type` còn: `PAYMENT_SUCCESS`, `APPOINTMENT_REQUESTED`, `APPOINTMENT_CONFIRMED`, `APPOINTMENT_REJECTED`,
  `APPOINTMENT_CANCELLED`.

**Đổi hành vi lịch PT (sửa lỗi sau review PR #44, nhánh `trienw11-openapi-030`)**
- Lịch `PENDING` đã tới giờ bắt đầu: PT không còn `ACCEPT` (chỉ `REJECT`), hội viên không còn `CANCEL`. Job mỗi 10 phút
  tự chuyển sang `REJECTED`, ghi chú "Lý do từ chối: PT không phản hồi trước giờ tập", nhả buổi và báo hội viên.
- Từ chối/hủy có lý do: BE **ghi thêm** một dòng `Lý do từ chối: …` / `Lý do hủy: …` vào `note`, không xóa ghi chú cũ.
- Hai hội viên đặt cùng PT cùng giờ cùng lúc: chỉ một lịch được tạo, người kia nhận `409 SCHEDULE_CONFLICT`.

**FE cần làm:** chạy lại `npm run gen:api`; sửa chỗ còn dùng field đã bỏ (typecheck sẽ chỉ ra). Hiện nút lịch PT theo
`allowedActions` như cũ, không cần đổi logic.

## 0.2.3 — 28/11/2026

Backend đủ 76/76 API (nhánh `trienw8-be-con-lai`). Không thêm endpoint, không thêm mã lỗi, không đổi field trả về.

**Đổi**
- `PATCH /users/{id}/role`: `role` nhận thêm `MEMBER` để BE trả `422 ROLE_CHANGE_NOT_ALLOWED` đúng mô tả (trước đây schema
  chặn bằng `400`). FE không cần đổi: màn Admin không gửi MEMBER (Q27l).

**Đổi (mô tả, không đổi hợp đồng)**
- `Notification.type`: liệt kê đủ các loại BE đang tạo (Q27i): thêm `APPOINTMENT_CONFIRMED`, `APPOINTMENT_CANCELLED`,
  `APPOINTMENT_REMINDER`, `APPOINTMENT_CONFIRM_REMINDER`, `CLASS_CANCELLED`, `SUBSCRIPTION_FROZEN`,
  `SUBSCRIPTION_UNFROZEN`, `SUBSCRIPTION_EXPIRING`, `BROADCAST`.

**FE cần làm:** chạy lại `npm run gen:api`; thêm biểu tượng chuông cho các loại thông báo mới (loại lạ dùng biểu tượng
mặc định). Các API lớp học, bảo lưu, theo dõi tập, báo cáo, quên mật khẩu, broadcast đã chạy thật, bỏ mock được.

## 0.2.2 — 07/11/2026

Bỏ mọi ghi chú "Chưa chốt" theo câu trả lời Q16, Q17, Q20 (05/11, `docs/handoff/OPEN_QUESTIONS.md`).
Không đổi field, không đổi endpoint, không thêm mã lỗi.

**Đổi (mô tả, không đổi hợp đồng)**
- `POST /orders/{id}/payments`: bỏ ghi chú "tạm thời trả 400 cho VNPAY", BE đã có VNPay (nhánh tích hợp tuần 4).
- `POST /auth/forgot-password`: tài khoản không có email cũng trả `202`, không có mã riêng (Q16, Q17a).
- `GET /payments/vnpay/ipn`: link cũ báo thành công khi đơn còn PENDING thì vẫn kích hoạt; đơn không còn PENDING
  thì chỉ lưu `gateway_payload`, trả `RspCode 02` (Q17d).
- `POST /check-ins`: gói chưa tới `startsOn` không tính (`NO_ACTIVE_SUBSCRIPTION`); gói PT được vào phòng tập (Q17b).
- `POST /orders/{id}/payments`: hội viên tự chọn `CASH` được (Q17e).
- `GET /orders`: STAFF vẫn xem đơn mọi ngày (Q24a, tạm chốt của Triển, chờ Huy Trường duyệt).
- Bảo lưu: hết số ngày thì tự mở lại; mở sớm thì cộng số ngày thực tế (Q20b).
- Lịch PT: không chặn giờ ngoài khung rảnh ở BE (Q20c); đổi/hủy lịch chỉ trước giờ bắt đầu (Q20e);
  xác nhận buổi thì đề xuất còn OPEN chuyển `SUPERSEDED` (Q20i).
- Theo dõi tập: Admin chỉ xem ghi chú và kế hoạch, không ghi, không sửa (Q20h).
- Lớp: hủy lớp thì đăng ký chuyển `CANCELLED` + thông báo (Q20a); không giảm sức chứa dưới số đã đăng ký,
  không mở lại lớp đã hủy (Q20i).
- Báo cáo: "hội viên mới" tính theo đơn PAID đầu tiên trong khoảng (Q20f). Thông báo chủ động chọn theo vai trò (Q20g).

**FE cần làm:** màn quên mật khẩu luôn ghi "Không nhận được email thì liên hệ quầy" (Q17a).

## 0.2.1 — 20/10/2026

Đóng phần mã lỗi của Q16, Q21 (Hồng Anh trả lời 18/10 trong `error-codes.md`), ghi rõ quy tắc đơn và thanh toán tiền mặt
khi làm BE tuần 3. Không đổi field, không đổi endpoint.

**Thêm**
- 3 mã lỗi: `409 ORDER_NOT_PENDING` (kèm `details.status`) ở `POST /orders/{id}/cancel`, `POST /orders/{id}/payments`,
  `POST /payments/{id}/confirm-cash`; `409 FREEZE_LIMIT_REACHED` ở `POST /subscriptions/{id}/freeze`;
  `409 CLASS_NOT_OPEN` ở `POST /classes/{id}/enrollments`. Mỗi mã có ví dụ cho mock Prism.
- `403` ở hủy đơn và tạo thanh toán (PT gọi).

**Đổi (mô tả, không đổi hợp đồng)**
- Hủy đơn hộ (STAFF/ADMIN) **bắt buộc** `reason`; thiếu thì `400` ở field `reason`.
- `confirm-cash`: payment đã bị thay bằng lần khác là `400` ở field `id`; số biên lai dạng `BL-YYYYMMDD-NNNN`.
- `GET /orders`, `GET /payments`: `from`, `to` lọc theo ngày tạo (giờ Việt Nam). STAFF xem đơn mọi ngày (tạm chốt Q17c).
- `GET /payments/{id}`: STAFF xem giao dịch ngày khác nhận `404`.
- Gia hạn: `renewalOf` không phải của hội viên là `404`, gói đã hủy là `400`.
- **Tạm thời đến 28/10:** BE thật trả `400` cho `method: VNPAY` (VNPay làm tuần 4). Mock Prism không đổi.

**FE cần làm:** thêm 3 mã vào `frontend/src/lib/errors.ts` (câu hiển thị ở `error-codes.md`).

## 0.2.0 — 18/10/2026

Đủ 74 API theo `docs/spec/api-v3.md` (thêm 7 nhóm, 36 API). Không đổi gì của bản 0.1, chỉ thêm.

**Thêm**
- Gói hội viên (4): `GET /subscriptions`, `GET /subscriptions/{id}`, `POST /subscriptions/{id}/freeze`, `/unfreeze`.
- PT (6): `GET /trainers`, `GET`/`PATCH /trainers/{id}`, `GET`/`PUT /trainers/{id}/availability`, `GET /trainers/{id}/members`.
- Lịch PT (7): `POST`/`GET /appointments`, `GET /appointments/{id}`, `POST /appointments/{id}/proposals`, `/accept`, `/reject`, `/complete`.
- Theo dõi tập (5): `GET`/`POST /members/{id}/training-notes`, `GET`/`POST /members/{id}/training-plans`, `PATCH /training-plans/{id}`.
- Lớp học (7): `GET`/`POST /classes`, `GET`/`PATCH /classes/{id}`, `POST`/`GET /classes/{id}/enrollments`, `DELETE /classes/{id}/enrollments/me`.
- Báo cáo (4): `GET /reports/overview`, `/reports/revenue`, `/reports/expiring-subscriptions`, `/reports/export` (file `.xlsx`).
- Thông báo (3): `GET /notifications`, `PATCH /notifications/{id}/read`, `POST /notifications/broadcast`.
- Ví dụ cho mock Prism ở mọi endpoint mới, và ví dụ cho 11 mã lỗi chưa có ví dụ.

**Điểm FE cần biết**
- Lịch PT: mọi hành động gửi `expectedVersion` (lấy từ `version`). Nút hiện theo `allowedActions`; bảng quy tắc ở `GET /appointments/{id}`.
  `accept`, `reject` áp dụng cho đề xuất đang `OPEN` của lịch, không cần id đề xuất. `reject` bắt buộc `reason`.
- Lỗi lịch PT kiểm theo thứ tự: `409 STALE_VERSION` (tải lại lịch) → `403 FORBIDDEN` → lỗi nghiệp vụ.
- `GET /trainers/{id}/availability` trả `slots` (khung rảnh) và `busy` (giờ đã bận, không kèm tên hội viên). `PUT` thay toàn bộ khung trong `from`..`to`.
- `GET /subscriptions/{id}` có `monthlySessions` (biểu đồ số buổi theo tháng) và `freeze`.
- `GET /classes` có `myEnrollment`, `availableSlots`, `cancelDeadline` (BE tính sẵn). Thêm tham số `mine=true` cho màn "Lớp của tôi"
  (ngoài danh sách lọc của api-v3, chỉ là tham số lọc).
- `GET /notifications` có `meta.unreadCount`.
- Tham số lọc thêm ngoài danh sách của api-v3 (chỉ là bộ lọc, không đổi dữ liệu): `GET /trainers` (`q`, `specialty`, `status`),
  `GET /trainers/{id}/members` (`q`), `GET /subscriptions` (`type`), `GET /classes` (`status`), `GET /classes/{id}/enrollments` (`status`),
  `GET /members/{id}/training-notes` (`planId`), `GET /notifications` (`isRead`).
- PT gọi khung giờ hoặc danh sách hội viên của PT khác nhận `404 NOT_FOUND` (quy ước "của mình").

**Đổi (mô tả, không đổi hợp đồng)**
- `GET /payments/vnpay/ipn`: ghi rõ nhánh thất bại (payment FAILED, đơn vẫn PENDING, thông báo PAYMENT_FAILED, RspCode 00).
- `GET /reports/export` trả file nhị phân: tải bằng `fetch` kèm `Authorization`, không dùng thẻ `<a href>`.
- Một số tham số lọc nhận nhiều giá trị: `status=PENDING&status=CONFIRMED` (`/appointments`, `/subscriptions`).

**Chưa chốt:** Q20 (nghiệp vụ, hỏi Huy Trường), Q21 (mã lỗi, hỏi Hồng Anh); Q16, Q17 vẫn mở. Xem `docs/handoff/OPEN_QUESTIONS.md`.

**Kiểm tra:** `npx @redocly/cli lint docs/api/openapi.yaml`: 0 lỗi, 4 cảnh báo có chủ đích như bản 0.1. Mock Prism trả đúng ví dụ.

## 0.1.0 — 08/10/2026

Bản đầu tiên. Gồm 8 nhóm, 37 API theo `docs/spec/api-v3.md`, cộng `/health` và 2 endpoint mới theo câu hỏi đã chốt.

**Thêm**
- Xác thực (7), Hồ sơ (3), Gói (4), Đơn hàng (5), Thanh toán (5), Check-in (3), Hội viên (4), Tài khoản (6), `GET /health`.
- `POST /me/qr-token/regenerate`: hội viên tạo lại mã QR khi bị lộ (Q6). Chờ Huy Trường thêm vào `api-v3.md`.
- `POST /members/{id}/reset-password`: Staff, Admin đặt lại mật khẩu hoặc kích hoạt tại quầy cho khách không có email; khách tự gõ mật khẩu (Q15). Chờ Huy Trường thêm vào `api-v3.md`.
- Schema dùng chung: `ErrorResponse` (đủ 33 mã lỗi), `PageMeta`, các response lỗi 400/401/403/404/429.
- Ví dụ cho mock Prism. `POST /auth/login` có 4 ví dụ theo vai trò (Q8), chọn bằng header `Prefer: example=staff`.

**Điểm FE cần biết**
- Đăng nhập gửi `{ phone, password }` (Q12), không còn `identifier`. Response `{ accessToken, expiresIn, user }`, cookie `refresh_token`.
- `email` ở mọi nơi có thể là `null` (Q15).
- `POST /auth/change-password` sai mật khẩu hiện tại trả `400 VALIDATION_ERROR` (field `currentPassword`), không trả 401.
- Đăng ký thành công thì đăng nhập luôn (trả phiên như login).
- Báo giá và đơn trả sẵn `endsOn`; FE không tự tính ngày (Q9).
- Tạo payment VNPay trả `checkoutUrl`. Sau khi VNPay trả về, FE đọc `GET /orders/{id}` để biết đã `PAID` chưa.
- Check-in trả `expiringSoon` để hiện cảnh báo gói sắp hết hạn.

**Chưa chốt** (đánh dấu "Chưa chốt" trong yaml): Q16 (mã lỗi và cột còn thiếu, hỏi Hồng Anh), Q17 (nghiệp vụ, hỏi Huy Trường). Xem `docs/handoff/OPEN_QUESTIONS.md`.

**Kiểm tra:** `npx @redocly/cli lint docs/api/openapi.yaml`: 0 lỗi, 4 cảnh báo có chủ đích (thiếu `license`; server `localhost`; IPN và `/health` không có response 4xx).
