import { Alert, App, Button, Card, Col, Descriptions, Row, Skeleton, Space, Typography } from 'antd';
import { Link, useParams } from 'react-router-dom';
import { ApiErrorAlert } from '../../app/feedback/ApiErrorAlert';
import { PageError } from '../../app/feedback/PageError';
import { StatusTag } from '../../app/feedback/StatusTag';
import { useCancelOrder, useOrder } from '../../features/purchase/api';
import { ReceiptView } from '../../features/purchase/components/ReceiptView';
import { formatDate, formatDateTime, formatVND } from '../../lib/format';
import { space } from '../../theme/tokens';

/** Đơn đang chờ: hỏi lại mỗi 5 giây để thấy ngay khi quầy xác nhận tiền mặt. */
const POLL_MS = 5000;

/**
 * UC09 Chi tiết đơn (`/member/orders/:id`): hạn trả tiền khi đang chờ, biên lai khi đã trả.
 * Chỉ tin `GET /orders/{id}`; gói có hiệu lực khi quầy xác nhận tiền mặt (UC08).
 */
export const OrderDetailPage = () => {
  const { id = '' } = useParams();
  const { modal, message } = App.useApp();
  const { data: order, isPending, isError, error, refetch } = useOrder(id, POLL_MS);
  const cancel = useCancelOrder();

  const confirmCancel = () =>
    modal.confirm({
      title: 'Hủy đơn này?',
      content: 'Đơn đã hủy không thanh toán được nữa. Muốn mua lại thì tạo đơn mới.',
      okText: 'Hủy đơn',
      okButtonProps: { danger: true },
      cancelText: 'Giữ đơn',
      onOk: () => cancel.mutateAsync(id).then(() => void message.success('Đã hủy đơn')),
    });

  if (isPending)
    return (
      <Card aria-busy="true">
        <Skeleton active paragraph={{ rows: 8 }} />
      </Card>
    );
  if (isError) return <PageError error={error} onRetry={() => void refetch()} />;

  return (
    <div>
      <Space className="no-print" align="center" style={{ marginBottom: space.md }}>
        <Typography.Title level={2} style={{ margin: 0 }}>
          Đơn {order.package.name}
        </Typography.Title>
        <StatusTag kind="order" value={order.status} />
      </Space>
      <Row gutter={[space.lg, space.lg]}>
        <Col xs={24} lg={16}>
          <Card>
            {order.status === 'PAID' && order.receipt ? (
              <ReceiptView receipt={order.receipt} />
            ) : order.status === 'PENDING' ? (
              <Space direction="vertical" size={space.md} style={{ width: '100%' }}>
                <Alert
                  type="info"
                  showIcon
                  message="Ra quầy, đọc số điện thoại để trả tiền mặt trước hạn"
                  description="Gói có hiệu lực ngay khi quầy xác nhận. Trang tự cập nhật."
                />
                <Typography.Text>
                  Hạn thanh toán: <b>{formatDateTime(order.expiresAt)}</b>
                </Typography.Text>
              </Space>
            ) : (
              <Alert
                type="info"
                showIcon
                message={order.status === 'EXPIRED' ? 'Đơn đã quá hạn thanh toán' : 'Đơn đã hủy'}
                description={<Link to="/packages">Chọn gói để mua lại</Link>}
              />
            )}
          </Card>
        </Col>
        <Col xs={24} lg={8} className="no-print">
          <Card title="Tóm tắt">
            <Descriptions column={1} size="small">
              <Descriptions.Item label="Gói tập">{order.package.name}</Descriptions.Item>
              <Descriptions.Item label="Thời hạn">
                {formatDate(order.startsOn)} – {formatDate(order.endsOn)}
              </Descriptions.Item>
              <Descriptions.Item label="Tổng tiền">{formatVND(order.total)}</Descriptions.Item>
              <Descriptions.Item label="Tạo lúc">{formatDateTime(order.createdAt)}</Descriptions.Item>
            </Descriptions>
            {cancel.isError && <ApiErrorAlert error={cancel.error} />}
            {order.status === 'PENDING' && (
              <Button danger onClick={confirmCancel}>
                Hủy đơn
              </Button>
            )}
            {order.subscriptionId && <Link to="/member">Xem gói của tôi</Link>}
          </Card>
        </Col>
      </Row>
    </div>
  );
};
