import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { mockApi } from '../../test/mockApi';
import { renderApp } from '../../test/renderApp';

vi.setConfig({ testTimeout: 60_000 });

const CLASS_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
/** Lớp ở tương lai xa để luôn còn trước hạn hủy khi chạy test. */
const CLASS = {
  id: CLASS_ID,
  name: 'Yoga buổi tối',
  description: 'Yoga cơ bản cho người mới.',
  trainer: { id: '66666666-6666-4666-8666-666666666666', fullName: 'PT Yoga', avatarUrl: null },
  capacity: 15,
  enrolledCount: 3,
  availableSlots: 12,
  startsAt: '2099-01-05T19:00:00+07:00',
  endsAt: '2099-01-05T20:00:00+07:00',
  cancelBeforeMinutes: 120,
  cancelDeadline: '2099-01-05T17:00:00+07:00',
  status: 'SCHEDULED',
  myEnrollment: null,
};
const ENROLLED = { ...CLASS, myEnrollment: { id: 'e1', createdAt: '2026-12-05T09:00:00+07:00' } };
const ENROLLMENT = {
  id: 'e1',
  classId: CLASS_ID,
  member: {
    id: 'm1',
    memberCode: 'HV000001',
    fullName: 'Nguyễn Văn An',
    phone: '0910000001',
    avatarUrl: null,
  },
  status: 'REGISTERED',
  createdAt: '2026-12-05T09:00:00+07:00',
  cancelledAt: null,
};
const list = (items: unknown[]) => ({
  status: 200,
  body: { data: items, meta: { page: 1, pageSize: 50, total: items.length, totalPages: 1 } },
});
const ERR = (code: string) => ({ error: { code, message: code, details: null, requestId: 'r1' } });

describe('Lớp học của hội viên (UC37)', () => {
  it('đang tải rồi lỗi thì hiện Thử lại', async () => {
    mockApi({ 'GET /classes': { status: 500, body: ERR('INTERNAL_ERROR') } });
    renderApp('/member/classes', 'MEMBER');
    expect(await screen.findByRole('button', { name: 'Thử lại' }, { timeout: 15_000 })).toBeInTheDocument();
  });

  it('đăng ký lớp thì gọi API và báo thành công', async () => {
    let enrolled = false;
    const fetchMock = mockApi({
      'GET /classes': () => list([enrolled ? ENROLLED : CLASS]),
      [`POST /classes/${CLASS_ID}/enrollments`]: () => {
        enrolled = true;
        return { status: 201, body: ENROLLMENT };
      },
    });
    renderApp('/member/classes', 'MEMBER');
    const user = userEvent.setup({ delay: null });

    await user.click(await screen.findByRole('button', { name: 'Đăng ký lớp' }));
    expect(await screen.findByText('Đã đăng ký lớp')).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Hủy đăng ký' })).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([r]) => r.method === 'POST')).toBe(true);
  });

  it('gói không có quyền vào lớp thì báo theo error.code', async () => {
    mockApi({
      'GET /classes': list([CLASS]),
      [`POST /classes/${CLASS_ID}/enrollments`]: { status: 422, body: ERR('NO_CLASS_BENEFIT') },
    });
    renderApp('/member/classes', 'MEMBER');
    const user = userEvent.setup({ delay: null });

    await user.click(await screen.findByRole('button', { name: 'Đăng ký lớp' }));
    expect(await screen.findByText('Gói của bạn không gồm quyền tham gia lớp học.')).toBeInTheDocument();
  });

  it('hủy đăng ký phải xác nhận trước', async () => {
    const fetchMock = mockApi({
      'GET /classes': list([ENROLLED]),
      [`DELETE /classes/${CLASS_ID}/enrollments/me`]: { status: 204 },
    });
    renderApp('/member/classes', 'MEMBER');
    const user = userEvent.setup({ delay: null });

    await user.click(await screen.findByRole('button', { name: 'Hủy đăng ký' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getAllByText('Hủy đăng ký lớp này?').length).toBeGreaterThan(0);
    await user.click(within(dialog).getByRole('button', { name: 'Hủy đăng ký' }));
    expect(await screen.findByText('Đã hủy đăng ký')).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([r]) => r.method === 'DELETE')).toBe(true);
  });

  it('tab Lớp của tôi gửi mine=true, rỗng thì mời xem lớp sắp tới', async () => {
    const fetchMock = mockApi({ 'GET /classes': list([]) });
    renderApp('/member/classes', 'MEMBER');
    const user = userEvent.setup({ delay: null });

    await user.click(await screen.findByText('Lớp của tôi'));
    expect(await screen.findByText('Bạn chưa đăng ký lớp nào')).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([r]) => r.url.includes('mine=true'))).toBe(true);
  });

  it('nhiều lớp thì chuyển trang, gửi page lên API', async () => {
    const fetchMock = mockApi({
      'GET /classes': {
        status: 200,
        body: { data: [CLASS], meta: { page: 1, pageSize: 12, total: 20, totalPages: 2 } },
      },
    });
    renderApp('/member/classes', 'MEMBER');
    const user = userEvent.setup({ delay: null });

    await user.click(await screen.findByTitle('2', {}, { timeout: 30_000 }));
    await vi.waitFor(() =>
      expect(fetchMock.mock.calls.some(([r]) => new URL(r.url).searchParams.get('page') === '2')).toBe(true),
    );
  });
});
