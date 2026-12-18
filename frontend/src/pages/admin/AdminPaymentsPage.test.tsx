import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { mockApi } from '../../test/mockApi';
import { renderApp } from '../../test/renderApp';

vi.setConfig({ testTimeout: 60_000 });

const MEMBER = {
  id: '55555555-5555-4555-8555-555555555555',
  memberCode: 'HV000123',
  fullName: 'Nguyễn Văn An',
  phone: '0901234567',
  avatarUrl: null,
};
const PAYMENT = {
  id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  orderId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  member: MEMBER,
  method: 'CASH',
  amount: 500000,
  status: 'PENDING',
  merchantRef: 'GYM-0001',
  gatewayTxnId: null,
  checkoutUrl: null,
  confirmedBy: null,
  paidAt: null,
  createdAt: '2026-12-10T09:00:00+07:00',
};
const list = (items: unknown[]) => ({
  status: 200,
  body: { data: items, meta: { page: 1, pageSize: 20, total: items.length, totalPages: 1 } },
});
const ERR = (code: string) => ({ error: { code, message: code, details: null, requestId: 'r1' } });

describe('Giao dịch Admin (UC13, UC14)', () => {
  it('lỗi tải danh sách thì hiện Thử lại', async () => {
    mockApi({ 'GET /payments': { status: 500, body: ERR('INTERNAL_ERROR') } });
    renderApp('/admin/payments', 'ADMIN');
    expect(await screen.findByRole('button', { name: 'Thử lại' }, { timeout: 30_000 })).toBeInTheDocument();
  });

  it('hiện giao dịch; tiền mặt đang chờ thì có nút Thu tiền', async () => {
    mockApi({ 'GET /payments': list([PAYMENT]) });
    renderApp('/admin/payments', 'ADMIN');
    const row = (await screen.findByText(/Nguyễn Văn An/, {}, { timeout: 30_000 })).closest('tr')!;
    expect(within(row).getByText('Tiền mặt')).toBeInTheDocument();
    expect(within(row).getByText('500.000 ₫')).toBeInTheDocument();
    expect(within(row).getByRole('button', { name: 'Thu tiền' })).toBeInTheDocument();
  });

  it('lọc theo phương thức gửi method lên API', async () => {
    const fetchMock = mockApi({ 'GET /payments': list([]) });
    renderApp('/admin/payments', 'ADMIN');
    const user = userEvent.setup({ delay: null });

    expect(await screen.findByText('Chưa có giao dịch nào', {}, { timeout: 30_000 })).toBeInTheDocument();
    await user.click(screen.getByRole('combobox', { name: 'Phương thức' }));
    await user.click(await screen.findByTitle('VNPay'));
    expect(await screen.findByText('Không có giao dịch nào khớp bộ lọc')).toBeInTheDocument();
    const urls = fetchMock.mock.calls.map(([r]) => new URL(r.url));
    expect(urls.some((u) => u.searchParams.get('method') === 'VNPAY')).toBe(true);
  });
});
