import { App, Button, Card, Col, List, Row, Skeleton, Space, Typography } from 'antd';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { EmptyState, ErrorState, PageHeader } from '../../components';
import { BuyForMemberDrawer } from '../../features/counter/components/BuyForMemberDrawer';
import { CashConfirmModal, type CashToCollect } from '../../features/counter/components/CashConfirmModal';
import {
  DeskResetPasswordModal,
  type DeskResetTarget,
} from '../../features/counter/components/DeskResetPasswordModal';
import { EditMemberModal } from '../../features/counter/components/EditMemberModal';
import {
  FreezeSubscriptionModal,
  type FreezeTarget,
} from '../../features/counter/components/FreezeSubscriptionModal';
import { MemberAppointmentsCard } from '../../features/counter/components/MemberAppointmentsCard';
import { MemberCheckInsCard } from '../../features/counter/components/MemberCheckInsCard';
import { MemberOrdersCard } from '../../features/counter/components/MemberOrdersCard';
import { MemberProfileCard } from '../../features/counter/components/MemberProfileCard';
import { pendingCashOf } from '../../features/counter/cash';
import { useMember, type MemberDetail } from '../../features/members/api';
import { useMembersBase } from '../../features/members/useMembersBase';
import { useOrders, type Order } from '../../features/purchase/api';
import { useUnfreezeSubscription } from '../../features/subscriptions/api';
import { SubscriptionStatusTag } from '../../features/subscriptions/components/SubscriptionStatusTag';
import { notStartedYet } from '../../features/subscriptions/period';
import { getErrorCode, getErrorMessage } from '../../lib/errors';
import { formatDate, formatSessionsLeft } from '../../lib/format';
import { space } from '../../theme/tokens';

/**
 * UC19 Chi tiết hội viên (`/staff/members/:id`): gói hiện tại, đơn gần đây.
 * UC09 mua gói hộ (chỉ tiền mặt) và UC13 thu tiền ngay tại đây.
 * UC11 bảo lưu, mở lại gói; Q15 đặt lại mật khẩu hoặc kích hoạt tài khoản tại quầy.
 * UC20 sửa hồ sơ; UC18 lịch sử ra vào của hội viên.
 */
export const StaffMemberDetailPage = () => {
  const { id = '' } = useParams();
  const base = useMembersBase();
  const member = useMember(id);
  const orders = useOrders({ memberId: id, pageSize: 10 });
  const [buying, setBuying] = useState(false);
  const [collecting, setCollecting] = useState<CashToCollect | null>(null);
  const [freezing, setFreezing] = useState<FreezeTarget | null>(null);
  const [resetting, setResetting] = useState<DeskResetTarget | null>(null);
  const [editing, setEditing] = useState<MemberDetail | null>(null);
  const unfreeze = useUnfreezeSubscription();
  const { modal, message } = App.useApp();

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

  // Đơn vừa tạo ở ngăn mua hộ đã chọn tiền mặt: mở luôn hộp thu tiền khi danh sách đơn tải lại
  const openOrderAfterBuy = async (orderId: string) => {
    const { data } = await orders.refetch();
    const order = data?.data.find((o) => o.id === orderId);
    if (order) collect(order);
  };

  const reopen = (subId: string, packageName: string) =>
    modal.confirm({
      title: 'Mở lại gói này?',
      content: `${packageName}. Ngày kết thúc được cộng thêm số ngày đã bảo lưu thực tế.`,
      okText: 'Mở lại gói',
      cancelText: 'Đóng',
      onOk: () =>
        unfreeze
          .mutateAsync(subId)
          .then(() => void message.success('Đã mở lại gói'))
          .catch((err: unknown) => {
            const code = getErrorCode(err);
            if (code && code !== 'FORBIDDEN') void message.error(getErrorMessage(err));
          }),
    });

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
        description={`${m.memberCode} · ${m.phone} · ${m.email ?? 'chưa có email'} · ${
          m.accountActivated ? 'tài khoản đã kích hoạt' : 'chưa kích hoạt tài khoản'
        }`}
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
                    <List.Item
                      extra={<SubscriptionStatusTag sub={s} />}
                      actions={[
                        s.status === 'ACTIVE' && !notStartedYet(s) && (
                          <Button
                            key="freeze"
                            onClick={() =>
                              setFreezing({ id: s.id, packageName: s.packageName, memberName: m.fullName })
                            }
                          >
                            Bảo lưu
                          </Button>
                        ),
                        s.status === 'FROZEN' && (
                          <Button
                            key="unfreeze"
                            loading={unfreeze.isPending && unfreeze.variables === s.id}
                            onClick={() => reopen(s.id, s.packageName)}
                          >
                            Mở lại gói
                          </Button>
                        ),
                      ].filter(Boolean)}
                    >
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
          <MemberProfileCard
            member={m}
            onEdit={() => setEditing(m)}
            onReset={() =>
              setResetting({ id: m.id, fullName: m.fullName, phone: m.phone, activated: m.accountActivated })
            }
          />
        </Col>
        <Col xs={24}>
          <MemberAppointmentsCard memberId={m.id} />
        </Col>
        <Col xs={24}>
          <MemberCheckInsCard memberId={m.id} />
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
      <FreezeSubscriptionModal target={freezing} onClose={() => setFreezing(null)} />
      <DeskResetPasswordModal target={resetting} onClose={() => setResetting(null)} />
      <EditMemberModal member={editing} onClose={() => setEditing(null)} />
    </div>
  );
};
