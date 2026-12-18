import { Button, Card, Input, Select, Space, Tag } from 'antd';
import type { TableColumnsType } from 'antd';
import { useState } from 'react';
import { StatusTag } from '../../app/feedback/StatusTag';
import { ROLE_LABEL, type Role } from '../../app/roles';
import { DataTable, EmptyState, ErrorState, PageHeader } from '../../components';
import { useAuth } from '../../features/auth';
import { useUsers, type User, type UserListQuery } from '../../features/users/api';
import { CreateUserModal } from '../../features/users/components/CreateUserModal';
import { EditUserModal } from '../../features/users/components/EditUserModal';
import { ReasonModal, type ReasonDialog } from '../../features/users/components/ReasonModal';
import { formatDate } from '../../lib/format';
import { space } from '../../theme/tokens';

const PAGE_SIZE = 20;

/** UC31–UC35 Tài khoản (`/admin/users`): tìm, lọc, tạo Staff/PT, sửa thông tin, khóa/mở, đổi vai trò. */
export const AdminUsersPage = () => {
  const { user: me } = useAuth();
  const [q, setQ] = useState('');
  const [role, setRole] = useState<Role | 'ALL'>('ALL');
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [dialog, setDialog] = useState<ReasonDialog>(null);
  const [editing, setEditing] = useState<User | null>(null);
  const params: UserListQuery = {
    page,
    pageSize: PAGE_SIZE,
    ...(q ? { q } : {}),
    ...(role !== 'ALL' ? { role } : {}),
  };
  const { data, isPending, isFetching, isError, error, refetch } = useUsers(params);

  const columns: TableColumnsType<User> = [
    { title: 'Họ tên', dataIndex: 'fullName' },
    { title: 'Số điện thoại', dataIndex: 'phone' },
    { title: 'Vai trò', render: (_, u) => <Tag>{ROLE_LABEL[u.role]}</Tag> },
    { title: 'Trạng thái', render: (_, u) => <StatusTag kind="account" value={u.status} /> },
    { title: 'Tạo ngày', render: (_, u) => formatDate(u.createdAt) },
    {
      title: 'Thao tác',
      render: (_, u) => (
        <Space>
          <Button onClick={() => setEditing(u)}>Sửa</Button>
          {/* Q25(d): không tự khóa, tự đổi vai trò của mình, tránh hệ thống mất Admin */}
          {u.id !== me?.id && (
            <Button danger={u.status === 'ACTIVE'} onClick={() => setDialog({ user: u, kind: 'STATUS' })}>
              {u.status === 'ACTIVE' ? 'Khóa' : 'Mở khóa'}
            </Button>
          )}
          {u.role !== 'MEMBER' && u.id !== me?.id && (
            <Button onClick={() => setDialog({ user: u, kind: 'ROLE' })}>Đổi vai trò</Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Tài khoản"
        description="Tạo tài khoản Staff, PT; khóa, mở hoặc đổi vai trò kèm lý do."
        extra={
          <Button type="primary" onClick={() => setCreating(true)}>
            Tạo tài khoản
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
            aria-label="Tìm tài khoản"
            placeholder="Tên hoặc số điện thoại"
            allowClear
            onSearch={(v) => {
              setQ(v.trim());
              setPage(1);
            }}
            style={{ width: 280 }}
          />
          <Select<Role | 'ALL'>
            aria-label="Vai trò"
            value={role}
            onChange={(v) => {
              setRole(v);
              setPage(1);
            }}
            style={{ width: 200 }}
            options={[
              { value: 'ALL', label: 'Mọi vai trò' },
              ...(['ADMIN', 'STAFF', 'TRAINER', 'MEMBER'] as const).map((r) => ({
                value: r,
                label: ROLE_LABEL[r],
              })),
            ]}
          />
        </Space>
        <Button
          onClick={() => {
            setQ('');
            setRole('ALL');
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
          <DataTable<User>
            columns={columns}
            rows={data?.data}
            rowKey="id"
            loading={isPending || isFetching}
            meta={data?.meta}
            onPageChange={setPage}
            empty={<EmptyState description="Không có tài khoản nào khớp bộ lọc" />}
          />
        </Card>
      )}
      <CreateUserModal open={creating} onClose={() => setCreating(false)} />
      <ReasonModal dialog={dialog} onClose={() => setDialog(null)} />
      <EditUserModal user={editing} onClose={() => setEditing(null)} />
    </div>
  );
};
