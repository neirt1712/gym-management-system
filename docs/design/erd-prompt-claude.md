# Lệnh dán vào Claude.ai để vẽ sơ đồ cơ sở dữ liệu

Mở claude.ai, tạo cuộc trò chuyện mới, dán toàn bộ phần dưới đường kẻ.

---

Vẽ giúp tôi sơ đồ ERD cho hệ thống quản lý phòng gym dưới dạng artifact (React hoặc HTML, không dùng ảnh tĩnh), từ mã Mermaid bên dưới. Yêu cầu:

- Mỗi bảng là một thẻ: tên bảng ở đầu, từng cột ghi kiểu dữ liệu, đánh dấu PK, FK, UK rõ ràng (PK màu đậm, FK có biểu tượng chìa khóa nhỏ).
- Đường nối thể hiện đúng quan hệ một–một, một–nhiều theo ký hiệu chân chim (crow's foot); nhãn trên đường là tên cột khóa ngoại.
- Gom bảng theo 5 nhóm, mỗi nhóm một màu nền nhạt và có chú thích:
  1. Tài khoản: users, members, trainers, password_reset_tokens, audit_logs, notifications
  2. Gói và thanh toán: packages, orders, payments, subscriptions
  3. Ra vào: check_ins
  4. PT và lịch tập: trainer_availabilities, appointments, appointment_proposals, training_plans, training_notes
  5. Lớp học: classes, class_enrollments
- Bảng users ở giữa vì nhiều bảng trỏ tới; hạn chế đường cắt nhau.
- Có nút phóng to, thu nhỏ, kéo để di chuyển; bấm vào một bảng thì làm nổi các bảng liên quan.
- Màu nhấn xanh ngọc (#0f766e), nền trắng, chữ dễ đọc, tiêu đề "Sơ đồ cơ sở dữ liệu — hệ thống quản lý phòng gym (18 bảng)".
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
    text avatar_url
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
    text qr_token UK
  }
  trainers {
    uuid id PK
    uuid user_id FK,UK
    text_array specialties
    text bio
    int experience_years
    enum status
  }
  trainer_availabilities {
    uuid id PK
    uuid trainer_id FK
    timestamptz starts_at
    timestamptz ends_at
  }
  password_reset_tokens {
    uuid id PK
    uuid user_id FK
    text token_hash UK
    timestamptz expires_at
    timestamptz used_at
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
    bool includes_class
    text_array benefits
    enum status
  }
  orders {
    uuid id PK
    uuid member_id FK
    uuid package_id FK
    uuid renewal_of_subscription_id
    int price_snapshot
    int duration_value_snapshot
    enum duration_unit_snapshot
    int total_sessions_snapshot
    int session_minutes_snapshot
    bool includes_class_snapshot
    date starts_on
    int total
    enum status
    timestamptz expires_at
    text receipt_number UK
    timestamptz paid_at
    uuid created_by_user_id
    timestamptz created_at
  }
  payments {
    uuid id PK
    uuid order_id FK
    enum method
    int amount
    enum status
    text merchant_reference UK
    text gateway_transaction_id UK
    jsonb gateway_payload
    uuid confirmed_by_user_id
    timestamptz paid_at
    timestamptz created_at
  }
  subscriptions {
    uuid id PK
    uuid member_id FK
    uuid package_id FK
    uuid order_id UK
    text package_name
    int total_sessions
    int session_minutes
    bool includes_class
    date starts_on
    date ends_on
    enum status
    date freeze_starts_on
    int freeze_days
    text freeze_reason
  }
  check_ins {
    uuid id PK
    uuid member_id FK
    uuid subscription_id FK
    enum method
    timestamptz checked_in_at
    timestamptz checked_out_at
    enum checkout_type
    uuid checked_in_by_user_id
  }
  appointments {
    uuid id PK
    uuid subscription_id FK
    uuid member_id FK
    uuid trainer_id FK
    enum status
    enum awaiting_role
    int version
    timestamptz starts_at
    timestamptz ends_at
    uuid completed_by_user_id
    timestamptz completed_at
    text note
  }
  appointment_proposals {
    uuid id PK
    uuid appointment_id FK
    enum kind
    uuid proposed_by_user_id FK
    enum proposed_role
    timestamptz starts_at
    timestamptz ends_at
    text note
    enum status
    text reject_reason
    timestamptz created_at
  }
  training_plans {
    uuid id PK
    uuid member_id FK
    uuid trainer_id FK
    text title
    jsonb exercises
    int progress_percent
    timestamptz updated_at
  }
  training_notes {
    uuid id PK
    uuid member_id FK
    uuid trainer_id FK
    uuid training_plan_id FK
    text content
    int progress_percent
    timestamptz created_at
  }
  classes {
    uuid id PK
    text name
    text description
    uuid trainer_id FK
    int capacity
    timestamptz starts_at
    timestamptz ends_at
    int cancel_before_minutes
    enum status
  }
  class_enrollments {
    uuid id PK
    uuid class_id FK
    uuid member_id FK
    enum status
    timestamptz created_at
    timestamptz cancelled_at
  }
  notifications {
    uuid id PK
    uuid user_id FK
    text type
    text title
    text body
    text target_type
    uuid target_id
    bool is_read
    text dedup_key UK
    timestamptz created_at
  }
  audit_logs {
    uuid id PK
    uuid actor_user_id FK
    text action
    text target_type
    uuid target_id
    jsonb data_before
    jsonb data_after
    text reason
    timestamptz created_at
  }
  users ||--o| members : "user_id"
  users ||--o| trainers : "user_id"
  trainers ||--o{ trainer_availabilities : "trainer_id"
  users ||--o{ password_reset_tokens : "user_id"
  members ||--o{ orders : "member_id"
  packages ||--o{ orders : "package_id"
  orders ||--o{ payments : "order_id"
  members ||--o{ subscriptions : "member_id"
  packages ||--o{ subscriptions : "package_id"
  members ||--o{ check_ins : "member_id"
  subscriptions ||--o{ check_ins : "subscription_id"
  subscriptions ||--o{ appointments : "subscription_id"
  members ||--o{ appointments : "member_id"
  trainers ||--o{ appointments : "trainer_id"
  appointments ||--o{ appointment_proposals : "appointment_id"
  users ||--o{ appointment_proposals : "proposed_by_user_id"
  members ||--o{ training_plans : "member_id"
  trainers ||--o{ training_plans : "trainer_id"
  members ||--o{ training_notes : "member_id"
  trainers ||--o{ training_notes : "trainer_id"
  training_plans |o--o{ training_notes : "training_plan_id"
  trainers ||--o{ classes : "trainer_id"
  classes ||--o{ class_enrollments : "class_id"
  members ||--o{ class_enrollments : "member_id"
  users ||--o{ notifications : "user_id"
  users ||--o{ audit_logs : "actor_user_id"
```
