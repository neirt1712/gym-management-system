import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DataTable } from './DataTable';

type Row = { id: string; name: string; amount: number };
const rows: Row[] = [{ id: '1', name: 'Nguyễn Văn An', amount: 500000 }];
const columns = [
  { title: 'Họ tên', dataIndex: 'name' },
  { title: 'Số tiền', render: (_: unknown, r: Row) => `${r.amount} đ` },
];

/** Giả lập màn rộng `width` px: matchMedia trả đúng theo min-width/max-width của câu truy vấn. */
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

describe('DataTable', () => {
  it('màn rộng: hiện bảng', () => {
    screenWidth(1280);
    render(<DataTable<Row> columns={columns} rows={rows} rowKey="id" />);
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Họ tên' })).toBeInTheDocument();
  });

  it('điện thoại: mỗi dòng thành thẻ nhãn – giá trị, không có tiêu đề cột', () => {
    screenWidth(375);
    render(<DataTable<Row> columns={columns} rows={rows} rowKey="id" />);
    // Descriptions của Ant Design cũng dùng thẻ <table>, nên kiểm tra không còn tiêu đề cột của bảng
    expect(screen.queryByRole('columnheader')).not.toBeInTheDocument();
    expect(screen.getByText('Họ tên')).toBeInTheDocument();
    expect(screen.getByText('Nguyễn Văn An')).toBeInTheDocument();
    expect(screen.getByText('500000 đ')).toBeInTheDocument();
  });
});
