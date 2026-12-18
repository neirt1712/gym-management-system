import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { mockApi } from '../../test/mockApi';
import { renderApp } from '../../test/renderApp';

vi.setConfig({ testTimeout: 90_000 });

const TRAINER_ID = '77777777-7777-4777-8777-777777777777';
const MEMBER_ID = '55555555-5555-4555-8555-555555555555';
const PLAN_ID = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
const MEMBER_REF = {
  id: MEMBER_ID,
  memberCode: 'HV000123',
  fullName: 'Nguyễn Văn An',
  phone: '0901234567',
  avatarUrl: null,
};
const TRAINER_REF = { id: TRAINER_ID, fullName: 'PT Minh', avatarUrl: null };
const meOf = (role: 'TRAINER' | 'MEMBER') => ({
  status: 200,
  body: {
    id: '99999999-9999-4999-8999-999999999999',
    fullName: role === 'TRAINER' ? 'PT Minh' : 'Nguyễn Văn An',
    phone: '0900000000',
    email: null,
    dob: null,
    avatarUrl: null,
    role,
    status: 'ACTIVE',
    shift: null,
    member:
      role === 'MEMBER'
        ? { id: MEMBER_ID, memberCode: 'HV000123', qrToken: 'x', hasActiveSubscription: true }
        : null,
    trainer: role === 'TRAINER' ? { id: TRAINER_ID } : null,
    createdAt: '2026-10-01T09:00:00+07:00',
  },
});
const PLAN = {
  id: PLAN_ID,
  memberId: MEMBER_ID,
  trainer: TRAINER_REF,
  title: 'Giảm 5kg trong 8 tuần',
  exercises: [{ name: 'Squat', sets: 4, reps: 10, weightKg: 50, durationMinutes: null, note: null }],
  progressPercent: 30,
  updatedAt: '2026-12-10T09:00:00+07:00',
};
const NOTE = {
  id: 'ffffffff-ffff-4fff-8fff-ffffffffffff',
  memberId: MEMBER_ID,
  trainer: TRAINER_REF,
  plan: { id: PLAN_ID, title: PLAN.title },
  content: 'Đầu gối trái hơi đau',
  progressPercent: 30,
  createdAt: '2026-12-10T10:00:00+07:00',
};
const list = (items: unknown[]) => ({
  status: 200,
  body: { data: items, meta: { page: 1, pageSize: 20, total: items.length, totalPages: 1 } },
});
const ERR = (code: string) => ({ error: { code, message: code, details: null, requestId: 'r1' } });
const bodyOf = async (fetchMock: ReturnType<typeof mockApi>, method: string, urlEnd: string) =>
  fetchMock.mock.calls
    .find(([r]) => r.method === method && r.url.endsWith(urlEnd))?.[0]
    .clone()
    .json();

describe('Hội viên phụ trách (UC28)', () => {
  it('hiện hội viên, số buổi còn lại do BE tính và buổi sắp tới', async () => {
    mockApi({
      'GET /me': meOf('TRAINER'),
      [`GET /trainers/${TRAINER_ID}/members`]: list([
        {
          member: MEMBER_REF,
          subscriptions: [
            {
              id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
              packageName: 'PT 12 buổi',
              type: 'PT',
              startsOn: '2026-11-01',
              endsOn: '2027-01-31',
              status: 'ACTIVE',
              includesClass: false,
              sessions: { total: 12, used: 5, held: 1, remaining: 7, bookable: 6 },
            },
          ],
          nextAppointmentAt: '2026-12-15T18:00:00+07:00',
        },
      ]),
    });
    renderApp('/trainer/members', 'TRAINER');
    const row = (await screen.findByRole('link', { name: 'Nguyễn Văn An' }, { timeout: 30_000 })).closest(
      'tr',
    )!;
    expect(within(row).getByText('Còn 7/12 buổi')).toBeInTheDocument();
    expect(within(row).getByText('18:00 15/12/2026')).toBeInTheDocument();
  });

  it('lỗi tải danh sách thì hiện Thử lại', async () => {
    mockApi({
      'GET /me': meOf('TRAINER'),
      [`GET /trainers/${TRAINER_ID}/members`]: { status: 500, body: ERR('INTERNAL_ERROR') },
    });
    renderApp('/trainer/members', 'TRAINER');
    expect(await screen.findByRole('button', { name: 'Thử lại' }, { timeout: 30_000 })).toBeInTheDocument();
  });
});

