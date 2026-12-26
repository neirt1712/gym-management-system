import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { mockApi } from '../../test/mockApi';
import { renderApp } from '../../test/renderApp';
import { ORDER_PAID, ORDER_PENDING } from '../../test/fixtures';

describe('OrderDetailPage', () => {
  it('đơn đã trả thì hiện biên lai và nút in', async () => {
    mockApi({ [`GET /orders/${ORDER_PAID.id}`]: { status: 200, body: ORDER_PAID } });
    renderApp(`/member/orders/${ORDER_PAID.id}`, 'MEMBER');
    expect(await screen.findByText(/Biên lai BL-20261008-0001/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /In biên lai/ })).toBeInTheDocument();
  });

  it('đơn chờ thanh toán thì hướng dẫn trả tiền mặt tại quầy và cho hủy đơn', async () => {
    mockApi({ [`GET /orders/${ORDER_PENDING.id}`]: { status: 200, body: ORDER_PENDING } });
    renderApp(`/member/orders/${ORDER_PENDING.id}`, 'MEMBER');
    expect(await screen.findByText(/đọc số điện thoại để trả tiền mặt/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Thanh toán qua VNPay' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Hủy đơn' })).toBeInTheDocument();
  });

  it('không tải được đơn thì hiện Thử lại', async () => {
    mockApi({});
    renderApp(`/member/orders/${ORDER_PENDING.id}`, 'MEMBER');
    expect(await screen.findByRole('button', { name: 'Thử lại' }, { timeout: 30_000 })).toBeInTheDocument();
  });
});
