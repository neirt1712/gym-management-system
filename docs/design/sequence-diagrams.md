# Sơ đồ tuần tự (bản 20 UC)

- **Ai sở hữu:** Sơn (giai đoạn rút gọn), Triển review. **Khi nào cập nhật:** khi luồng hoặc API đổi.
- Viết lại ngày 26/12/2026 theo bản rút gọn 20 UC (`docs/handoff/rut-gon-20uc.md`), bám code backend hiện tại. Bản 44 UC cũ (VNPay, đề xuất giờ khác, kích hoạt tài khoản) xem trong git history.
- Ảnh PNG cho báo cáo: `docs/design/so-do/`. Muốn sửa thì sửa code Mermaid ở đây rồi dán vào mermaid.live để xuất lại ảnh.
- Ký hiệu: `FE` là frontend React, `BE` là backend NestJS, `DB` là PostgreSQL. Mã lỗi kèm HTTP status lấy từ `backend/src/common/errors/codes.ts`.

## 1. Đăng nhập và giữ phiên (UC02)

![Sơ đồ 1](so-do/tuan-tu-1.png)

<details>
<summary>Code Mermaid (sửa hình ở đây)</summary>

```mermaid
sequenceDiagram
    autonumber
    actor U as Người dùng
    participant FE as Frontend
    participant BE as Backend
    participant DB as PostgreSQL
    U->>FE: Nhập SĐT và mật khẩu, bấm Đăng nhập
    FE->>BE: POST /auth/login {phone, password}
    BE->>DB: Tìm users theo phone
    alt Đang bị khóa tạm (locked_until chưa qua)
        BE-->>FE: 429 ACCOUNT_TEMPORARILY_LOCKED (kèm số giây chờ)
    else Không có SĐT này
        BE-->>FE: 401 INVALID_CREDENTIALS
    else Sai mật khẩu
        BE->>DB: failed_login_count + 1
        alt Chưa tới 5 lần
            BE-->>FE: 401 INVALID_CREDENTIALS
        else Lần thứ 5
            BE->>DB: locked_until = bây giờ + 15 phút, đếm lại từ 0
            BE-->>FE: 429 ACCOUNT_TEMPORARILY_LOCKED
        end
    else Tài khoản bị Admin khóa (status = LOCKED)
        BE-->>FE: 403 ACCOUNT_LOCKED
    else Đúng
        BE->>DB: failed_login_count = 0
        BE-->>FE: 200 accessToken (15 phút) + cookie HttpOnly chứa refresh token
        FE->>FE: Giữ access token trong bộ nhớ, chuyển tới trang chính theo vai trò
    end
    Note over FE,BE: Về sau, khi một request bị 401 vì access token hết hạn
    FE->>BE: POST /auth/refresh (trình duyệt tự gửi cookie)
    BE->>DB: Kiểm user còn ACTIVE và token_version khớp
    alt Hợp lệ
        BE-->>FE: accessToken mới + cookie mới
        FE->>BE: Gửi lại các request vừa lỗi (refresh một lần cho nhiều request)
    else Đã khóa tài khoản hoặc đổi mật khẩu (token_version tăng)
        BE-->>FE: 401 UNAUTHENTICATED
        FE-->>U: Báo hết phiên, về trang đăng nhập
    end
```
</details>

## 2. Mua gói và trả tiền mặt tại quầy (UC06, UC08, UC09)

![Sơ đồ 2](so-do/tuan-tu-2.png)

<details>
<summary>Code Mermaid (sửa hình ở đây)</summary>

