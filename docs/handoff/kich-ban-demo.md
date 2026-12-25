# Kịch bản demo theo vai trò

- **Người viết:** Sơn (FE Lead), cùng Claude, ngày 17/12/2026.
- **Dữ liệu:** backend chạy theo `INSTALL.md`, đã chạy `npm run seed` và `npm run seed:demo` (dữ liệu tả ở đầu `backend/prisma/seed-demo.ts`). Mật khẩu mọi tài khoản là `SEED_DEFAULT_PASSWORD` trong `backend/.env`.
- **Máy khác chạy demo:** cài Node.js 20+ và Docker Desktop (hoặc PostgreSQL 16), clone repo, bấm đúp `chay-demo.bat` ở thư mục gốc. Script tự tạo `backend/.env`, tạo bảng, nạp dữ liệu, bật backend và frontend rồi mở trình duyệt.
- **Trước buổi demo:** dùng script đặt lại dữ liệu demo của Triển (`backend/scripts/reset-demo-db.ps1`, cần Docker) để dữ liệu về đúng trạng thái dưới đây. Chạy `seed:demo` lần hai trên DB đã dùng sẽ báo lỗi trùng khóa ở `check_ins`. Frontend đặt `VITE_AUTH_MODE=http`. Mở sẵn MailHog `http://localhost:8025`.
- **Thời lượng:** khoảng 15 phút, 5 phần. Mỗi phần một người điều khiển, một cửa sổ trình duyệt riêng (hoặc cửa sổ ẩn danh) để giữ phiên của từng vai trò.
- **Đã chạy thử tự động trên backend thật ngày 25/12/2026** (Playwright, 28 bước): cả 5 phần chạy được. Các bước dưới đây đã sửa theo kết quả chạy thử. Chưa thử: VNPay, quét QR bằng camera, email quên mật khẩu.

## Tài khoản dùng trong demo

| Vai trò | SĐT | Có sẵn gì (seed demo) |
| --- | --- | --- |
| Quản trị | `0900000001` | |
| Quầy | `0900000011` | |
| PT | `0900000021` | Khung giờ rảnh 18:00–21:00, 4 tuần tới; kế hoạch tập và 2 ghi chú cho hội viên `0910000001` |
| PT Yoga | `0900000023` | 3 lớp sắp tới, 1 lớp đã hủy |
| Hội viên Trần Thị Bình (gọi tắt An trong kịch bản) | `0910000001` | Gói Gym + PT 12 buổi; 3 lịch PT (1 đã tập, 1 đã chốt, 1 chờ PT trả lời) |
| Hội viên Lê Minh Chi | `0910000002` | Đang trong phòng (chưa check-out) |
| Hội viên Phạm Thu Dũng | `0910000003` | Gói Gym còn 5 ngày |
| Hội viên Hoàng Đức Giang (gọi tắt Dung) | `0910000004` | Gói 12 tháng kèm lớp, đã đăng ký 2 lớp |
| Hội viên Vũ Ngọc Hà | `0910000005` | Gói đang bảo lưu 10 ngày |

## Phần 1. Khách và mua gói (UC01, UC07, UC09, UC12–UC14), khoảng 4 phút

1. Mở `http://localhost:5173`: tự chuyển sang **Danh mục gói**. Lọc theo loại Gym/PT, mức giá, thời hạn. Tick **So sánh** ở 2 gói → bấm **So sánh** để xem cạnh nhau. Bấm tên gói để mở trang chi tiết.
2. **Đăng ký** tài khoản mới (SĐT chưa dùng, bỏ trống email). Vào thẳng trang hội viên, thấy "Bạn chưa có gói nào".
3. Chọn gói Gym 1 tháng → **Mua gói**: chọn ngày bắt đầu, ngày kết thúc do BE tính → chọn **Tiền mặt** → mở đơn, thấy "Chờ thanh toán tại quầy".
4. Cửa sổ quầy (`0900000011`): **Thanh toán** → thấy đơn vừa tạo → **Thu tiền**, nhập đúng số tiền. Nhập sai một lần trước để thấy báo lệch.
5. Quay lại cửa sổ hội viên: đơn thành **Đã thanh toán**, có số biên lai, nút in; trang Tổng quan có gói và mã QR.
6. (Nếu có mạng và cấu hình VNPay) mua thêm một gói bằng VNPay sandbox: trang kết quả tự đọc trạng thái đơn, không tự báo đã trả.

## Phần 2. Quầy (UC11, UC16–UC20, Q15), khoảng 3 phút

