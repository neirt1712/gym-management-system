import { Drawer, Segmented, Space, Typography } from 'antd';
import type { TableColumnsType } from 'antd';
import { useEffect, useState } from 'react';
import { StatusTag } from '../../../app/feedback/StatusTag';
import { DataTable, EmptyState, ErrorState } from '../../../components';
import { formatDateTime, formatTimeRange } from '../../../lib/format';
import { space } from '../../../theme/tokens';
import { useClassEnrollments, type ClassEnrollment, type GymClass } from '../api';

type Filter = 'REGISTERED' | 'ALL';

type Props = { gymClass: GymClass | null; onClose: () => void };

/** UC38 Danh sách đăng ký của một lớp (Admin). Mặc định chỉ người đang đăng ký; chọn "Tất cả" để xem cả đã hủy. */
export const ClassEnrollmentsDrawer = ({ gymClass, onClose }: Props) => {
  const [filter, setFilter] = useState<Filter>('REGISTERED');
  const [page, setPage] = useState(1);
  const { data, isPending, isFetching, isError, error, refetch } = useClassEnrollments(gymClass?.id, {
    page,
    pageSize: 20,
    ...(filter === 'REGISTERED' ? { status: 'REGISTERED' } : {}),
  });

  useEffect(() => {
    setFilter('REGISTERED');
    setPage(1);
  }, [gymClass?.id]);

  const columns: TableColumnsType<ClassEnrollment> = [
    { title: 'Mã hội viên', render: (_, e) => e.member.memberCode },
    { title: 'Họ tên', render: (_, e) => e.member.fullName },
    { title: 'Số điện thoại', render: (_, e) => e.member.phone },
    { title: 'Đăng ký lúc', render: (_, e) => formatDateTime(e.createdAt) },
    { title: 'Trạng thái', render: (_, e) => <StatusTag kind="enrollment" value={e.status} /> },
  ];

  return (
    <Drawer
      open={!!gymClass}
      onClose={onClose}
      width={760}
      title={gymClass ? `Danh sách đăng ký: ${gymClass.name}` : 'Danh sách đăng ký'}
    >
      {gymClass && (
        <Space direction="vertical" size={space.md} style={{ width: '100%' }}>
          <Typography.Text type="secondary">
            {formatTimeRange(gymClass.startsAt, gymClass.endsAt)} · {gymClass.trainer.fullName} · Đã đăng ký{' '}
            {gymClass.enrolledCount}/{gymClass.capacity}
          </Typography.Text>
          <Segmented<Filter>
            aria-label="Lọc đăng ký"
            value={filter}
            onChange={(v) => {
              setFilter(v);
              setPage(1);
            }}
            options={[
              { label: 'Đang đăng ký', value: 'REGISTERED' },
              { label: 'Tất cả', value: 'ALL' },
            ]}
          />
          {isError ? (
            <ErrorState error={error} onRetry={() => void refetch()} />
          ) : (
            <DataTable<ClassEnrollment>
              columns={columns}
              rows={data?.data}
              rowKey="id"
              loading={isPending || isFetching}
              meta={data?.meta}
              onPageChange={setPage}
              empty={<EmptyState description="Chưa có hội viên nào đăng ký lớp này" />}
            />
          )}
        </Space>
      )}
    </Drawer>
  );
};
