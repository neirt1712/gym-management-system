import { Button, Card, Col, List, Row, Skeleton, Space, Typography } from 'antd';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { EmptyState, ErrorState, PageHeader } from '../../components';
import { BuyForMemberDrawer } from '../../features/counter/components/BuyForMemberDrawer';
import { CashConfirmModal, type CashToCollect } from '../../features/counter/components/CashConfirmModal';
import { EditMemberModal } from '../../features/counter/components/EditMemberModal';
import { MemberAppointmentsCard } from '../../features/counter/components/MemberAppointmentsCard';
import { MemberOrdersCard } from '../../features/counter/components/MemberOrdersCard';
import { MemberProfileCard } from '../../features/counter/components/MemberProfileCard';
import { pendingCashOf } from '../../features/counter/cash';
import { useMember, type MemberDetail } from '../../features/members/api';
import { useMembersBase } from '../../features/members/useMembersBase';
import { useOrders, type Order } from '../../features/purchase/api';
import { SubscriptionStatusTag } from '../../features/subscriptions/components/SubscriptionStatusTag';
import { formatDate, formatSessionsLeft } from '../../lib/format';
import { space } from '../../theme/tokens';

/**
 * UC12 Chi tiết hội viên (`/staff/members/:id`): gói hiện tại, đơn gần đây, lịch PT sắp tới.
 * UC06 mua gói hộ và UC08 thu tiền mặt ngay tại đây; UC13 sửa hồ sơ.
 */
export const StaffMemberDetailPage = () => {
  const { id = '' } = useParams();
  const base = useMembersBase();
  const member = useMember(id);
  const orders = useOrders({ memberId: id, pageSize: 10 });
  const [buying, setBuying] = useState(false);
  const [collecting, setCollecting] = useState<CashToCollect | null>(null);
  const [editing, setEditing] = useState<MemberDetail | null>(null);

  const collect = (order: Order) => {
    const payment = pendingCashOf(order);
    if (!payment || !member.data) return;
    setCollecting({
      paymentId: payment.id,
      amount: payment.amount,
      memberName: member.data.fullName,
      description: order.package.name,
    });
  };

  // Đơn vừa tạo ở ngăn mua hộ: mở luôn hộp thu tiền khi danh sách đơn tải lại
  const openOrderAfterBuy = async (orderId: string) => {
    const { data } = await orders.refetch();
    const order = data?.data.find((o) => o.id === orderId);
    if (order) collect(order);
  };

  if (member.isPending) {
    return (
      <Card aria-busy="true">
        <Skeleton active paragraph={{ rows: 8 }} />
      </Card>
    );
  }
  if (member.isError) return <ErrorState error={member.error} onRetry={() => void member.refetch()} />;
  const m = member.data;

  return (
    <div>
      <Typography.Text type="secondary">
        <Link to={base}>Hội viên</Link> / {m.fullName}
      </Typography.Text>
      <PageHeader
        title={m.fullName}
        description={`${m.memberCode} · ${m.phone} · ${m.email ?? 'chưa có email'}`}
        extra={
          <Button type="primary" onClick={() => setBuying(true)}>
            Mua gói hộ
          </Button>
        }
      />

      <Row gutter={[space.lg, space.lg]}>
        <Col xs={24} lg={16}>
          <Space direction="vertical" size={space.lg} style={{ width: '100%' }}>
            <Card title="Gói hiện tại">
              {m.subscriptions.length === 0 ? (
                <EmptyState
                  description="Chưa có gói đang hiệu lực"
                  action={<Button onClick={() => setBuying(true)}>Mua gói cho hội viên</Button>}
                />
              ) : (
                <List
                  dataSource={m.subscriptions}
                  renderItem={(s) => (
                    <List.Item extra={<SubscriptionStatusTag sub={s} />}>
                      <List.Item.Meta
                        title={s.packageName}
                        description={
                          <>
                            {formatDate(s.startsOn)} – {formatDate(s.endsOn)}
                            {s.sessions && ` · ${formatSessionsLeft(s.sessions.remaining, s.sessions.total)}`}
                          </>
                        }
                      />
                    </List.Item>
                  )}
                />
              )}
            </Card>

            <MemberOrdersCard
              orders={orders.data?.data}
              loading={orders.isPending}
              error={orders.isError ? orders.error : null}
              onRetry={() => void orders.refetch()}
              onCollect={collect}
            />
          </Space>
        </Col>

        <Col xs={24} lg={8}>
          <MemberProfileCard member={m} onEdit={() => setEditing(m)} />
        </Col>
        <Col xs={24}>
          <MemberAppointmentsCard memberId={m.id} />
        </Col>
      </Row>

      <BuyForMemberDrawer
        open={buying}
        memberId={m.id}
        memberName={m.fullName}
        onClose={() => setBuying(false)}
        onOrderReady={(orderId) => void openOrderAfterBuy(orderId)}
      />
      <CashConfirmModal target={collecting} onClose={() => setCollecting(null)} />
      <EditMemberModal member={editing} onClose={() => setEditing(null)} />
    </div>
  );
};
