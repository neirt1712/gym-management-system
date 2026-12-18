# Kiến trúc frontend và bản đồ route

- **Ai sở hữu:** Sơn (FE Lead). Bằng góp ý; thay đổi lớn ghi ADR.
- **Ai đọc:** Sơn, Bằng, Claude (khi dựng màn).
- **Khi nào cập nhật:** thêm route hay đổi cấu trúc thư mục.
- Stack và cấu trúc thư mục: xem `frontend/CLAUDE.md`. Stack theo ADR 0001 (đã chốt 06/10).

## Lớp truy cập API

```
component ──> hook (features/<domain>/api.ts, TanStack Query)
                 └─> api/client.ts (openapi-fetch, kiểu từ api/schema.d.ts)
                        ├─ gắn Authorization: Bearer <access token trong bộ nhớ>
                        ├─ 401: gọi POST /auth/refresh (cookie HttpOnly) một lần, chạy lại request;
                        │       refresh lỗi thì xóa phiên, về /login
                        └─ lỗi: trả {error:{code,message,details,requestId}} cho hook
```

- Access token chỉ giữ trong bộ nhớ (biến trong `AuthProvider`), không lưu `localStorage`. Tải lại trang thì gọi `/auth/refresh` để lấy token mới.
- Nhiều request cùng gặp 401 thì chỉ gọi refresh 1 lần; các request khác chờ kết quả.
- Mã HTTP: 401 → refresh; 403 → trang hoặc toast "không có quyền"; 409, 422 → thông điệp theo `error.code`; 429 → thông điệp và khóa nút trong `retryAfterSeconds`.
- `AuthProvider` dùng interface `AuthApi`, có 2 bản: `fakeAuthApi` (tài khoản mẫu, không cần backend) và `httpAuthApi` (POST `/auth/login`, `/auth/refresh`, `/auth/logout` theo openapi v0.1). Đổi bản không đổi component. `AuthProvider` nối token, refresh và báo hết phiên vào `api/client.ts` (`configureApiAuth`).
  - Code: `src/features/auth/` (`authApi.ts` là interface, `fakeAuthApi.ts`, `httpAuthApi.ts`, `AuthProvider.tsx`, `useAuth`). Chọn bản cài đặt ở `features/auth/index.ts` theo `VITE_AUTH_MODE` (`fake` | `http`); không đặt thì `npm run dev` dùng `http` (backend thật), `npm run dev:mock` dùng `fake` (từ 08/11, fe-plan tuần 4 bỏ mock).
  - Đăng nhập chỉ bằng số điện thoại (Q12). Tài khoản mẫu khớp ví dụ `POST /auth/login` trong openapi (Q8), mật khẩu chung `matkhau123`: Quản trị `0900000001`, Quầy `0900000002`, PT `0900000003`, Hội viên `0901234567`, bị khóa `0900000009` (thử lỗi `ACCOUNT_LOCKED`). Bản giả dùng cùng id (UUID) với ví dụ openapi. Dữ liệu seed của BE nên dùng cùng bộ SĐT và mật khẩu này.
  - Bản giả nhớ phiên qua `sessionStorage` (chỉ id người dùng, không có token) để mô phỏng refresh cookie; bản thật không dùng storage.

## Chạy với mock và với backend

- FE luôn gọi `/api/v1/...` cùng địa chỉ với trang; Vite proxy chuyển tiếp (`vite.config.ts`), nên không lo CORS và cookie refresh.
- `npm run dev:mock`: chạy Prism (cổng 4010, từ `docs/api/openapi.yaml`) cùng Vite `--mode mock`; proxy bỏ tiền tố `/api/v1` vì mock không có. Chọn ví dụ response bằng header `Prefer: example=<tên>` (ví dụ `admin`, `staff`, `trainer`, `member` cho đăng nhập). Prism không kiểm cookie thật: luồng refresh chỉ kiểm chứng đầy đủ khi có backend.
- `npm run dev`: proxy tới backend theo phần gốc của `VITE_API_URL` (mặc định `http://localhost:3000`).
- `npm run gen:api` sinh lại `src/api/schema.d.ts` mỗi khi `openapi.yaml` đổi (Triển báo qua CHANGELOG; Sơn chạy `/fe-lead-contract`).

