import { Button, Card, List, Space } from 'antd';
import { StatusTag } from '../../../app/feedback/StatusTag';
import { EmptyState, ErrorState } from '../../../components';
import { formatDateTime, formatVND } from '../../../lib/format';
import type { Order } from '../../purchase/api';
import { pendingCashOf } from '../cash';

type Props = {
  orders: Order[] | undefined;
  loading: boolean;
  /** Lỗi tải danh sách đơn, `null` khi không lỗi. */
  error: unknown;
  onRetry: () => void;
  onCollect: (order: Order) => void;
};

/** Đơn gần đây của hội viên tại quầy; đơn chờ tiền mặt có nút thu tiền (UC13). */
export const MemberOrdersCard = ({ orders, loading, error, onRetry, onCollect }: Props) => (
  <Card title="Đơn gần đây">
    {error ? (
      <ErrorState error={error} onRetry={onRetry} />
    ) : (
      <List
        loading={loading}
        dataSource={orders}
        locale={{ emptyText: <EmptyState description="Hội viên chưa có đơn nào" /> }}
        renderItem={(o) => (
          <List.Item
            actions={[
              pendingCashOf(o) && (
                <Button key="collect" onClick={() => onCollect(o)}>
                  Thu tiền
                </Button>
              ),
            ].filter(Boolean)}
          >
            <List.Item.Meta
              title={
                <Space wrap>
                  {o.package.name}
                  <StatusTag kind="order" value={o.status} />
                </Space>
              }
              description={`${formatVND(o.total)} · tạo ${formatDateTime(o.createdAt)}${
                o.receiptNo ? ` · biên lai ${o.receiptNo}` : ''
              }`}
            />
          </List.Item>
        )}
      />
    )}
  </Card>
);
