import { Card, Descriptions, Grid, List, Skeleton, Table, type TableColumnsType } from 'antd';
import type { ReactNode } from 'react';
import { space } from '../theme/tokens';

/** openapi PageMeta. */
export type PageMeta = { page: number; pageSize: number; total: number; totalPages: number };

type Props<T> = {
  columns: TableColumnsType<T>;
  rows: T[] | undefined;
  rowKey: keyof T & string;
  loading?: boolean;
  /** Có meta thì hiện phân trang theo dữ liệu BE trả về. */
  meta?: PageMeta;
  onPageChange?: (page: number, pageSize: number) => void;
  /** Nội dung khi không có dòng nào, thường là <EmptyState />. */
  empty?: ReactNode;
};

/** Phần cột cần để vẽ thẻ trên điện thoại. Các màn chỉ trả ReactNode từ `render`. */
type Column<T> = {
  key?: string | number;
  title?: unknown;
  dataIndex?: string;
  render?: (value: unknown, row: T, index: number) => unknown;
};

/** Giá trị một ô như Table hiển thị: dùng `render` nếu có, không thì lấy theo `dataIndex`. */
const cellOf = <T extends object>(col: Column<T>, row: T, index: number): ReactNode => {
  const value = col.dataIndex ? (row as Record<string, unknown>)[col.dataIndex] : undefined;
  return (col.render ? col.render(value, row, index) : value) as ReactNode;
};

/**
 * Bảng danh sách dùng chung: phân trang theo `{data, meta}` của API, cuộn ngang trên màn hẹp.
 * Chưa có dữ liệu thì hiện Skeleton (frontend-ui.md: đang tải dùng Skeleton). Không dùng `loading` của Table:
 * Spin bên trong tắt lớp phủ chặn bấm chậm một lần vẽ, nên dòng mới hiện ra có lúc chưa bấm được.
 * Khi tải lại (đổi trang, sau khi xác nhận) vẫn giữ bảng cũ bấm được.
 * Điện thoại (< 768px): mỗi dòng thành một thẻ, cột thành cặp nhãn – giá trị (frontend-ui.md, Bố cục).
 */
export const DataTable = <T extends object>({
  columns,
  rows,
  rowKey,
  loading,
  meta,
  onPageChange,
  empty,
}: Props<T>) => {
  const screens = Grid.useBreakpoint();
  // Chỉ coi là điện thoại khi có breakpoint khớp; môi trường không đo được kích thước (jsdom) vẫn hiện bảng.
  const mobile = screens.xs === true || (screens.sm === true && screens.md === false);

  if (loading && rows === undefined) return <Skeleton active paragraph={{ rows: 5 }} aria-busy="true" />;

  const pagination = meta
    ? {
        current: meta.page,
        pageSize: meta.pageSize,
        total: meta.total,
        showSizeChanger: false,
        showTotal: (total: number) => `${total} dòng`,
        onChange: onPageChange,
      }
    : false;

  if (mobile) {
    const cols = columns as unknown as Column<T>[];
    return (
      <List<T>
        dataSource={rows}
        rowKey={rowKey}
        pagination={pagination ? { ...pagination, size: 'small', align: 'center' } : false}
        locale={empty ? { emptyText: empty } : undefined}
        renderItem={(row, index) => (
          <List.Item style={{ paddingInline: 0 }}>
            <Card size="small" style={{ width: '100%' }} styles={{ body: { padding: space.md } }}>
              <Descriptions column={1} size="small" colon={false}>
                {cols.map((col, i) => (
                  <Descriptions.Item
                    key={String(col.key ?? col.dataIndex ?? i)}
                    label={col.title as ReactNode}
                  >
                    {cellOf(col, row, index)}
                  </Descriptions.Item>
                ))}
              </Descriptions>
            </Card>
          </List.Item>
        )}
      />
    );
  }

  return (
    <Table<T>
      columns={columns}
      dataSource={rows}
      rowKey={rowKey}
      scroll={{ x: 'max-content' }}
      locale={empty ? { emptyText: empty } : undefined}
      pagination={pagination}
    />
  );
};