```mermaid
sequenceDiagram
    autonumber
    actor HV as Hội viên
    actor Q as Nhân viên quầy
    participant FE as Frontend
    participant BE as Backend
    participant DB as PostgreSQL
    HV->>FE: Chọn gói, chọn ngày bắt đầu
    FE->>BE: POST /orders/quote {packageId, startsOn}
    BE-->>FE: Tổng tiền, ngày kết thúc (BE tính, không ghi DB)
    HV->>FE: Bấm Tạo đơn
    FE->>BE: POST /orders
    BE->>DB: INSERT orders (PENDING, chụp giá và thời hạn gói, hạn trả = hết ngày) + payments (PENDING)
    alt Đã có đơn chờ cùng gói (unique một đơn PENDING mỗi hội viên và gói)
        BE-->>FE: 409 PENDING_ORDER_EXISTS (kèm orderId)
    else Tạo được
        BE-->>FE: 201 đơn PENDING
        FE-->>HV: Đã tạo đơn, ra quầy đọc SĐT để trả tiền mặt
    end
    Q->>FE: Mở Thanh toán, chọn khoản đang chờ, nhập số tiền nhận
    FE->>BE: POST /payments/{id}/confirm-cash {receivedAmount}
    alt Số tiền khác số cần thu
        BE-->>FE: 422 CASH_AMOUNT_MISMATCH (kèm expectedAmount)
    else Đúng số tiền
        BE->>DB: BEGIN, SELECT đơn FOR UPDATE
        alt Đơn đã hủy hoặc quá hạn
            BE-->>FE: 409 ORDER_NOT_PENDING
        else Đơn còn chờ
            BE->>DB: payments SUCCESS, orders PAID + receipt_number
            BE->>DB: INSERT subscriptions (từ điều khoản đã chụp trong đơn)
            BE->>DB: INSERT notifications PAYMENT_SUCCESS, COMMIT
            BE-->>FE: 200 payment SUCCESS
        end
    end
    loop Trang chi tiết đơn của hội viên, 5 giây một lần khi đơn còn PENDING
        FE->>BE: GET /orders/{id}
        BE-->>FE: Trạng thái đơn, biên lai khi đã PAID
    end
    FE-->>HV: Đã thanh toán, hiện biên lai
```
</details>

- Gói hội viên chỉ sinh ra khi thanh toán SUCCESS, cùng một transaction với đơn PAID, số biên lai và thông báo.
- Quầy bấm xác nhận hai lần: lần sau trả lại kết quả cũ, không tạo gói lần hai (khóa dòng đơn bằng `FOR UPDATE`).
- Hết ngày mà chưa trả: job 5 phút một lần chuyển đơn `EXPIRED`, khoản tiền chờ thành `FAILED`.

## 3. Check-in và check-out (UC10, UC11)

![Sơ đồ 3](so-do/tuan-tu-3.png)

<details>
<summary>Code Mermaid (sửa hình ở đây)</summary>

```mermaid
sequenceDiagram
    autonumber
    actor HV as Hội viên
    actor Q as Nhân viên quầy
    participant FE as Frontend
    participant BE as Backend
    participant DB as PostgreSQL
    HV->>Q: Đọc số điện thoại
    Q->>FE: Nhập SĐT, bấm Check-in
    FE->>BE: POST /check-ins {phone}
    BE->>DB: Tìm hội viên theo SĐT
    alt Không có hội viên
        BE-->>FE: 404 NOT_FOUND
    else Đang có lượt chưa check-out
        BE-->>FE: 409 ALREADY_CHECKED_IN (kèm checkInId)
    else Không có gói dùng được hôm nay
        BE-->>FE: 422 SUBSCRIPTION_EXPIRED hoặc NO_ACTIVE_SUBSCRIPTION
    else Có gói ACTIVE còn hạn (chọn gói hết hạn sớm nhất)
        BE->>DB: INSERT check_ins (unique: mỗi hội viên một lượt đang mở)
        BE-->>FE: 201 lượt check-in, kèm daysLeft và expiringSoon của gói
        FE-->>Q: Check-in xong, cảnh báo nếu gói còn 7 ngày trở xuống
    end
    alt Hội viên tự check-out
        HV->>FE: Tổng quan, bấm Check-out
        FE->>BE: POST /check-ins/{id}/checkout
        BE->>DB: checked_out_at = now, checkout_type = SELF
    else Quầy check-out hộ
        Q->>FE: Bấm Check-out ở danh sách đang trong phòng
        FE->>BE: POST /check-ins/{id}/checkout
        BE->>DB: checked_out_at = now, checkout_type = STAFF
    else Quên check-out
        BE->>DB: Job 23:59 đóng mọi lượt còn mở, checkout_type = AUTO
    end
```
</details>

- Check-in không trừ buổi PT. Gói PT còn hạn cũng được vào phòng.

## 4. Đặt lịch PT, PT đồng ý hoặc từ chối (UC15, UC16)

![Sơ đồ 4](so-do/tuan-tu-4.png)

<details>
<summary>Code Mermaid (sửa hình ở đây)</summary>

