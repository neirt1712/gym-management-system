# Kiến trúc backend

- **Ai sở hữu:** Triển (BE Lead). **Ai đọc:** cả nhóm; giảng viên (phần 6 là chương "Cài đặt backend" của báo cáo cuối kỳ).
- **Khi nào cập nhật:** thêm module, đổi cách xử lý chung (lỗi, quyền, transaction, job). Thay đổi lớn ghi ADR.
- Số liệu chốt ngày 28/11/2026, nhánh `trienw8-be-tai-lieu`.
- **Lưu ý 26/12/2026:** file này còn theo bản 44 UC (76 API, 18 bảng, VNPay, lớp học, bảo lưu). Hệ thống đã rút còn 20 UC, 48 endpoint, 10 bảng, chỉ tiền mặt: xem `docs/handoff/rut-gon-20uc.md`. Sơ đồ tuần tự và trạng thái mới: `docs/design/sequence-diagrams.md`, `docs/design/state-diagrams.md`, ảnh ở `docs/design/so-do/`.

## 1. Tổng quan

| Mục | Giá trị |
| --- | --- |
| Công nghệ | Node 20, NestJS 10, TypeScript strict, Prisma 5, PostgreSQL 16 (ADR 0001) |
| Hợp đồng API | `docs/api/openapi.yaml` 0.2.3: **76 endpoint**, base `/api/v1`, JSON camelCase |
| Dữ liệu | **18 bảng** (ERD v3), ràng buộc khó viết bằng SQL tay trong migration (exclusion, unique có điều kiện) |
| Module nghiệp vụ | **17** (16 nhóm API + module job nền) |
| Mã lỗi | **36** mã, một nguồn: `docs/api/error-codes.md` → `common/errors/codes.ts` |
| Kiểm thử | 42 unit test (8 file), **236 test tích hợp** (17 file) chạy với Postgres thật; 81 request Postman |
| Mã nguồn | khoảng 8 000 dòng TypeScript trong `src/` (không tính test) |

Nhóm làm **contract-first**: `openapi.yaml` đủ 74 API từ tuần 2 (thêm 2 API theo Q6, Q15), FE dựng màn trên mock sinh từ file đó,
BE làm sau và đối chiếu lại bằng script (76/76 khớp, không thiếu, không thừa).

## 2. Đường đi của một request

```mermaid
flowchart LR
  C[FE / Postman] --> H[helmet<br/>requestId]
  H --> T[ThrottlerGuard<br/>300 req/phút/IP]
  T --> J[JwtAuthGuard<br/>token + token_version]
  J --> R[RolesGuard<br/>@Roles]
  R --> V[ValidationPipe<br/>DTO class-validator]
  V --> Ctl[Controller<br/>mỏng]
  Ctl --> S[Service<br/>quyền sở hữu, nghiệp vụ, transaction]
  S --> P[(PostgreSQL<br/>Prisma)]
  S -. lỗi AppError .-> F[AllExceptionsFilter<br/>error: code, message, details, requestId]
```

| Lớp | Việc | File |
| --- | --- | --- |
| `JwtAuthGuard` | Đọc access token (15 phút), so `tv` với `users.token_version` để thu hồi mọi phiên khi khóa tài khoản, đổi mật khẩu, đổi vai trò | `common/auth/jwt-auth.guard.ts` |
| `RolesGuard` | Chặn theo vai trò (`403`); endpoint công khai gắn `@Public()` | `common/auth/roles.guard.ts` |
| Service | Bước đầu luôn là kiểm quyền sở hữu: không có quyền thì `404` để không lộ tài nguyên có tồn tại | `common/ownership/ownership.ts` |
| Lỗi | Mọi lỗi nghiệp vụ là `new AppError(code, details)`; HTTP status lấy từ danh mục, FE xử lý theo `error.code` | `common/errors/`, `common/filters/` |

## 3. Bản đồ module

