import { screen } from '@testing-library/react';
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
  accountStatus: 'ACTIVE',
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
  },
  trainer: { id: 't1', fullName: 'PT Minh' },
  subscription: { id: 's1', packageName: 'PT 12 buổi' },
  status: 'PENDING',
  startsAt: '2099-01-05T18:00:00+07:00',
  endsAt: '2099-01-05T19:00:00+07:00',
  note: null,
  completedBy: null,
  completedAt: null,
  allowedActions: [],
};

describe('Quầy: lịch PT của hội viên (UC17)', () => {
  it('xem lịch sắp tới của hội viên, chỉ xem, không đặt hộ', async () => {
    const fetchMock = mockApi({
      [`GET /members/${MEMBER_ID}`]: { status: 200, body: DETAIL },
      'GET /orders': list([]),
      'GET /appointments': list([APPOINTMENT]),
    });
    renderApp(`/staff/members/${MEMBER_ID}`, 'STAFF');

    expect(await screen.findByText('PT Minh', {}, { timeout: 30_000 })).toBeInTheDocument();
    expect(screen.getByText('PT 12 buổi')).toBeInTheDocument();
    const apptUrl = new URL(fetchMock.mock.calls.find(([r]) => r.url.includes('/appointments'))![0].url);
    expect(apptUrl.searchParams.get('memberId')).toBe(MEMBER_ID);
    expect(screen.queryByRole('button', { name: 'Đặt lịch PT hộ' })).toBeNull();
  });
});
