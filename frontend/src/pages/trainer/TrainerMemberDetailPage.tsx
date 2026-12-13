import { ArrowLeftOutlined } from '@ant-design/icons';
import { Button, Card, Col, Row, Skeleton } from 'antd';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { EmptyState, ErrorState, PageHeader } from '../../components';
import { useMember } from '../../features/members/api';
import { useMe } from '../../features/profile/api';
import { useTrainingPlans, type TrainingPlan } from '../../features/training/api';
import { NoteFormModal } from '../../features/training/components/NoteFormModal';
import { NotesList } from '../../features/training/components/NotesList';
import { PlanCard } from '../../features/training/components/PlanCard';
import { PlanFormModal } from '../../features/training/components/PlanFormModal';
import { space } from '../../theme/tokens';

/**
 * UC29, UC30 Theo dõi một hội viên (`/trainer/members/:id`): kế hoạch tập và ghi chú.
 * Chỉ PT đã lập kế hoạch mới sửa được kế hoạch đó (openapi `PATCH /training-plans/{id}`); BE vẫn kiểm lại.
 */
export const TrainerMemberDetailPage = () => {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const me = useMe();
  const member = useMember(id);
  const plans = useTrainingPlans(id);
  const [editing, setEditing] = useState<TrainingPlan | null>(null);
  const [planOpen, setPlanOpen] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const myTrainerId = me.data?.trainer?.id;
  const planList = plans.data?.data ?? [];

  const openPlan = (plan: TrainingPlan | null) => {
    setEditing(plan);
    setPlanOpen(true);
  };

  if (member.isError) return <ErrorState error={member.error} onRetry={() => void member.refetch()} />;

  return (
    <div>
      <Button
        type="link"
        icon={<ArrowLeftOutlined />}
        onClick={() => navigate('/trainer/members')}
        style={{ paddingInline: 0, marginBottom: space.sm }}
      >
        Hội viên phụ trách
      </Button>
      <PageHeader
        title={member.data?.fullName ?? 'Hội viên'}
        description={member.data ? `${member.data.memberCode} · ${member.data.phone}` : undefined}
        extra={
          <Button type="primary" onClick={() => openPlan(null)} disabled={!member.data}>
            Lập kế hoạch
          </Button>
        }
      />
      <Row gutter={[space.lg, space.lg]}>
        <Col xs={24} lg={16}>
          {plans.isError ? (
            <ErrorState error={plans.error} onRetry={() => void plans.refetch()} />
          ) : plans.isPending ? (
            <Card aria-busy="true">
              <Skeleton active paragraph={{ rows: 5 }} />
            </Card>
          ) : planList.length === 0 ? (
            <Card>
              <EmptyState
                description="Hội viên chưa có kế hoạch tập"
                action={<Button onClick={() => openPlan(null)}>Lập kế hoạch đầu tiên</Button>}
              />
            </Card>
          ) : (
            planList.map((p) => (
              <PlanCard
                key={p.id}
                plan={p}
                onEdit={p.trainer.id === myTrainerId ? () => openPlan(p) : undefined}
              />
            ))
          )}
        </Col>
        <Col xs={24} lg={8}>
          <NotesList memberId={id} extra={<Button onClick={() => setNoteOpen(true)}>Ghi chú</Button>} />
        </Col>
      </Row>
      <PlanFormModal memberId={id} open={planOpen} plan={editing} onClose={() => setPlanOpen(false)} />
      <NoteFormModal memberId={id} plans={planList} open={noteOpen} onClose={() => setNoteOpen(false)} />
    </div>
  );
};
