import { Body, Controller, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { CurrentUser, Roles } from '../../common/auth/decorators';
import type { AuthUser } from '../../common/http/request-context';
import { AppointmentsService } from './appointments.service';
import {
  CancelAppointmentDto,
  CompleteAppointmentDto,
  CreateAppointmentDto,
  ListAppointmentsQueryDto,
  RejectAppointmentDto,
} from './dto/appointment.dto';

/** Lịch PT: UC15 (đặt), UC16 (PT đồng ý/từ chối, hủy), UC17 (xem), UC18 (xác nhận buổi). */
@Controller('appointments')
export class AppointmentsController {
  constructor(private readonly appointments: AppointmentsService) {}

  @Roles('MEMBER')
  @Post()
  create(@Body() dto: CreateAppointmentDto, @CurrentUser() user: AuthUser) {
    return this.appointments.create(dto, user);
  }

  @Get()
  list(@Query() query: ListAppointmentsQueryDto, @CurrentUser() user: AuthUser) {
    return this.appointments.list(query, user);
  }

  @Get(':id')
  get(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.appointments.get(id, user);
  }

  @Roles('TRAINER')
  @HttpCode(200)
  @Post(':id/accept')
  accept(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.appointments.accept(id, user);
  }

  @Roles('TRAINER')
  @HttpCode(200)
  @Post(':id/reject')
  reject(@Param('id') id: string, @Body() dto: RejectAppointmentDto, @CurrentUser() user: AuthUser) {
    return this.appointments.reject(id, dto, user);
  }

  @Roles('MEMBER', 'TRAINER')
  @HttpCode(200)
  @Post(':id/cancel')
  cancel(@Param('id') id: string, @Body() dto: CancelAppointmentDto, @CurrentUser() user: AuthUser) {
    return this.appointments.cancel(id, dto, user);
  }

  @Roles('TRAINER', 'ADMIN')
  @HttpCode(200)
  @Post(':id/complete')
  complete(@Param('id') id: string, @Body() dto: CompleteAppointmentDto, @CurrentUser() user: AuthUser) {
    return this.appointments.complete(id, dto, user);
  }
}