| Nhóm | Module | UC | Ghi chú kỹ thuật |
| --- | --- | --- | --- |
| Xác thực, hồ sơ | `auth`, `me`, `users` | UC01–UC06, UC31–UC35 | bcrypt cost 10; refresh token trong cookie HttpOnly; khóa tạm sau 5 lần sai; quên mật khẩu qua email (token lưu hash SHA-256, 30 phút, dùng 1 lần) |
| Bán gói | `packages`, `orders`, `payments`, `subscriptions` | UC07–UC14 | Đơn chụp điều khoản gói; kích hoạt gói trong **một transaction**; VNPay HMAC SHA512, IPN chống lặp; tiền mặt khóa dòng đơn |
| Tại quầy | `members`, `check-ins` | UC15–UC20 | Tìm tên không dấu (`unaccent`, `pg_trgm`); mỗi hội viên 1 lượt chưa check-out (unique có điều kiện) |
| PT | `trainers`, `appointments`, `training` | UC21–UC30 | Lịch là chuỗi đề xuất có `version` (khóa lạc quan), chồng giờ chặn bằng exclusion constraint |
| Lớp học | `classes` | UC36–UC38 | Khóa dòng lớp khi đăng ký; hủy lớp hủy đăng ký và gửi thông báo |
| Quản trị | `reports`, `notifications` | UC39–UC43 | Báo cáo gom bằng SQL theo giờ VN, xuất Excel (`exceljs`); thông báo chủ động theo vai trò |
| Nền | `jobs`, `health` | — | 7 job theo quyết định 17 (`@nestjs/schedule`) |

## 4. Các điểm khó và cách xử lý

| Vấn đề | Cách xử lý | Bằng chứng |
| --- | --- | --- |
| Hai Staff cùng xác nhận một khoản tiền mặt | `SELECT … FOR UPDATE` dòng đơn + unique "một payment SUCCESS mỗi đơn" | e2e `orders-payments` |
| VNPay gửi IPN nhiều lần | Kiểm chữ ký trước mọi xử lý; đã SUCCESS trả `RspCode 02`; `gateway_txn_id` unique | e2e `orders-payments`, demo 09/11 |
| Hai bên cùng trả lời một đề xuất lịch PT | `expectedVersion` so với `version`, lệch thì `409 STALE_VERSION`; khóa dòng PT khi chốt giờ | e2e `backlog` |
| PT bị xếp trùng giờ | Exclusion constraint `tstzrange` trên lịch CONFIRMED; kiểm thêm với lớp học | migration `init_18_tables` |
| Hai người tranh chỗ cuối của lớp | Khóa dòng lớp rồi đếm lại, chỉ một người được | e2e `classes` (Promise.all) |
| Số buổi PT không được lệch | Không lưu cột; luôn tính từ lịch (đã tập = COMPLETED + NO_SHOW) | unit `members.spec` (`toSessionCounts`) |
| Job chạy lại gửi thông báo lặp | Thông báo tự động có `dedup_key` unique, `createMany(skipDuplicates)` | e2e `jobs` |
| Giờ Việt Nam | Lưu `timestamptz` UTC, tính ngày nghiệp vụ theo +07:00; báo cáo `AT TIME ZONE 'Asia/Ho_Chi_Minh'` | e2e `reports` (23:50 ngày 31/10 thuộc tháng 10) |
| Báo cáo chậm khi dữ liệu lớn | Index `(status, paid_at)` trên `orders`, `payments`: 13,3 → 2,1 ms với 60 000 dòng | `docs/handoff/ra-soat-backend-2026-11-28.md` |

## 5. Kiểm thử

- **Unit (Jest):** hàm thuần: tính ngày kết thúc gói theo quyết định 12 (`vn-date.spec`), số buổi (`members.spec`), nút được phép trên lịch PT (`allowed-actions.spec`), chữ ký VNPay (`vnpay.spec`), quyền theo vai trò, kiểm sở hữu, format lỗi.
- **Tích hợp (Jest + Supertest + Postgres 16 thật, DB `*_test`):** mỗi endpoint có ít nhất 1 ca thành công, 1 ca sai quyền,
  mỗi mã lỗi chính 1 ca; thao tác cạnh tranh có ca `Promise.all` chỉ một bên thành công. Không mock Prisma.
