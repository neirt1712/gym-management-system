import { Module } from '@nestjs/common';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';

/**
 * Thông báo (2 endpoint): xem, đánh dấu đã đọc. Thông báo sinh ra khi thanh toán, đặt lịch, đổi trạng thái lịch.
 * UC20 · Người làm: Hồng Anh.
 * Rút gọn 20 UC: docs/handoff/rut-gon-20uc.md, hợp đồng thay đổi: docs/handoff/api-change-requests/CR-001-rut-gon-20uc.md.
 */
@Module({
  controllers: [NotificationsController],
  providers: [NotificationsService],
})
export class NotificationsModule {}
