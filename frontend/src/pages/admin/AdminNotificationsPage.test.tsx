import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { mockApi } from '../../test/mockApi';
import { renderApp } from '../../test/renderApp';

vi.setConfig({ testTimeout: 60_000 });

const EMPTY = {
  status: 200,
  body: { data: [], meta: { page: 1, pageSize: 10, total: 0, totalPages: 0, unreadCount: 0 } },
};

describe('Gửi thông báo (UC43)', () => {
  it('phải xác nhận rồi mới gửi; gửi title, body, roles và báo số người nhận', async () => {
    const fetchMock = mockApi({
      'GET /notifications': EMPTY,
      'POST /notifications/broadcast': { status: 202, body: { recipientCount: 30 } },
    });
    renderApp('/admin/notifications', 'ADMIN');
    const user = userEvent.setup({ delay: null });

    await user.type(await screen.findByLabelText('Tiêu đề', {}, { timeout: 30_000 }), 'Nghỉ lễ');
    await user.type(screen.getByLabelText('Nội dung'), 'Nghỉ 01/01');
    await user.click(screen.getByRole('checkbox', { name: 'Huấn luyện viên (PT)' }));
    await user.click(screen.getByRole('button', { name: 'Gửi thông báo' }));

    const dialog = await screen.findByRole('dialog');
    expect(fetchMock.mock.calls.some(([r]) => r.method === 'POST')).toBe(false);
    await user.click(within(dialog).getByRole('button', { name: 'Gửi thông báo' }));

    expect(await screen.findByText('Đã gửi tới 30 người nhận.')).toBeInTheDocument();
    const post = fetchMock.mock.calls.find(([r]) => r.method === 'POST')![0];
    expect(await post.clone().json()).toEqual({
      title: 'Nghỉ lễ',
      body: 'Nghỉ 01/01',
      roles: ['MEMBER', 'TRAINER'],
    });
  });

  it('bỏ chọn hết vai trò thì không cho gửi', async () => {
    mockApi({ 'GET /notifications': EMPTY });
    renderApp('/admin/notifications', 'ADMIN');
    const user = userEvent.setup({ delay: null });

    await user.click(await screen.findByRole('checkbox', { name: 'Hội viên' }, { timeout: 30_000 }));
    await user.click(screen.getByRole('button', { name: 'Gửi thông báo' }));
    expect(await screen.findByText('Chọn ít nhất một vai trò')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