- **CI (GitHub Actions):** mỗi PR vào `develop` chạy lint, typecheck, unit, e2e (Postgres service), build cho BE và lint, test, build cho FE.
- **Postman:** `tests/api/gym-be.postman_collection.json`, 12 mục, chạy bằng Newman: 81 request, 101 kiểm tra đạt (28/11).

## 6. Chương cài đặt backend (cho báo cáo cuối kỳ)

### 6.1. Môi trường

Node 20 LTS, Docker Desktop (PostgreSQL 16 và MailHog qua `docker-compose.yml`), VS Code. Hệ thống chạy trên máy local,
không triển khai lên máy chủ (Q23).

### 6.2. Các bước cài đặt

1. `docker compose up -d postgres mailhog`: CSDL cổng 5432, máy nhận thư thử cổng 1025 (xem ở `http://localhost:8025`).
2. `cd backend` rồi `npm ci`: cài thư viện theo `package-lock.json`.
3. Tạo `backend/.env` từ `.env.example`; bắt buộc `DATABASE_URL`, `JWT_SECRET`; VNPay sandbox cần 4 biến `VNPAY_*`
   (bảng đủ ở `backend/README.md` mục 4).
4. `npx prisma migrate deploy`: tạo 18 bảng, ràng buộc SQL và index.
5. `npm run seed` rồi `npm run seed:demo`: tài khoản mẫu (Admin, Staff, 3 PT, 30 hội viên), 5 gói và dữ liệu demo.
6. `npm run start:dev`: API ở `http://localhost:3000/api/v1`; kiểm tra `GET /health`.

### 6.3. Cấu hình nghiệp vụ

Các tham số nghiệp vụ (hạn đơn VNPay 30 phút, bảo lưu tối đa 30 ngày, hạn hủy lớp 120 phút, mốc job) gom ở
`src/config/business.config.ts`, mỗi con số ghi nguồn quyết định. Đổi tham số không cần sửa code nghiệp vụ.

### 6.4. Vận hành

| Việc | Lệnh |
| --- | --- |
| Sao lưu, khôi phục CSDL | `scripts/backup-db.ps1`, `scripts/restore-db.ps1` |
| Đặt lại dữ liệu demo | `scripts/reset-demo-db.ps1` |
| Tài liệu API dạng web | `npm run docs:api` → `docs/api/api-docs.html` |
| Thanh toán VNPay khi chạy local | ngrok cho IPN, hoặc `scripts/simulate-vnpay-ipn.ts` |

### 6.5. Kết quả

76/76 endpoint theo hợp đồng, 7 việc nền, 236 test tích hợp và 42 unit test đạt; đối chiếu đặc tả ghi ở
`docs/handoff/CONTRACT_STATUS.md` và các quyết định tự chốt ở `docs/handoff/OPEN_QUESTIONS.md` (Q24, Q27).

## 7. Dàn ý slide kiến trúc backend (8 slide)

1. **Bối cảnh, công nghệ:** NestJS + Prisma + PostgreSQL, vì sao TypeScript cả hai đầu (ADR 0001); contract-first với openapi.
2. **Con số:** 76 API, 18 bảng, 17 module, 36 mã lỗi, 236 test tích hợp.
3. **Đường đi của request:** sơ đồ mục 2 (guard → DTO → controller → service → DB, lỗi về một định dạng).
4. **Bảo mật:** JWT 15 phút + refresh cookie HttpOnly, `token_version` thu hồi phiên, kiểm quyền sở hữu trả 404, helmet, giới hạn request.
5. **Thanh toán:** tuần tự mua gói và trả tiền mặt tại quầy (`docs/design/sequence-diagrams.md` mục 2): khóa dòng đơn `FOR UPDATE`, sinh gói và biên lai trong một transaction, bấm lặp trả kết quả cũ.
6. **Cạnh tranh dữ liệu:** 4 kỹ thuật (FOR UPDATE, version, exclusion constraint, unique có điều kiện) với ví dụ lịch PT, lớp học.
7. **Kiểm thử:** Postgres thật, ca `Promise.all`, CI trên mỗi PR, Postman/Newman; ví dụ một test cạnh tranh.
8. **Hạn chế, hướng phát triển:** chỉ chạy local (IPN cần ngrok), chưa có MoMo, giới hạn request trong bộ nhớ một tiến trình.
