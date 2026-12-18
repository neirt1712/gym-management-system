# Rà soát backend tuần 8 (28/11/2026)

- **Ai làm:** Triển (cùng Claude). **Ai đọc:** cả nhóm; Huy Trường dùng cho test, báo cáo cuối kỳ.
- **Nhánh:** `trienw8-be-hoan-thien`. Theo `be-plan.md` tuần 8: rà kiểm tra sở hữu mọi `{id}`, rate limit, helmet, EXPLAIN, index.

## 1. Kiểm tra quyền sở hữu ở mọi endpoint có `{id}`

39 endpoint có `{id}`. Quy ước (`common/ownership`): không có quyền với tài nguyên thì `404 NOT_FOUND`, không lộ tài nguyên có tồn tại;
sai vai trò thì `403` từ `@Roles`.

| Nhóm | Endpoint | Ai gọi được | Kiểm "của mình" ở đâu | Kết quả |
| --- | --- | --- | --- | --- |
| Lịch PT | `GET /appointments/{id}`, `proposals`, `accept`, `reject`, `complete` | Hội viên, PT của lịch; Staff, Admin | `loadVisible` → `assertOwnership(member, trainer)` trước mọi xử lý; `complete` thêm kiểm PT của lịch | Đúng |
| Check-in | `POST /check-ins/{id}/checkout` | Hội viên (lượt của mình), Staff, Admin | Lọc `member.userId = user.id` khi là MEMBER | Đúng |
| Lớp học | `GET /classes/{id}` | Công khai | Không cần; `myEnrollment` chỉ của người gọi | Đúng |
| Lớp học | `POST /classes/{id}/enrollments`, `DELETE .../me` | Hội viên | Luôn dùng `members.id` của người gọi | Đúng |
| Lớp học | `GET /classes/{id}/enrollments` | Admin, Staff, PT dạy lớp | PT không dạy lớp → 404 | Đúng |
| Hội viên | `GET /members/{id}` | Staff, Admin, PT phụ trách | PT không phụ trách → 404 (quyết định 16) | Đúng |
| Hội viên | `PATCH /members/{id}`, `POST .../reset-password` | Staff, Admin | Theo vai trò | Đúng |
| Thông báo | `PATCH /notifications/{id}/read` | Mọi người đăng nhập | Lọc `userId = user.id` | Đúng |
| Đơn, thanh toán | `GET /orders/{id}`, `cancel`, `POST /orders/{id}/payments`, `GET /payments/{id}` | Hội viên (của mình), Staff, Admin | `assertOwnership(memberUserId)`; Staff chỉ xem giao dịch trong ngày (quyết định 19) | Đúng |
| Gói hội viên | `GET /subscriptions/{id}` | Hội viên (của mình), Staff, Admin | `assertOwnership(memberUserId)` | Đúng |
| Gói hội viên | `freeze`, `unfreeze` | Staff, Admin | Theo vai trò | Đúng |
| PT | `PUT /trainers/{id}/availability`, `GET /trainers/{id}/members` | PT (chính mình), Admin | `findOwnOrThrow`: PT khác → 404 | Đúng |
| Theo dõi tập | `GET/POST /members/{id}/training-*`, `PATCH /training-plans/{id}` | Hội viên (xem của mình), PT phụ trách, Admin (chỉ xem) | `assertCanRead`, `assertInCharge`; sửa kế hoạch chỉ PT đã lập | Đúng |
| Gói, tài khoản, PT | `PATCH /packages/{id}`, `/users/{id}*`, `PATCH /trainers/{id}` | Admin | Theo vai trò | Đúng |

Không phát hiện lỗ hổng. Mọi ca "người khác gọi" đều có test e2e (ví dụ `classes.e2e-spec.ts`, `training.e2e-spec.ts`).

## 2. Bảo mật chung

| Việc | Cách làm | Test |
| --- | --- | --- |
| Header bảo mật | `helmet` trong `app.setup.ts`; cho phép FE khác cổng hiển thị ảnh `/uploads` (`Cross-Origin-Resource-Policy: cross-origin`) | `security.e2e-spec.ts` |
| Giới hạn request | `ThrottlerGuard` toàn cục: 300 request/phút/IP (`RATE_LIMIT_PER_MINUTE`), quá thì `429 RATE_LIMITED` đúng định dạng lỗi chung. IPN VNPay không giới hạn | `security.e2e-spec.ts` |
| Đăng nhập sai | Khóa tạm 15 phút sau 5 lần sai (có từ tuần 2) | `auth.e2e-spec.ts` |
| Quên mật khẩu | 3 lần / 15 phút / SĐT; token chỉ lưu hash SHA-256, dùng 1 lần, hạn 30 phút | `password-broadcast.e2e-spec.ts` |
| requestId | Mọi lỗi có `requestId` (có từ tuần 1) | Các e2e |

## 3. EXPLAIN và index cho báo cáo

DB thử: 60 000 đơn và 60 000 thanh toán trong 3 năm, Postgres 16, truy vấn khoảng 1 tháng.

| Truy vấn | Trước | Sau | Index thêm (migration `report_indexes`) |
| --- | --- | --- | --- |
| Doanh thu (`GET /reports/revenue`) | 13,3 ms, quét cả bảng `payments` | 2,1 ms | `payments(status, paid_at)` |
| Gói bán chạy (`GET /reports/overview`) | 7,1 ms, quét cả bảng `orders` | 0,9 ms | `orders(status, paid_at)` |
| Hội viên mới (`GET /reports/overview`) | 11,2 ms | ~14 ms (không đổi) | Không: phải gom mọi đơn PAID theo hội viên; chấp nhận ở quy mô phòng gym |

Các job đọc `subscriptions(status, ends_on)` và `appointments(status, starts_at)` chạy theo phút/giờ với vài trăm dòng, chưa cần index thêm.
