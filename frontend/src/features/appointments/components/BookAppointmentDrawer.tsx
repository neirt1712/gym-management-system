import {
  App,
  Button,
  DatePicker,
  Drawer,
  Empty,
  Form,
  Input,
  Select,
  Skeleton,
  Space,
  Typography,
} from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { useState } from 'react';
import { ApiErrorAlert } from '../../../app/feedback/ApiErrorAlert';
import { formatDate, formatSessionsLeft, TZ } from '../../../lib/format';
import { space } from '../../../theme/tokens';
import { useSubscriptions } from '../../subscriptions/api';
import { useTrainers } from '../../trainers/api';
import { useCreateAppointment } from '../api';

type Props = {
  open: boolean;
  onClose: () => void;
  /** PT chọn sẵn (mở từ hồ sơ PT). */
  trainerId?: string;
  onBooked: (appointmentId: string) => void;
};

/**
 * UC15 Hội viên đặt lịch với PT: chọn gói PT còn buổi, chọn PT, chọn giờ bắt đầu.
 * Lịch tạo ra ở trạng thái chờ PT đồng ý; trùng giờ thì BE trả SCHEDULE_CONFLICT.
 */
export const BookAppointmentDrawer = ({ open, onClose, trainerId: presetTrainer, onBooked }: Props) => {
  const { message } = App.useApp();
  const [subscriptionId, setSubscriptionId] = useState<string>();
  const [trainerId, setTrainerId] = useState<string | undefined>(presetTrainer);
  const [startsAt, setStartsAt] = useState<Dayjs | null>(null);
  const [note, setNote] = useState('');
  const subs = useSubscriptions({ status: ['ACTIVE'], type: 'PT' });
  const trainers = useTrainers({ pageSize: 100 });
  const create = useCreateAppointment();

  const sub = subs.data?.data.find((s) => s.id === subscriptionId);
  const noSessions = !!sub?.sessions && sub.sessions.bookable === 0;

  const close = () => {
    setSubscriptionId(undefined);
    setStartsAt(null);
    setNote('');
    create.reset();
    onClose();
  };

  const submit = () => {
    if (!subscriptionId || !trainerId || !startsAt) return;
    create.mutate(
      { subscriptionId, trainerId, startsAt: startsAt.tz(TZ, true).format(), note: note.trim() || null },
      {
        onSuccess: (appointment) => {
          void message.success('Đã gửi yêu cầu đặt lịch');
          close();
          onBooked(appointment.id);
        },
      },
    );
  };

  /** Chỉ cho chọn ngày trong thời hạn gói (ngày lấy từ BE), không chọn ngày đã qua. */
  const disabledDate = (d: Dayjs) =>
    d.isBefore(dayjs(), 'day') ||
    (!!sub && (d.isBefore(dayjs(sub.startsOn), 'day') || d.isAfter(dayjs(sub.endsOn), 'day')));

  return (
    <Drawer open={open} onClose={close} title="Đặt lịch với PT" width={520} destroyOnClose>
      <Form layout="vertical" onFinish={submit} requiredMark={false}>
        {create.isError && <ApiErrorAlert error={create.error} />}
        <Form.Item label="Gói PT" required>
          {subs.isPending ? (
            <Skeleton.Input active block />
          ) : subs.data?.data.length ? (
            <Select
              aria-label="Gói PT"
              placeholder="Chọn gói PT"
              value={subscriptionId}
              onChange={(v) => {
                setSubscriptionId(v);
                setStartsAt(null);
              }}
              options={subs.data.data.map((s) => ({
                value: s.id,
                label: `${s.packageName}${s.sessions ? ` · ${formatSessionsLeft(s.sessions.remaining, s.sessions.total)}, đặt được ${s.sessions.bookable}` : ''}`,
              }))}
            />
          ) : (
            <Empty description="Bạn chưa có gói PT đang hiệu lực" />
          )}
        </Form.Item>
        {sub && (
          <Typography.Paragraph type="secondary">
            Gói dùng từ {formatDate(sub.startsOn)} đến {formatDate(sub.endsOn)}, mỗi buổi {sub.sessionMinutes}{' '}
            phút.
          </Typography.Paragraph>
        )}
        {noSessions && (
          <Typography.Paragraph type="warning">
            Gói này đã hết buổi có thể đặt. Chờ PT xác nhận các buổi đang giữ hoặc mua gói mới.
          </Typography.Paragraph>
        )}
        <Form.Item label="Huấn luyện viên" required>
          <Select
            aria-label="Huấn luyện viên"
            placeholder="Chọn PT"
            loading={trainers.isPending}
            value={trainerId}
            onChange={setTrainerId}
            options={trainers.data?.data
              .filter((t) => t.status === 'ACTIVE')
              .map((t) => ({
                value: t.id,
                label: `${t.fullName}${t.specialties.length ? ` · ${t.specialties.join(', ')}` : ''}`,
              }))}
          />
        </Form.Item>
        <Form.Item label="Giờ bắt đầu" required extra="PT sẽ đồng ý hoặc từ chối giờ bạn chọn.">
          <DatePicker
            aria-label="Giờ bắt đầu"
            showTime={{ format: 'HH:mm', minuteStep: 15 }}
            format="HH:mm DD/MM/YYYY"
            placeholder={sub ? 'Chọn ngày và giờ' : 'Chọn gói trước'}
            disabled={!sub || noSessions}
            disabledDate={disabledDate}
            value={startsAt}
            onChange={setStartsAt}
            style={{ width: '100%' }}
          />
        </Form.Item>
        <Form.Item label="Ghi chú">
          <Input.TextArea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={500}
            autoSize={{ minRows: 2 }}
          />
        </Form.Item>
        <Space size={space.sm}>
          <Button
            type="primary"
            htmlType="submit"
            loading={create.isPending}
            disabled={!subscriptionId || !trainerId || !startsAt || noSessions}
          >
            Đặt lịch
          </Button>
          <Button onClick={close}>Đóng</Button>
        </Space>
      </Form>
    </Drawer>
  );
};
