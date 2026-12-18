import { Modal, Table, Typography } from 'antd';
import type { ReactNode } from 'react';
import type { Package } from '../../purchase/api';
import { formatDuration, formatVND } from '../../../lib/format';
import { space } from '../../../theme/tokens';

type Props = { open: boolean; packages: Package[]; onClose: () => void };

type Row = { key: string; label: string; values: ReactNode[] };

const rowsOf = (packages: Package[]): Row[] => [
  {
    key: 'price',
    label: 'Giá',
    values: packages.map((p) => <strong key={p.id}>{formatVND(p.price)}</strong>),
  },
  { key: 'type', label: 'Loại', values: packages.map((p) => (p.type === 'PT' ? 'PT' : 'Gym')) },
  {
    key: 'duration',
    label: 'Thời hạn',
    values: packages.map((p) => formatDuration(p.durationValue, p.durationUnit)),
  },
  {
    key: 'sessions',
    label: 'Buổi PT',
    values: packages.map((p) =>
      p.totalSessions !== null ? `${p.totalSessions} buổi, ${p.sessionMinutes} phút/buổi` : 'Không có',
    ),
  },
  { key: 'class', label: 'Lớp học', values: packages.map((p) => (p.includesClass ? 'Có' : 'Không')) },
  {
    key: 'benefits',
    label: 'Quyền lợi',
    values: packages.map((p) =>
      p.benefits.length > 0 ? (
        <ul key={p.id} style={{ margin: 0, paddingInlineStart: space.md }}>
          {p.benefits.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
      ) : (
        <Typography.Text type="secondary">Không có</Typography.Text>
      ),
    ),
  },
];

/** UC07 So sánh gói: FE đặt các gói đã chọn cạnh nhau (openapi `listPackages`). */
export const CompareModal = ({ open, packages, onClose }: Props) => (
  <Modal open={open} title="So sánh gói" onCancel={onClose} footer={null} width={960}>
    <Table<Row>
      rowKey="key"
      pagination={false}
      scroll={{ x: true }}
      dataSource={rowsOf(packages)}
      columns={[
        { title: '', dataIndex: 'label', width: 120, render: (v: string) => <strong>{v}</strong> },
        ...packages.map((p, i) => ({
          key: p.id,
          title: p.name,
          render: (_: unknown, r: Row) => r.values[i],
        })),
      ]}
    />
  </Modal>
);
