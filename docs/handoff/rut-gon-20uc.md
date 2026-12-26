# Rút gọn hệ thống còn 20 use case

- **Người viết:** Sơn (FE Lead), cùng Claude, 26/12/2026.
- **Trạng thái (26/12):** **đã làm xong code** backend, frontend, cơ sở dữ liệu và tài liệu chạy trên nhánh `tsonw11-rut-gon-20uc` (Sơn chỉ huy giai đoạn này, quyết định làm luôn không chờ duyệt). Còn lại phần tài liệu Claude không được sửa: `openapi.yaml` 0.3.0, `error-codes.md`, spec v4 (mục 5, bước 2–3).
- **Vì sao:** 44 UC và 18 bảng quá sức một nhóm sinh viên năm 3 để giải thích khi bảo vệ. Giữ một câu chuyện liền mạch: đăng ký → mua gói → trả tiền → check-in → tập với PT → báo cáo.
- **Nguyên tắc:** bỏ hẳn (xóa code, xóa bảng), không chỉ ẩn. Tên field API giữ như cũ ở phần còn lại để FE ít phải sửa.

## 1. Danh sách 20 UC mới

Mã mới đánh lại từ UC01. Cột "UC cũ" là mã trong `docs/spec/use-cases-v3.md`.

| UC mới | Tên | Tác nhân | UC cũ | Thay đổi so với v3 |
| --- | --- | --- | --- | --- |
| **A. Tài khoản** | | | | |
| UC01 | Đăng ký tài khoản | Khách | UC01 | Bỏ email kích hoạt |
| UC02 | Đăng nhập, giữ phiên, đăng xuất | Tất cả | UC02, UC03 | Gộp |
| UC03 | Xem, sửa hồ sơ, đổi mật khẩu | Tất cả | UC05, UC06 | Gộp; bỏ tải ảnh đại diện |
| **B. Gói và mua gói** | | | | |
| UC04 | Xem, tìm, lọc gói tập | Khách, Hội viên | UC07 | Bỏ so sánh gói |
| UC05 | Quản lý gói tập | Admin | UC08 | Bỏ quyền lớp học |
| UC06 | Mua gói, gia hạn (tự mua hoặc quầy mua hộ) | Hội viên, Staff | UC09 | |
| UC07 | Xem gói của tôi, số buổi PT còn lại | Hội viên, Staff | UC10 | |
| UC08 | Thanh toán tiền mặt, xác nhận tại quầy | Staff, Admin | UC13 | Chỉ tiền mặt, bỏ VNPay |
| UC09 | Xem lịch sử đơn, biên lai | Hội viên, Staff, Admin | UC14 | |
| **C. Quầy và check-in** | | | | |
| UC10 | Check-in bằng số điện thoại, cảnh báo gói sắp hết hạn | Staff | UC16 | Bỏ mã QR |
| UC11 | Check-out (tự, quầy làm hộ, tự đóng cuối ngày) | Hội viên, Staff, Hệ thống | UC17 | |
| UC12 | Tìm hội viên theo tên, SĐT, mã | Staff, Admin | UC19 | |
| UC13 | Thêm, sửa hội viên tại quầy | Staff | UC20 | Quầy đặt mật khẩu ban đầu khi tạo |
| **D. PT và lịch tập** | | | | |
| UC14 | Xem danh sách, hồ sơ PT | Khách, Hội viên | UC21 | |
| UC15 | Đặt lịch PT | Hội viên | UC23 | Chọn giờ bất kỳ, không có khung giờ rảnh |
| UC16 | PT đồng ý hoặc từ chối lịch; hủy lịch trước giờ tập | PT, Hội viên | UC24, UC25 | Bỏ đề xuất giờ khác, bỏ xin đổi lịch |
| UC17 | Xem lịch tập (danh sách, theo tuần) | Hội viên, PT, Staff | UC26 | |
| UC18 | Xác nhận buổi hoàn thành hoặc vắng (trừ 1 buổi) | PT, Admin | UC27 | |
| **E. Quản trị và thông báo** | | | | |
| UC19 | Quản lý tài khoản nhân viên (xem, tạo, sửa, khóa/mở) | Admin | UC31–UC34 | Gộp; khóa không cần lý do |
| UC20 | Tổng quan và doanh thu; nhận thông báo | Admin; tất cả | UC39, UC40, UC42 | Gộp; một màn tổng quan, chuông thông báo |