```mermaid
sequenceDiagram
    autonumber
    actor HV as Hội viên
    actor PT as Huấn luyện viên
    participant FE as Frontend
    participant BE as Backend
    participant DB as PostgreSQL
    HV->>FE: Chọn gói PT, PT, giờ bắt đầu, bấm Đặt lịch
    FE->>BE: POST /appointments {subscriptionId, trainerId, startsAt}
    BE->>BE: Kiểm gói PT của mình đang ACTIVE, PT đang nhận lịch, giờ ở tương lai
    alt Giờ nằm ngoài thời hạn gói
        BE-->>FE: 422 OUTSIDE_SUBSCRIPTION_PERIOD
    else Hợp lệ
        BE->>DB: BEGIN, SELECT gói FOR UPDATE, đếm lịch theo trạng thái
        alt Có thể đặt = tổng − đã tập − đang giữ < 1
            BE-->>FE: 422 NO_SESSIONS_AVAILABLE
        else Trùng giờ với lịch đang giữ của PT hoặc của hội viên
            BE-->>FE: 409 SCHEDULE_CONFLICT
        else Còn buổi, không trùng
            BE->>DB: INSERT appointments (PENDING), notifications cho PT, COMMIT
            BE-->>FE: 201 lịch PENDING, allowedActions của hội viên = [CANCEL]
        end
    end
    PT->>FE: Mở lịch (nút theo allowedActions = [ACCEPT, REJECT])
    alt PT đồng ý
        FE->>BE: POST /appointments/{id}/accept
        BE->>DB: BEGIN, SELECT lịch FOR UPDATE, kiểm lại trùng với lịch CONFIRMED
        alt Đã có lịch khác được chốt cùng giờ (ràng buộc EXCLUDE trong DB)
            BE-->>FE: 409 SCHEDULE_CONFLICT
        else Không trùng
            BE->>DB: status = CONFIRMED, notifications cho hội viên, COMMIT
            BE-->>FE: 200 lịch CONFIRMED
        end
    else PT từ chối
        FE->>BE: POST /appointments/{id}/reject {reason}
        BE->>DB: status = REJECTED, note = lý do, notifications cho hội viên
        BE-->>FE: 200 lịch REJECTED, buổi đang giữ được nhả
    end
```
</details>

## 5. Hủy lịch và xác nhận buổi tập (UC16, UC18)

![Sơ đồ 5](so-do/tuan-tu-5.png)

<details>
<summary>Code Mermaid (sửa hình ở đây)</summary>

```mermaid
sequenceDiagram
    autonumber
    actor HV as Hội viên
    actor PT as Huấn luyện viên
    participant FE as Frontend
    participant BE as Backend
    participant DB as PostgreSQL
    Note over HV,PT: Hủy: hội viên hủy lịch PENDING hoặc CONFIRMED, PT hủy lịch CONFIRMED, chỉ trước giờ bắt đầu
    HV->>FE: Mở lịch, bấm Hủy lịch, lý do không bắt buộc
    FE->>BE: POST /appointments/{id}/cancel {reason?}
    alt Đã tới giờ bắt đầu
        BE-->>FE: 422 CANCELLATION_WINDOW_PASSED
    else Còn trước giờ
        BE->>DB: BEGIN, SELECT lịch FOR UPDATE, kiểm CANCEL có trong allowedActions
        BE->>DB: status = CANCELLED, notifications cho bên kia, COMMIT
        BE-->>FE: 200 lịch CANCELLED
    end
    Note over HV,PT: Xác nhận buổi: PT của lịch hoặc Admin, chỉ sau giờ kết thúc
    PT->>FE: Mở lịch đã qua, bấm Xác nhận buổi tập, chọn Đã tập hoặc Vắng mặt
    FE->>BE: POST /appointments/{id}/complete {result, note?}
    alt Chưa tới giờ kết thúc
        BE-->>FE: 422 SESSION_NOT_ENDED
    else Người gọi không có COMPLETE trong allowedActions
        BE-->>FE: 403 FORBIDDEN (kèm allowedActions)
    else Hợp lệ
        BE->>DB: status = COMPLETED hoặc NO_SHOW, completed_by_user_id, completed_at
        BE-->>FE: 200 lịch đã xác nhận
    end
    HV->>FE: Mở gói PT
    FE->>BE: GET /subscriptions/{id}
    BE->>DB: Đếm lịch theo trạng thái của gói
    BE-->>FE: sessions {total, used, held, remaining, bookable}
    FE-->>HV: Còn x/12 buổi (đã giảm 1)
```
</details>

- Số buổi không lưu thành cột: đã tập (`used`) = COMPLETED + NO_SHOW; đang giữ (`held`) = PENDING + CONFIRMED; còn lại = tổng − đã tập; có thể đặt = còn lại − đang giữ. Vắng mặt vẫn trừ 1 buổi.
- Mọi hành động lịch PT đều khóa dòng lịch (`SELECT … FOR UPDATE`) rồi tính lại `allowedActions` trong transaction, nên hai người bấm cùng lúc không làm sai trạng thái.
