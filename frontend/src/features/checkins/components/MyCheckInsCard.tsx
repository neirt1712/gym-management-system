import { Alert, App, Button, Card, Skeleton, Typography } from 'antd';
import { ErrorState } from '../../../components';
import { getErrorMessage } from '../../../lib/errors';
import { formatDateTime } from '../../../lib/format';
import { useCheckIns, useCheckOut, type CheckIn } from '../api';

/**
 * UC11 cho hội viên: lượt đang trong phòng kèm nút tự check-out
 * (`GET /check-ins?present=true`, BE chỉ trả lượt của hội viên đang đăng nhập).
 */
export const MyCheckInsCard = () => {
  const { message } = App.useApp();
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
      {present.isPending ? (
        <Skeleton active paragraph={{ rows: 1 }} />
      ) : present.isError ? (
        <ErrorState error={present.error} onRetry={() => void present.refetch()} />
      ) : open ? (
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
      ) : (
        <Typography.Text type="secondary">
          Bạn đang không ở phòng tập. Khi tới, đọc số điện thoại cho quầy để check-in.
        </Typography.Text>
      )}
    </Card>
  );
};
