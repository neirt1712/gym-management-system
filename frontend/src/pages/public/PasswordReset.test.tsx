import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { mockApi } from '../../test/mockApi';
import { renderApp } from '../../test/renderApp';

vi.setConfig({ testTimeout: 60_000 });

const ERR = (code: string) => ({ error: { code, message: code, details: null, requestId: 'r1' } });
const bodyOf = async (fetchMock: ReturnType<typeof mockApi>, urlEnd: string) =>
  fetchMock.mock.calls
    .find(([r]) => r.url.endsWith(urlEnd))?.[0]
    .clone()
    .json();

describe('Quên mật khẩu (UC04)', () => {
  it('gửi số điện thoại thì luôn báo cùng một câu, kèm nhắc liên hệ quầy', async () => {
    const fetchMock = mockApi({ 'POST /auth/forgot-password': { status: 202 } });
    renderApp('/forgot-password');
    const user = userEvent.setup({ delay: null });

    await user.type(await screen.findByLabelText('Số điện thoại'), '0910000001');
    await user.click(screen.getByRole('button', { name: 'Gửi link đặt mật khẩu' }));
    expect(await screen.findByText('Đã gửi yêu cầu')).toBeInTheDocument();
    expect(screen.getByText(/liên hệ quầy để đặt lại mật khẩu/)).toBeInTheDocument();
    expect(await bodyOf(fetchMock, '/auth/forgot-password')).toEqual({ phone: '0910000001' });
  });

  it('gọi quá nhiều lần thì báo RATE_LIMITED', async () => {
    mockApi({ 'POST /auth/forgot-password': { status: 429, body: ERR('RATE_LIMITED') } });
    renderApp('/forgot-password');
    const user = userEvent.setup({ delay: null });

    await user.type(await screen.findByLabelText('Số điện thoại'), '0910000001');
    await user.click(screen.getByRole('button', { name: 'Gửi link đặt mật khẩu' }));
    expect(await screen.findByText('Bạn thao tác quá nhanh. Thử lại sau ít phút.')).toBeInTheDocument();
  });
});

describe('Đặt lại mật khẩu (UC04)', () => {
  it('không có token thì báo link không hợp lệ', async () => {
    renderApp('/reset-password');
    expect(await screen.findByText('Link không hợp lệ')).toBeInTheDocument();
  });

  it('đặt mật khẩu mới thì gửi token và về trang đăng nhập', async () => {
    const fetchMock = mockApi({ 'POST /auth/reset-password': { status: 204 } });
    renderApp('/reset-password?token=abc123');
    const user = userEvent.setup({ delay: null });

    await user.type(await screen.findByLabelText('Mật khẩu mới'), 'matkhaumoi456');
    await user.type(screen.getByLabelText('Nhập lại mật khẩu mới'), 'matkhaumoi456');
    await user.click(screen.getByRole('button', { name: 'Đặt mật khẩu' }));
    expect(await screen.findByText('Đã đặt mật khẩu mới')).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Đăng nhập' })).toBeInTheDocument();
    expect(await bodyOf(fetchMock, '/auth/reset-password')).toEqual({
      token: 'abc123',
      newPassword: 'matkhaumoi456',
    });
  });

  it('link hết hạn thì báo và mời gửi lại yêu cầu', async () => {
    mockApi({ 'POST /auth/reset-password': { status: 400, body: ERR('TOKEN_EXPIRED') } });
    renderApp('/reset-password?token=old');
    const user = userEvent.setup({ delay: null });

    await user.type(await screen.findByLabelText('Mật khẩu mới'), 'matkhaumoi456');
    await user.type(screen.getByLabelText('Nhập lại mật khẩu mới'), 'matkhaumoi456');
    await user.click(screen.getByRole('button', { name: 'Đặt mật khẩu' }));
    expect(await screen.findByText('Liên kết đã hết hạn. Gửi lại yêu cầu đặt mật khẩu.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Gửi lại yêu cầu' })).toBeInTheDocument();
  });
});
