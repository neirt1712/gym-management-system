import { App, Button, Card, DatePicker, Segmented, Space } from 'antd';
import type { TableColumnsType } from 'antd';
import type { Dayjs } from 'dayjs';
import { useState } from 'react';
import { StatusTag } from '../../app/feedback/StatusTag';
import { DataTable, EmptyState, ErrorState, PageHeader } from '../../components';
import { useClasses, useUpdateClass, type ClassListQuery, type GymClass } from '../../features/classes/api';
import { ClassEnrollmentsDrawer } from '../../features/classes/components/ClassEnrollmentsDrawer';
import { ClassFormModal } from '../../features/classes/components/ClassFormModal';
import { getErrorCode, getErrorMessage } from '../../lib/errors';
import { formatDateTime, formatTimeRange } from '../../lib/format';
import { space } from '../../theme/tokens';

type StatusFilter = 'SCHEDULED' | 'CANCELLED' | 'ALL';

const PAGE_SIZE = 20;

/**
 * UC36 Quản lý lớp (`/admin/classes`): tạo, sửa, đổi PT, sức chứa, hủy lớp.
 * UC38 Danh sách đăng ký mở trong ngăn kéo bên phải. Không gửi `from` thì BE lấy lớp từ hôm nay.
 */
export const AdminClassesPage = () => {
  const { modal, message } = App.useApp();
  const [status, setStatus] = useState<StatusFilter>('SCHEDULED');
  const [from, setFrom] = useState<Dayjs | null>(null);
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<GymClass | null>(null);
  const [viewing, setViewing] = useState<GymClass | null>(null);
  const update = useUpdateClass();

  const params: ClassListQuery = {
    page,
    pageSize: PAGE_SIZE,
    ...(status !== 'ALL' ? { status } : {}),
    ...(from ? { from: from.format('YYYY-MM-DD') } : {}),
  };
  const { data, isPending, isFetching, isError, error, refetch } = useClasses(params);

  const reset = () => {
    setStatus('SCHEDULED');
    setFrom(null);
    setPage(1);
  };

  const cancelClass = (c: GymClass) =>
    modal.confirm({
      title: 'Hủy lớp này?',
      content: `${c.name}, ${formatTimeRange(c.startsAt, c.endsAt)}. ${c.enrolledCount} hội viên đang đăng ký sẽ nhận thông báo. Lớp đã hủy không mở lại được.`,
      okText: 'Hủy lớp',
      okButtonProps: { danger: true },
      cancelText: 'Giữ lớp',
      onOk: () =>
        update
          .mutateAsync({ id: c.id, body: { status: 'CANCELLED' } })
          .then(() => void message.success('Đã hủy lớp'))
          .catch((err: unknown) => {
            const code = getErrorCode(err);
            if (code && code !== 'FORBIDDEN') void message.error(getErrorMessage(err));
          }),
    });

  const columns: TableColumnsType<GymClass> = [
    { title: 'Tên lớp', dataIndex: 'name' },
    { title: 'Giờ học', render: (_, c) => formatTimeRange(c.startsAt, c.endsAt) },
    { title: 'PT', render: (_, c) => c.trainer.fullName },
    { title: 'Đã đăng ký', render: (_, c) => `${c.enrolledCount}/${c.capacity}` },
    { title: 'Hạn hủy đăng ký', render: (_, c) => formatDateTime(c.cancelDeadline) },
    { title: 'Trạng thái', render: (_, c) => <StatusTag kind="classSession" value={c.status} /> },
    {
      title: 'Thao tác',
      render: (_, c) => (
        <Space wrap size={space.sm}>
          <Button onClick={() => setViewing(c)}>Xem đăng ký</Button>
          {c.status === 'SCHEDULED' && (
            <>
              <Button onClick={() => setEditing(c)}>Sửa</Button>
              <Button
                danger
                loading={update.isPending && update.variables?.id === c.id}
                onClick={() => cancelClass(c)}
              >
                Hủy lớp
              </Button>
            </>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Lớp học"
        description="Tạo từng buổi lớp, gán PT, sức chứa và hạn hủy. Hủy lớp sẽ báo cho hội viên đã đăng ký."
        extra={
          <Button type="primary" onClick={() => setCreating(true)}>
            Thêm lớp
          </Button>
        }
      />
      <Space
        wrap
        size={space.md}
        style={{ marginBottom: space.md, width: '100%', justifyContent: 'space-between' }}
      >
        <Space wrap size={space.md}>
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
          <Segmented<StatusFilter>
            aria-label="Trạng thái lớp"
            value={status}
            onChange={(v) => {
              setStatus(v);
              setPage(1);
            }}
            options={[
              { label: 'Sắp diễn ra', value: 'SCHEDULED' },
              { label: 'Đã hủy', value: 'CANCELLED' },
              { label: 'Tất cả', value: 'ALL' },
            ]}
          />
        </Space>
        <Button onClick={reset}>Đặt lại</Button>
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
            empty={
              <EmptyState
                description="Không có lớp nào khớp bộ lọc"
                action={<Button onClick={() => setCreating(true)}>Thêm lớp mới</Button>}
              />
            }
          />
        </Card>
      )}
      <ClassFormModal open={creating} onClose={() => setCreating(false)} />
      <ClassFormModal open={!!editing} gymClass={editing ?? undefined} onClose={() => setEditing(null)} />
      <ClassEnrollmentsDrawer gymClass={viewing} onClose={() => setViewing(null)} />
    </div>
  );
};