describe('PT theo dõi một hội viên (UC29, UC30)', () => {
  const handlers = () => ({
    'GET /me': meOf('TRAINER'),
    [`GET /members/${MEMBER_ID}`]: { status: 200, body: { ...MEMBER_REF, subscriptions: [] } },
    [`GET /members/${MEMBER_ID}/training-plans`]: list([PLAN]),
    [`GET /members/${MEMBER_ID}/training-notes`]: list([NOTE]),
  });

  it('ghi chú gắn kế hoạch gửi planId và tiến độ', async () => {
    const fetchMock = mockApi({
      ...handlers(),
      [`POST /members/${MEMBER_ID}/training-notes`]: { status: 201, body: NOTE },
    });
    renderApp(`/trainer/members/${MEMBER_ID}`, 'TRAINER');
    const user = userEvent.setup({ delay: null });

    expect(await screen.findByText('Đầu gối trái hơi đau', {}, { timeout: 30_000 })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Ghi chú' }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText('Tình trạng, tiến độ'), 'Tốt');
    await user.click(within(dialog).getByRole('combobox', { name: /Kế hoạch liên quan/ }));
    await user.click(await screen.findByTitle(PLAN.title));
    await user.type(await within(dialog).findByLabelText(/Tiến độ kế hoạch/), '40');
    await user.click(within(dialog).getByRole('button', { name: 'Lưu ghi chú' }));

    expect(await screen.findByText('Đã lưu ghi chú')).toBeInTheDocument();
    expect(await bodyOf(fetchMock, 'POST', '/training-notes')).toEqual({
      content: 'Tốt',
      planId: PLAN_ID,
      progressPercent: 40,
    });
  });

  it('PT đã lập kế hoạch thì sửa được; lưu gửi cả danh sách bài', async () => {
    const fetchMock = mockApi({
      ...handlers(),
      [`PATCH /training-plans/${PLAN_ID}`]: { status: 200, body: PLAN },
    });
    renderApp(`/trainer/members/${MEMBER_ID}`, 'TRAINER');
    const user = userEvent.setup({ delay: null });

    await user.click(await screen.findByRole('button', { name: 'Sửa kế hoạch' }, { timeout: 30_000 }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Lưu kế hoạch' }));
    expect(await screen.findByText('Đã lưu kế hoạch')).toBeInTheDocument();
    expect(await bodyOf(fetchMock, 'PATCH', `/training-plans/${PLAN_ID}`)).toEqual({
      title: PLAN.title,
      progressPercent: 30,
      exercises: PLAN.exercises,
    });
  });
});

describe('Kế hoạch tập của hội viên (UC29, UC30)', () => {
  it('chỉ xem: có kế hoạch và ghi chú, không có nút sửa', async () => {
    mockApi({
      'GET /me': meOf('MEMBER'),
      [`GET /members/${MEMBER_ID}/training-plans`]: list([PLAN]),
      [`GET /members/${MEMBER_ID}/training-notes`]: list([NOTE]),
    });
    renderApp('/member/training', 'MEMBER');
    expect(await screen.findByText('Squat', {}, { timeout: 30_000 })).toBeInTheDocument();
    expect(screen.getByText('4 × 10')).toBeInTheDocument();
    expect(await screen.findByText('Đầu gối trái hơi đau')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Sửa kế hoạch' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Ghi chú' })).not.toBeInTheDocument();
  });
});
