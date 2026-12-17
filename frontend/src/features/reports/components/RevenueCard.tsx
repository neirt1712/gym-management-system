import { Card, Col, Progress, Row, Segmented, Skeleton, Statistic, Table } from 'antd';
import type { TableColumnsType } from 'antd';
import { useState } from 'react';
import { EmptyState, ErrorState } from '../../../components';
import { formatVND } from '../../../lib/format';
import { space } from '../../../theme/tokens';
import { formatPeriod } from '../format';
import { useReportRevenue, type DateRange, type ReportGroupBy, type RevenueReport } from '../api';

type Point = RevenueReport['series'][number];
type ByPackage = RevenueReport['byPackage'][number];

const GROUPS: { label: string; value: ReportGroupBy }[] = [
  { label: 'Theo ngày', value: 'DAY' },
  { label: 'Theo tháng', value: 'MONTH' },
  { label: 'Theo năm', value: 'YEAR' },
];

/**
 * UC39 Doanh thu (payment SUCCESS theo ngày trả, quyết định 19). Không thêm thư viện biểu đồ (Q28b):
 * thanh ngang trong bảng cho thấy kỳ nào cao, kỳ nào thấp.
 */
export const RevenueCard = ({ range }: { range: DateRange }) => {
  const [groupBy, setGroupBy] = useState<ReportGroupBy>('DAY');
  const { data, isPending, isError, error, refetch } = useReportRevenue({ ...range, groupBy });
  const max = Math.max(1, ...(data?.series.map((p) => p.amount) ?? []));

  const seriesColumns: TableColumnsType<Point> = [
    { title: 'Kỳ', render: (_, p) => formatPeriod(p.period, data?.groupBy ?? groupBy) },
    { title: 'Doanh thu', render: (_, p) => formatVND(p.amount), align: 'right' },
    { title: 'Giao dịch', dataIndex: 'paymentCount', align: 'right' },
    {
      title: 'So sánh',
      width: 200,
      render: (_, p) => (
        <Progress percent={Math.round((p.amount / max) * 100)} showInfo={false} size="small" />
      ),
    },
  ];
  const packageColumns: TableColumnsType<ByPackage> = [
    { title: 'Gói', render: (_, p) => p.package.name },
    { title: 'Doanh thu', render: (_, p) => formatVND(p.amount), align: 'right' },
    { title: 'Giao dịch', dataIndex: 'paymentCount', align: 'right' },
  ];

  return (
    <Card
      title="Doanh thu"
      style={{ marginBottom: space.md }}
      extra={
        <Segmented<ReportGroupBy>
          options={GROUPS}
          value={groupBy}
          onChange={setGroupBy}
          aria-label="Gom doanh thu"
        />
      }
    >
      {isError ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : isPending ? (
        <Skeleton active paragraph={{ rows: 5 }} aria-busy="true" />
      ) : (
        <>
          <Row gutter={[space.md, space.md]} style={{ marginBottom: space.md }}>
            <Col xs={12} md={8}>
              <Statistic title="Tổng doanh thu" value={formatVND(data.totalAmount)} />
            </Col>
            <Col xs={12} md={8}>
              <Statistic title="Số giao dịch" value={data.paymentCount} />
            </Col>
          </Row>
          <Row gutter={[space.lg, space.md]}>
            <Col xs={24} xl={14}>
              <Table<Point>
                columns={seriesColumns}
                dataSource={data.series}
                rowKey="period"
                size="small"
                pagination={data.series.length > 12 ? { pageSize: 12, showSizeChanger: false } : false}
                scroll={{ x: 'max-content' }}
              />
            </Col>
            <Col xs={24} xl={10}>
              <Table<ByPackage>
                columns={packageColumns}
                dataSource={data.byPackage}
                rowKey={(p) => p.package.id}
                size="small"
                pagination={false}
                scroll={{ x: 'max-content' }}
                locale={{ emptyText: <EmptyState description="Chưa có doanh thu trong khoảng này" /> }}
              />
            </Col>
          </Row>
        </>
      )}
    </Card>
  );
};
