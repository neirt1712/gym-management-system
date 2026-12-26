import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { mockApi } from '../test/mockApi';
import { renderApp } from '../test/renderApp';

// Các form ở đây gõ nhiều ô, máy chậm cần hơn 20 giây mặc định
vi.setConfig({ testTimeout: 60_000 });

const MEMBER_REF = {
  id: '55555555-5555-4555-8555-555555555555',
  memberCode: 'HV000123',
  fullName: 'Nguyễn Văn An',
  phone: '0901234567',
};
const APPOINTMENT_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
/** Lịch PT theo CR-001: không còn version, đề xuất; nút theo allowedActions. */
const APPOINTMENT = {
  id: APPOINTMENT_ID,
  member: MEMBER_REF,
  trainer: { id: '20000000-0000-4000-8000-000000000003', fullName: 'PT Tăng Cơ' },
  subscription: { id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', packageName: 'PT 12 buổi' },
  status: 'PENDING',
  startsAt: '2026-11-10T18:00:00+07:00',
  endsAt: '2026-11-10T19:00:00+07:00',
  note: null,
  completedBy: null,
  completedAt: null,
  allowedActions: ['ACCEPT', 'REJECT'],
};
const ERR = (code: string) => ({ error: { code, message: code, details: null, requestId: 'r1' } });
const list = (items: unknown[], extra: object = {}) => ({
  status: 200,
  body: { data: items, meta: { page: 1, pageSize: 20, total: items.length, totalPages: 1, ...extra } },
});
const bodyOf = async (fetchMock: ReturnType<typeof mockApi>, urlEnd: string) =>
  fetchMock.mock.calls
    .find(([r]) => r.url.endsWith(urlEnd))?.[0]
    .clone()
    .json();

describe('Chi tiết lịch PT (UC16, UC18)', () => {
  it('PT chỉ thấy nút trong allowedActions; Đồng ý chốt lịch', async () => {
    const fetchMock = mockApi({
      [`GET /appointments/${APPOINTMENT_ID}`]: { status: 200, body: APPOINTMENT },
      [`POST /appointments/${APPOINTMENT_ID}/accept`]: {
        status: 200,
        body: { ...APPOINTMENT, status: 'CONFIRMED', allowedActions: ['CANCEL'] },
      },
    });
    renderApp(`/trainer/appointments/${APPOINTMENT_ID}`, 'TRAINER');
    const user = userEvent.setup({ delay: null });

    await user.click(await screen.findByRole('button', { name: 'Đồng ý' }));
    expect(await screen.findByText('Đã đồng ý lịch')).toBeInTheDocument();
    expect(await bodyOf(fetchMock, '/accept')).toEqual({});
    expect(await screen.findByRole('button', { name: 'Hủy lịch' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Đồng ý' })).not.toBeInTheDocument();
  });

  it('PT từ chối bắt buộc lý do', async () => {
    const fetchMock = mockApi({
      [`GET /appointments/${APPOINTMENT_ID}`]: { status: 200, body: APPOINTMENT },
      [`POST /appointments/${APPOINTMENT_ID}/reject`]: {
        status: 200,
        body: { ...APPOINTMENT, status: 'REJECTED', allowedActions: [] },
      },
    });
    renderApp(`/trainer/appointments/${APPOINTMENT_ID}`, 'TRAINER');
    const user = userEvent.setup({ delay: null });

    await user.click(await screen.findByRole('button', { name: 'Từ chối' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Từ chối' }));
    expect(await within(dialog).findByText('Nhập lý do để hội viên biết')).toBeInTheDocument();
    await user.type(within(dialog).getByLabelText('Lý do'), 'Bận việc');
    await user.click(within(dialog).getByRole('button', { name: 'Từ chối' }));
    expect(await screen.findByText('Đã từ chối lịch')).toBeInTheDocument();
    expect(await bodyOf(fetchMock, '/reject')).toEqual({ reason: 'Bận việc' });
  });

  it('hội viên hủy lịch, không cần lý do; quá giờ thì báo lỗi', async () => {
    const fetchMock = mockApi({
      [`GET /appointments/${APPOINTMENT_ID}`]: {
        status: 200,
        body: { ...APPOINTMENT, allowedActions: ['CANCEL'] },
      },
      [`POST /appointments/${APPOINTMENT_ID}/cancel`]: {
        status: 422,
        body: ERR('CANCELLATION_WINDOW_PASSED'),
      },
    });
    renderApp(`/member/appointments/${APPOINTMENT_ID}`, 'MEMBER');
    const user = userEvent.setup({ delay: null });

    expect(await screen.findByText('Chờ PT đồng ý')).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: 'Hủy lịch' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Hủy lịch' }));
    expect(
      await within(dialog).findByText('Buổi tập đã bắt đầu nên không hủy được nữa.'),
    ).toBeInTheDocument();
    expect(await bodyOf(fetchMock, '/cancel')).toEqual({});
  });

  it('PT xác nhận buổi đã qua là vắng mặt', async () => {
    const fetchMock = mockApi({
      [`GET /appointments/${APPOINTMENT_ID}`]: {
        status: 200,
        body: { ...APPOINTMENT, status: 'CONFIRMED', allowedActions: ['COMPLETE'] },
      },
      [`POST /appointments/${APPOINTMENT_ID}/complete`]: {
        status: 200,
        body: { ...APPOINTMENT, status: 'NO_SHOW', allowedActions: [] },
      },
    });
    renderApp(`/trainer/appointments/${APPOINTMENT_ID}`, 'TRAINER');
    const user = userEvent.setup({ delay: null });

    await user.click(await screen.findByRole('button', { name: 'Xác nhận buổi tập' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByLabelText('Vắng mặt (vẫn trừ 1 buổi)'));
    await user.click(within(dialog).getByRole('button', { name: 'Xác nhận' }));
    expect(await screen.findByText('Đã xác nhận buổi tập')).toBeInTheDocument();
    expect(await bodyOf(fetchMock, '/complete')).toEqual({ result: 'NO_SHOW' });
  });
});

describe('Check-in (UC10)', () => {
  it('check-in bằng SĐT, gói sắp hết hạn thì cảnh báo', async () => {
    const fetchMock = mockApi({
      'GET /check-ins': list([]),
      'POST /check-ins': {
        status: 201,
        body: {
          id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
          member: MEMBER_REF,
          subscription: { id: 'x', packageName: 'Gym 1 tháng', endsOn: '2026-11-12', daysLeft: 5 },
          checkedInAt: '2026-11-08T18:00:00+07:00',
          checkedOutAt: null,
          checkoutType: null,
          checkedInBy: null,
          expiringSoon: true,
        },
      },
    });
    renderApp('/staff/check-in', 'STAFF');
    const user = userEvent.setup({ delay: null });

    await user.type(await screen.findByRole('textbox', { name: 'Số điện thoại hội viên' }), '0901234567');
    await user.click(screen.getByRole('button', { name: 'Check-in' }));
    expect(await screen.findByText(/sắp hết hạn/)).toBeInTheDocument();
    expect(await bodyOf(fetchMock, '/check-ins')).toEqual({ phone: '0901234567' });
  });
});

describe('Tài khoản (UC19)', () => {
  it('khóa tài khoản, lý do không bắt buộc', async () => {
    const STAFF_USER = {
      id: '00000000-0000-4000-8000-000000000011',
      fullName: 'Lễ Tân Ca Sáng',
      phone: '0900000011',
      email: null,
      dob: null,
      role: 'STAFF',
      status: 'ACTIVE',
      shift: 'Ca sáng',
      trainer: null,
      createdAt: '2026-10-08T09:00:00+07:00',
    };
    const fetchMock = mockApi({
      'GET /users': list([STAFF_USER]),
      [`PATCH /users/${STAFF_USER.id}/status`]: { status: 200, body: { ...STAFF_USER, status: 'LOCKED' } },
    });
    renderApp('/admin/users', 'ADMIN');
    const user = userEvent.setup({ delay: null });

    await user.click(await screen.findByRole('button', { name: 'Khóa' }, { timeout: 30_000 }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Khóa tài khoản' }));
    expect(await screen.findByText('Đã khóa tài khoản')).toBeInTheDocument();
    expect(await bodyOf(fetchMock, '/status')).toEqual({ status: 'LOCKED', reason: null });
  });

  it('Admin không thấy nút khóa trên tài khoản của mình (Q25d)', async () => {
    const admin = (id: string, fullName: string) => ({
      id,
      fullName,
      phone: '0900000001',
      email: null,
      dob: null,
      role: 'ADMIN',
      status: 'ACTIVE',
      shift: null,
      trainer: null,
      createdAt: '2026-10-08T09:00:00+07:00',
    });
    mockApi({
      'GET /users': list([
        admin('11111111-1111-4111-8111-111111111111', 'Admin Đang Dùng'), // id tài khoản Admin mẫu
        admin('11111111-1111-4111-8111-111111111112', 'Admin Khác'),
      ]),
    });
    renderApp('/admin/users', 'ADMIN');

    const mine = (await screen.findByText('Admin Đang Dùng', {}, { timeout: 30_000 })).closest('tr')!;
    const other = screen.getByText('Admin Khác').closest('tr')!;
    expect(within(mine).getByRole('button', { name: 'Sửa' })).toBeInTheDocument();
    expect(within(mine).queryByRole('button', { name: 'Khóa' })).toBeNull();
    expect(within(other).getByRole('button', { name: 'Khóa' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Đổi vai trò' })).toBeNull();
  });
});

describe('Chuông thông báo (UC20)', () => {
  it('hiện số chưa đọc trên thanh trên cùng', async () => {
    mockApi({
      'GET /notifications': list([], { unreadCount: 3 }),
      'GET /subscriptions': list([]),
    });
    renderApp('/member', 'MEMBER');
    expect(await screen.findByRole('button', { name: 'Thông báo, 3 chưa đọc' })).toBeInTheDocument();
  });
});
