import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { mockApi } from '../../test/mockApi';
import { renderApp } from '../../test/renderApp';

vi.setConfig({ testTimeout: 60_000 });

const CLASS_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const TRAINER = { id: '66666666-6666-4666-8666-666666666666', fullName: 'PT Yoga', avatarUrl: null };
const CLASS = {
  id: CLASS_ID,
  name: 'Yoga buổi tối',
  description: null,
  trainer: TRAINER,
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
const list = (items: unknown[]) => ({
  status: 200,
  body: { data: items, meta: { page: 1, pageSize: 20, total: items.length, totalPages: 1 } },
});
const ERR = (code: string) => ({ error: { code, message: code, details: null, requestId: 'r1' } });
const bodyOf = async (fetchMock: ReturnType<typeof mockApi>, method: string) =>
  fetchMock.mock.calls
    .find(([r]) => r.method === method)?.[0]
    .clone()
    .json();

describe('Quản lý lớp (UC36, UC38)', () => {
  it('lỗi tải danh sách thì hiện Thử lại', async () => {
    mockApi({ 'GET /classes': { status: 500, body: ERR('INTERNAL_ERROR') } });
    renderApp('/admin/classes', 'ADMIN');
    expect(await screen.findByRole('button', { name: 'Thử lại' }, { timeout: 15_000 })).toBeInTheDocument();
  });

  it('hủy lớp phải xác nhận, gửi status CANCELLED', async () => {
    const fetchMock = mockApi({
      'GET /classes': list([CLASS]),
      [`PATCH /classes/${CLASS_ID}`]: { status: 200, body: { ...CLASS, status: 'CANCELLED' } },
    });
    renderApp('/admin/classes', 'ADMIN');
    const user = userEvent.setup({ delay: null });

    await user.click(await screen.findByRole('button', { name: 'Hủy lớp' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Hủy lớp' }));
    expect(await screen.findByText('Đã hủy lớp')).toBeInTheDocument();
    expect(await bodyOf(fetchMock, 'PATCH')).toEqual({ status: 'CANCELLED' });
  });

  it('sửa chỉ gửi field đã đổi', async () => {
    const fetchMock = mockApi({
      'GET /classes': list([CLASS]),
      'GET /trainers': list([{ ...TRAINER, specialties: [], bio: null, status: 'ACTIVE' }]),
      [`PATCH /classes/${CLASS_ID}`]: { status: 200, body: { ...CLASS, capacity: 20 } },
    });
    renderApp('/admin/classes', 'ADMIN');
    const user = userEvent.setup({ delay: null });

    await user.click(await screen.findByRole('button', { name: 'Sửa' }));
    const capacity = await screen.findByLabelText('Sức chứa');
    await user.clear(capacity);
    await user.type(capacity, '20');
    await user.click(screen.getByRole('button', { name: 'Lưu lớp' }));
    expect(await screen.findByText('Đã lưu lớp')).toBeInTheDocument();
    expect(await bodyOf(fetchMock, 'PATCH')).toEqual({ capacity: 20 });
  });

  it('xem danh sách đăng ký của lớp', async () => {
    mockApi({
      'GET /classes': list([CLASS]),
      [`GET /classes/${CLASS_ID}/enrollments`]: list([
        {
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
        },
      ]),
    });
    renderApp('/admin/classes', 'ADMIN');
    const user = userEvent.setup({ delay: null });

    await user.click(await screen.findByRole('button', { name: 'Xem đăng ký' }));
    expect(await screen.findByText('Nguyễn Văn An')).toBeInTheDocument();
    expect(screen.getByText('HV000001')).toBeInTheDocument();
  });
});
