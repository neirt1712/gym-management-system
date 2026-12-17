import { Card } from 'antd';
import { useState } from 'react';
import { DataTable, EmptyState, ErrorState } from '../../../components';
import { useCheckIns, type CheckIn } from '../../checkins/api';
import { checkInColumns } from '../../checkins/columns';

const PAGE_SIZE = 10;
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
          columns={checkInColumns}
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