1. **Check-in** bằng SĐT `0910000003`: check-in thành công, kèm cảnh báo gói sắp hết hạn. (Máy có camera) bấm **Quét bằng camera**, đưa mã QR của hội viên lên.
2. Check-in `0910000002`: bị chặn vì đang trong phòng → **Check-out** rồi check-in lại.
3. **Hội viên** → tìm `0910000001` → chi tiết: bấm **Bảo lưu** ở gói **PT 12 buổi**, 7 ngày: bị chặn vì gói này còn lịch PT sắp tới (thông báo đếm số lịch vướng). Bảo lưu chỉ xét lịch của chính gói đó, nên bảo lưu gói Gym của An sẽ thành công; nếu lỡ bảo lưu thì bấm **Mở lại gói** để trả dữ liệu về như cũ.
4. Tìm `0910000005` → gói đang bảo lưu → **Mở lại gói** (xác nhận).
5. **Thêm hội viên** tại quầy (không email) → trong chi tiết bấm **Kích hoạt tài khoản**, khách tự gõ mật khẩu → đăng nhập được bằng tài khoản đó.
6. Trong chi tiết hội viên: **Sửa hồ sơ** (đổi SĐT), xem **Lịch sử ra vào** và **Lịch PT sắp tới**; bấm **Đặt lịch PT hộ** cho An.
7. Hội viên `0910000002` → **Tổng quan**: thấy "Bạn đang trong phòng" → **Check-out**.

## Phần 3. Lịch PT và theo dõi tập (UC22–UC30), khoảng 4 phút

1. Hội viên An (`0910000001`) → **Lịch tập**: thấy 3 lịch với trạng thái khác nhau; mở tab **Theo tuần** → **Đặt lịch** với PT `0900000021` trong khung 18:00–21:00.
2. PT (`0900000021`) → **Lịch tập** → mở lịch vừa đặt → **Đề xuất giờ khác** (nút hiện theo `allowedActions`).
3. Hội viên → đồng ý đề xuất → lịch thành **Đã chốt**. Chuông thông báo của hai bên có tin mới (biểu tượng theo loại).
4. (Tùy chọn) mở cùng một lịch ở hai cửa sổ, bấm ở cửa sổ cũ sau khi cửa sổ kia đã đổi lịch: màn báo lịch đã thay đổi và tự tải lại (`STALE_VERSION`).
5. PT → **Hội viên phụ trách**: dòng của An ghi "Còn x/12 buổi" → **Xem kế hoạch** → **Ghi chú**, chọn kế hoạch, nhập tiến độ 40% → tiến độ kế hoạch cập nhật.
6. Hội viên An → **Kế hoạch tập**: thấy kế hoạch và ghi chú vừa thêm, không có nút sửa.

## Phần 4. Lớp học (UC36–UC38), khoảng 2 phút

1. Admin → **Lớp học** → **Tạo lớp** (chọn PT Yoga, sức chứa 2, hạn hủy 120 phút).
2. Hội viên Dung (`0910000004`) → **Lớp học**: đăng ký lớp vừa tạo; lớp "Yoga phục hồi" ghi "Còn 0/1 chỗ" (Dung đã chiếm chỗ đó; hội viên khác sẽ thấy nút "Lớp đã đủ chỗ" bị khóa). Sang **Lớp của tôi**, hủy đăng ký một lớp còn trong hạn.
3. Hội viên An (gói không kèm lớp) đăng ký: bị chặn, báo gói không có quyền lớp học.
4. Admin → **Xem đăng ký** của lớp → thấy Dung. Quầy (**Lớp học**) và PT Yoga (**Lớp dạy**) cũng xem được, không có nút sửa. Admin **Hủy lớp** → Dung nhận thông báo lớp bị hủy.

## Phần 5. Admin (UC08, UC31–UC35, UC39–UC43), khoảng 2 phút

1. **Tổng quan**: 4 số liệu, doanh thu theo ngày/tháng, gói bán chạy, gói sắp hết hạn (thấy Chi). Chọn khoảng ngày → số liệu đổi.
2. **Xuất Excel** → Doanh thu: tải file, mở cho xem tên cột tiếng Việt.
3. **Giao dịch**: lọc Tiền mặt + Thành công → thấy đơn ở phần 1 và người thu.
4. **Gửi thông báo** cho Hội viên → xác nhận → "Đã gửi tới N người nhận" → hội viên thấy tin trong chuông.
5. **Gói tập**: sửa giá một gói → mở lại đơn cũ của hội viên, giá không đổi (đơn chụp điều khoản lúc mua).
6. **Hội viên** (Admin dùng chung màn của quầy): tìm `0910000001`, mở chi tiết.
7. **Tài khoản**: khóa một tài khoản (bắt buộc lý do) → tài khoản đó đăng nhập bị chặn. **Sửa** một tài khoản nhân viên; **Huấn luyện viên** → **Sửa hồ sơ** PT.
8. (Tùy chọn) thu nhỏ trình duyệt dưới 768px: bảng thành thẻ, nút chính dính đáy màn.

## Nếu có sự cố

- Không đăng nhập được: kiểm tra backend `http://localhost:3000/api/v1/health` và `VITE_AUTH_MODE=http`.
- Dữ liệu lệch so với kịch bản: chạy lại `npm run seed:demo` trong `backend/`.
- Lỗi màn hình: đọc mã yêu cầu (requestId) ở phần chi tiết lỗi, ghi lại để tra log backend.
