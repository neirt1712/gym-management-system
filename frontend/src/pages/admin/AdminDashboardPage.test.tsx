import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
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
const ERR = (code: string) => ({ error: { code, message: code, details: null, requestId: 'r1' } });

describe('Tổng quan Admin (UC20)', () => {
  it('hiện số liệu tổng quan, doanh thu và gói bán chạy', async () => {
    mockApi({
      'GET /reports/overview': { status: 200, body: OVERVIEW },
      'GET /reports/revenue': { status: 200, body: REVENUE },
    });
    renderApp('/admin', 'ADMIN');

    expect(await screen.findByText('431', {}, { timeout: 15_000 })).toBeInTheDocument();
    expect(screen.getByText('Hội viên đang có gói')).toBeInTheDocument();
    expect(await screen.findByText('01/12/2026')).toBeInTheDocument();
    expect(screen.getAllByText('Gym 1 tháng').length).toBeGreaterThan(0);
  });

  it('lỗi tải tổng quan thì hiện Thử lại', async () => {
    mockApi({
      'GET /reports/overview': { status: 500, body: ERR('INTERNAL_ERROR') },
      'GET /reports/revenue': { status: 200, body: REVENUE },
    });
    renderApp('/admin', 'ADMIN');
    expect(await screen.findByRole('button', { name: 'Thử lại' }, { timeout: 30_000 })).toBeInTheDocument();
  });
});

describe('Hàm hỗ trợ báo cáo', () => {
  it('hiển thị kỳ theo cách gom', () => {
    expect(formatPeriod('2026-12-01', 'DAY')).toBe('01/12/2026');
    expect(formatPeriod('2026-12', 'MONTH')).toBe('12/2026');
    expect(formatPeriod('2026', 'YEAR')).toBe('2026');
  });
});
