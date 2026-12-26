import { Module } from '@nestjs/common';
import { CheckInsController } from './check-ins.controller';
import { CheckInsJob } from './check-ins.job';
import { CheckInsService } from './check-ins.service';

/**
 * Check-in (3 endpoint): check-in bằng SĐT, xem lượt, check-out; job 23:59 tự đóng lượt còn mở.
 * UC10–UC11 · Người làm: Hồng Anh.
 * ScheduleModule.forRoot() đặt ở AppModule.
 * Rút gọn 20 UC: docs/handoff/rut-gon-20uc.md, hợp đồng thay đổi: docs/handoff/api-change-requests/CR-001-rut-gon-20uc.md.
 */
@Module({
  controllers: [CheckInsController],
  providers: [CheckInsService, CheckInsJob],
})
export class CheckInsModule {}
