# Kế hoạch hoàn thành frontend (05/12 – 12/12/2026)

- **Người viết:** Sơn (FE Lead), cùng Claude, ngày 05/12 (tuần 9).
- **Trạng thái:** Sơn duyệt **phương án A** ngày 05/12. Màn bỏ, thu gọn và việc nhận trễ hạn đã chốt 18/12 (OPEN_QUESTIONS Q28).
- **Mốc còn lại:** đóng băng code **09/12**, nộp bài **12/12**. Hạn đóng chức năng 30/11 đã qua.
- **Nguồn đối chiếu:** `docs/design/fe-architecture.md` (bản đồ route), `docs/plan/fe-plan.md`, `frontend/src/app/router.tsx` và `navigation.tsx` trên `origin/develop` ngày 05/12, `docs/api/openapi.yaml`.

## 1. Hiện trạng

### 1.1 Backend

- `develop` đã có đủ 76/76 API và 7 job nền (PR #36, 28/11).
- Hai nhánh của Triển **chưa vào `develop`**: `trienw8-be-tai-lieu` và `trienw9-be-cai-dat` (nối tiếp nhau). Chứa openapi 0.2.3, `INSTALL.md`, seed demo có lớp/bảo lưu/kế hoạch tập, giới hạn request `429 RATE_LIMITED`, chỉ mục cho báo cáo.
- openapi 0.2.3 so với 0.2.2: chỉ thêm `MEMBER` vào `PATCH /users/{id}/role` và mô tả thêm loại thông báo. Không đổi field, không thêm mã lỗi.

### 1.2 Frontend trên `develop` (kiểm tra 05/12 trên máy Sơn)

| Lệnh | Kết quả |
| --- | --- |
| `npm run lint` | Đạt, 0 cảnh báo |
| `npm run typecheck` | Đạt |
| `npm run test` | 56/66 đạt khi chạy cả bộ; 10 test lỗi đều do **quá thời gian chờ** trên máy 8 GB RAM. Chạy riêng 3 file lỗi thì 12/12 đạt |
| `npm run build` | Đạt; một file JS **1,58 MB** (gzip 494 kB), Vite cảnh báo quá cỡ vì chưa tách route |

Chưa chạy được backend thật trên máy Sơn (chưa có Docker, Postgres). Việc đi thử màn trên backend thật giao Triển (mục 4).

### 1.3 Bảng màn hình

Trạng thái: **Xong** = màn thật đã nối API thật · **Tạm** = còn `PlaceholderPage` · **Thiếu chức năng** = màn có nhưng thiếu thao tác có API.

| Route | Màn | UC | Chủ (theo kế hoạch) | Trạng thái | Nối API thật |
| --- | --- | --- | --- | --- | --- |
| `/` | Trang chủ | UC07 | Bằng | Tạm | Không |
| `/packages` | Danh mục gói | UC07 | Bằng (Sơn làm) | Xong | Có |
| `/trainers`, `/trainers/:id` | PT công khai | UC21 | Sơn | Xong | Có |
| `/login`, `/register` | Đăng nhập, đăng ký | UC01–UC03 | Sơn | Xong | Có |
| `/forgot-password`, `/reset-password` | Quên, đặt lại mật khẩu | UC04 | Sơn | Tạm | API có, chưa gọi |
| `/activate` | Kích hoạt tài khoản | UC04 | Sơn | Tạm | **Không có API** (xem mục 5) |
| `/me/profile` | Hồ sơ, đổi mật khẩu, ảnh | UC05, UC06 | Sơn | Xong | Có |
| `/member` | Tổng quan, QR | UC10, UC15 | Sơn | Xong | Có |
| `/member/purchase/:id`, `/member/orders(/:id)` | Mua gói, đơn, VNPay, biên lai | UC09, UC12, UC14 | Sơn | Xong | Có |
| `/member/subscriptions/:id` | Chi tiết gói | UC10 | Sơn | Xong (chỉ xem bảo lưu) | Có |
| `/member/appointments(/:id)` | Lịch PT hội viên | UC23–UC26 | Sơn | Xong | Có |
| `/member/classes` | Lớp học | UC37 | Sơn | Tạm | API có, chưa gọi |
| `/member/training` | Kế hoạch tập | UC29, UC30 | Bằng | Tạm | API có, chưa gọi |
| `/trainer/schedule`, `/trainer/appointments/:id` | Lịch PT của PT | UC24–UC27 | Sơn | Xong | Có |
| `/trainer/availability` | Khung giờ rảnh | UC22 | Bằng (Sơn làm) | Xong | Có |
| `/trainer/members` | Hội viên phụ trách | UC28–UC30 | Bằng | Tạm | API có, chưa gọi |
| `/staff/check-in` | Check-in | UC16–UC18 | Bằng (Sơn làm) | Xong | Có |
| `/staff/members(/:id)` | Hội viên tại quầy | UC09, UC11, UC19, UC20 | Bằng (Sơn làm) | Thiếu chức năng: bảo lưu/mở lại (UC11), đặt lại mật khẩu hoặc kích hoạt tại quầy (Q15), sửa hồ sơ, lịch sử ra vào (ghi trong code) | Một phần |
| `/staff/payments` | Xác nhận tiền mặt | UC13, UC14 | Bằng (Sơn làm) | Xong | Có |
| `/admin` | Tổng quan, báo cáo, Excel | UC39–UC41 | Bằng | Tạm | API có, chưa gọi |
| `/admin/packages`, `/admin/users`, `/admin/trainers` | Quản trị gói, tài khoản, PT | UC08, UC31–UC35, UC22, UC33 | Bằng (Sơn làm) | Xong | Có |
| `/admin/classes` | Quản lý lớp | UC36, UC38 | Bằng | Tạm | API có, chưa gọi |
| `/admin/payments` | Giao dịch | UC13, UC14 | Bằng | Tạm | API có (dùng lại của quầy) |
| `/admin/notifications` | Gửi thông báo | UC43 | Bằng | Tạm | API có, chưa gọi |
| `/notifications` | Trung tâm thông báo | UC42 | Bằng (Sơn làm) | Xong | Có |

Tổng: 9 route còn trang tạm, 1 màn thiếu chức năng. Bằng chưa có commit FE nào trên `develop`; các màn "Bằng (Sơn làm)" do Sơn nhận theo kế hoạch điều chỉnh tuần 6–10.

API có trong openapi mà FE chưa gọi (20): `/auth/forgot-password`, `/auth/reset-password`, `/subscriptions/{id}/freeze`, `/subscriptions/{id}/unfreeze`, `/members/{id}/reset-password`, `/trainers/{id}/members`, `/members/{id}/training-notes`, `/members/{id}/training-plans`, `/training-plans/{id}`, `/classes`, `/classes/{id}`, `/classes/{id}/enrollments`, `/classes/{id}/enrollments/me`, `/reports/overview`, `/reports/revenue`, `/reports/expiring-subscriptions`, `/reports/export`, `/notifications/broadcast`, `/payments/{id}`, `/users/{id}`.

### 1.4 Lỗi và nợ tìm thấy (rà code, chưa đi thử trên backend thật)

| Mức | Vấn đề | Ảnh hưởng | Cách xử lý |
| --- | --- | --- | --- |
| Cao | Luồng demo thiếu **lớp học** (hội viên đăng ký, Admin tạo lớp) và **báo cáo Admin** | Không demo được 2 trong 5 luồng chính | Làm màn, mục 3 |
| Trung bình | `frontend/src/api/schema.d.ts` cũ hơn cả openapi 0.2.2 trên `develop`: thiếu kiểu cho `ORDER_NOT_PENDING`, `FREEZE_LIMIT_REACHED`, `CLASS_NOT_OPEN` và vài phản hồi 403/409 | Kiểu TypeScript sai với BE; bảng thông điệp `lib/errors.ts` đã có đủ mã nên người dùng vẫn thấy chữ đúng | Chạy `npm run gen:api` sau khi nhánh Triển vào `develop` |
| Trung bình | Màn quầy thiếu bảo lưu/mở lại gói (UC11) và đặt lại mật khẩu, kích hoạt tại quầy (Q15) | Hội viên tạo tại quầy không có cách kích hoạt tài khoản để đăng nhập | Thêm 2 nút vào `/staff/members/:id` |
| Trung bình | Chưa tách route (lazy) | Lần đầu mở trang tải 1,58 MB | `React.lazy` theo nhóm vai trò |
| Thấp | Thông báo chưa có biểu tượng riêng cho 7 loại mới (Q27i) | Hiện biểu tượng mặc định | Thêm bảng biểu tượng |
| Thấp | Trang chủ `/` còn trang tạm | Khách vào trang gốc thấy "đang làm" | Chuyển hướng sang `/packages` |
| Thấp | Bộ test FE quá thời gian chờ trên máy yếu | Chỉ ảnh hưởng chạy local | Chạy theo file; không tăng thời gian chờ trên CI |

Nợ tuần 8–9 theo `fe-plan.md`: responsive trên điện thoại (mới 4 trang có xử lý cỡ màn), xử lý lỗi theo `error.code` (đã có bảng chung, đạt), lazy route (chưa), kiểm tra trình duyệt (chưa), Playwright (chưa cài thư viện).

## 2. Thứ tự ưu tiên

1. Luồng demo chính chạy được trên backend thật: mua gói tiền mặt và VNPay, check-in, lịch PT, lớp học, báo cáo Admin.
2. Không còn bug mức cao.
3. Màn còn thiếu, theo mức quan trọng khi demo.
4. Báo cáo, slide, kịch bản demo (tuần 10).

## 3. Ba phương án

Ước lượng: một màn danh sách + form khoảng 0,5–1 ngày một người có Claude hỗ trợ.

| | A. Đủ luồng demo, thu gọn phần phụ (**khuyến nghị**) | B. Tối thiểu | C. Làm đủ hết |
| --- | --- | --- | --- |
| Làm | Lớp học hội viên, quản lý lớp Admin, Dashboard Admin + Excel, quên/đặt lại mật khẩu, bảo lưu + đặt lại mật khẩu tại quầy, giao dịch Admin (dùng lại màn quầy), gửi thông báo Admin, hội viên phụ trách của PT + kế hoạch tập (bản gọn), lazy route | Lớp học hội viên, quản lý lớp Admin, Dashboard Admin + Excel, sửa bug | Tất cả màn của A ở bản đầy đủ, thêm Recharts cho biểu đồ, Playwright 2 luồng, responsive toàn bộ |
| Bỏ hoặc thu gọn | Bỏ `/activate` (không có API, kích hoạt làm tại quầy); `/` chuyển sang `/packages`; Dashboard dùng thẻ số + bảng của Ant Design, **không thêm Recharts**; kế hoạch tập: PT lập kế hoạch + ghi chú, hội viên chỉ xem; không Playwright, thay bằng kịch bản test tay; responsive chỉ cổng hội viên | Bỏ UC04, UC11 tại quầy, UC29, UC30, UC43, giao dịch Admin; ghi vào báo cáo là "chưa làm" | Không bỏ |
| Ai làm | Sơn 5 màn; Triển 2 màn (Dashboard, PT + kế hoạch tập: API do Triển viết); Bằng 2 màn nhỏ (giao dịch Admin, gửi thông báo) + review + chụp màn hình | Sơn 3 màn; Triển chạy thử, sửa bug BE | Sơn, Triển, Bằng làm song song cả 4 ngày |
| Rủi ro | Trung bình: 9 màn trong 4 ngày; cần Triển nhận FE và Bằng review kịp | Thấp về kỹ thuật, nhưng **mất 6–7 UC** khi chấm | Cao: thêm 2 thư viện sát hạn đóng băng, dễ trễ 09/12 và vỡ màn cũ |

**Khuyến nghị A:** đủ 5 luồng demo, giữ được gần hết UC, không thêm thư viện. Nếu đến tối 07/12 trễ hơn một màn thì rút về B cho phần còn lại (kế hoạch tập, giao dịch Admin, gửi thông báo ghi "chưa làm").

## 4. Lịch theo ngày (phương án A)

Mỗi màn một nhánh `<ten>w9-<mo-ta>` (tuần 10 dùng `w10`), một PR vào `develop`, Bằng review (Bằng bận thì Triển review), CI xanh. Sơn dùng `/fe-screen`, `/fe-api-hook`, `/fe-ui-check`, `/team-finish`.

| Ngày | Sơn | Triển | Bằng | Huy Trường |
| --- | --- | --- | --- | --- |
| 05/12 (T7) | Duyệt phương án; review PR 2 nhánh của Triển | Mở PR `trienw9-be-cai-dat`; chạy toàn hệ thống theo `INSTALL.md`, đi thử 4 vai trò trên các màn đã có, gửi bug (request, response, requestId) | Báo còn code `tbangw*` trên máy không | Chốt Q28 |
| 06/12 (CN) | Sau khi nhánh Triển vào `develop`: `gen:api`, biểu tượng thông báo; màn `/member/classes` (UC37) | Màn `/admin` Dashboard + Excel (UC39–UC41) | `/admin/payments` (dùng lại màn quầy, thêm lọc ngày, phương thức) | Viết kịch bản test tay luồng hội viên |
| 07/12 (T2) | `/admin/classes` (UC36, UC38) | `/trainer/members` + kế hoạch, ghi chú (UC28–UC30), `/member/training` chỉ xem | `/admin/notifications` (UC43); review PR | Test tay luồng quầy, Admin |
| 08/12 (T3) | `/forgot-password`, `/reset-password` (UC04); bảo lưu + đặt lại mật khẩu tại quầy (UC11, Q15); lazy route; `/` → `/packages` | Sửa bug BE; đi thử toàn bộ lần 2 | Responsive cổng hội viên; review PR | Ghi bug lên GitHub Issues |
| **09/12 (T4) đóng băng** | Chỉ sửa bug mức cao; kịch bản demo theo vai trò | Chỉ sửa bug; `reset-demo-db` | Chụp màn hình cho báo cáo | Gộp báo cáo |
| 10/12 (T5) | Chương cài đặt FE; slide kiến trúc FE | Chương cài đặt BE (đã có dàn ý) | Slide giao diện; dàn trang báo cáo | Gộp báo cáo |
| 11/12 (T6) | Tổng duyệt demo cả nhóm trên một máy; sửa lỗi chữ, giao diện nhỏ | Như Sơn | Như Sơn | Điều phối tổng duyệt |
| 12/12 (T7) | Nộp bài | | | Nộp bài |

## 5. Đã chốt 18/12 (OPEN_QUESTIONS Q28)

- (a) Bỏ màn `/activate`: openapi không có API kích hoạt công khai; kích hoạt làm tại quầy qua `POST /members/{id}/reset-password` (Q15, Q27j `MEMBER_ACTIVATE`).
- (b) Thu gọn: `/` chuyển sang `/packages`; Dashboard không biểu đồ (không thêm Recharts); kế hoạch tập: hội viên chỉ xem; không Playwright, thay bằng kịch bản test tay; responsive chỉ cổng hội viên.
- (c) Nhận trễ hạn đóng chức năng (30/11): 9 màn ở mục 4 làm từ 06/12 tới 08/12, đóng băng vẫn giữ 09/12.
- (d) Triển nhận 2 màn FE (Dashboard, PT + kế hoạch tập) dù ngoài vai trò BE; Bằng nhận 2 màn nhỏ và review.

## 6. Rủi ro

- Nhánh của Triển chưa có review: nếu chưa vào `develop` trước tối 06/12 thì FE vẫn làm được trên `develop` (đủ 76 API), chỉ chậm `gen:api` 0.2.3 và seed demo mới.
- Chỉ Triển chạy được backend thật lúc này: bug của màn mới phát hiện muộn. Sơn nên cài Docker Desktop theo `INSTALL.md` khi có thể.
- Máy 8 GB RAM chạy chậm (test quá thời gian chờ): khi chạy backend + frontend thì tắt máy ảo và ứng dụng nặng.
- Bằng chưa có commit FE: nếu không review kịp thì Triển review thay, không để PR chờ quá nửa ngày.

## 7. Kết quả và thứ tự merge (cập nhật 17/12)

Tất cả màn của phương án A đã xong, không còn route trang tạm. Mỗi màn một nhánh, đều đạt lint, typecheck, test của màn và build.

| Thứ tự | Nhánh | Nội dung | Review |
| --- | --- | --- | --- |
| 1 | `trienw8-be-tai-lieu` → `trienw9-be-cai-dat` | Backend: openapi 0.2.3, seed demo, `INSTALL.md` | Sơn |
| 2 | `tsonw9-ke-hoach-hoan-thanh` | Tài liệu này, Q28, STATUS | |
| 3 | `tsonw9-member-classes` → `tsonw9-admin-classes` | UC37; UC36, UC38 | Triển approve 13/12 |
| 4 | `tsonw9-quen-mat-khau`, `tsonw9-quay-bao-luu` | UC04; UC11, Q15 | Triển approve 13/12 |
| 5 | `tsonw10-admin-dashboard`, `tsonw10-admin-payments`, `tsonw10-admin-notifications`, `tsonw10-theo-doi-tap` | UC39–UC41; UC13, UC14; UC43; UC28–UC30 | Chờ |
| 6 | `tsonw10-tich-hop` | Gộp tất cả, gỡ xung đột `router.tsx`, `queryKeys.ts`; lazy route; `/` → `/packages`; `/activate` → `/forgot-password`; biểu tượng thông báo | Chờ |

Nhánh 2–5 cùng sửa `router.tsx` và `queryKeys.ts` (chỉ thêm dòng), nên merge lần lượt sẽ xung đột nhẹ: giữ cả hai phía. Muốn tránh thì merge thẳng `tsonw10-tich-hop` (đã chứa nhánh 2–5) sau nhánh 1. Sau nhánh 1: chạy `npm run gen:api`.

Đã thu gọn so với `fe-plan.md` (ghi vào báo cáo): Dashboard không biểu đồ, dùng thẻ số và bảng có thanh so sánh; hội viên chỉ xem kế hoạch tập; không có Playwright; nút "Bảo lưu" vẫn hiện với gói đã bảo lưu một lần (BE trả `FREEZE_LIMIT_REACHED`, FE báo lỗi; `MemberDetail.subscriptions` không có thông tin bảo lưu); không có ảnh gói (openapi không có field ảnh); chưa có trang xem chi tiết một giao dịch, một tài khoản, một lớp riêng (`GET /payments/{id}`, `/users/{id}`, `/classes/{id}` chưa dùng, thông tin đã có trong bảng).

Cập nhật 17/12 (nhánh `tsonw10-fe-hoan-tat`, sau PR #38): chạy `gen:api` theo openapi 0.2.2 trên `develop` (kiểu sinh lại không gây lỗi typecheck); lớp học hội viên có chuyển trang (12 lớp mỗi trang). Khi nhánh của Triển (0.2.3) vào `develop` thì chạy `gen:api` lần nữa.

Cập nhật 18/12 (cùng nhánh `tsonw10-fe-hoan-tat`), làm nốt phần FE còn thiếu so với 44 UC:

| Phần | UC | Ở đâu |
| --- | --- | --- |
| Sửa hồ sơ hội viên tại quầy; sửa tài khoản, hồ sơ PT ở Admin | UC20, UC33 | `/staff/members/:id`, `/admin/users`, `/admin/trainers` |
| Lịch sử ra vào ở quầy | UC18 | `/staff/members/:id` |
| Hội viên tự check-out, xem lịch sử ra vào | UC17, UC18 | `/member` |
| Bảng dùng chung thành thẻ trên điện thoại; nút chính dính đáy màn | `frontend-ui.md` | `DataTable`, `PageHeader` |
| Lịch PT theo tuần (hội viên, PT) | UC26 | tab "Theo tuần" |
| Quét QR bằng camera tại quầy (`html5-qrcode`, tải khi bấm) | UC16 | `/staff/check-in` |
| Chi tiết gói, lọc giá và thời hạn, so sánh tối đa 3 gói | UC07 | `/packages`, `/packages/:id` |
| Quầy và PT xem lớp, danh sách đăng ký | UC38 | `/staff/classes`, `/trainer/classes` |
| Quầy xem lịch PT của hội viên, đề xuất lịch hộ | UC23, UC26 | `/staff/members/:id` |
| Admin dùng chung màn hội viên của quầy (Q14) | UC11, UC19 | `/admin/members` |
| Gói gia hạn chưa tới ngày bắt đầu hiện "Chưa bắt đầu", ẩn nút Bảo lưu (Q24i) | UC10, UC11 | `/member`, `/staff/members/:id` |
| Admin không thấy nút Khóa, Đổi vai trò trên tài khoản của chính mình (Q25d) | UC34, UC35 | `/admin/users` |

Mọi thao tác ghi trong openapi đều đã có màn gọi. Không còn route trang tạm. Đã thử sinh kiểu theo openapi 0.2.3 (nhánh của Triển): không lỗi kiểu, nên sau khi nhánh đó vào `develop` chỉ cần `gen:api` rồi commit.
