import { IsIn, IsOptional, Matches } from 'class-validator';
import { DATE_ONLY_PATTERN } from '../../members/dto/create-member.dto';

export const GROUP_BY = ['DAY', 'MONTH', 'YEAR'] as const;
export type GroupBy = (typeof GROUP_BY)[number];

/** Khoảng ngày giờ VN; không gửi thì lấy tháng hiện tại. */
export class DateRangeQueryDto {
  @IsOptional()
  @Matches(DATE_ONLY_PATTERN, { message: 'from phải có dạng YYYY-MM-DD' })
  from?: string;

  @IsOptional()
  @Matches(DATE_ONLY_PATTERN, { message: 'to phải có dạng YYYY-MM-DD' })
  to?: string;
}

/** Query của GET /reports/revenue. */
export class RevenueQueryDto extends DateRangeQueryDto {
  @IsOptional()
  @IsIn(GROUP_BY)
  groupBy: GroupBy = 'DAY';
}
