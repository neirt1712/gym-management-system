import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { mockApi } from '../../test/mockApi';
import { renderApp } from '../../test/renderApp';

vi.setConfig({ testTimeout: 60_000 });

const MEMBER_ID = '55555555-5555-4555-8555-555555555555';
const SUB_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const SUB = {
  id: SUB_ID,
  packageName: 'Gym 3 tháng',
  type: 'GYM',
  startsOn: '2026-11-01',
  endsOn: '2027-01-31',
  status: 'ACTIVE',
  includesClass: false,
  sessions: null,
};
const detail = (overrides: object = {}) => ({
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
  subscriptions: [SUB],
  currentCheckIn: null,
  ...overrides,
});
const EMPTY = { status: 200, body: { data: [], meta: { page: 1, pageSize: 10, total: 0, totalPages: 0 } } };
const ERR = (code: string, details: unknown = null) => ({
  error: { code, message: code, details, requestId: 'r1' },
});
const bodyOf = async (fetchMock: ReturnType<typeof mockApi>, urlEnd: string) =>
  fetchMock.mock.calls
    .find(([r]) => r.url.endsWith(urlEnd))?.[0]
    .clone()
    .json();

describe('Quầy: bảo lưu gói (UC11)', () => {
  it('bảo lưu gửi số ngày và lý do', async () => {
    const fetchMock = mockApi({
      [`GET /members/${MEMBER_ID}`]: { status: 200, body: detail() },
      'GET /orders': EMPTY,
      [`POST /subscriptions/${SUB_ID}/freeze`]: { status: 200, body: { ...SUB, status: 'FROZEN' } },
    });
    renderApp(`/staff/members/${MEMBER_ID}`, 'STAFF');
    const user = userEvent.setup({ delay: null });

    await user.click(await screen.findByRole('button', { name: 'Bảo lưu' }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText('Số ngày bảo lưu'), '14');
    await user.type(within(dialog).getByLabelText('Lý do'), 'Đi công tác');
    await user.click(within(dialog).getByRole('button', { name: 'Bảo lưu gói' }));
    expect(await screen.findByText('Đã bảo lưu gói')).toBeInTheDocument();
    expect(await bodyOf(fetchMock, '/freeze')).toEqual({ days: 14, reason: 'Đi công tác' });
  });

  it('còn lịch PT sắp tới thì báo số lịch vướng', async () => {
    mockApi({
      [`GET /members/${MEMBER_ID}`]: { status: 200, body: detail() },
      'GET /orders': EMPTY,
      [`POST /subscriptions/${SUB_ID}/freeze`]: {
        status: 409,
        body: ERR('FREEZE_BLOCKED_BY_APPOINTMENTS', { appointmentIds: ['a1', 'a2'] }),
      },
    });
    renderApp(`/staff/members/${MEMBER_ID}`, 'STAFF');
    const user = userEvent.setup({ delay: null });

    await user.click(await screen.findByRole('button', { name: 'Bảo lưu' }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText('Số ngày bảo lưu'), '7');
    await user.type(within(dialog).getByLabelText('Lý do'), 'Ốm');
    await user.click(within(dialog).getByRole('button', { name: 'Bảo lưu gói' }));
    expect(await within(dialog).findByText(/Gói còn lịch tập sắp tới/)).toBeInTheDocument();
    expect(within(dialog).getByText('2')).toBeInTheDocument();
  });

  it('gói đang bảo lưu thì có nút Mở lại gói, phải xác nhận', async () => {
    const fetchMock = mockApi({
      [`GET /members/${MEMBER_ID}`]: {
        status: 200,
        body: detail({ subscriptions: [{ ...SUB, status: 'FROZEN' }] }),
      },
      'GET /orders': EMPTY,
      [`POST /subscriptions/${SUB_ID}/unfreeze`]: { status: 200, body: SUB },
    });
    renderApp(`/staff/members/${MEMBER_ID}`, 'STAFF');
    const user = userEvent.setup({ delay: null });

    await user.click(await screen.findByRole('button', { name: 'Mở lại gói' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Mở lại gói' }));
    expect(await screen.findByText('Đã mở lại gói')).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([r]) => r.url.endsWith('/unfreeze'))).toBe(true);
  });
});

describe('Quầy: đặt lại mật khẩu, kích hoạt tài khoản (Q15)', () => {
  it('tài khoản chưa kích hoạt: khách tự gõ mật khẩu, gửi newPassword', async () => {
    const fetchMock = mockApi({
      [`GET /members/${MEMBER_ID}`]: { status: 200, body: detail({ accountActivated: false }) },
      'GET /orders': EMPTY,
      [`POST /members/${MEMBER_ID}/reset-password`]: { status: 204 },
    });
    renderApp(`/staff/members/${MEMBER_ID}`, 'STAFF');
    const user = userEvent.setup({ delay: null });

    await user.click(await screen.findByRole('button', { name: 'Kích hoạt tài khoản' }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText('Mật khẩu mới'), 'matkhaumoi456');
    await user.type(within(dialog).getByLabelText('Nhập lại mật khẩu mới'), 'matkhaumoi456');
    await user.click(within(dialog).getByRole('button', { name: 'Kích hoạt tài khoản' }));
    expect(await screen.findByText('Đã kích hoạt tài khoản')).toBeInTheDocument();
    expect(await bodyOf(fetchMock, '/reset-password')).toEqual({ newPassword: 'matkhaumoi456' });
  });
});
