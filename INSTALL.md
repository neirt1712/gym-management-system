# Cài đặt và chạy toàn hệ thống trên máy local

Hướng dẫn cho người mới clone repo, chạy được backend, frontend và dữ liệu demo trên một máy Windows.
Nhóm chỉ chạy trên máy local, không có staging hay production (OPEN_QUESTIONS Q23).
Đây là bản rút gọn 20 UC, 10 bảng (`docs/handoff/rut-gon-20uc.md`).

**Cách nhanh nhất:** cài Node.js 20 và Docker Desktop (hoặc PostgreSQL 16), rồi bấm đúp `chay-demo.bat` ở thư mục gốc. Script làm hết các bước ở mục 2 và mở trình duyệt.
Chi tiết từng phần: [`backend/README.md`](backend/README.md), [`frontend/README.md`](frontend/README.md), [`tests/api/README.md`](tests/api/README.md).

## 1. Cần cài trước

| Phần mềm | Phiên bản | Dùng để |
| --- | --- | --- |
| Node.js | 20 LTS trở lên | Chạy backend và frontend |
| Docker Desktop (hoặc PostgreSQL 16 cài thẳng) | bản mới | Chạy PostgreSQL 16 |
| Git | bản mới | Lấy mã nguồn |

Các cổng phải còn trống: `5432` (Postgres), `3000` (backend), `5173` (frontend).

## 2. Chạy lần đầu

Mở PowerShell ở thư mục gốc repo.

**Bước 1: CSDL**

```powershell
docker compose up -d postgres
```

Không dùng Docker: cài PostgreSQL 16 (`winget install -e --id PostgreSQL.PostgreSQL.16`) rồi tạo tài khoản và DB:

```powershell
& "C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres -h localhost -c "CREATE USER gym WITH PASSWORD 'gym' CREATEDB;" -c "CREATE DATABASE gym OWNER gym;" -c "ALTER DATABASE gym SET timezone TO 'UTC';"
```

**Bước 2: Backend**

```powershell
cd backend
npm ci
copy .env.example .env      # rồi mở .env điền giá trị, xem backend/README.md mục 4
npx prisma migrate deploy   # tạo 10 bảng và ràng buộc
npm run seed                # tài khoản mẫu, 5 gói tập
npm run seed:demo           # dữ liệu demo: đơn, gói hội viên, lịch PT, check-in, thông báo
npm run start:dev           # chạy ở http://localhost:3000/api/v1
```

Kiểm tra: mở `http://localhost:3000/api/v1/health`, thấy `{"status":"ok"}` là được.

Ít nhất phải điền `DATABASE_URL`, `JWT_SECRET`, `SEED_DEFAULT_PASSWORD` trong `backend/.env`. Thanh toán chỉ có tiền mặt tại quầy, không cần cấu hình thêm.

**Bước 3: Frontend** (mở cửa sổ PowerShell thứ hai, ở gốc repo)

```powershell
cd frontend
npm install
Copy-Item .env.example .env.local
```

Mở `frontend/.env.local`, đặt `VITE_AUTH_MODE=http` để dùng backend thật (giá trị `fake` chỉ dùng khi làm giao diện không có backend). Sau đó:

```powershell
npm run dev                 # mở http://localhost:5173/login
```

Frontend tự chuyển các request `/api/v1` sang backend cổng 3000, không cần cấu hình CORS.

## 3. Tài khoản mẫu

Đăng nhập bằng số điện thoại. Mật khẩu của mọi tài khoản là giá trị `SEED_DEFAULT_PASSWORD` trong `backend/.env`.

| Vai trò | Số điện thoại |
| --- | --- |
| Quản trị | `0900000001` |
| Lễ tân (quầy) | `0900000011`, `0900000012` |
| PT | `0900000021`, `0900000022`, `0900000023` |
| Hội viên | `0910000001` đến `0910000030` |

## 4. Những lần chạy sau

```powershell
docker compose up -d postgres
cd backend;  npm run start:dev       # cửa sổ 1
cd frontend; npm run dev             # cửa sổ 2
```

Sau khi lấy code mới từ `develop`: chạy lại `npm ci` (backend), `npm install` (frontend) và `npx prisma migrate deploy` (backend) nếu có migration mới.

## 5. Việc hay dùng

| Việc | Cách làm | Xem thêm |
| --- | --- | --- |
| Kịch bản demo 4 phần | Làm theo từng bước | `docs/handoff/kich-ban-demo.md` |
| Sơ đồ cơ sở dữ liệu, SQL tạo bảng | Ảnh và file SQL cho báo cáo | `docs/design/erd-gym.png`, `docs/design/gym-schema.sql` |
| Đặt lại dữ liệu demo trước buổi demo | `powershell -File scripts/reset-demo-db.ps1` (trong `backend/`, xóa sạch DB local) | `backend/README.md` mục 8 |
| Sao lưu, khôi phục DB | `scripts/backup-db.ps1`, `scripts/restore-db.ps1` | `backend/README.md` mục 7 |
| Tài liệu API dạng trang web | `npm run docs:api` (trong `backend/`) | `backend/README.md` mục 3 |
| Test API bằng Postman/Newman | Import `tests/api/gym-be.postman_collection.json` (còn theo bản 76 API) | `tests/api/README.md` |
| Xem dữ liệu bằng pgAdmin (tùy chọn) | `docker compose up -d pgadmin`, mở `http://localhost:5050` | `docker-compose.yml` |

## 6. Kiểm tra trước khi nộp hoặc mở PR

Chạy trong cả `backend/` và `frontend/`:

```powershell
npm run lint
npm run typecheck
npm run test
npm run build
```

Backend có thêm `npm run test:e2e` (cần DB `gym_test`, cách tạo ở `backend/README.md` mục 3).

## 7. Lỗi hay gặp

| Hiện tượng | Cách xử lý |
| --- | --- |
| `docker compose` báo lỗi kết nối | Mở Docker Desktop, chờ nó chạy xong rồi thử lại |
| Backend báo không kết nối được DB | Kiểm tra container `gym-postgres` đang chạy (`docker ps`) và `DATABASE_URL` trong `backend/.env` |
| Cổng 3000 hoặc 5173 đã bị dùng | Tắt chương trình đang chiếm cổng, hoặc đổi `PORT` trong `backend/.env` |
| Đăng nhập báo sai mật khẩu | Dùng đúng `SEED_DEFAULT_PASSWORD`; chạy lại `npm run seed` nếu đã đổi giá trị này |
| Frontend vẫn dùng tài khoản giả | Kiểm tra `VITE_AUTH_MODE=http` trong `frontend/.env.local`, rồi tắt và chạy lại `npm run dev` |
| Gặp lỗi `429 RATE_LIMITED` khi chạy test dồn dập | Đặt `RATE_LIMIT_PER_MINUTE` lớn hơn trong `backend/.env` (mặc định 300) |
