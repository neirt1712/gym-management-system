import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { mockApi } from '../../test/mockApi';
import { renderApp } from '../../test/renderApp';

vi.setConfig({ testTimeout: 60_000 });

const CLASS_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const TRAINER_ID = '66666666-6666-4666-8666-666666666666';
const CLASS = {
  id: CLASS_ID,
  name: 'Yoga buổi tối',
  description: null,
  trainer: { id: TRAINER_ID, fullName: 'PT Yoga', avatarUrl: null },
  capacity: 15,
  enrolledCount: 1,
  availableSlots: 14,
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
const ENROLLMENTS = list([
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
]);

describe('Xem lớp và danh sách đăng ký (UC38)', () => {
  it('quầy xem lớp sắp diễn ra, không có nút sửa hay hủy, mở được danh sách đăng ký', async () => {
    mockApi({ 'GET /classes': list([CLASS]), [`GET /classes/${CLASS_ID}/enrollments`]: ENROLLMENTS });
    renderApp('/staff/classes', 'STAFF');
    const user = userEvent.setup({ delay: null });

    await user.click(await screen.findByRole('button', { name: 'Xem đăng ký' }, { timeout: 30_000 }));
    expect(await screen.findByText('Nguyễn Văn An')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Hủy lớp' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Sửa' })).toBeNull();
  });

  it('PT chỉ lấy lớp mình dạy (trainerId)', async () => {
    const fetchMock = mockApi({
      'GET /me': {
        status: 200,
        body: {
          id: '99999999-9999-4999-8999-999999999999',
          fullName: 'PT Yoga',
          phone: '0900000000',
          email: null,
          dob: null,
          avatarUrl: null,
          role: 'TRAINER',
          status: 'ACTIVE',
          shift: null,
          member: null,
          trainer: { id: TRAINER_ID, specialties: [], experienceYears: 3, bio: null, status: 'ACTIVE' },
          createdAt: '2026-10-05T09:00:00+07:00',
        },
      },
      'GET /classes': list([CLASS]),
    });
    renderApp('/trainer/classes', 'TRAINER');

    expect(await screen.findByText('Yoga buổi tối', {}, { timeout: 30_000 })).toBeInTheDocument();
    const urls = fetchMock.mock.calls.map(([r]) => new URL(r.url));
    expect(
      urls.some((u) => u.pathname.endsWith('/classes') && u.searchParams.get('trainerId') === TRAINER_ID),
    ).toBe(true);
  });

  it('lỗi tải lớp thì hiện Thử lại', async () => {
    mockApi({
      'GET /classes': {
        status: 500,
        body: { error: { code: 'INTERNAL_ERROR', message: 'x', details: null, requestId: 'r1' } },
      },
    });
    renderApp('/staff/classes', 'STAFF');
    expect(await screen.findByRole('button', { name: 'Thử lại' }, { timeout: 30_000 })).toBeInTheDocument();
  });
});
