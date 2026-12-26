# Sơ đồ trạng thái (bản 20 UC)

- **Ai sở hữu:** Sơn (giai đoạn rút gọn), Triển review. **Khi nào cập nhật:** khi đổi trạng thái hay chuyển trạng thái trong DB hoặc API.
- Viết lại ngày 26/12/2026 theo bản rút gọn 20 UC (`docs/handoff/rut-gon-20uc.md`), bám code backend hiện tại. Đủ 5 sơ đồ: Đơn hàng, Thanh toán, Gói hội viên, Lịch PT, Lượt check-in. Bản cũ (bảo lưu, đề xuất lịch, đăng ký lớp) xem trong git history.
- Ảnh PNG cho báo cáo: `docs/design/so-do/`. Muốn sửa thì sửa code Mermaid ở đây rồi dán vào mermaid.live để xuất lại ảnh.

## 1. Đơn hàng (orders)

![Sơ đồ 1](so-do/trang-thai-1.png)

<details>
<summary>Code Mermaid (sửa hình ở đây)</summary>

```mermaid
stateDiagram-v2
    direction LR
    [*] --> PENDING : tạo đơn (hội viên hoặc quầy mua hộ)
    PENDING --> PAID : quầy xác nhận tiền mặt
    PENDING --> CANCELLED : hủy (quầy hủy hộ phải có lý do)
    PENDING --> EXPIRED : quá hết ngày, job 5 phút
    PAID --> [*]
    CANCELLED --> [*]
    EXPIRED --> [*]
```
</details>

- Đơn chụp lại giá, thời hạn, số buổi của gói lúc tạo; Admin sửa gói sau đó không ảnh hưởng đơn.
- Mỗi hội viên chỉ có 1 đơn PENDING cho cùng một gói (unique một phần trong DB), trùng thì `PENDING_ORDER_EXISTS`.

## 2. Thanh toán (payments)

![Sơ đồ 2](so-do/trang-thai-2.png)

<details>
<summary>Code Mermaid (sửa hình ở đây)</summary>

```mermaid
stateDiagram-v2
    direction LR
    [*] --> PENDING : sinh cùng lúc với đơn
    PENDING --> SUCCESS : quầy confirm-cash đúng số tiền
    PENDING --> FAILED : đơn bị hủy hoặc hết hạn
    SUCCESS --> [*]
    FAILED --> [*]
    note right of SUCCESS
        Cùng một transaction:
        đơn PAID + receipt_number,
        sinh gói hội viên ACTIVE,
        thông báo cho hội viên
    end note
```
</details>

- Chỉ tiền mặt tại quầy. Mỗi đơn tối đa 1 payment PENDING và 1 payment SUCCESS (unique một phần trong DB).
- Quầy bấm xác nhận lặp lại thì trả kết quả cũ, không tạo gói lần hai.

## 3. Gói hội viên (subscriptions)

![Sơ đồ 3](so-do/trang-thai-3.png)

<details>
<summary>Code Mermaid (sửa hình ở đây)</summary>

```mermaid
stateDiagram-v2
    direction LR
    [*] --> ACTIVE : đơn PAID sinh gói
    ACTIVE --> EXPIRED : qua ends_on, job 00:10
    EXPIRED --> [*]
```
</details>

- Gói sinh ra ở trạng thái ACTIVE nhưng chỉ dùng được (check-in, đặt lịch) từ `starts_on` tới `ends_on`.
- Khách hàng = tài khoản hội viên chưa có gói ACTIVE; hội viên = có ít nhất 1 gói ACTIVE. Không lưu cột này, luôn tính ra.
- Giá trị `CANCELLED` còn trong enum của DB nhưng bản 20 UC không có thao tác nào chuyển sang trạng thái này.

## 4. Lịch PT (appointments)

![Sơ đồ 4](so-do/trang-thai-4.png)

<details>
<summary>Code Mermaid (sửa hình ở đây)</summary>

```mermaid
stateDiagram-v2
    [*] --> PENDING : hội viên đặt lịch
    PENDING --> CONFIRMED : PT đồng ý
    PENDING --> REJECTED : PT từ chối, bắt buộc lý do
    PENDING --> CANCELLED : hội viên hủy, trước giờ bắt đầu
    CONFIRMED --> CANCELLED : hội viên hoặc PT hủy, trước giờ bắt đầu
    CONFIRMED --> COMPLETED : PT hoặc Admin xác nhận đã tập, sau giờ kết thúc
    CONFIRMED --> NO_SHOW : PT hoặc Admin xác nhận vắng, sau giờ kết thúc
    REJECTED --> [*]
    CANCELLED --> [*]
    COMPLETED --> [*]
    NO_SHOW --> [*]
```
</details>

| Trạng thái | Ai được làm gì (`allowedActions` do BE tính) |
| --- | --- |
| PENDING | PT của lịch: ACCEPT, REJECT. Hội viên của lịch: CANCEL (trước giờ bắt đầu) |
| CONFIRMED, chưa tới giờ bắt đầu | Hội viên hoặc PT của lịch: CANCEL |
| CONFIRMED, đã qua giờ kết thúc | PT của lịch hoặc Admin: COMPLETE (kết quả COMPLETED hoặc NO_SHOW) |
| Còn lại, và mọi trường hợp của nhân viên quầy | Không có hành động |

- Số buổi tính từ trạng thái: đã tập = COMPLETED + NO_SHOW; đang giữ = PENDING + CONFIRMED; còn lại = tổng − đã tập; có thể đặt = còn lại − đang giữ.
- Hai lịch CONFIRMED của cùng PT hoặc cùng hội viên không được trùng giờ (ràng buộc `EXCLUDE` trong DB).

## 5. Lượt check-in (check_ins)

Bảng không có cột trạng thái; trạng thái suy ra từ `checked_out_at`.

![Sơ đồ 5](so-do/trang-thai-5.png)

<details>
<summary>Code Mermaid (sửa hình ở đây)</summary>

```mermaid
stateDiagram-v2
    direction LR
    state "Đang trong phòng (checked_out_at trống)" as InGym
    state "Đã ra" as Out
    [*] --> InGym : quầy check-in bằng SĐT
    InGym --> Out : SELF, hội viên tự check-out
    InGym --> Out : STAFF, nhân viên làm hộ
    InGym --> Out : AUTO, job 23:59 tự đóng
    Out --> [*]
```
</details>

- Mỗi hội viên chỉ có 1 lượt đang trong phòng (unique một phần trong DB); check-in tiếp khi chưa ra thì `ALREADY_CHECKED_IN`.
- Check-in không trừ buổi PT.
