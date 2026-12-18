import { LeftOutlined, RightOutlined } from '@ant-design/icons';
import { Button, Card, Grid, Skeleton, Space, Typography, theme } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { useState } from 'react';
import { StatusTag } from '../../../app/feedback/StatusTag';
import { EmptyState, ErrorState } from '../../../components';
import { TZ } from '../../../lib/format';
import { space } from '../../../theme/tokens';
import { useAppointments, type Appointment } from '../api';

const WEEKDAY = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

/** Thứ Hai đầu tuần (giờ Việt Nam) chứa ngày `d`. Chỉ dùng để hiển thị lịch, không tính ngày nghiệp vụ. */
const mondayOf = (d: Dayjs) => d.subtract((d.day() + 6) % 7, 'day').startOf('day');

type Props = { viewer: 'MEMBER' | 'TRAINER'; onOpen: (a: Appointment) => void };

/**
 * Lịch tập theo tuần (fe-plan: lịch tuần cho hội viên và PT): 7 cột Thứ Hai → Chủ nhật,
 * lấy `GET /appointments?from&to` của tuần đang xem. Lịch đã hủy, bị từ chối không hiện.
 */
export const WeekView = ({ viewer, onOpen }: Props) => {
  const { token } = theme.useToken();
  const screens = Grid.useBreakpoint();
  const [start, setStart] = useState(() => mondayOf(dayjs().tz(TZ)));
  const days = Array.from({ length: 7 }, (_, i) => start.add(i, 'day'));
  const end = start.add(6, 'day');
  const today = dayjs().tz(TZ).format('YYYY-MM-DD');
  const { data, isPending, isError, error, refetch } = useAppointments({
    from: start.format('YYYY-MM-DD'),
    to: end.format('YYYY-MM-DD'),
    status: ['PENDING', 'CONFIRMED', 'COMPLETED', 'NO_SHOW'],
    pageSize: 100,
  });

  const byDay = new Map<string, Appointment[]>();
  for (const a of data?.data ?? []) {
    const key = dayjs(a.startsAt).tz(TZ).format('YYYY-MM-DD');
    byDay.set(key, [...(byDay.get(key) ?? []), a]);
  }
  const counterpart = (a: Appointment) => (viewer === 'TRAINER' ? a.member.fullName : a.trainer.fullName);
  // Màn hẹp: mỗi ngày một hàng; màn rộng: 7 cột
  const columns = screens.md ? 'repeat(7, minmax(0, 1fr))' : '1fr';

  return (
    <div>
      <Space style={{ marginBottom: space.md }} wrap>
        <Button
          aria-label="Tuần trước"
          icon={<LeftOutlined />}
          onClick={() => setStart(start.subtract(7, 'day'))}
        />
        <Typography.Text strong>
          {start.format('DD/MM')} – {end.format('DD/MM/YYYY')}
        </Typography.Text>
        <Button
          aria-label="Tuần sau"
          icon={<RightOutlined />}
          onClick={() => setStart(start.add(7, 'day'))}
        />
        <Button onClick={() => setStart(mondayOf(dayjs().tz(TZ)))}>Tuần này</Button>
      </Space>
      {isError ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : isPending ? (
        <Skeleton active paragraph={{ rows: 6 }} aria-busy="true" />
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: columns, gap: space.sm }}>
            {days.map((d) => {
              const key = d.format('YYYY-MM-DD');
              const items = byDay.get(key) ?? [];
              const isToday = key === today;
              return (
                <Card
                  key={key}
                  size="small"
                  title={
                    <span style={{ color: isToday ? token.colorPrimary : undefined }}>
                      {WEEKDAY[d.day()]} {d.format('DD/MM')}
                    </span>
                  }
                  styles={{ body: { padding: space.sm, minHeight: screens.md ? 120 : undefined } }}
                >
                  <Space direction="vertical" size={space.xs} style={{ width: '100%' }}>
                    {items.map((a) => (
                      <Button
                        key={a.id}
                        block
                        onClick={() => onOpen(a)}
                        style={{ height: 'auto', padding: space.xs, textAlign: 'left', whiteSpace: 'normal' }}
                        aria-label={`Mở lịch ${dayjs(a.startsAt).tz(TZ).format('HH:mm')} với ${counterpart(a)}`}
                      >
                        <Space direction="vertical" size={0} style={{ width: '100%' }}>
                          <Typography.Text strong>
                            {dayjs(a.startsAt).tz(TZ).format('HH:mm')}–
                            {dayjs(a.endsAt).tz(TZ).format('HH:mm')}
                          </Typography.Text>
                          <Typography.Text ellipsis>{counterpart(a)}</Typography.Text>
                          <StatusTag kind="appointment" value={a.status} />
                        </Space>
                      </Button>
                    ))}
                  </Space>
                </Card>
              );
            })}
          </div>
          {data.data.length === 0 && <EmptyState description="Tuần này chưa có buổi tập nào" />}
        </>
      )}
    </div>
  );
};
