import { Module } from '@nestjs/common';
import { JobsCron } from './jobs.cron';
import { JobsService } from './jobs.service';

/**
 * Việc nền (quyết định 17): gói hết hạn mỗi ngày, đơn PENDING quá hạn mỗi 5 phút.
 * Job 23:59 đóng check-in nằm ở module check-ins. Người làm: Triển.
 */
@Module({
  providers: [JobsService, JobsCron],
  exports: [JobsService],
})
export class JobsModule {}
