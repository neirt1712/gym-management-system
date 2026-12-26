# Kịch bản demo theo vai trò (bản 20 UC)

- **Người viết:** Sơn (FE Lead), cùng Claude. Viết lại ngày 26/12/2026 theo bản rút gọn 20 UC (`docs/handoff/rut-gon-20uc.md`).
- **Dữ liệu:** đã chạy `npm run seed` và `npm run seed:demo` trong `backend/` (dữ liệu tả ở đầu `backend/prisma/seed-demo.ts`). Mật khẩu mọi tài khoản mẫu là `SEED_DEFAULT_PASSWORD` trong `backend/.env` (script `chay-demo.bat` đặt sẵn là `Demo@123`).
- **Máy khác chạy demo:** cài Node.js 20+ và Docker Desktop (hoặc PostgreSQL 16), clone repo, bấm đúp `chay-demo.bat` ở thư mục gốc. Script tự tạo `backend/.env`, tạo bảng, nạp dữ liệu, bật backend và frontend rồi mở trình duyệt.
- **Trước buổi demo:** dữ liệu demo nên mới nạp (DB sạch). `seed:demo` chạy lại không nhân đôi nhưng không trả các bản ghi đã đổi về như cũ. Frontend đặt `VITE_AUTH_MODE=http`.
- **Thời lượng:** khoảng 10 phút, 4 phần. Mỗi vai trò một cửa sổ trình duyệt riêng (hoặc cửa sổ ẩn danh) để giữ phiên đăng nhập.
- **Không còn trong bản 20 UC:** VNPay, mã QR và camera, bảo lưu, quên mật khẩu qua email, đề xuất giờ khác, khung giờ rảnh của PT, kế hoạch và ghi chú tập, lớp học, xuất Excel, gửi thông báo hàng loạt.

## Tài khoản dùng trong demo

| Vai trò | SĐT | Có sẵn gì |
| --- | --- | --- |
| Quản trị | `0900000001` | |
| Quầy | `0900000011` | |
| PT Lý Hoàng Nam (tăng cơ) | `0900000021` | 4 lịch với hội viên `0910000001` |
| Hội viên Trần Thị Bình | `0910000001` | Gói Gym và gói PT 12 buổi. 4 lịch PT: 1 đã tập (3 ngày trước), 1 hôm qua đã chốt nhưng PT chưa xác nhận, 1 đã chốt (2 ngày tới), 1 chờ PT đồng ý (4 ngày tới) |
| Hội viên Lê Minh Chi | `0910000002` | Đang trong phòng tập (chưa check-out) |
| Hội viên Phạm Thu Dũng | `0910000003` | Gói Gym còn 5 ngày |
| Hội viên Hoàng Đức Giang | `0910000004` | Gói Gym 12 tháng |
| Hội viên Vũ Ngọc Hà | `0910000005` | Chưa có gói (khách hàng) |

## Phần 1. Khách mua gói, trả tiền mặt (UC01, UC04, UC06–UC09), khoảng 3 phút

1. Mở `http://localhost:5173`: tự chuyển sang **Danh mục gói**. Lọc theo loại Gym hoặc PT, khoảng giá. Bấm tên một gói để xem chi tiết (UC04).
2. **Đăng ký** tài khoản mới, bỏ trống email (UC01). Vào thẳng trang hội viên, thấy chưa có gói.
3. Chọn gói **Gym 1 tháng** → **Mua gói**: chọn ngày bắt đầu, ngày kết thúc do backend tính → **Tạo đơn** → thấy "Đã tạo đơn" → **Xem đơn**: đơn chờ thanh toán, có hạn trả tiền, câu hướng dẫn "Ra quầy, đọc số điện thoại để trả tiền mặt trước hạn" (UC06).
4. Cửa sổ quầy (`0900000011`) → **Thanh toán** → thấy đơn vừa tạo → **Thu tiền**. Nhập sai số tiền một lần để thấy báo lệch, rồi nhập đúng (UC08).
5. Quay lại cửa sổ hội viên: đơn thành **Đã thanh toán**, có số biên lai và nút in (UC09). **Tổng quan** đã có gói đang hiệu lực (UC07).

Điểm để giải thích: gói hội viên chỉ sinh ra khi quầy xác nhận tiền; đơn chụp lại giá và thời hạn lúc mua.

