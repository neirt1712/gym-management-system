import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { BUSINESS } from '../../config/business.config';
import { AppointmentsService } from './appointments.service';

/** Mỗi 10 phút, giờ Việt Nam. */
const REJECT_STALE_PENDING_CRON = '*/10 * * * *';

/** Việc nền của lịch PT. Lỗi của một lần chạy chỉ ghi log, lần sau chạy lại. */
@Injectable()
export class AppointmentsCron {
  private readonly logger = new Logger(AppointmentsCron.name);

  constructor(private readonly appointments: AppointmentsService) {}

  /** Lịch PENDING đã tới giờ bắt đầu mà PT chưa trả lời: tự từ chối để nhả buổi của hội viên. */
  @Cron(REJECT_STALE_PENDING_CRON, { name: 'reject-stale-pending-appointments', timeZone: BUSINESS.timezone })
  async rejectStalePending(): Promise<void> {
    try {
      const count = await this.appointments.rejectStalePending();
      if (count > 0) this.logger.log(`Lịch chờ quá giờ tự từ chối: ${count}`);
    } catch (e) {
      this.logger.error('Tự từ chối lịch chờ quá giờ lỗi', e instanceof Error ? e.stack : String(e));
    }
  }
}
