import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api, unwrap } from '../../api/client';
import { queryKeys } from '../../api/queryKeys';
import type { components } from '../../api/schema';

export type ReportOverview = components['schemas']['ReportOverview'];
export type RevenueReport = components['schemas']['RevenueReport'];
export type ReportGroupBy = components['schemas']['ReportGroupBy'];
export type DateRange = { from?: string; to?: string };

/** UC20 Số liệu tổng quan. Không gửi `from`, `to` thì BE lấy tháng hiện tại. */
export const useReportOverview = (range: DateRange) =>
  useQuery({
    queryKey: queryKeys.reportOverview(range),
    queryFn: async () => unwrap(await api.GET('/reports/overview', { params: { query: range } })),
    placeholderData: keepPreviousData,
  });

/** UC20 Doanh thu theo ngày, tháng, năm và theo gói (quyết định 19). */
export const useReportRevenue = (params: DateRange & { groupBy: ReportGroupBy }) =>
  useQuery({
    queryKey: queryKeys.reportRevenue(params),
    queryFn: async () => unwrap(await api.GET('/reports/revenue', { params: { query: params } })),
    placeholderData: keepPreviousData,
  });