## Phần 2. Quầy (UC10–UC13), khoảng 2 phút

1. **Check-in** bằng SĐT `0910000003`: thành công, kèm cảnh báo gói sắp hết hạn (UC10).
2. Check-in `0910000002`: bị chặn vì đang trong phòng → **Check-out** rồi check-in lại (UC11).
3. **Hội viên** → tìm `0910000005` → mở chi tiết: chưa có gói → **Mua gói hộ** → chọn gói → **Tạo đơn** → **Thu tiền ngay** (UC12, UC06, UC08).
4. **Thêm hội viên**: nhập họ tên, SĐT, **mật khẩu ban đầu** → khách đăng nhập được ngay bằng SĐT và mật khẩu đó. Trong chi tiết, **Sửa hồ sơ** đổi tên (UC13).
5. Hội viên `0910000002` đăng nhập → **Tổng quan**: thấy đang trong phòng → **Check-out** tự làm (UC11).

## Phần 3. Lịch tập với PT (UC14–UC18), khoảng 3 phút

1. Hội viên Bình (`0910000001`) mở `http://localhost:5173/trainers` (link **Huấn luyện viên** ở đầu trang công khai) → mở hồ sơ PT Lý Hoàng Nam (UC14).
2. **Lịch tập**: thấy 4 lịch với trạng thái khác nhau, có tab **Theo tuần** (UC17). Ở **Tổng quan**, bấm vào gói PT 12 buổi: thấy "Còn x/12 buổi" (UC07).
3. **Đặt lịch với PT**: chọn gói PT 12 buổi, PT Lý Hoàng Nam, một giờ trong tuần tới → "Đã gửi yêu cầu đặt lịch". Lịch mới ở trạng thái chờ PT đồng ý (UC15).
4. Cửa sổ PT (`0900000021`) → **Lịch tập** → mở lịch vừa đặt → **Đồng ý** → lịch thành **Đã chốt**. Mở lịch chờ có sẵn (4 ngày tới) → **Từ chối**, nhập lý do (UC16). Các nút hiện theo `allowedActions` từ backend.
5. PT mở lịch **hôm qua** (đã chốt, đã qua giờ) → **Xác nhận buổi tập** → chọn **Đã tập** hoặc **Vắng mặt** → lưu (UC18). Hội viên mở lại gói PT: số buổi còn lại giảm 1.
6. Hội viên mở lịch đã chốt sắp tới → **Hủy lịch** (lý do không bắt buộc) → PT thấy lịch bị hủy. Chuông thông báo của hai bên có tin mới (UC16, UC20).

Điểm để giải thích: số buổi không lưu thành cột. Đã tập = COMPLETED + NO_SHOW; còn lại = tổng − đã tập; có thể đặt = còn lại − đang chờ và đã chốt. Không đặt được hai buổi trùng giờ (ràng buộc EXCLUDE trong PostgreSQL).

## Phần 4. Quản trị (UC05, UC19, UC20), khoảng 2 phút

1. **Tổng quan**: số liệu chính và doanh thu theo ngày; chọn khoảng ngày khác → số liệu đổi theo (UC20).
2. **Giao dịch**: lọc trạng thái **Thành công** → thấy đơn ở phần 1 và người thu tiền.
3. **Gói tập**: sửa giá một gói → mở lại đơn cũ ở phần 1, giá không đổi (UC05).
4. **Tài khoản**: tạo một tài khoản quầy mới. **Khóa** một tài khoản (lý do không bắt buộc) → tài khoản đó đăng nhập bị chặn → **Mở khóa** (UC19). Admin không thấy nút khóa trên tài khoản của chính mình.
5. **Huấn luyện viên**: sửa hồ sơ PT (chuyên môn, số năm kinh nghiệm).
6. (Tùy chọn) thu nhỏ trình duyệt dưới 768px: menu thành nút, bảng thành thẻ, nút chính dính đáy màn.

## Nếu có sự cố

- Không đăng nhập được: kiểm tra backend `http://localhost:3000/api/v1/health` và `VITE_AUTH_MODE=http`.
- Dữ liệu lệch so với kịch bản: chạy lại `npm run seed:demo` trong `backend/`, hoặc tạo DB mới rồi chạy `chay-demo.bat`.
- Lỗi màn hình: đọc mã yêu cầu (requestId) ở phần chi tiết lỗi, ghi lại để tra log backend.
