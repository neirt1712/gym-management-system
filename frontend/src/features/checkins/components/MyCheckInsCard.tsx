import { Alert, App, Button, Card, Space } from 'antd';
import { useState } from 'react';
import { DataTable, EmptyState, ErrorState } from '../../../components';
import { getErrorMessage } from '../../../lib/errors';
import { formatDateTime } from '../../../lib/format';
import { space } from '../../../theme/tokens';
import { useCheckIns, useCheckOut, type CheckIn } from '../api';
import { checkInColumns } from '../columns';

const PAGE_SIZE = 5;

/**
 * UC17, UC18 cho hội viên: lượt đang trong phòng kèm nút tự check-out, và lịch sử ra vào của mình
 * (`GET /check-ins`, BE chỉ trả lượt của hội viên đang đăng nhập).
 */
export const MyCheckInsCard = () => {
  const { message } = App.useApp();
  const [page, setPage] = useState(1);
  const { data, isPending, isFetching, isError, error, refetch } = useCheckIns({ page, pageSize: PAGE_SIZE });
  const present = useCheckIns({ present: true, pageSize: 1 });
  const checkOut = useCheckOut();
  const open: CheckIn | undefined = present.data?.data[0];

  const leave = (id: string) =>
    checkOut.mutate(id, {
      onSuccess: () => void message.success('Đã check-out'),
      onError: (err) => void message.error(getErrorMessage(err)),
    });

  return (
    <Card title="Ra vào phòng tập">
      <Space direction="vertical" size={space.md} style={{ width: '100%' }}>
        {open && (
          <Alert
            type="info"
            showIcon
            message={`Bạn đang trong phòng từ ${formatDateTime(open.checkedInAt)}`}
            action={
              <Button size="small" loading={checkOut.isPending} onClick={() => leave(open.id)}>
                Check-out
              </Button>
            }
          />
        )}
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
            empty={
              <EmptyState description="Bạn chưa check-in lần nào. Đưa mã QR cho quầy khi tới phòng tập." />
            }
          />
        )}
      </Space>
    </Card>
  );
};
