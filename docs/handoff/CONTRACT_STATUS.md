# Trạng thái hợp đồng API theo nhóm endpoint

- **Ai cập nhật:**
  - Triển: cột "openapi" khi viết xong yaml.
  - BE (người làm): cột "BE" khi endpoint chạy trên staging.
  - Sơn hoặc Bằng: cột "FE" khi chuyển màn sang API thật.
- **Ai đọc:** FE trước khi bắt đầu màn (`/team-start`), Huy Trường trước khi test.

Giá trị:
- **openapi:** Chưa có / v0.1 / Đủ.
- **BE:** Chưa / Đang làm / Real (chạy trên staging) / Changed (vừa đổi, xem CR).
- **FE:** Chưa / Mock / Real.

**Ghi chú 26/12 (Sơn, rút gọn 20 UC, CR-001):** nhánh `tsonw11-rut-gon-20uc` còn **48 endpoint**. BE và FE đều **Changed** so với `openapi.yaml` hiện tại: bỏ lớp học, kế hoạch tập, khung giờ rảnh, đề xuất lịch, bảo lưu, VNPay, QR, quên mật khẩu, ảnh đại diện, đổi vai trò, xuất Excel, gửi thông báo, gói sắp hết hạn; lịch PT đổi sang accept/reject/cancel/complete không có `version`. Danh sách đầy đủ ở CR-001. openapi: chờ Triển nâng lên 0.3.0, rồi FE chạy `gen:api`. Bảng dưới giữ theo bản 76 API để đối chiếu.

**Cập nhật 26/12 (Triển):** cột openapi của bản 20 UC là **Đủ (0.3.0)** cho cả 48 endpoint, khớp code (nhánh `trienw11-openapi-030`, chờ merge). Thay đổi xem `docs/api/CHANGELOG.md` mục 0.3.0. Sau khi merge FE chạy `npm run gen:api`.

| Nhóm (theo `docs/spec/api-v3.md`) | Số API | openapi | BE | FE | Hẹn BE xong |
| --- | --- | --- | --- | --- | --- |
| Xác thực | 7 | Đủ | Đang làm (đủ 7 API gồm quên/đặt lại mật khẩu; e2e xanh 28/11, nhánh `trienw8-be-con-lai`, chờ merge sau PR #26) | Mock | 14/10 (Triển); quên mật khẩu 20/11 (Hồng Anh) |
| Hồ sơ | 3 | Đủ | Đang làm (nhánh `tsonw4-tich-hop`, e2e xanh 10/11, chờ merge PR #26) | Mock | 14/10 (Triển) |
| Gói | 4 | Đủ | Đang làm (đủ 4 API, chờ PR `honganhw3-packages`; Real khi có staging 27/10) | Real (danh mục `/packages`, quản trị `/admin/packages`, 08/11) | 16/10 (Hồng Anh) |
| Đơn hàng | 5 | Đủ | Đang làm (nhánh `tsonw4-tich-hop`, e2e xanh 10/11, chờ merge PR #26) | Mock | 21/10 (Triển) |
| Thanh toán | 5 | Đủ | Đang làm (nhánh `tsonw4-tich-hop`, e2e xanh 10/11, chờ merge PR #26) | Mock | Tiền mặt 23/10; VNPay 28/10 (Triển) |
| Gói hội viên | 4 | Đủ | Đang làm (đủ 4 API gồm bảo lưu, mở lại; e2e xanh 28/11, nhánh `trienw8-be-con-lai`, chờ merge sau PR #26) | Mock | Đọc 23/10 (Triển); bảo lưu 13/11 (Hồng Anh) |
| Check-in | 3 | Đủ | Đang làm (code xong 08/11, nhánh `tsonw4-tich-hop`, e2e xanh 10/11, chờ merge PR #26) | Mock (màn xong 08/11 theo openapi, chờ BE) | 23/10 (Hồng Anh) |
| Hội viên | 4 | Đủ | Đang làm (đủ 4 API + đặt lại mật khẩu tại quầy Q15; e2e xanh 28/11, nhánh `trienw8-be-con-lai`, chờ merge sau PR #26) | Real (màn quầy, 08/11) | 21/10 (Hồng Anh) |
| PT | 6 | Đủ | Đang làm (code xong 08/11, nhánh `tsonw4-tich-hop`, e2e xanh 10/11, chờ merge PR #26) | Mock (màn xong 08/11 theo openapi, chờ BE) | 04/11 (Hồng Anh) |
| Lịch PT | 7 | Đủ | Đang làm (code xong 08/11, nhánh `tsonw4-tich-hop`, e2e xanh 10/11, chờ merge PR #26) | Mock (màn xong 08/11 theo openapi, chờ BE) | 06/11; complete 12/11 (Triển) |
| Theo dõi tập | 5 | Đủ | Đang làm (đủ 5 API; e2e xanh 28/11, nhánh `trienw8-be-con-lai`, chờ merge sau PR #26) | Mock (màn xong 18/12 theo openapi 0.2.3, chưa thử trên backend thật) | 13/11 (Hồng Anh) |
| Tài khoản | 6 | Đủ | Đang làm (code xong 08/11, nhánh `tsonw4-tich-hop`, e2e xanh 10/11, chờ merge PR #26) | Mock (màn xong 08/11 theo openapi, chờ BE) | 16/10 (Hồng Anh) |
| Lớp học | 7 | Đủ | Đang làm (đủ 7 API; e2e xanh 28/11, nhánh `trienw8-be-con-lai`, chờ merge sau PR #26) | Mock (màn xong 18/12 theo openapi 0.2.3, chưa thử trên backend thật) | 20/11 (Triển) |
| Báo cáo | 4 | Đủ | Đang làm (đủ 4 API gồm xuất Excel; e2e xanh 28/11, nhánh `trienw8-be-con-lai`, chờ merge sau PR #26) | Mock (màn xong 18/12 theo openapi 0.2.3, chưa thử trên backend thật) | 26/11 (Triển) |
| Thông báo | 3 | Đủ | Đang làm (đủ 3 API gồm broadcast; e2e xanh 28/11, nhánh `trienw8-be-con-lai`, chờ merge sau PR #26) | Mock (màn xong 08/11 theo openapi, chờ BE) | 28/10; broadcast 20/11 (Hồng Anh) |
| Vận hành | 1 | Đủ | Đang làm (`GET /health` có từ PR #21, e2e xanh 28/11) | — | 09/10 (Triển) |
