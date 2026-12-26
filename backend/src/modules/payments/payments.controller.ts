import { Body, Controller, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { CurrentUser, Roles } from '../../common/auth/decorators';
import type { AuthUser } from '../../common/http/request-context';
import { ConfirmCashDto, ListPaymentsQueryDto } from './dto/payment.dto';
import { PaymentsService } from './payments.service';

/** Thanh toán tiền mặt: UC08 (xác nhận), UC09 (lịch sử). */
@Controller()
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Roles('MEMBER', 'STAFF', 'ADMIN')
  @Get('payments')
  list(@Query() query: ListPaymentsQueryDto, @CurrentUser() user: AuthUser) {
    return this.payments.list(query, user);
  }

  @Roles('MEMBER', 'STAFF', 'ADMIN')
  @Get('payments/:id')
  get(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.payments.get(id, user);
  }

  @Roles('STAFF', 'ADMIN')
  @HttpCode(200)
  @Post('payments/:id/confirm-cash')
  confirmCash(@Param('id') id: string, @Body() dto: ConfirmCashDto, @CurrentUser() user: AuthUser) {
    return this.payments.confirmCash(id, dto, user);
  }
}
