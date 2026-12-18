# Backend — hệ thống quản lý phòng gym

NestJS 10 + Prisma 5 + PostgreSQL 16. Hợp đồng API: [`docs/api/openapi.yaml`](../docs/api/openapi.yaml) (76 endpoint, base `/api/v1`).
Quy ước code: [`backend/CLAUDE.md`](CLAUDE.md), [`.claude/rules/backend.md`](../.claude/rules/backend.md).
Nhóm chỉ chạy trên máy local, không deploy (Q23).

## 1. Cài đặt lần đầu

Cần: Node 20 LTS trở lên, Docker Desktop.

```powershell
# Ở gốc repo: Postgres 16 (cổng 5432) và MailHog (SMTP 1025, xem thư ở http://localhost:8025)
docker compose up -d postgres mailhog

cd backend
npm ci
copy .env.example .env      # rồi điền giá trị, xem mục 4
npx prisma migrate deploy   # tạo 18 bảng và ràng buộc
npm run seed                # 36 tài khoản mẫu, 30 hội viên, 3 PT, 5 gói (mật khẩu chung = SEED_DEFAULT_PASSWORD)
npm run seed:demo           # dữ liệu demo: đơn, gói, lịch PT, check-in, lớp, bảo lưu, kế hoạch tập
```

`seed` và `seed:demo` chạy lại bao nhiêu lần cũng được, không sinh dữ liệu trùng.

## 2. Chạy

| Lệnh | Việc |
| --- | --- |
| `npm run start:dev` | Chạy và tự tải lại khi sửa code, ở `http://localhost:3000/api/v1` |
| `npm run build` rồi `npm run start:prod` | Chạy bản build (`dist/`) |

Kiểm tra: `http://localhost:3000/api/v1/health` trả `{"status":"ok"}`.

## 3. Kiểm tra

| Lệnh | Việc |
| --- | --- |
| `npm run lint` | ESLint, không cho phép cảnh báo |
| `npm run typecheck` | TypeScript strict |
| `npm run test` | Unit test (Jest) |
| `npm run test:e2e` | Test tích hợp với Postgres thật, trên DB riêng tên `*_test` (test xóa sạch dữ liệu) |

Chuẩn bị DB cho e2e một lần:

```powershell
docker exec gym-postgres psql -U gym -d gym -c "CREATE DATABASE gym_test;"
$env:DATABASE_URL="postgresql://gym:gym@localhost:5432/gym_test?schema=public"; npx prisma migrate deploy
$env:TEST_DATABASE_URL="postgresql://gym:gym@localhost:5432/gym_test?schema=public"; npm run test:e2e
```

Tài liệu API dạng trang web (đọc từ `openapi.yaml`): `npm run docs:api` rồi mở `docs/api/api-docs.html` bằng trình duyệt
(file sinh ra, không commit).

Request mẫu Postman cho cả 76 API: [`tests/api/gym-be.postman_collection.json`](../tests/api/gym-be.postman_collection.json)
(điền `seedPassword`, `vnpHashSecret` ở tab Variables; mục 7, 9 cần `npm run seed:demo`).

## 4. Biến môi trường (`backend/.env`)

Không commit file `.env`. Giá trị mặc định là giá trị code dùng khi không đặt biến.