## 2. Bỏ khỏi hệ thống (theo UC cũ)

| UC cũ | Tính năng | Lý do |
| --- | --- | --- |
| UC04 | Quên mật khẩu qua email, kích hoạt tài khoản | Cần máy chủ mail; quầy đặt mật khẩu khi tạo hội viên |
| UC11 | Bảo lưu, mở lại gói | Nhiều luật phụ |
| UC12 | VNPay | Cần ngrok, dễ hỏng khi demo |
| UC15 | Mã QR cá nhân | Check-in bằng SĐT là đủ |
| UC18 | Lịch sử ra vào | Phụ |
| UC22 | Khung giờ rảnh của PT | PT tự đồng ý hoặc từ chối |
| UC24 (một phần), UC25 | Đề xuất giờ khác, xin đổi lịch | Thương lượng nhiều vòng quá phức tạp |
| UC28–UC30 | Hội viên phụ trách, ghi chú, kế hoạch tập | Ngoài luồng chính |
| UC35 | Đổi vai trò | Tạo tài khoản đúng vai trò từ đầu |
| UC36–UC38 | Lớp học | Giữ PT, bỏ lớp |
| UC41 | Xuất Excel | Phụ |
| UC43, UC44 | Gửi thông báo chủ động, thông báo tự động theo lịch | Chỉ giữ thông báo sinh ra từ thao tác |

## 3. Cơ sở dữ liệu: còn 10 bảng

**Giữ:** `users`, `members`, `trainers`, `packages`, `orders`, `payments`, `subscriptions`, `check_ins`, `appointments`, `notifications`.

**Xóa bảng:** `password_reset_tokens`, `trainer_availabilities`, `appointment_proposals`, `training_plans`, `training_notes`, `classes`, `class_enrollments`, `audit_logs`.

**Xóa cột:**

| Bảng | Cột bỏ | Do bỏ tính năng |
| --- | --- | --- |
| users | `avatar_url` | Tải ảnh đại diện |
| members | `qr_token` | Mã QR |
| packages | `includes_class` | Lớp học |
| orders | `includes_class_snapshot` | Lớp học |
| payments | `method`, `merchant_reference`, `gateway_transaction_id`, `gateway_payload` | VNPay (chỉ còn tiền mặt) |
| subscriptions | `includes_class`, `freeze_starts_on`, `freeze_days`, `freeze_reason` | Lớp học, bảo lưu |
| subscriptions.status | giá trị `FROZEN` | Bảo lưu |
| check_ins | `method` | Chỉ còn SĐT |
| appointments | `awaiting_role`, `version` | Thương lượng lịch |

Ràng buộc giữ: chống trùng lịch PT và trùng lịch hội viên (`EXCLUDE`), mỗi hội viên một lượt check-in đang mở, các `CHECK` về khoảng thời gian, giá không âm.

## 4. Luồng lịch PT mới (UC15–UC18)

```
Hội viên đặt (PENDING) ──PT đồng ý──> CONFIRMED ──PT/Admin xác nhận sau giờ tập──> COMPLETED hoặc NO_SHOW
        │                    │
        │                    └──Hội viên hoặc PT hủy trước giờ tập──> CANCELLED
        └──PT từ chối──> REJECTED      └──Hội viên hủy khi còn chờ──> CANCELLED
```

- Số buổi không lưu cột: đã tập = COMPLETED + NO_SHOW; đang giữ = PENDING + CONFIRMED; có thể đặt = tổng − đã tập − đang giữ.
- Trùng giờ với lịch PENDING/CONFIRMED khác của PT hoặc của hội viên: `409 SCHEDULE_CONFLICT`.
- Không còn `expectedVersion`, `allowedActions` tính đơn giản theo vai trò và trạng thái.

