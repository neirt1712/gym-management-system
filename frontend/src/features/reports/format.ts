import { formatDate } from '../../lib/format';
import type { ReportGroupBy } from './api';

/** `period` BE trả: `YYYY-MM-DD`, `YYYY-MM` hoặc `YYYY`. Chỉ đổi cách hiển thị. */
export const formatPeriod = (period: string, groupBy: ReportGroupBy): string => {
  if (groupBy === 'DAY') return formatDate(period);
  if (groupBy === 'MONTH') {
    const [y, m] = period.split('-');
    return `${m}/${y}`;
  }
  return period;
};
