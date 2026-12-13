import { Button, Card, Input, Space, Typography } from 'antd';
import type { TableColumnsType } from 'antd';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { StatusTag } from '../../app/feedback/StatusTag';
import { DataTable, EmptyState, ErrorState, PageHeader } from '../../components';
import { useMe } from '../../features/profile/api';
import { useTrainerMembers, type TrainerMember } from '../../features/training/api';
import { formatDateTime, formatSessionsLeft } from '../../lib/format';
import { space } from '../../theme/tokens';

const PAGE_SIZE = 20;

/** DataTable cần khóa dòng dạng chuỗi: dùng `members.id`. */
type Row = TrainerMember & { id: string };

/**
 * UC28 Hội viên phụ trách (`/trainer/members`): hội viên có lịch với PT (quyết định 16), gói PT và số buổi
 * do BE tính, buổi sắp tới gần nhất trước. Bấm vào hội viên để ghi chú, lập kế hoạch (UC29, UC30).
 */
export const TrainerMembersPage = () => {
  const navigate = useNavigate();
  const me = useMe();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const trainerId = me.data?.trainer?.id;
  const { data, isPending, isFetching, isError, error, refetch } = useTrainerMembers(trainerId, {
    page,
    pageSize: PAGE_SIZE,
    ...(q ? { q } : {}),
  });

  const columns: TableColumnsType<Row> = [
    {
      title: 'Hội viên',
      render: (_, m) => <Link to={`/trainer/members/${m.member.id}`}>{m.member.fullName}</Link>,
    },
    { title: 'Mã', render: (_, m) => m.member.memberCode },
    { title: 'Số điện thoại', render: (_, m) => m.member.phone },
    {
      title: 'Gói PT',
      render: (_, m) =>
        m.subscriptions.length === 0 ? (
          '—'
        ) : (
          <Space direction="vertical" size={space.xs}>
            {m.subscriptions.map((s) => (
              <Space key={s.id} size={space.sm} wrap>
                <span>{s.packageName}</span>
                {s.sessions && (
                  <Typography.Text strong>
                    {formatSessionsLeft(s.sessions.remaining, s.sessions.total)}
                  </Typography.Text>
                )}
                {s.status !== 'ACTIVE' && <StatusTag kind="subscription" value={s.status} />}
              </Space>
            ))}
          </Space>
        ),
    },
    {
      title: 'Buổi sắp tới',
      render: (_, m) => (m.nextAppointmentAt ? formatDateTime(m.nextAppointmentAt) : 'Chưa có'),
    },
    {
      title: 'Thao tác',
      render: (_, m) => (
        <Button onClick={() => navigate(`/trainer/members/${m.member.id}`)}>Xem kế hoạch</Button>
      ),
    },
  ];

  const failed = me.isError || isError;

  return (
    <div>
      <PageHeader
        title="Hội viên phụ trách"
        description="Hội viên đã đặt lịch với bạn, buổi sắp tới gần nhất trước."
      />
      <Space wrap style={{ marginBottom: space.md }}>
        <Input.Search
          aria-label="Tìm hội viên"
          placeholder="Tên, số điện thoại hoặc mã"
          allowClear
          onSearch={(v) => {
            setQ(v.trim());
            setPage(1);
          }}
          style={{ width: 280 }}
        />
      </Space>
      {failed ? (
        <ErrorState error={me.error ?? error} onRetry={() => void (me.isError ? me.refetch() : refetch())} />
      ) : (
        <Card>
          <DataTable<Row>
            columns={columns}
            rows={data?.data.map((m) => ({ ...m, id: m.member.id }))}
            rowKey="id"
            loading={me.isPending || isPending || isFetching}
            meta={data?.meta}
            onPageChange={setPage}
            empty={
              <EmptyState
                description={q ? 'Không tìm thấy hội viên khớp' : 'Bạn chưa phụ trách hội viên nào'}
              />
            }
          />
        </Card>
      )}
    </div>
  );
};
