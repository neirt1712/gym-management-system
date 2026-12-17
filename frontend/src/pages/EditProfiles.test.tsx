import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import dayjs from 'dayjs';
import { describe, expect, it, vi } from 'vitest';
import { diffTrainer } from '../features/trainers/diff';
import { diffPerson } from '../features/users/person';
import { mockApi } from '../test/mockApi';
import { renderApp } from '../test/renderApp';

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
  hasActiveSubscription: false,
  createdAt: '2026-10-08T09:30:00+07:00',
  subscriptions: [],
  currentCheckIn: null,
};
const bodyOf = async (fetchMock: ReturnType<typeof mockApi>, method: string) =>
  fetchMock.mock.calls
    .find(([r]) => r.method === method)?.[0]
    .clone()
    .json();

describe('Quầy: sửa hồ sơ, lịch sử ra vào (UC18, UC20)', () => {
  it('sửa hồ sơ chỉ gửi field đã đổi; có lịch sử ra vào', async () => {
    const fetchMock = mockApi({
      [`GET /members/${MEMBER_ID}`]: { status: 200, body: DETAIL },
      'GET /orders': list([]),
      'GET /check-ins': list([
        {
          id: 'c1',
          member: {
            id: MEMBER_ID,
            memberCode: 'HV000123',
            fullName: 'Nguyễn Văn An',
            phone: '0901234567',
            avatarUrl: null,
          },
          subscription: { id: 's1', packageName: 'Gym 1 tháng' },
          method: 'PHONE',
          checkedInAt: '2026-12-10T07:00:00+07:00',
          checkedOutAt: '2026-12-10T08:30:00+07:00',
          checkoutType: 'AUTO',
          checkedInBy: null,
          expiringSoon: false,
        },
      ]),
      [`PATCH /members/${MEMBER_ID}`]: { status: 200, body: { ...DETAIL, phone: '0987654321' } },
    });
    renderApp(`/staff/members/${MEMBER_ID}`, 'STAFF');
    const user = userEvent.setup({ delay: null });

    expect(await screen.findByText('Tự đóng cuối ngày', {}, { timeout: 30_000 })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Sửa hồ sơ' }));
    const dialog = await screen.findByRole('dialog');
    const phone = within(dialog).getByLabelText(/Số điện thoại/);
    await user.clear(phone);
    await user.type(phone, '0987654321');
    await user.click(within(dialog).getByRole('button', { name: 'Lưu thay đổi' }));
    expect(await screen.findByText('Đã lưu hồ sơ')).toBeInTheDocument();
    expect(await bodyOf(fetchMock, 'PATCH')).toEqual({ phone: '0987654321' });
    expect(
      new URL(fetchMock.mock.calls.find(([r]) => r.url.includes('/check-ins'))![0].url).searchParams.get(
        'memberId',
      ),
    ).toBe(MEMBER_ID);
  });
});

describe('So sánh thay đổi trước khi gửi PATCH', () => {
  const person = { fullName: 'An', phone: '0901234567', email: null, dob: '2000-01-02', shift: 'Ca sáng' };

  it('diffPerson: không đổi gì thì rỗng; ô bỏ trống gửi null', () => {
    expect(
      diffPerson(person, { fullName: 'An', phone: '0901234567', email: '', dob: dayjs('2000-01-02') }, false),
    ).toEqual({});
    expect(
      diffPerson(
        person,
        { fullName: 'An', phone: '0901234567', email: 'a@b.vn', dob: null, shift: '' },
        true,
      ),
    ).toEqual({
      email: 'a@b.vn',
      dob: null,
      shift: null,
    });
  });

  it('diffTrainer: chỉ gửi chuyên môn và trạng thái đã đổi', () => {
    const t = {
      id: 't1',
      userId: 'u1',
      fullName: 'PT Minh',
      avatarUrl: null,
      specialties: ['Giảm mỡ'],
      bio: null,
      experienceYears: 3,
      status: 'ACTIVE' as const,
    };
    expect(
      diffTrainer(t, {
        fullName: 'PT Minh',
        specialties: ['Giảm mỡ', 'Yoga'],
        bio: '',
        experienceYears: 3,
        status: 'INACTIVE',
      }),
    ).toEqual({ specialties: ['Giảm mỡ', 'Yoga'], status: 'INACTIVE' });
  });
});
