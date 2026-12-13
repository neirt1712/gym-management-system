import { Button, Card, Progress, Table, Typography } from 'antd';
import type { TableColumnsType } from 'antd';
import { formatDateTime } from '../../../lib/format';
import { space } from '../../../theme/tokens';
import type { Exercise, TrainingPlan } from '../api';

/** "4 × 10", "4 hiệp", "10 lần" hoặc "—". */
const setsReps = (e: Exercise): string =>
  e.sets && e.reps ? `${e.sets} × ${e.reps}` : e.sets ? `${e.sets} hiệp` : e.reps ? `${e.reps} lần` : '—';

const columns: TableColumnsType<Exercise> = [
  { title: 'Bài tập', dataIndex: 'name' },
  { title: 'Hiệp × lần', render: (_, e) => setsReps(e) },
  { title: 'Mức tạ', render: (_, e) => (e.weightKg != null ? `${e.weightKg} kg` : '—') },
  { title: 'Thời gian', render: (_, e) => (e.durationMinutes ? `${e.durationMinutes} phút` : '—') },
  { title: 'Ghi chú', render: (_, e) => e.note ?? '—' },
];

/** UC30 Một kế hoạch tập: tiến độ và danh sách bài. `onEdit` chỉ truyền cho PT đã lập kế hoạch. */
export const PlanCard = ({ plan, onEdit }: { plan: TrainingPlan; onEdit?: () => void }) => (
  <Card
    title={plan.title}
    extra={onEdit && <Button onClick={onEdit}>Sửa kế hoạch</Button>}
    style={{ marginBottom: space.md }}
  >
    <Typography.Text type="secondary">Tiến độ</Typography.Text>
    <Progress percent={plan.progressPercent} aria-label={`Tiến độ ${plan.progressPercent}%`} />
    <Table<Exercise>
      columns={columns}
      dataSource={plan.exercises}
      rowKey={(e) => `${e.name}-${plan.exercises.indexOf(e)}`}
      size="small"
      pagination={false}
      scroll={{ x: 'max-content' }}
      style={{ marginTop: space.sm }}
      locale={{ emptyText: 'Kế hoạch chưa có bài tập' }}
    />
    <Typography.Text type="secondary" style={{ display: 'block', marginTop: space.sm }}>
      {plan.trainer.fullName} · cập nhật {formatDateTime(plan.updatedAt)}
    </Typography.Text>
  </Card>
);