## 5. Các bước làm

| Bước | Việc | Ai | Trạng thái 26/12 |
| --- | --- | --- | --- |
| 1 | Duyệt hướng rút gọn (Q29) | Sơn (chỉ huy giai đoạn này) | Xong: Sơn quyết định làm |
| 2 | Duyệt CR-001, sửa `openapi.yaml` sang 0.3.0, sửa `error-codes.md` | Triển | **Chưa làm** (Claude bị chặn sửa `docs/api/`) |
| 3 | Viết `use-cases-v4.md`, `erd-v4.md`, `api-v4.md`; sửa `decisions.md` | Huy Trường | **Chưa làm** (Claude bị chặn sửa `docs/spec/`) |
| 4 | Backend: xóa module, migration xóa bảng và cột, làm lại luồng lịch PT, seed, test | Sơn cùng Claude (Triển review) | Xong: 48 endpoint, unit 37/37, e2e 159/159 |
| 5 | Frontend: xóa màn và hook, làm lại màn lịch PT, menu, test | Sơn cùng Claude (Bằng review) | Xong: kiểu dữ liệu khai tạm theo CR-001 vì `schema.d.ts` còn sinh từ openapi cũ; chạy `gen:api` sau bước 2 |
| 6 | Cập nhật `INSTALL.md`, kịch bản demo, ERD và SQL cho báo cáo, Postman | Sơn cùng Claude; Huy Trường (Postman) | Xong, trừ Postman (còn theo 76 API) |

Claude không được sửa `docs/spec/` và `docs/api/` (quyền của repo), nên bước 2 và 3 do Triển và Huy Trường làm, hoặc Sơn sửa tay theo bản nháp trong CR-001.

## 6. Rủi ro

- Đã qua mốc đóng băng 09/12 và ngày nộp 12/12; làm lại là việc lớn (ước khoảng 2–3 ngày làm việc liên tục).
- Xóa bảng làm mất dữ liệu của các tính năng bỏ trên DB local; dữ liệu demo nạp lại bằng seed mới.
- Báo cáo, slide, test case đang viết theo 44 UC phải sửa theo bảng mục 1.
- Bản 44 UC còn nguyên ở nhánh `develop` hiện tại và `main`; muốn quay lại thì không merge nhánh rút gọn.

## 7. Kết quả (26/12/2026)

- **Cơ sở dữ liệu:** migration `20261226100000_rut_gon_20_uc` xóa 8 bảng và các cột thừa; còn 10 bảng, 19 khóa ngoại. Sơ đồ `docs/design/erd-gym.png`, SQL `docs/design/gym-schema.sql` (xuất từ PostgreSQL thật).
- **Backend:** 48 endpoint (gồm `/health`), 3 job nền (gói hết hạn, đơn quá hạn, tự check-out 23:59). Lịch PT không còn `version` và đề xuất: PT đồng ý hoặc từ chối, hủy trước giờ bắt đầu, xác nhận buổi sau giờ kết thúc.
- **Frontend:** mọi màn chỉ gọi đúng 48 endpoint còn lại; nút lịch PT theo `allowedActions`. Check-in chỉ bằng SĐT, thanh toán chỉ tiền mặt, quầy thêm hội viên kèm mật khẩu ban đầu.
- **Dữ liệu demo:** thêm một buổi PT hôm qua đã chốt để demo xác nhận buổi tập (UC18). Kịch bản 4 phần: `docs/handoff/kich-ban-demo.md`.
- **Để lại, chưa gỡ:** thư viện `html5-qrcode` (FE), `exceljs`, `nodemailer` (BE) không còn dùng; gỡ cần chạy lại `npm install` và đổi `package-lock.json`, để Triển và Bằng quyết. `theme/status.ts` (của Bằng) còn nhãn `FROZEN` và nhãn đề xuất, không ảnh hưởng chạy.
