import { Module } from '@nestjs/common';
import { AppointmentsController } from './appointments.controller';
import { AppointmentsCron } from './appointments.cron';
import { AppointmentsService } from './appointments.service';

/**
 * Lịch PT (7 endpoint): hội viên đặt lịch, PT đồng ý hoặc từ chối, hủy, xác nhận buổi tập.
 * UC15–UC18 · Người làm: Triển.
 * Rút gọn 20 UC: docs/handoff/rut-gon-20uc.md, hợp đồng thay đổi: docs/handoff/api-change-requests/CR-001-rut-gon-20uc.md.
 */
@Module({
  controllers: [AppointmentsController],
  providers: [AppointmentsService, AppointmentsCron],
})
export class AppointmentsModule {}
