import { Card } from 'antd';
import type { TableColumnsType } from 'antd';
import { useState } from 'react';
import { StatusTag } from '../../../app/feedback/StatusTag';
import { DataTable, EmptyState, ErrorState } from '../../../components';
import { formatTimeRange } from '../../../lib/format';
import { useAppointments, type Appointment } from '../../appointments/api';

const PAGE_SIZE = 10;

const columns: TableColumnsType<Appointment> = [
  { title: 'Giờ tập', render: (_, a) => formatTimeRange(a.startsAt, a.endsAt) },
  { title: 'PT', render: (_, a) => a.trainer.fullName },
  { title: 'Trạng thái', render: (_, a) => <StatusTag kind="appointment" value={a.status} /> },
  { title: 'Gói', render: (_, a) => a.subscription.packageName },
];

/** UC17 Quầy xem lịch PT sắp tới của một hội viên (đang chờ PT đồng ý và đã chốt). Chỉ xem, hội viên tự đặt lịch. */
export const MemberAppointmentsCard = ({ memberId }: { memberId: string }) => {
  const [page, setPage] = useState(1);
  const { data, isPending, isFetching, isError, error, refetch } = useAppointments({
    memberId,
    status: ['PENDING', 'CONFIRMED'],
    page,
    pageSize: PAGE_SIZE,
  });

  return (
    <Card title="Lịch PT sắp tới">
      {isError ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : (
        <DataTable<Appointment>
          columns={columns}
          rows={data?.data}
          rowKey="id"
          loading={isPending || isFetching}
          meta={data?.meta}
          onPageChange={setPage}
          empty={<EmptyState description="Hội viên chưa có lịch PT sắp tới" />}
        />
      )}
    </Card>
  );
};
