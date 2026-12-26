# Ảnh màn hình theo 20 UC

- Chụp ngày 26–27/12/2026 bằng Playwright (Chromium) trên web chạy thật: backend nối PostgreSQL 16 với DB demo mới (`npm run seed` + `npm run seed:demo`), frontend `VITE_AUTH_MODE=http`. Máy tính 1440×900; điện thoại 390×844.
- Thứ tự chụp theo `docs/handoff/kich-ban-demo.md`, nên các ảnh nối tiếp nhau (ví dụ đơn ở UC06 được quầy thu tiền ở UC08, hiện biên lai ở UC09). Tên file bắt đầu bằng mã UC mới (`docs/handoff/rut-gon-20uc.md` mục 1).
- Tổng 50 ảnh: mỗi UC 1–4 ảnh cho các trạng thái chính, cộng 3 ảnh giao diện điện thoại.

| UC | Ảnh | Nội dung | Vai trò |
| --- | --- | --- | --- |
| UC01 | `UC01-1-dang-ky`, `UC01-2-sau-dang-ky-chua-co-goi` | Form đăng ký; vào trang hội viên, chưa có gói | Khách |
| UC02 | `UC02-1-dang-nhap`, `UC02-2-sai-mat-khau` | Đăng nhập; nhập sai mật khẩu bị báo lỗi | Khách |
| UC03 | `UC03-ho-so-doi-mat-khau` | Hồ sơ và đổi mật khẩu | Hội viên |
| UC04 | `UC04-1-danh-muc-goi`, `UC04-2-loc-goi`, `UC04-4-chi-tiet-goi` | Danh mục gói, lọc theo tên, chi tiết gói | Khách |
| UC05 | `UC05-1-danh-sach-goi-tap`, `UC05-2-sua-goi-tap`, `UC05-3-them-goi-moi` | Quản lý gói: danh sách, sửa, thêm | Admin |
| UC06 | `UC06-1-mua-goi-bao-gia`, `UC06-2-don-cho-thanh-toan`, `UC06-3-quay-mua-goi-ho` | Báo giá; đơn chờ trả tiền mặt; quầy mua gói hộ | Hội viên, Quầy |
| UC07 | `UC07-1-tong-quan-hoi-vien`, `UC07-2-chi-tiet-goi-pt-so-buoi`, `UC07-3-so-buoi-sau-khi-tap` | Tổng quan có gói; chi tiết gói PT; số buổi giảm sau khi PT xác nhận | Hội viên |
| UC08 | `UC08-1-danh-sach-cho-thu-tien`, `UC08-2-thu-tien-bao-lech` | Đơn chờ thu tiền; nhập sai số tiền bị báo lệch | Quầy |
| UC09 | `UC09-don-da-thanh-toan-bien-lai` | Đơn đã thanh toán, biên lai | Hội viên |
| UC10 | `UC10-check-in-canh-bao-sap-het-han` | Check-in thành công, cảnh báo gói còn 5 ngày | Quầy |
| UC11 | `UC11-1-check-in-bi-chan-check-out`, `UC11-2-hoi-vien-tu-check-out` | Check-in bị chặn vì đang trong phòng; hội viên tự check-out | Quầy, Hội viên |
| UC12 | `UC12-1-danh-sach-hoi-vien`, `UC12-2-chi-tiet-hoi-vien`, `UC12-3-admin-danh-sach-hoi-vien` | Danh sách, chi tiết hội viên (quầy và Admin) | Quầy, Admin |
| UC13 | `UC13-1-them-hoi-vien`, `UC13-2-sua-ho-so-hoi-vien` | Thêm hội viên kèm mật khẩu ban đầu; sửa hồ sơ | Quầy |
| UC14 | `UC14-1-danh-sach-pt`, `UC14-2-ho-so-pt` | Danh sách PT, hồ sơ PT | Hội viên |
| UC15 | `UC15-dat-lich-pt` | Đặt lịch với PT | Hội viên |
| UC16 | `UC16-1-pt-lich-cho-dong-y`, `UC16-2-pt-tu-choi-nhap-ly-do`, `UC16-3-pt-da-dong-y`, `UC16-4-hoi-vien-huy-lich` | Lịch chờ có nút Đồng ý, Từ chối; nhập lý do từ chối; đã đồng ý; hội viên hủy lịch | PT, Hội viên |
| UC17 | `UC17-1-lich-tap-danh-sach`, `UC17-2-lich-tap-theo-tuan`, `UC17-3-pt-lich-tap` | Lịch tập dạng danh sách, theo tuần; lịch của PT | Hội viên, PT |
| UC18 | `UC18-1-xac-nhan-buoi-tap`, `UC18-2-buoi-tap-da-hoan-thanh` | Xác nhận buổi tập (Đã tập hoặc Vắng); sau khi xác nhận | PT |
| UC19 | `UC19-1-danh-sach-tai-khoan`, `UC19-2-tao-tai-khoan`, `UC19-3-khoa-tai-khoan`, `UC19-4-sua-ho-so-pt` | Tài khoản: danh sách, tạo, khóa; sửa hồ sơ PT | Admin |
| UC20 | `UC20-1-tong-quan-admin`, `UC20-2-giao-dich`, `UC20-3-thong-bao-hoi-vien` | Tổng quan và doanh thu; giao dịch; thông báo | Admin, Hội viên |
| Điện thoại | `MOBILE-1-danh-muc-goi`, `MOBILE-2-tong-quan-hoi-vien`, `MOBILE-3-quay-danh-sach-hoi-vien` | Giao diện dưới 768px: menu thành nút, bảng thành thẻ | |
