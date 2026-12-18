import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { fileNameFrom } from '../../features/reports/api';
import { formatPeriod } from '../../features/reports/format';
import { mockApi } from '../../test/mockApi';
import { renderApp } from '../../test/renderApp';

vi.setConfig({ testTimeout: 60_000 });

const PKG = { id: '11111111-1111-4111-8111-111111111111', name: 'Gym 1 tháng', type: 'GYM' };
const OVERVIEW = {
  from: '2026-12-01',
  to: '2026-12-31',
  totalMembers: 120,
  newMembers: 8,
  expiringSoon: 5,
  checkIns: 431,
  popularPackages: [{ package: PKG, paidOrders: 12, revenue: 6000000 }],
};
const REVENUE = {
  from: '2026-12-01',
  to: '2026-12-31',
  groupBy: 'DAY',
  totalAmount: 6000000,
  paymentCount: 12,
  series: [{ period: '2026-12-01', amount: 6000000, paymentCount: 12 }],
  byPackage: [{ package: PKG, amount: 6000000, paymentCount: 12 }],
};
const EMPTY = { status: 200, body: { data: [], meta: { page: 1, pageSize: 10, total: 0, totalPages: 0 } } };
const ERR = (code: string) => ({ error: { code, message: code, details: null, requestId: 'r1' } });

describe('Tổng quan Admin (UC39–UC41)', () => {
  it('hiện số liệu tổng quan, doanh thu và gói bán chạy', async () => {
    mockApi({
      'GET /reports/overview': { status: 200, body: OVERVIEW },
      'GET /reports/revenue': { status: 200, body: REVENUE },
      'GET /reports/expiring-subscriptions': EMPTY,
    });
    renderApp('/admin', 'ADMIN');

    expect(await screen.findByText('431', {}, { timeout: 15_000 })).toBeInTheDocument();
    expect(screen.getByText('Hội viên đang có gói')).toBeInTheDocument();
    expect(await screen.findByText('01/12/2026')).toBeInTheDocument();
    expect(screen.getAllByText('Gym 1 tháng').length).toBeGreaterThan(0);
    expect(await screen.findByText('Không có gói nào hết hạn trong 7 ngày tới')).toBeInTheDocument();
  });

  it('lỗi tải tổng quan thì hiện Thử lại', async () => {
    mockApi({
      'GET /reports/overview': { status: 500, body: ERR('INTERNAL_ERROR') },
      'GET /reports/revenue': { status: 200, body: REVENUE },
      'GET /reports/expiring-subscriptions': EMPTY,
    });
    renderApp('/admin', 'ADMIN');
    expect(await screen.findByRole('button', { name: 'Thử lại' }, { timeout: 30_000 })).toBeInTheDocument();
  });

  it('xuất Excel gọi /reports/export với loại báo cáo đã chọn', async () => {
    const fetchMock = mockApi({
      'GET /reports/overview': { status: 200, body: OVERVIEW },
      'GET /reports/revenue': { status: 200, body: REVENUE },
      'GET /reports/expiring-subscriptions': EMPTY,
      'GET /reports/export': { status: 200, body: 'xlsx' },
    });
    vi.stubGlobal(
      'URL',
      Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:x'), revokeObjectURL: vi.fn() }),
    );
    renderApp('/admin', 'ADMIN');
    const user = userEvent.setup({ delay: null });

    await user.click(await screen.findByRole('button', { name: /Xuất Excel/ }, { timeout: 15_000 }));
    await user.click(await screen.findByRole('menuitem', { name: 'Doanh thu' }));
    expect(await screen.findByText('Đã tải file Excel')).toBeInTheDocument();
    const call = fetchMock.mock.calls.find(([r]) => r.url.includes('/reports/export'));
    expect(new URL(call![0].url).searchParams.get('report')).toBe('revenue');
  });
});

describe('Hàm hỗ trợ báo cáo', () => {
  it('đọc tên file từ Content-Disposition', () => {
    expect(fileNameFrom('attachment; filename="doanh-thu.xlsx"', 'x.xlsx')).toBe('doanh-thu.xlsx');
    expect(fileNameFrom("attachment; filename*=UTF-8''b%C3%A1o-c%C3%A1o.xlsx", 'x.xlsx')).toBe(
      'báo-cáo.xlsx',
    );
    expect(fileNameFrom(null, 'x.xlsx')).toBe('x.xlsx');
  });

  it('hiển thị kỳ theo cách gom', () => {
    expect(formatPeriod('2026-12-01', 'DAY')).toBe('01/12/2026');
    expect(formatPeriod('2026-12', 'MONTH')).toBe('12/2026');
    expect(formatPeriod('2026', 'YEAR')).toBe('2026');
  });
});
