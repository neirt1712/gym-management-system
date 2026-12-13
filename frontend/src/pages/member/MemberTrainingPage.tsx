import { Card, Col, Row, Skeleton } from 'antd';
import { EmptyState, ErrorState, PageHeader } from '../../components';
import { useMe } from '../../features/profile/api';
import { useTrainingPlans } from '../../features/training/api';
import { NotesList } from '../../features/training/components/NotesList';
import { PlanCard } from '../../features/training/components/PlanCard';
import { space } from '../../theme/tokens';

/**
 * UC29, UC30 Kế hoạch tập của hội viên (`/member/training`): chỉ xem kế hoạch và ghi chú PT đã lập (Q28b).
 * `members.id` lấy từ `GET /me` (`member.id`).
 */
export const MemberTrainingPage = () => {
  const me = useMe();
  const memberId = me.data?.member?.id;
  const plans = useTrainingPlans(memberId);
  const planList = plans.data?.data ?? [];
  const error = me.error ?? plans.error;

  return (
    <div>
      <PageHeader title="Kế hoạch tập" description="Kế hoạch và ghi chú do PT phụ trách cập nhật." />
      <Row gutter={[space.lg, space.lg]}>
        <Col xs={24} lg={16}>
          {me.isError || plans.isError ? (
            <ErrorState error={error} onRetry={() => void (me.isError ? me.refetch() : plans.refetch())} />
          ) : me.isPending || plans.isPending ? (
            <Card aria-busy="true">
              <Skeleton active paragraph={{ rows: 5 }} />
            </Card>
          ) : planList.length === 0 ? (
            <Card>
              <EmptyState description="Bạn chưa có kế hoạch tập. PT sẽ lập kế hoạch sau buổi tập đầu tiên." />
            </Card>
          ) : (
            planList.map((p) => <PlanCard key={p.id} plan={p} />)
          )}
        </Col>
        <Col xs={24} lg={8}>
          <NotesList memberId={memberId} />
        </Col>
      </Row>
    </div>
  );
};
