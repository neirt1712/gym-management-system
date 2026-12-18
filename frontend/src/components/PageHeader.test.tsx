import { Button } from 'antd';
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PageHeader } from './PageHeader';

/** Giả lập màn rộng `width` px cho Grid.useBreakpoint của Ant Design. */
const screenWidth = (width: number) =>
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => {
      const min = /min-width:\s*([\d.]+)px/.exec(query);
      const max = /max-width:\s*([\d.]+)px/.exec(query);
      const matches = (!min || width >= Number(min[1])) && (!max || width <= Number(max[1]));
      return {
        matches,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      };
    }),
  );

const header = () => <PageHeader title="Gói tập" extra={<Button type="primary">Thêm gói</Button>} />;

describe('PageHeader', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('màn rộng: nút chính nằm cạnh tiêu đề', () => {
    screenWidth(1280);
    render(header());
    const btn = screen.getByRole('button', { name: 'Thêm gói' });
    expect(btn.closest('[style*="position: fixed"]')).toBeNull();
  });

  it('điện thoại: nút chính dính đáy màn', () => {
    screenWidth(375);
    render(header());
    const btn = screen.getByRole('button', { name: 'Thêm gói' });
    expect(btn.closest('[style*="position: fixed"]')).not.toBeNull();
  });
});
