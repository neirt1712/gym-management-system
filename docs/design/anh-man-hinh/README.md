# Ảnh màn hình theo 20 UC

- Chụp ngày 26/12/2026 bằng Playwright (Chromium, 1440×900) trên web chạy thật: backend nối PostgreSQL 16 với DB demo mới (`npm run seed` + `npm run seed:demo`), frontend `VITE_AUTH_MODE=http`.
- Thứ tự chụp theo `docs/handoff/kich-ban-demo.md`. Tên file bắt đầu bằng mã UC mới (`docs/handoff/rut-gon-20uc.md` mục 1).

| Ảnh | Màn | Vai trò |
| --- | --- | --- |
| `UC01-dang-ky.png` | Trang đăng ký | Khách |
| `UC02-dang-nhap.png` | Trang đăng nhập | Khách |
| `UC03-ho-so-doi-mat-khau.png` | Hồ sơ và đổi mật khẩu | Hội viên |
| `UC04-1-danh-muc-goi.png`, `UC04-2-chi-tiet-goi.png` | Danh mục gói, chi tiết gói | Khách |
| `UC05-sua-goi-tap.png` | Sửa gói tập | Admin |
| `UC06-1-mua-goi-bao-gia.png`, `UC06-2-don-cho-thanh-toan.png` | Báo giá; đơn chờ trả tiền mặt | Hội viên |
| `UC07-tong-quan-hoi-vien.png` | Tổng quan có gói Gym và gói PT | Hội viên |
| `UC08-thu-tien-bao-lech.png` | Thu tiền mặt, nhập sai số tiền bị báo lệch | Quầy |
| `UC09-don-da-thanh-toan-bien-lai.png` | Đơn đã thanh toán, biên lai | Hội viên |
| `UC10-check-in-canh-bao-sap-het-han.png` | Check-in thành công, cảnh báo gói còn 5 ngày | Quầy |
| `UC11-check-in-bi-chan-check-out.png` | Check-in bị chặn vì đang trong phòng, nút Check-out | Quầy |
| `UC12-1-danh-sach-hoi-vien.png`, `UC12-2-chi-tiet-hoi-vien.png` | Danh sách và chi tiết hội viên | Quầy |
| `UC13-them-hoi-vien.png` | Thêm hội viên kèm mật khẩu ban đầu | Quầy |
| `UC14-1-danh-sach-pt.png`, `UC14-2-ho-so-pt.png` | Danh sách PT, hồ sơ PT | Hội viên |
| `UC15-dat-lich-pt.png` | Đặt lịch với PT | Hội viên |
| `UC16-pt-dong-y-tu-choi.png` | Lịch chờ có nút Đồng ý, Từ chối | PT |
| `UC17-lich-tap.png` | Danh sách lịch tập | Hội viên |
| `UC18-xac-nhan-buoi-tap.png` | Xác nhận buổi tập (Đã tập hoặc Vắng mặt) | PT |
| `UC19-khoa-tai-khoan.png` | Khóa tài khoản | Admin |
| `UC20-tong-quan-admin.png` | Tổng quan Admin, doanh thu | Admin |
