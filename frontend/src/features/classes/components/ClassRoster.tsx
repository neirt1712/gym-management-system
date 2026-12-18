import { Button, Card, DatePicker, Space } from 'antd';
import type { TableColumnsType } from 'antd';
import type { Dayjs } from 'dayjs';
import { useState } from 'react';
import { StatusTag } from '../../../app/feedback/StatusTag';
import { DataTable, EmptyState, ErrorState } from '../../../components';
import { formatDateTime, formatTimeRange } from '../../../lib/format';
import { space } from '../../../theme/tokens';
import { useClasses, type ClassListQuery, type GymClass } from '../api';
import { ClassEnrollmentsDrawer } from './ClassEnrollmentsDrawer';

const PAGE_SIZE = 20;

type Props = {
  /** PT chỉ xem lớp mình dạy (`trainers.id`); bỏ trống là mọi lớp (quầy). */
  trainerId?: string;
  emptyText: string;
};

/**
 * UC38 Xem lớp sắp diễn ra và danh sách đăng ký, chỉ đọc (quầy và PT).
 * Không gửi `from` thì BE lấy lớp từ hôm nay.
 */
export const ClassRoster = ({ trainerId, emptyText }: Props) => {
  const [from, setFrom] = useState<Dayjs | null>(null);
  const [page, setPage] = useState(1);
  const [viewing, setViewing] = useState<GymClass | null>(null);

  const params: ClassListQuery = {
    page,
    pageSize: PAGE_SIZE,
    status: 'SCHEDULED',
    ...(trainerId ? { trainerId } : {}),
    ...(from ? { from: from.format('YYYY-MM-DD') } : {}),
  };
  const { data, isPending, isFetching, isError, error, refetch } = useClasses(params);

  const columns: TableColumnsType<GymClass> = [
    { title: 'Tên lớp', dataIndex: 'name' },
    { title: 'Giờ học', render: (_, c) => formatTimeRange(c.startsAt, c.endsAt) },
    ...(trainerId ? [] : [{ title: 'PT', render: (_: unknown, c: GymClass) => c.trainer.fullName }]),
    { title: 'Đã đăng ký', render: (_, c) => `${c.enrolledCount}/${c.capacity}` },
    { title: 'Hạn hủy đăng ký', render: (_, c) => formatDateTime(c.cancelDeadline) },
    { title: 'Trạng thái', render: (_, c) => <StatusTag kind="classSession" value={c.status} /> },
    { title: 'Thao tác', render: (_, c) => <Button onClick={() => setViewing(c)}>Xem đăng ký</Button> },
  ];

  return (
    <>
      <Space
        wrap
        size={space.md}
        style={{ marginBottom: space.md, width: '100%', justifyContent: 'space-between' }}
      >
        <DatePicker
          aria-label="Từ ngày"
          placeholder="Từ ngày (mặc định hôm nay)"
          format="DD/MM/YYYY"
          value={from}
          onChange={(d) => {
            setFrom(d);
            setPage(1);
          }}
          style={{ width: 220 }}
        />
        <Button
          onClick={() => {
            setFrom(null);
            setPage(1);
          }}
        >
          Đặt lại
        </Button>
      </Space>
      {isError ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : (
        <Card>
          <DataTable<GymClass>
            columns={columns}
            rows={data?.data}
            rowKey="id"
            loading={isPending || isFetching}
            meta={data?.meta}
            onPageChange={setPage}
            empty={<EmptyState description={emptyText} />}
          />
        </Card>
      )}
      <ClassEnrollmentsDrawer gymClass={viewing} onClose={() => setViewing(null)} />
    </>
  );
};
