import { Card, Select } from 'antd';
import type { TableColumnsType } from 'antd';
import { useState } from 'react';
import { DataTable, EmptyState, ErrorState } from '../../../components';
import { formatDate } from '../../../lib/format';
import { useExpiringSubscriptions, type Subscription } from '../api';

const PAGE_SIZE = 10;
const DAY_OPTIONS = [7, 14, 30].map((d) => ({ label: `${d} ngày tới`, value: d }));

const columns: TableColumnsType<Subscription> = [
  { title: 'Hội viên', render: (_, s) => s.member.fullName },
  { title: 'Mã', render: (_, s) => s.member.memberCode },
  { title: 'Số điện thoại', render: (_, s) => s.member.phone },
  { title: 'Gói', dataIndex: 'packageName' },
  { title: 'Hết hạn', render: (_, s) => formatDate(s.endsOn) },
  { title: 'Còn lại', render: (_, s) => `${s.daysLeft} ngày`, align: 'right' },
];

/** UC40 Gói sắp hết hạn để quầy gọi nhắc gia hạn. Số ngày còn lại lấy từ BE (`daysLeft`). */
export const ExpiringCard = ({ days, onDaysChange }: { days: number; onDaysChange: (d: number) => void }) => {
  const [page, setPage] = useState(1);
  const { data, isPending, isFetching, isError, error, refetch } = useExpiringSubscriptions({
    days,
    page,
    pageSize: PAGE_SIZE,
  });

  return (
    <Card
      title="Gói sắp hết hạn"
      extra={
        <Select
          aria-label="Khoảng ngày"
          options={DAY_OPTIONS}
          value={days}
          onChange={(d) => {
            onDaysChange(d);
            setPage(1);
          }}
          style={{ width: 140 }}
        />
      }
    >
      {isError ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : (
        <DataTable<Subscription>
          columns={columns}
          rows={data?.data}
          rowKey="id"
          loading={isPending || isFetching}
          meta={data?.meta}
          onPageChange={setPage}
          empty={<EmptyState description={`Không có gói nào hết hạn trong ${days} ngày tới`} />}
        />
      )}
    </Card>
  );
};
