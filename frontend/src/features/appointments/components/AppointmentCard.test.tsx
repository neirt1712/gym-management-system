import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Appointment } from '../api';
import { AppointmentCard } from './AppointmentCard';

const base = {
  id: 'a1',
  member: { id: 'm1', memberCode: 'HV000001', fullName: 'Trần Thị Bình', phone: '0910000001' },
  trainer: { id: 't1', fullName: 'Lý Hoàng Nam' },
  subscription: { id: 's1', packageName: 'PT 12 buổi' },
  status: 'CONFIRMED',
  note: null,
  completedBy: null,
  completedAt: null,
} as const;
const hoursFromNow = (h: number) => new Date(Date.now() + h * 3600e3).toISOString();
const appt = (over: Partial<Appointment>) =>
  ({
    ...base,
    startsAt: hoursFromNow(-26),
    endsAt: hoursFromNow(-25),
    allowedActions: [],
    ...over,
  }) as Appointment;

describe('UC18 lịch đã chốt nhưng qua giờ', () => {
  it('PT thấy nhãn cần xác nhận buổi tập', () => {
    render(
      <AppointmentCard
        appointment={appt({ allowedActions: ['COMPLETE'] })}
        viewer="TRAINER"
        onOpen={() => {}}
      />,
    );
    expect(screen.getByText('Đã qua giờ, cần xác nhận buổi tập')).toBeInTheDocument();
  });

  it('hội viên thấy đang chờ PT xác nhận', () => {
    render(<AppointmentCard appointment={appt({})} viewer="MEMBER" onOpen={() => {}} />);
    expect(screen.getByText('Đã qua giờ, chờ PT xác nhận buổi tập')).toBeInTheDocument();
  });

  it('lịch đã chốt chưa tới giờ thì không có nhãn', () => {
    render(
      <AppointmentCard
        appointment={appt({
          startsAt: hoursFromNow(24),
          endsAt: hoursFromNow(25),
          allowedActions: ['CANCEL'],
        })}
        viewer="MEMBER"
        onOpen={() => {}}
      />,
    );
    expect(screen.queryByText(/Đã qua giờ/)).not.toBeInTheDocument();
  });
});
