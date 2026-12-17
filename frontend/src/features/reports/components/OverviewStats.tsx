import { Card, Col, Row, Skeleton, Statistic, Table, Typography } from 'antd';
import type { TableColumnsType } from 'antd';
import { EmptyState, ErrorState } from '../../../components';
import { formatVND } from '../../../lib/format';
import { space } from '../../../theme/tokens';
import { useReportOverview, type DateRange, type ReportOverview } from '../api';

type PopularPackage = ReportOverview['popularPackages'][number];

const columns: TableColumnsType<PopularPackage> = [
  { title: 'Gói', render: (_, p) => p.package.name },
  { title: 'Đơn đã trả', dataIndex: 'paidOrders', align: 'right' },
  { title: 'Doanh thu', render: (_, p) => formatVND(p.revenue), align: 'right' },
];

/** UC40 Bốn số liệu tổng quan và tối đa 5 gói bán chạy trong khoảng ngày. */
export const OverviewStats = ({ range }: { range: DateRange }) => {
  const { data, isPending, isError, error, refetch } = useReportOverview(range);

  if (isError) return <ErrorState error={error} onRetry={() => void refetch()} />;
  if (isPending) return <Skeleton active paragraph={{ rows: 4 }} aria-busy="true" />;

  const stats = [
    { title: 'Hội viên đang có gói', value: data.totalMembers, hint: 'Tính đến hôm nay' },
    { title: 'Hội viên mới', value: data.newMembers, hint: 'Đơn đầu tiên trong khoảng' },
    { title: 'Lượt check-in', value: data.checkIns, hint: 'Trong khoảng' },
    { title: 'Gói sắp hết hạn', value: data.expiringSoon, hint: 'Trong 7 ngày tới' },
  ];

  return (
    <>
      <Row gutter={[space.md, space.md]} style={{ marginBottom: space.md }}>
        {stats.map((s) => (
          <Col key={s.title} xs={12} lg={6}>
            <Card>
              <Statistic title={s.title} value={s.value} />
              <Typography.Text type="secondary">{s.hint}</Typography.Text>
            </Card>
          </Col>
        ))}
      </Row>
      <Card title="Gói bán chạy" style={{ marginBottom: space.md }}>
        <Table<PopularPackage>
          columns={columns}
          dataSource={data.popularPackages}
          rowKey={(p) => p.package.id}
          pagination={false}
          scroll={{ x: 'max-content' }}
          locale={{
            emptyText: <EmptyState description="Chưa có đơn nào được thanh toán trong khoảng này" />,
          }}
        />
      </Card>
    </>
  );
};
