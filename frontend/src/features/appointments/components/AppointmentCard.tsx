import { Card, Space, Tag, Typography } from 'antd';
import { StatusTag } from '../../../app/feedback/StatusTag';
import { formatTimeRange } from '../../../lib/format';
import type { Appointment } from '../api';

type Props = {
  appointment: Appointment;
  /** Người xem là PT thì hiện tên hội viên; hội viên xem thì hiện tên PT. */
  viewer: 'MEMBER' | 'TRAINER' | 'STAFF';
  onOpen: () => void;
};

/** Một lịch PT trong danh sách: giờ, người kia, gói, trạng thái. Dùng chung cho hội viên, PT, quầy. */
export const AppointmentCard = ({ appointment: a, viewer, onOpen }: Props) => {
  const counterpart = viewer === 'TRAINER' ? a.member.fullName : a.trainer.fullName;
  const range = formatTimeRange(a.startsAt, a.endsAt);
  // Đã chốt nhưng qua giờ kết thúc: buổi đã diễn ra, chờ PT hoặc Admin xác nhận (UC18) nên vẫn nằm ở "Sắp tới".
  const awaitingResult = a.status === 'CONFIRMED' && new Date(a.endsAt).getTime() < Date.now();

  return (
    <Card
      hoverable
      onClick={onOpen}
      role="button"
      aria-label={`Mở lịch ${range} với ${counterpart}`}
      size="small"
    >
      <Space direction="vertical" size={4} style={{ width: '100%' }}>
        <Space wrap style={{ justifyContent: 'space-between', width: '100%' }}>
          <Typography.Text strong>{range}</Typography.Text>
          <StatusTag kind="appointment" value={a.status} />
        </Space>
        <Typography.Text>
          {viewer === 'TRAINER' ? 'Hội viên' : 'PT'}: {counterpart} · {a.subscription.packageName}
        </Typography.Text>
        {a.allowedActions.includes('ACCEPT') && <Tag color="warning">Chờ bạn đồng ý</Tag>}
        {awaitingResult &&
          (a.allowedActions.includes('COMPLETE') ? (
            <Tag color="warning">Đã qua giờ, cần xác nhận buổi tập</Tag>
          ) : (
            <Typography.Text type="secondary">Đã qua giờ, chờ PT xác nhận buổi tập</Typography.Text>
          ))}
        {viewer === 'MEMBER' && a.status === 'PENDING' && (
          <Typography.Text type="secondary">Chờ PT đồng ý</Typography.Text>
        )}
      </Space>
    </Card>
  );
};
