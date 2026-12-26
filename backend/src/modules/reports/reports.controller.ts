import { Controller, Get, Query } from '@nestjs/common';
import { Roles } from '../../common/auth/decorators';
import { DateRangeQueryDto, RevenueQueryDto } from './dto/report.dto';
import { ReportsService } from './reports.service';

/** Báo cáo: UC20 (tổng quan, doanh thu). Chỉ Admin (quyết định 19). */
@Controller('reports')
@Roles('ADMIN')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get('overview')
  overview(@Query() query: DateRangeQueryDto) {
    return this.reports.overview(query);
  }

  @Get('revenue')
  revenue(@Query() query: RevenueQueryDto) {
    return this.reports.revenue(query);
  }
}
