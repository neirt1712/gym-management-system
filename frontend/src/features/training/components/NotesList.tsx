import { Card, List, Typography } from 'antd';
import { useState, type ReactNode } from 'react';
import { EmptyState, ErrorState } from '../../../components';
import { formatDateTime } from '../../../lib/format';
import { useTrainingNotes, type TrainingNote } from '../api';

const PAGE_SIZE = 10;

/** UC29 Ghi chú tình trạng, tiến độ của hội viên, mới nhất trước. */
export const NotesList = ({ memberId, extra }: { memberId: string | undefined; extra?: ReactNode }) => {
  const [page, setPage] = useState(1);
  const { data, isPending, isError, error, refetch } = useTrainingNotes(memberId, {
    page,
    pageSize: PAGE_SIZE,
  });

  return (
    <Card title="Ghi chú của PT" extra={extra}>
      {isError ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : (
        <List<TrainingNote>
          loading={isPending}
          dataSource={data?.data}
          locale={{ emptyText: <EmptyState description="Chưa có ghi chú nào" /> }}
          pagination={
            data && data.meta.total > PAGE_SIZE
              ? { current: page, pageSize: PAGE_SIZE, total: data.meta.total, onChange: setPage }
              : false
          }
          renderItem={(n) => (
            <List.Item>
              <List.Item.Meta
                title={
                  <Typography.Text type="secondary">
                    {formatDateTime(n.createdAt)} · {n.trainer.fullName}
                    {n.plan ? ` · ${n.plan.title}` : ''}
                    {n.progressPercent != null ? ` · tiến độ ${n.progressPercent}%` : ''}
                  </Typography.Text>
                }
                description={
                  <Typography.Text style={{ whiteSpace: 'pre-line' }}>{n.content}</Typography.Text>
                }
              />
            </List.Item>
          )}
        />
      )}
    </Card>
  );
};
