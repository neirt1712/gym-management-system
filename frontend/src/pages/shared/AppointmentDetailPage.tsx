import { Card, Descriptions, Skeleton, Typography } from 'antd';
import { Link, useParams } from 'react-router-dom';
import { StatusTag } from '../../app/feedback/StatusTag';
import { ErrorState, PageHeader } from '../../components';
import { useAppointment } from '../../features/appointments/api';
import { AppointmentActions } from '../../features/appointments/components/AppointmentActions';
import { useAuth } from '../../features/auth';
import { formatDateTime, formatTimeRange } from '../../lib/format';
import { space } from '../../theme/tokens';

const BACK: Record<string, { to: string; label: string }> = {
  MEMBER: { to: '/member/appointments', label: 'Lịch tập' },
  TRAINER: { to: '/trainer/schedule', label: 'Lịch tập' },
};

const WAITING: Partial<Record<string, string>> = {
  PENDING: 'Chờ PT đồng ý',
  CONFIRMED: 'Đã chốt, chờ tới giờ tập',
};

/**
 * UC16–UC18 Chi tiết lịch PT (hội viên `/member/appointments/:id`, PT `/trainer/appointments/:id`):
 * thông tin buổi tập và nút theo `allowedActions`.
 */
export const AppointmentDetailPage = () => {
  const { id = '' } = useParams();
  const { user } = useAuth();
  const { data: a, isPending, isError, error, refetch } = useAppointment(id);
  const back = BACK[user?.role ?? ''] ?? BACK.MEMBER;

  if (isPending) {
    return (
      <Card aria-busy="true">
        <Skeleton active paragraph={{ rows: 6 }} />
      </Card>
    );
  }
  if (isError) return <ErrorState error={error} onRetry={() => void refetch()} />;

  return (
    <div>
      <Typography.Text type="secondary">
        <Link to={back?.to ?? '/'}>{back?.label}</Link> / Chi tiết lịch
      </Typography.Text>
      <PageHeader
        title={formatTimeRange(a.startsAt, a.endsAt)}
        description={`${a.member.fullName} với PT ${a.trainer.fullName} · ${a.subscription.packageName}`}
      />
      <Card title="Buổi tập" style={{ maxWidth: 640 }}>
        <Descriptions column={1} size="small" style={{ marginBottom: space.md }}>
          <Descriptions.Item label="Trạng thái">
            <StatusTag kind="appointment" value={a.status} />
          </Descriptions.Item>
          {WAITING[a.status] && <Descriptions.Item label="Tiến độ">{WAITING[a.status]}</Descriptions.Item>}
          <Descriptions.Item label="Hội viên">
            {a.member.fullName} · {a.member.phone}
          </Descriptions.Item>
          <Descriptions.Item label="PT">{a.trainer.fullName}</Descriptions.Item>
          <Descriptions.Item label="Gói">{a.subscription.packageName}</Descriptions.Item>
          {a.note && <Descriptions.Item label="Ghi chú">{a.note}</Descriptions.Item>}
          {a.completedBy && (
            <Descriptions.Item label="Xác nhận">
              {a.completedBy.fullName}
              {a.completedAt && ` · ${formatDateTime(a.completedAt)}`}
            </Descriptions.Item>
          )}
        </Descriptions>
        <AppointmentActions appointment={a} />
      </Card>
    </div>
  );
};
