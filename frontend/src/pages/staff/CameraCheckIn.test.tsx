import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { mockApi } from '../../test/mockApi';
import { renderApp } from '../../test/renderApp';

vi.setConfig({ testTimeout: 60_000 });

// Camera giả: vừa bật là "đọc" được mã QR của hội viên
vi.mock('html5-qrcode', () => ({
  Html5Qrcode: class {
    isScanning = false;
    async start(_camera: unknown, _config: unknown, onSuccess: (text: string) => void) {
      this.isScanning = true;
      onSuccess('qr-token-cua-an');
    }
    async stop() {
      this.isScanning = false;
    }
    clear() {}
  },
}));

const EMPTY = { status: 200, body: { data: [], meta: { page: 1, pageSize: 100, total: 0, totalPages: 0 } } };

describe('Check-in bằng camera (UC16)', () => {
  it('quét được mã thì gửi qrToken một lần', async () => {
    const fetchMock = mockApi({
      'GET /check-ins': EMPTY,
      'POST /check-ins': {
        status: 201,
        body: {
          id: 'c1',
          member: {
            id: 'm1',
            memberCode: 'HV000001',
            fullName: 'Nguyễn Văn An',
            phone: '0901234567',
            avatarUrl: null,
          },
          subscription: { id: 's1', packageName: 'Gym 1 tháng', endsOn: '2027-01-31', daysLeft: 45 },
          method: 'QR',
          checkedInAt: '2026-12-17T07:00:00+07:00',
          checkedOutAt: null,
          checkoutType: null,
          checkedInBy: null,
          expiringSoon: false,
        },
      },
    });
    renderApp('/staff/check-in', 'STAFF');
    const user = userEvent.setup({ delay: null });

    await user.click(await screen.findByRole('button', { name: /Quét bằng camera/ }, { timeout: 30_000 }));
    expect(await screen.findByText(/Nguyễn Văn An đã vào lúc/)).toBeInTheDocument();
    const posts = fetchMock.mock.calls.filter(([r]) => r.method === 'POST');
    expect(posts).toHaveLength(1);
    expect(await posts[0]![0].clone().json()).toEqual({ qrToken: 'qr-token-cua-an' });
  });
});