## Bản đồ route

| Đường dẫn | Vai trò | Màn | UC | Người làm |
| --- | --- | --- | --- | --- |
| `/` , `/packages`, `/packages/:id` | Công khai | Trang chủ, danh mục gói, chi tiết, so sánh | UC07 | Bằng |
| `/trainers`, `/trainers/:id` | Công khai | Danh sách và hồ sơ PT | UC21 | Sơn |
| `/login`, `/register`, `/forgot-password`, `/reset-password`, `/activate` | Công khai | Xác thực, kích hoạt | UC01–UC04 | Sơn |
| `/me/profile` | Mọi vai trò | Hồ sơ, đổi mật khẩu | UC05, UC06 | Sơn |
| `/member` | Member | Tổng quan: gói, buổi còn lại, lịch sắp tới, QR | UC10, UC15 | Sơn |
| `/member/purchase/:packageId`, `/member/orders`, `/member/orders/:id` | Member | Mua gói, đơn, kết quả thanh toán, biên lai | UC09, UC12, UC14 | Sơn |
| `/member/subscriptions/:id` | Member | Chi tiết gói của tôi: số buổi theo tháng, bảo lưu | UC10 | Sơn |
| `/member/appointments`, `/member/appointments/:id` | Member | Lịch PT, chi tiết và thương lượng | UC23–UC26 | Sơn |
| `/member/classes` | Member | Lớp học, lớp của tôi | UC37 | Sơn |
| `/member/training` | Member | Kế hoạch và tiến độ tập | UC29, UC30 | Bằng |
| `/trainer/schedule` | Trainer | Lịch ngày/tuần/tháng, yêu cầu chờ, xác nhận buổi | UC24–UC27 | Sơn |
| `/trainer/availability` | Trainer | Khung giờ theo mẫu tuần | UC22 | Bằng |
| `/trainer/members`, `/trainer/members/:id` | Trainer | Hội viên phụ trách, ghi chú, kế hoạch | UC28–UC30 | Bằng |
| `/staff/members`, `/staff/members/:id` | Staff, Admin (Q14) | Tìm, thêm, sửa hội viên, mua hộ, bảo lưu, đặt lịch PT hộ (tuần 5–6) | UC09, UC11, UC19, UC20, UC23 | Bằng |
| `/staff/check-in` | Staff | Quét QR, nhập SĐT, đang tập | UC16–UC18 | Bằng |
| `/staff/payments` | Staff | Xác nhận tiền mặt, giao dịch trong ngày | UC13, UC14 | Bằng |
| `/admin` | Admin | Dashboard | UC39–UC41 | Bằng |
| `/admin/packages`, `/admin/users`, `/admin/trainers`, `/admin/classes`, `/admin/payments`, `/admin/notifications` | Admin | Quản trị | UC08, UC13, UC14, UC22, UC31–UC36, UC38, UC43 | Bằng |
| `/notifications` | Mọi vai trò | Trung tâm thông báo | UC42 | Bằng |

Dùng chung màn giữa các vai trò (Q14, chốt 07/10):
- Admin có mục menu "Hội viên" trỏ tới `/staff/members` (UC19 xem/tìm, UC11 bảo lưu); route này cho phép cả `STAFF` và `ADMIN`.
- Staff đặt lịch PT hộ hội viên bằng nút trong `/staff/members/:id` (UC23).
- Danh sách đăng ký lớp (UC38) nằm trong chi tiết lớp: PT mở từ `/trainer/schedule`; Staff xem trang lớp dùng chung ở chế độ chỉ đọc (route chốt khi Bằng vẽ Figma, tuần 7).

Route guard: chưa đăng nhập thì về `/login?next=…`; sai vai trò thì về trang 403. Quyền chi tiết trên từng hành động theo `allowedActions` do BE trả. `next` chỉ nhận đường dẫn nội bộ (bắt đầu bằng `/`, không phải `//`).

Trong code: route khai báo ở `src/app/router.tsx`; menu theo vai trò ở `src/app/navigation.tsx` (mỗi mục ghi UC và người làm). Route chưa có màn dùng `PlaceholderPage`; người làm màn thay bằng màn thật và thêm route chi tiết `:id`. Trang đầu sau đăng nhập theo vai trò: `ROLE_HOME` trong `src/app/roles.ts`.

