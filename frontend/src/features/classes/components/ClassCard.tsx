import { Avatar, Button, Card, Space, Typography } from 'antd';
import { UserOutlined } from '@ant-design/icons';
import { StatusTag } from '../../../app/feedback/StatusTag';
import { formatDateTime, formatTimeRange } from '../../../lib/format';
import { space } from '../../../theme/tokens';
import type { GymClass } from '../api';
import { classActionFor } from '../rules';

type Props = {
  gymClass: GymClass;
  /** Đang gửi đăng ký hoặc hủy cho chính lớp này: khóa nút. */
  busy: boolean;
  onEnroll: () => void;
  onCancel: () => void;
};

/** Thẻ một buổi lớp cho hội viên (UC37): giờ, PT, số chỗ còn, hạn hủy và nút Đăng ký hoặc Hủy đăng ký. */
export const ClassCard = ({ gymClass: c, busy, onEnroll, onCancel }: Props) => {
  const action = classActionFor(c);

  return (
    <Card
      title={c.name}
      extra={
        c.myEnrollment ? (
          <StatusTag kind="enrollment" value="REGISTERED" />
        ) : (
          <StatusTag kind="classSession" value={c.status} />
        )
      }
      style={{ height: '100%' }}
    >
      <Space direction="vertical" size={space.sm} style={{ width: '100%' }}>
        <Typography.Text strong>{formatTimeRange(c.startsAt, c.endsAt)}</Typography.Text>
        <Space size={space.sm}>
          <Avatar size="small" src={c.trainer.avatarUrl ?? undefined} icon={<UserOutlined />} />
          <Typography.Text>{c.trainer.fullName}</Typography.Text>
        </Space>
        {c.description && <Typography.Text type="secondary">{c.description}</Typography.Text>}
        <Typography.Text>
          Còn <Typography.Text strong>{c.availableSlots}</Typography.Text>/{c.capacity} chỗ
        </Typography.Text>
        <Typography.Text type="secondary">
          Hủy đăng ký trước {formatDateTime(c.cancelDeadline)}
        </Typography.Text>
        {action.kind === 'ENROLL' && (
          <Button block loading={busy} onClick={onEnroll}>
            Đăng ký lớp
          </Button>
        )}
        {action.kind === 'CANCEL' && (
          <Button block danger loading={busy} onClick={onCancel}>
            Hủy đăng ký
          </Button>
        )}
        {action.kind === 'DISABLED' && (
          <Button block disabled>
            {action.reason}
          </Button>
        )}
      </Space>
    </Card>
  );
};
