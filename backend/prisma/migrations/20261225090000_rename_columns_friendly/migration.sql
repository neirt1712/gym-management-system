-- Đổi tên cột cho dễ hiểu và cùng một kiểu (Sơn chốt 25/12/2026).
-- Chỉ đổi tên trong cơ sở dữ liệu: dữ liệu giữ nguyên, tên field Prisma và field API không đổi.
-- Quy ước mới: cột trỏ tới bảng users luôn có đuôi _user_id; không viết tắt.

ALTER TABLE users                 RENAME COLUMN dob            TO date_of_birth;
ALTER TABLE users                 RENAME COLUMN failed_logins  TO failed_login_count;
ALTER TABLE orders                RENAME COLUMN renewal_of     TO renewal_of_subscription_id;
ALTER TABLE orders                RENAME COLUMN created_by     TO created_by_user_id;
ALTER TABLE orders                RENAME COLUMN receipt_no     TO receipt_number;
ALTER TABLE payments              RENAME COLUMN gateway_txn_id TO gateway_transaction_id;
ALTER TABLE payments              RENAME COLUMN confirmed_by   TO confirmed_by_user_id;
ALTER TABLE payments              RENAME COLUMN merchant_ref   TO merchant_reference;
ALTER TABLE subscriptions         RENAME COLUMN frozen_from    TO freeze_starts_on;
ALTER TABLE subscriptions         RENAME COLUMN frozen_days    TO freeze_days;
ALTER TABLE check_ins             RENAME COLUMN checked_in_by  TO checked_in_by_user_id;
ALTER TABLE appointments          RENAME COLUMN completed_by   TO completed_by_user_id;
ALTER TABLE appointment_proposals RENAME COLUMN proposed_by    TO proposed_by_user_id;
ALTER TABLE training_notes        RENAME COLUMN plan_id        TO training_plan_id;
ALTER TABLE audit_logs            RENAME COLUMN actor_id       TO actor_user_id;
ALTER TABLE audit_logs            RENAME COLUMN "before"       TO data_before;
ALTER TABLE audit_logs            RENAME COLUMN "after"        TO data_after;

-- Đổi tên khóa ngoại và index theo tên cột mới (Prisma đặt tên theo cột).
ALTER TABLE "appointment_proposals" RENAME CONSTRAINT "appointment_proposals_proposed_by_fkey" TO "appointment_proposals_proposed_by_user_id_fkey";
ALTER TABLE "appointments" RENAME CONSTRAINT "appointments_completed_by_fkey" TO "appointments_completed_by_user_id_fkey";
ALTER TABLE "audit_logs" RENAME CONSTRAINT "audit_logs_actor_id_fkey" TO "audit_logs_actor_user_id_fkey";
ALTER TABLE "check_ins" RENAME CONSTRAINT "check_ins_checked_in_by_fkey" TO "check_ins_checked_in_by_user_id_fkey";
ALTER TABLE "orders" RENAME CONSTRAINT "orders_created_by_fkey" TO "orders_created_by_user_id_fkey";
ALTER TABLE "orders" RENAME CONSTRAINT "orders_renewal_of_fkey" TO "orders_renewal_of_subscription_id_fkey";
ALTER TABLE "payments" RENAME CONSTRAINT "payments_confirmed_by_fkey" TO "payments_confirmed_by_user_id_fkey";
ALTER TABLE "training_notes" RENAME CONSTRAINT "training_notes_plan_id_fkey" TO "training_notes_training_plan_id_fkey";
ALTER INDEX "orders_receipt_no_key" RENAME TO "orders_receipt_number_key";
ALTER INDEX "payments_gateway_txn_id_key" RENAME TO "payments_gateway_transaction_id_key";
ALTER INDEX "payments_merchant_ref_key" RENAME TO "payments_merchant_reference_key";
