import { Card, Skeleton } from 'antd';
import { PageError } from '../../app/feedback/PageError';
import { PageHeader } from '../../components';
import { ClassRoster } from '../../features/classes/components/ClassRoster';
import { useMe } from '../../features/profile/api';

/** UC26, UC38 PT xem lớp mình dạy và danh sách đăng ký (`/trainer/classes`), chỉ đọc. */
export const TrainerClassesPage = () => {
  const me = useMe();
  const trainerId = me.data?.trainer?.id;

  return (
    <div>
      <PageHeader title="Lớp dạy" description="Lớp bạn phụ trách sắp diễn ra và hội viên đã đăng ký." />
      {me.isPending ? (
        <Card aria-busy="true">
          <Skeleton active paragraph={{ rows: 4 }} />
        </Card>
      ) : me.isError || !trainerId ? (
        <PageError error={me.error} onRetry={() => void me.refetch()} />
      ) : (
        <ClassRoster trainerId={trainerId} emptyText="Bạn chưa có lớp nào sắp diễn ra" />
      )}
    </div>
  );
};