| Biến | Bắt buộc | Ý nghĩa |
| --- | --- | --- |
| `DATABASE_URL` | Có | Chuỗi kết nối Postgres, ví dụ `postgresql://gym:gym@localhost:5432/gym?schema=public` |
| `JWT_SECRET` | Có | Khóa ký token đăng nhập, chuỗi ngẫu nhiên dài |
| `SEED_DEFAULT_PASSWORD` | Khi chạy seed | Mật khẩu chung của tài khoản mẫu |
| `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET`, `VNPAY_URL`, `VNPAY_RETURN_URL` | Khi dùng VNPay | Lấy từ email VNPay sandbox; `VNPAY_RETURN_URL` = `http://localhost:5173/member/orders` |
| `PORT` | Không | Mặc định `3000` |
| `CORS_ORIGIN` | Không | Địa chỉ FE, nhiều địa chỉ cách nhau dấu phẩy. Mặc định `http://localhost:5173` |
| `UPLOAD_DIR` | Không | Thư mục lưu ảnh đại diện. Mặc định `backend/uploads` |
| `SMTP_HOST`, `SMTP_PORT` | Không | Máy gửi mail. Mặc định `localhost:1025` (MailHog) |
| `SMTP_USER`, `SMTP_PASS` | Không | Chỉ cần khi SMTP thật yêu cầu đăng nhập |
| `MAIL_FROM` | Không | Người gửi. Mặc định `Gym <no-reply@gym.local>` |
| `APP_URL` | Không | Địa chỉ FE dùng trong link đặt lại mật khẩu. Mặc định `http://localhost:5173` |
| `RATE_LIMIT_PER_MINUTE` | Không | Số request tối đa mỗi IP mỗi phút. Mặc định 300 (`business.config.ts`) |
| `IPN_BASE_URL` | Không | Chỉ cho script giả lập IPN, mặc định `http://localhost:3000` |

Tham số nghiệp vụ (hạn đơn, bảo lưu, mốc job…) nằm ở [`src/config/business.config.ts`](src/config/business.config.ts), không đặt bằng biến môi trường.

## 5. Việc nền (job)

Chạy tự động khi backend đang chạy, giờ Việt Nam (quyết định 17, mốc ở `business.config.ts`):

| Giờ | Việc |
| --- | --- |
| 00:05 | Gói hết kỳ bảo lưu tự mở lại (Q20b) |
| 00:10 | Gói qua ngày kết thúc chuyển `EXPIRED` |
| 08:00 | Báo hội viên gói hết hạn trong 7 ngày tới |
| Mỗi 10 phút | Nhắc hội viên và PT trước buổi tập 2 giờ |
| Mỗi giờ (phút 15) | Nhắc PT xác nhận buổi tập đã kết thúc quá 24 giờ |
| Mỗi 5 phút | Đơn chờ thanh toán quá hạn chuyển `EXPIRED` |
| 23:59 | Tự đóng các lượt check-in còn mở |

## 6. VNPay khi chạy local

VNPay chỉ gọi IPN tới địa chỉ công khai. Có ngrok: khai IPN URL `https://<ngrok>/api/v1/payments/vnpay/ipn` trên trang
merchant sandbox. Không có ngrok: sau khi trả tiền, giả lập IPN bằng
`node --env-file=.env -r ts-node/register scripts/simulate-vnpay-ipn.ts <merchantRef>`.
Chi tiết: [`docs/handoff/demo-vnpay-sandbox.md`](../docs/handoff/demo-vnpay-sandbox.md).

## 7. Sao lưu và khôi phục DB

```powershell
# Sao lưu DB trong container gym-postgres ra backend/backups/gym_<ngày-giờ>.dump
powershell -File scripts/backup-db.ps1
# Khôi phục (GHI ĐÈ toàn bộ dữ liệu của DB đích, script hỏi xác nhận trước)
powershell -File scripts/restore-db.ps1 -File backups/gym_20261128-0900.dump
```

Mặc định làm việc với DB `gym` trong container Docker `gym-postgres`; đổi bằng tham số `-Database`. Thư mục `backups/` không commit.

## 8. Đặt lại dữ liệu demo (trước buổi demo, báo cáo)

```powershell
# XÓA SẠCH DB local trong container rồi tạo lại: migration + seed + seed:demo. Script hỏi xác nhận trước.
powershell -File scripts/reset-demo-db.ps1
```

Chỉ chạy với DB trong container Docker trên máy (`localhost:5432`), không chạy với DB Neon hay DB của người khác.
Nên sao lưu trước (mục 7) nếu DB đang có dữ liệu cần giữ.