## Chương cài đặt frontend (cho báo cáo cuối kỳ)

### Môi trường

| Thành phần | Phiên bản | Ghi chú |
| --- | --- | --- |
| Node.js | 20 LTS | Giống CI (`.github/workflows/ci.yml`) |
| React | 18 | Vite làm công cụ chạy và build |
| TypeScript | strict | Kiểu API sinh từ `docs/api/openapi.yaml` (`npm run gen:api`) |
| Ant Design | 5 | Giao diện; token màu và trạng thái ở `src/theme/` |
| TanStack Query | 5 | Gọi API, bộ nhớ đệm, tải lại |
| Vitest + Testing Library | | Test chạy trong jsdom, giả lập API bằng `src/test/mockApi.ts` |

### Các bước cài đặt

Làm theo `INSTALL.md` ở gốc repo (backend trước, frontend sau). Riêng frontend:

```powershell
cd frontend
npm install                      # cài thư viện, bật husky
Copy-Item .env.example .env.local
# Trong .env.local: VITE_AUTH_MODE=http để dùng backend thật; fake để làm giao diện không cần backend
npm run dev                      # http://localhost:5173
```

Vite chuyển mọi request `/api/v1` sang backend (`VITE_API_URL`, mặc định cổng 3000), nên không cần cấu hình CORS. Muốn làm giao diện khi chưa có backend: `npm run dev:mock` (Prism đọc `openapi.yaml`).

### Kiểm tra trước khi nộp

| Lệnh | Kết quả 17/12 (nhánh `tsonw10-tich-hop`) |
| --- | --- |
| `npm run lint` | Đạt, 0 cảnh báo |
| `npm run typecheck` | Đạt |
| `npm run test -- --maxWorkers=2` | 104/104 test, 26 file. Máy 8 GB chạy mặc định (nhiều luồng) có thể quá thời gian chờ; giảm luồng thì đạt |
| `npm run build` | Đạt; 67 file JS tách theo màn, file chính 928 KB (trước khi tách 1,58 MB) |

### Kết quả

- 32 màn, 15 nhóm tính năng (`src/features/`), 64 hook gọi API; không còn route trang tạm.
- Đủ 4 cổng theo vai trò: khách (gói, PT, đăng ký, quên mật khẩu), hội viên, PT, quầy, Admin.
- Phần đã thu gọn so với kế hoạch: `docs/handoff/fe-ke-hoach-hoan-thanh.md` mục 7.

## Dàn ý slide kiến trúc frontend (8 slide)

1. **Công nghệ:** React 18 + Vite + TypeScript, Ant Design 5, TanStack Query; vì sao TypeScript cả hai đầu (ADR 0001).
2. **Con số:** 32 màn, 4 vai trò, 64 hook API, 104 test; kiểu API sinh tự động từ openapi (contract-first).
3. **Tổ chức thư mục theo tính năng:** `app/` (route, guard, layout), `api/` (một client duy nhất), `features/<nghiệp vụ>/`, `pages/<vai trò>/`; mỗi thư mục có một chủ.
4. **Đăng nhập và phiên:** access token chỉ trong bộ nhớ, refresh cookie HttpOnly; interceptor refresh một lần cho nhiều 401 cùng lúc; guard theo vai trò.
5. **Xử lý lỗi thống nhất:** mọi lỗi theo `error.code`, bảng thông điệp chung `lib/errors.ts`, hiện `requestId` để báo lỗi; 4 trạng thái mỗi màn (đang tải, rỗng, lỗi, không có quyền).
6. **Nghiệp vụ khó ở FE:** thanh toán VNPay chỉ đọc kết quả từ `GET /orders/{id}` (polling); lịch PT hiện nút theo `allowedActions`, gửi `expectedVersion`, gặp `STALE_VERSION` thì tải lại; FE không tự tính ngày nghiệp vụ.
7. **Kiểm thử và chất lượng:** Vitest giả lập API theo openapi, ESLint + Prettier + husky trước khi commit, CI trên mỗi PR; tách code theo màn (lazy route).
8. **Hạn chế, hướng phát triển:** chưa có lịch theo tuần, Dashboard chưa có biểu đồ, chưa có Playwright, responsive mới tốt ở cổng hội viên.
