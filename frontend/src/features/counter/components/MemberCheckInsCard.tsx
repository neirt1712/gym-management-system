import { Card } from 'antd';
import type { TableColumnsType } from 'antd';
import { useState } from 'react';
import { DataTable, EmptyState, ErrorState } from '../../../components';
import { formatDateTime } from '../../../lib/format';
import { useCheckIns, type CheckIn } from '../../checkins/api';

const PAGE_SIZE = 10;
const METHOD: Record<CheckIn['method'], string> = { QR: 'Mã QR', PHONE: 'Số điện thoại' };
const CHECKOUT: Record<NonNullable<CheckIn['checkoutType']>, string> = {
  SELF: 'Tự check-out',
  STAFF: 'Quầy check-out',
  AUTO: 'Tự đóng cuối ngày',
};

const columns: TableColumnsType<CheckIn> = [
  { title: 'Vào lúc', render: (_, c) => formatDateTime(c.checkedInAt) },
  {
    title: 'Ra lúc',
    render: (_, c) => (c.checkedOutAt ? formatDateTime(c.checkedOutAt) : 'Đang trong phòng'),
  },
  { title: 'Cách vào', render: (_, c) => METHOD[c.method] },
  { title: 'Cách ra', render: (_, c) => (c.checkoutType ? CHECKOUT[c.checkoutType] : '—') },
];

/** UC18 Lịch sử ra vào của một hội viên tại quầy (`GET /check-ins?memberId=`), mới nhất trước. */
export const MemberCheckInsCard = ({ memberId }: { memberId: string }) => {
  const [page, setPage] = useState(1);
  const { data, isPending, isFetching, isError, error, refetch } = useCheckIns({
    memberId,
    page,
    pageSize: PAGE_SIZE,
  });

  return (
    <Card title="Lịch sử ra vào">
      {isError ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : (
        <DataTable<CheckIn>
          columns={columns}
          rows={data?.data}
          rowKey="id"
          loading={isPending || isFetching}
          meta={data?.meta}
          onPageChange={setPage}
          empty={<EmptyState description="Hội viên chưa check-in lần nào" />}
        />
      )}
    </Card>
  );
};
