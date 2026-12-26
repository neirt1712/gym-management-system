# Lệnh dán vào Claude.ai để vẽ sơ đồ cơ sở dữ liệu

Mở claude.ai, tạo cuộc trò chuyện mới, dán toàn bộ phần dưới đường kẻ.

---

Vẽ giúp tôi sơ đồ ERD cho hệ thống quản lý phòng gym dưới dạng artifact (React hoặc HTML, không dùng ảnh tĩnh), từ mã Mermaid bên dưới. Yêu cầu:

- Mỗi bảng là một thẻ: tên bảng ở đầu, từng cột ghi kiểu dữ liệu, đánh dấu PK, FK, UK rõ ràng (PK màu đậm, FK có biểu tượng chìa khóa nhỏ).
- Đường nối thể hiện đúng quan hệ một–một, một–nhiều theo ký hiệu chân chim (crow's foot); nhãn trên đường là tên cột khóa ngoại.
- Gom bảng theo 4 nhóm, mỗi nhóm một màu nền nhạt và có chú thích:
  1. Tài khoản: users, members, trainers, notifications
  2. Gói và thanh toán: packages, orders, payments, subscriptions
  3. Ra vào: check_ins
  4. Lịch tập với PT: appointments
- Bảng users ở giữa vì nhiều bảng trỏ tới; hạn chế đường cắt nhau.
- Có nút phóng to, thu nhỏ, kéo để di chuyển; bấm vào một bảng thì làm nổi các bảng liên quan.
- Màu nhấn xanh ngọc (#0f766e), nền trắng, chữ dễ đọc, tiêu đề "Sơ đồ cơ sở dữ liệu — hệ thống quản lý phòng gym (10 bảng)".
- Có nút tải về PNG.

```mermaid
erDiagram
  users {
    uuid id PK
    text email UK
    text phone UK
    text password_hash
    text full_name
    date date_of_birth
    enum role
    enum status
    text shift
    int token_version
    int failed_login_count
    timestamptz locked_until
    timestamptz created_at
  }
  members {
    uuid id PK
    uuid user_id FK,UK
    text member_code UK
  }
  trainers {
    uuid id PK
    uuid user_id FK,UK
    text_array specialties
    text bio
    int experience_years
    enum status
  }
  packages {
    uuid id PK
    text name
    text description
    enum type
    int price
    int duration_value
    enum duration_unit
    int total_sessions
    int session_minutes
    text_array benefits
    enum status
  }
  orders {
    uuid id PK
    uuid member_id FK
    uuid package_id FK
    uuid renewal_of_subscription_id FK
    int price_snapshot
    int duration_value_snapshot
    enum duration_unit_snapshot
    int total_sessions_snapshot
    int session_minutes_snapshot
    date starts_on
    int total
    enum status
    timestamptz expires_at
    text receipt_number UK
    timestamptz paid_at
    uuid created_by_user_id FK
    timestamptz created_at
  }
  payments {
    uuid id PK
    uuid order_id FK
    int amount
    enum status
    uuid confirmed_by_user_id FK
    timestamptz paid_at
    timestamptz created_at
  }
  subscriptions {
    uuid id PK
    uuid member_id FK
    uuid package_id FK
    uuid order_id FK,UK
    text package_name
    int total_sessions
    int session_minutes
    date starts_on
    date ends_on
    enum status
  }
  check_ins {
    uuid id PK
    uuid member_id FK
    uuid subscription_id FK
    timestamptz checked_in_at
    timestamptz checked_out_at
    enum checkout_type
    uuid checked_in_by_user_id FK
  }
  appointments {
    uuid id PK
    uuid subscription_id FK
    uuid member_id FK
    uuid trainer_id FK
    enum status
    timestamptz starts_at
    timestamptz ends_at
    uuid completed_by_user_id FK
    timestamptz completed_at
    text note
  }
  notifications {
    uuid id PK
    uuid user_id FK
    text type
    text title
    text body
    text target_type
    uuid target_id
    boolean is_read
    text dedup_key UK
    timestamptz created_at
  }

  users ||--o| members : "user_id"
  users ||--o| trainers : "user_id"
  members ||--o{ orders : "member_id"
  packages ||--o{ orders : "package_id"
  subscriptions |o--o{ orders : "renewal_of_subscription_id"
  users ||--o{ orders : "created_by_user_id"
  orders ||--o{ payments : "order_id"
  users |o--o{ payments : "confirmed_by_user_id"
  orders ||--o| subscriptions : "order_id"
  members ||--o{ subscriptions : "member_id"
  packages ||--o{ subscriptions : "package_id"
  members ||--o{ check_ins : "member_id"
  subscriptions ||--o{ check_ins : "subscription_id"
  users ||--o{ check_ins : "checked_in_by_user_id"
  subscriptions ||--o{ appointments : "subscription_id"
  members ||--o{ appointments : "member_id"
  trainers ||--o{ appointments : "trainer_id"
  users |o--o{ appointments : "completed_by_user_id"
  users ||--o{ notifications : "user_id"
```
