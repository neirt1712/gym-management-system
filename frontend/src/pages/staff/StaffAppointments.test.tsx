import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { mockApi } from '../../test/mockApi';
import { renderApp } from '../../test/renderApp';

vi.setConfig({ testTimeout: 90_000 });

const MEMBER_ID = '55555555-5555-4555-8555-555555555555';
const list = (items: unknown[]) => ({
  status: 200,
  body: { data: items, meta: { page: 1, pageSize: 10, total: items.length, totalPages: 1 } },
});
const DETAIL = {
  id: MEMBER_ID,
  userId: '66666666-6666-4666-8666-666666666666',
  memberCode: 'HV000123',
  fullName: 'Nguyễn Văn An',
  phone: '0901234567',
  email: null,
  dob: null,
  avatarUrl: null,
  accountStatus: 'ACTIVE',
  accountActivated: true,
  hasActiveSubscription: true,
  createdAt: '2026-10-08T09:30:00+07:00',
  subscriptions: [],
  currentCheckIn: null,
};
const APPOINTMENT = {
  id: 'ap1',
  member: {
    id: MEMBER_ID,
    memberCode: 'HV000123',
    fullName: 'Nguyễn Văn An',
    phone: '0901234567',
    avatarUrl: null,
  },
  trainer: { id: 't1', fullName: 'PT Minh', avatarUrl: null },
  subscription: { id: 's1', packageName: 'PT 12 buổi' },
  status: 'PENDING',
  awaitingRole: 'TRAINER',
  version: 1,
  startsAt: '2099-01-05T18:00:00+07:00',
  endsAt: '2099-01-05T19:00:00+07:00',
  note: null,
  openProposal: null,
  completedBy: null,
  completedAt: null,
  allowedActions: [],
};

describe('Quầy: lịch PT của hội viên (UC23, UC26)', () => {
  it('xem lịch sắp tới của hội viên và mở đặt lịch hộ theo đúng hội viên', async () => {
    const fetchMock = mockApi({
      [`GET /members/${MEMBER_ID}`]: { status: 200, body: DETAIL },
      'GET /orders': list([]),
      'GET /check-ins': list([]),
      'GET /appointments': list([APPOINTMENT]),
      'GET /subscriptions': list([]),
      'GET /trainers': list([]),
    });
    renderApp(`/staff/members/${MEMBER_ID}`, 'STAFF');
    const user = userEvent.setup({ delay: null });

    expect(await screen.findByText('Chờ PT trả lời', {}, { timeout: 30_000 })).toBeInTheDocument();
    expect(screen.getByText('PT Minh')).toBeInTheDocument();
    const apptUrl = new URL(fetchMock.mock.calls.find(([r]) => r.url.includes('/appointments'))![0].url);
    expect(apptUrl.searchParams.get('memberId')).toBe(MEMBER_ID);

    await user.click(screen.getByRole('button', { name: 'Đặt lịch PT hộ' }));
    expect(await screen.findByText('Hội viên chưa có gói PT đang hiệu lực')).toBeInTheDocument();
    const subUrl = new URL(fetchMock.mock.calls.find(([r]) => r.url.includes('/subscriptions'))![0].url);
    expect(subUrl.searchParams.get('memberId')).toBe(MEMBER_ID);
  });
});
