import { Module } from '@nestjs/common';
import { SubscriptionsController } from './subscriptions.controller';
import { SubscriptionsService } from './subscriptions.service';

/**
 * Gói hội viên (2 endpoint): xem gói và số buổi PT.
 * UC07.
 * Rút gọn 20 UC: docs/handoff/rut-gon-20uc.md, hợp đồng thay đổi: docs/handoff/api-change-requests/CR-001-rut-gon-20uc.md.
 */
@Module({
  controllers: [SubscriptionsController],
  providers: [SubscriptionsService],
  exports: [SubscriptionsService],
})
export class SubscriptionsModule {}
