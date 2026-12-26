import { Avatar, Button, Card, Skeleton, Space, Tag, Typography } from 'antd';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ErrorState, PageHeader } from '../../components';
import { BookAppointmentDrawer } from '../../features/appointments/components/BookAppointmentDrawer';
import { useAuth } from '../../features/auth';
import { useTrainer } from '../../features/trainers/api';
import { space } from '../../theme/tokens';

/** UC14 Hồ sơ PT (`/trainers/:id`): chuyên môn, kinh nghiệm, giới thiệu; hội viên đặt lịch (UC15). */
export const TrainerProfilePage = () => {
  const { id = '' } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [booking, setBooking] = useState(false);
  const trainer = useTrainer(id);
  const canBook = !user || user.role === 'MEMBER';

  if (trainer.isPending) return <Skeleton active paragraph={{ rows: 8 }} />;
  if (trainer.isError) return <ErrorState error={trainer.error} onRetry={() => void trainer.refetch()} />;
  const t = trainer.data;

  const book = () =>
    user ? setBooking(true) : navigate(`/login?next=${encodeURIComponent(`/trainers/${id}`)}`);

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>
      <Typography.Text type="secondary">
        <Link to="/trainers">Huấn luyện viên</Link> / {t.fullName}
      </Typography.Text>
      <PageHeader
        title={
          <Space>
            <Avatar size={56}>{t.fullName.charAt(0)}</Avatar>
            {t.fullName}
          </Space>
        }
        description={t.experienceYears !== null ? `${t.experienceYears} năm kinh nghiệm` : undefined}
        extra={
          canBook && (
            <Button type="primary" onClick={book}>
              Đặt lịch
            </Button>
          )
        }
      />
      <Card title="Giới thiệu" style={{ maxWidth: 720 }}>
        <Space wrap style={{ marginBottom: space.md }}>
          {t.specialties.map((s) => (
            <Tag key={s}>{s}</Tag>
          ))}
        </Space>
        <Typography.Paragraph>{t.bio ?? 'PT chưa viết giới thiệu.'}</Typography.Paragraph>
        {canBook && (
          <Typography.Text type="secondary">
            Chọn giờ bạn muốn tập khi đặt lịch, PT sẽ đồng ý hoặc từ chối.
          </Typography.Text>
        )}
      </Card>
      {user?.role === 'MEMBER' && (
        <BookAppointmentDrawer
          open={booking}
          trainerId={t.id}
          onClose={() => setBooking(false)}
          onBooked={(appointmentId) => navigate(`/member/appointments/${appointmentId}`)}
        />
      )}
    </div>
  );
};
