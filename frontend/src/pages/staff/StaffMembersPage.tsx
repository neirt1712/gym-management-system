import { Button, Card, Input, Select, Space, Tag } from 'antd';
import type { TableColumnsType } from 'antd';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMembersBase } from '../../features/members/useMembersBase';
import { DataTable, EmptyState, ErrorState, PageHeader } from '../../components';
import { AddMemberModal } from '../../features/counter/components/AddMemberModal';
import { useMembers, type Member } from '../../features/members/api';
import { space } from '../../theme/tokens';

type SubFilter = 'ALL' | 'ACTIVE' | 'NONE';
const PAGE_SIZE = 20;

/** UC12, UC13 Hội viên (`/staff/members`): tìm theo tên, SĐT, mã; lọc có gói hay chưa; thêm hội viên tại quầy. */
export const StaffMembersPage = () => {
  const navigate = useNavigate();
  const base = useMembersBase();
  const [q, setQ] = useState('');
  const [sub, setSub] = useState<SubFilter>('ALL');
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const { data, isPending, isFetching, isError, error, refetch } = useMembers({
    page,
    pageSize: PAGE_SIZE,
    ...(q ? { q } : {}),
    ...(sub !== 'ALL' ? { hasActiveSubscription: sub === 'ACTIVE' } : {}),
  });

  const reset = () => {
    setQ('');
    setSub('ALL');
    setPage(1);
  };

  const columns: TableColumnsType<Member> = [
    { title: 'Mã', dataIndex: 'memberCode' },
    { title: 'Họ tên', dataIndex: 'fullName' },
    { title: 'Số điện thoại', dataIndex: 'phone' },
    {
      title: 'Gói',
      render: (_, m) =>
        m.hasActiveSubscription ? <Tag color="success">Hội viên</Tag> : <Tag>Khách hàng (chưa có gói)</Tag>,
    },
    {
      title: 'Tài khoản',
      render: (_, m) =>
        m.accountStatus === 'LOCKED' ? <Tag color="error">Đã khóa</Tag> : <Tag>Đang hoạt động</Tag>,
    },
    {
      title: 'Thao tác',
      render: (_, m) => <Button onClick={() => navigate(`${base}/${m.id}`)}>Xem</Button>,
    },
  ];

  return (
    <div>
      <PageHeader
        title="Hội viên"
        description="Tìm, thêm hồ sơ; mua gói hộ và thu tiền trong chi tiết hội viên."
        extra={
          <Button type="primary" onClick={() => setAdding(true)}>
            Thêm hội viên
          </Button>
        }
      />
      <Space
        wrap
        size={space.md}
        style={{ marginBottom: space.md, width: '100%', justifyContent: 'space-between' }}
      >
        <Space wrap size={space.md}>
          <Input.Search
            aria-label="Tìm hội viên"
            placeholder="Tên, số điện thoại hoặc mã"
            allowClear
            key={q === '' ? 'empty' : 'filled'}
            defaultValue={q}
            onSearch={(v) => {
              setQ(v.trim());
              setPage(1);
            }}
            style={{ width: 300 }}
          />
          <Select<SubFilter>
            aria-label="Trạng thái gói"
            value={sub}
            onChange={(v) => {
              setSub(v);
              setPage(1);
            }}
            style={{ width: 200 }}
            options={[
              { value: 'ALL', label: 'Tất cả' },
              { value: 'ACTIVE', label: 'Đang có gói' },
              { value: 'NONE', label: 'Chưa có gói' },
            ]}
          />
        </Space>
        <Button onClick={reset}>Đặt lại</Button>
      </Space>

      {isError ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : (
        <Card>
          <DataTable<Member>
            columns={columns}
            rows={data?.data}
            rowKey="id"
            loading={isPending || isFetching}
            meta={data?.meta}
            onPageChange={setPage}
            empty={
              <EmptyState
                description="Không tìm thấy hội viên nào"
                action={<Button onClick={() => setAdding(true)}>Thêm hội viên mới</Button>}
              />
            }
          />
        </Card>
      )}
      <AddMemberModal open={adding} onClose={() => setAdding(false)} />
    </div>
  );
};
