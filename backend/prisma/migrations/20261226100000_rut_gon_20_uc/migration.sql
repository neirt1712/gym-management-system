-- Rút gọn còn 20 UC (docs/handoff/rut-gon-20uc.md, Q29): xóa 8 bảng và các cột của tính năng bỏ.
-- Ràng buộc CHECK/EXCLUDE/index gắn với bảng hoặc cột bị xóa sẽ mất theo.

-- Gói đang bảo lưu (nếu có) trở về ACTIVE trước khi bỏ giá trị FROZEN
UPDATE subscriptions SET status = 'ACTIVE' WHERE status = 'FROZEN';

-- AlterEnum
BEGIN;
CREATE TYPE "SubscriptionStatus_new" AS ENUM ('ACTIVE', 'EXPIRED', 'CANCELLED');
ALTER TABLE "subscriptions" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "subscriptions" ALTER COLUMN "status" TYPE "SubscriptionStatus_new" USING ("status"::text::"SubscriptionStatus_new");
ALTER TYPE "SubscriptionStatus" RENAME TO "SubscriptionStatus_old";
ALTER TYPE "SubscriptionStatus_new" RENAME TO "SubscriptionStatus";
DROP TYPE "SubscriptionStatus_old";
ALTER TABLE "subscriptions" ALTER COLUMN "status" SET DEFAULT 'ACTIVE';
COMMIT;

-- DropForeignKey
ALTER TABLE "appointment_proposals" DROP CONSTRAINT "appointment_proposals_appointment_id_fkey";

-- DropForeignKey
ALTER TABLE "appointment_proposals" DROP CONSTRAINT "appointment_proposals_proposed_by_user_id_fkey";

-- DropForeignKey
ALTER TABLE "audit_logs" DROP CONSTRAINT "audit_logs_actor_user_id_fkey";

-- DropForeignKey
ALTER TABLE "class_enrollments" DROP CONSTRAINT "class_enrollments_class_id_fkey";

-- DropForeignKey
ALTER TABLE "class_enrollments" DROP CONSTRAINT "class_enrollments_member_id_fkey";

-- DropForeignKey
ALTER TABLE "classes" DROP CONSTRAINT "classes_trainer_id_fkey";

-- DropForeignKey
ALTER TABLE "password_reset_tokens" DROP CONSTRAINT "password_reset_tokens_user_id_fkey";

-- DropForeignKey
ALTER TABLE "trainer_availabilities" DROP CONSTRAINT "trainer_availabilities_trainer_id_fkey";

-- DropForeignKey
ALTER TABLE "training_notes" DROP CONSTRAINT "training_notes_member_id_fkey";

-- DropForeignKey
ALTER TABLE "training_notes" DROP CONSTRAINT "training_notes_trainer_id_fkey";

-- DropForeignKey
ALTER TABLE "training_notes" DROP CONSTRAINT "training_notes_training_plan_id_fkey";

-- DropForeignKey
ALTER TABLE "training_plans" DROP CONSTRAINT "training_plans_member_id_fkey";

-- DropForeignKey
ALTER TABLE "training_plans" DROP CONSTRAINT "training_plans_trainer_id_fkey";

-- DropIndex
DROP INDEX "members_qr_token_key";

-- DropIndex
DROP INDEX "payments_gateway_transaction_id_key";

-- DropIndex
DROP INDEX "payments_merchant_reference_key";

-- AlterTable
ALTER TABLE "appointments" DROP COLUMN "awaiting_role",
DROP COLUMN "version";

-- AlterTable
ALTER TABLE "check_ins" DROP COLUMN "method";

-- AlterTable
ALTER TABLE "members" DROP COLUMN "qr_token";

-- AlterTable
ALTER TABLE "orders" DROP COLUMN "includes_class_snapshot";

-- AlterTable
ALTER TABLE "packages" DROP COLUMN "includes_class";

-- AlterTable
ALTER TABLE "payments" DROP COLUMN "gateway_payload",
DROP COLUMN "gateway_transaction_id",
DROP COLUMN "merchant_reference",
DROP COLUMN "method";

-- AlterTable
ALTER TABLE "subscriptions" DROP COLUMN "freeze_days",
DROP COLUMN "freeze_reason",
DROP COLUMN "freeze_starts_on",
DROP COLUMN "includes_class";

-- AlterTable
ALTER TABLE "users" DROP COLUMN "avatar_url";

-- DropTable
DROP TABLE "appointment_proposals";

-- DropTable
DROP TABLE "audit_logs";

-- DropTable
DROP TABLE "class_enrollments";

-- DropTable
DROP TABLE "classes";

-- DropTable
DROP TABLE "password_reset_tokens";

-- DropTable
DROP TABLE "trainer_availabilities";

-- DropTable
DROP TABLE "training_notes";

-- DropTable
DROP TABLE "training_plans";

-- DropEnum
DROP TYPE "AwaitingRole";

-- DropEnum
DROP TYPE "CheckInMethod";

-- DropEnum
DROP TYPE "ClassStatus";

-- DropEnum
DROP TYPE "EnrollmentStatus";

-- DropEnum
DROP TYPE "PaymentMethod";

-- DropEnum
DROP TYPE "ProposalKind";

-- DropEnum
DROP TYPE "ProposalStatus";


-- Trigger chặn sửa audit_logs không còn bảng để gắn
DROP FUNCTION IF EXISTS audit_logs_block_change();
