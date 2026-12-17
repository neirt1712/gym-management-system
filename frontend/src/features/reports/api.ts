import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { api, unwrap } from '../../api/client';
import { queryKeys } from '../../api/queryKeys';
import type { components, paths } from '../../api/schema';

export type ReportOverview = components['schemas']['ReportOverview'];
export type RevenueReport = components['schemas']['RevenueReport'];
export type ReportGroupBy = components['schemas']['ReportGroupBy'];
export type Subscription = components['schemas']['Subscription'];
export type DateRange = { from?: string; to?: string };
export type ExpiringQuery = NonNullable<
  paths['/reports/expiring-subscriptions']['get']['parameters']['query']
>;
export type ExportQuery = paths['/reports/export']['get']['parameters']['query'];

/** UC40 Số liệu tổng quan. Không gửi `from`, `to` thì BE lấy tháng hiện tại. */
export const useReportOverview = (range: DateRange) =>
  useQuery({
    queryKey: queryKeys.reportOverview(range),
    queryFn: async () => unwrap(await api.GET('/reports/overview', { params: { query: range } })),
    placeholderData: keepPreviousData,
  });

/** UC39 Doanh thu theo ngày, tháng, năm và theo gói (quyết định 19). */
export const useReportRevenue = (params: DateRange & { groupBy: ReportGroupBy }) =>
  useQuery({
    queryKey: queryKeys.reportRevenue(params),
    queryFn: async () => unwrap(await api.GET('/reports/revenue', { params: { query: params } })),
    placeholderData: keepPreviousData,
  });

/** UC40 Gói ACTIVE hết hạn trong `days` ngày tới, hết sớm nhất trước. */
export const useExpiringSubscriptions = (params: ExpiringQuery) =>
  useQuery({
    queryKey: queryKeys.reportExpiring(params),
    queryFn: async () =>
      unwrap(await api.GET('/reports/expiring-subscriptions', { params: { query: params } })),
    placeholderData: keepPreviousData,
  });

/** Lấy tên file từ `Content-Disposition`, kể cả dạng `filename*=UTF-8''...`. */
export const fileNameFrom = (header: string | null, fallback: string): string => {
  if (!header) return fallback;
  const star = /filename\*=UTF-8''([^;]+)/i.exec(header);
  if (star?.[1]) return decodeURIComponent(star[1]);
  const plain = /filename="?([^";]+)"?/i.exec(header);
  return plain?.[1] ?? fallback;
};

/**
 * UC41 Xuất Excel: tải file qua client chung (kèm token, tự refresh) rồi lưu blob.
 * Tên file lấy từ header `Content-Disposition` (openapi).
 */
export const useExportReport = () =>
  useMutation({
    mutationFn: async (query: ExportQuery) => {
      const res = await api.GET('/reports/export', { params: { query }, parseAs: 'blob' });
      const blob = unwrap(res) as Blob;
      const name = fileNameFrom(
        res.response.headers.get('Content-Disposition'),
        `bao-cao-${query.report}.xlsx`,
      );
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = name;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      return name;
    },
  });
