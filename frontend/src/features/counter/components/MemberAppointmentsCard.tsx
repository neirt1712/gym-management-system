import { Button, Card } from 'antd';
import type { TableColumnsType } from 'antd';
import { useState } from 'react';
import { StatusTag } from '../../../app/feedback/StatusTag';
import { DataTable, EmptyState, ErrorState } from '../../../components';
import { formatTimeRange } from '../../../lib/format';
import { useAppointments, type Appointment } from '../../appointments/api';
import { BookAppointmentDrawer } from '../../appointments/components/BookAppointmentDrawer';

const PAGE_SIZE = 10;
const AWAITING: Record<NonNullable<Appointment['awaitingRole']>, string> = {
  MEMBER: 'Chờ hội viên trả lời',
  TRAINER: 'Chờ PT trả lời',
};

const columns: TableColumnsType<Appointment> = [
  { title: 'Giờ tập', render: (_, a) => formatTimeRange(a.startsAt, a.endsAt) },
  { title: 'PT', render: (_, a) => a.trainer.fullName },
  { title: 'Trạng thái', render: (_, a) => <StatusTag kind="appointment" value={a.status} /> },
  { title: 'Đang chờ', render: (_, a) => (a.awaitingRole ? AWAITING[a.awaitingRole] : '—') },
];

/**
 * UC26 Quầy xem lịch PT sắp tới của một hội viên (đang chờ và đã chốt);
 * UC23 đề xuất lịch hộ (đề xuất ghi là của bên hội viên, chờ PT trả lời).
 */
export const MemberAppointmentsCard = ({ memberId }: { memberId: string }) => {
  const [page, setPage] = useState(1);
  const [booking, setBooking] = useState(false);
  const { data, isPending, isFetching, isError, error, refetch } = useAppointments({
    memberId,
    status: ['PENDING', 'CONFIRMED'],
    page,
    pageSize: PAGE_SIZE,
  });

  return (
    <Card title="Lịch PT sắp tới" extra={<Button onClick={() => setBooking(true)}>Đặt lịch PT hộ</Button>}>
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
      <BookAppointmentDrawer
        open={booking}
        memberId={memberId}
        onClose={() => setBooking(false)}
        onBooked={() => setBooking(false)}
      />
    </Card>
  );
};
