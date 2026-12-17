import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import dayjs from 'dayjs';
import { describe, expect, it, vi } from 'vitest';
import { TZ } from '../../lib/format';
import { mockApi } from '../../test/mockApi';
import { renderApp } from '../../test/renderApp';

vi.setConfig({ testTimeout: 60_000 });

// Buổi tập 18:00 hôm nay (giờ Việt Nam) để chắc chắn nằm trong tuần đang xem
const today = dayjs().tz(TZ).format('YYYY-MM-DD');
const APPOINTMENT = {
  id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  member: {
    id: 'm1',
    memberCode: 'HV000001',
    fullName: 'Nguyễn Văn An',
    phone: '0901234567',
    avatarUrl: null,
  },
  trainer: { id: 't1', fullName: 'PT Tăng Cơ', avatarUrl: null },
  subscription: { id: 's1', packageName: 'PT 12 buổi' },
  status: 'CONFIRMED',
  awaitingRole: null,
  version: 2,
  startsAt: `${today}T18:00:00+07:00`,
  endsAt: `${today}T19:00:00+07:00`,
  note: null,
  openProposal: null,
  completedBy: null,
  completedAt: null,
  allowedActions: [],
  proposals: [],
};
const list = (items: unknown[]) => ({
  status: 200,
  body: { data: items, meta: { page: 1, pageSize: 100, total: items.length, totalPages: 1 } },
});

describe('Lịch tập theo tuần', () => {
  it('lấy lịch theo from/to của tuần, hiện buổi đúng ngày và mở được chi tiết', async () => {
    const fetchMock = mockApi({ 'GET /appointments': list([APPOINTMENT]) });
    const router = renderApp('/member/appointments', 'MEMBER');
    const user = userEvent.setup({ delay: null });

    await user.click(await screen.findByText('Theo tuần', {}, { timeout: 30_000 }));
    const slot = await screen.findByRole('button', { name: 'Mở lịch 18:00 với PT Tăng Cơ' });
    const weekCall = fetchMock.mock.calls
      .map(([r]) => new URL(r.url))
      .find((u) => u.searchParams.get('from'));
    const from = weekCall!.searchParams.get('from')!;
    const to = weekCall!.searchParams.get('to')!;
    expect(dayjs(from).day()).toBe(1); // Thứ Hai
    expect(dayjs(to).diff(dayjs(from), 'day')).toBe(6);
    expect(today >= from && today <= to).toBe(true);

    await user.click(slot);
    expect(router.state.location.pathname).toBe(`/member/appointments/${APPOINTMENT.id}`);
  });
});
