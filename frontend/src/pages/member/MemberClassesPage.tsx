import { App, Button, Col, Pagination, Row, Segmented, Skeleton } from 'antd';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EmptyState, ErrorState, PageHeader } from '../../components';
import {
  useCancelClassEnrollment,
  useClasses,
  useEnrollClass,
  type GymClass,
} from '../../features/classes/api';
import { ClassCard } from '../../features/classes/components/ClassCard';
import { getErrorCode, getErrorMessage } from '../../lib/errors';
import { space } from '../../theme/tokens';

type Tab = 'ALL' | 'MINE';

const PAGE_SIZE = 12;

/**
 * UC37 Lớp học của hội viên (`/member/classes`): xem lớp sắp tới, đăng ký, hủy đăng ký trước hạn hủy.
 * Tab "Lớp của tôi" gọi `GET /classes?mine=true`.
 */
export const MemberClassesPage = () => {
  const { modal, message } = App.useApp();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>('ALL');
  const [page, setPage] = useState(1);
  const { data, isPending, isError, error, refetch } = useClasses({
    ...(tab === 'MINE' ? { mine: true } : {}),
    page,
    pageSize: PAGE_SIZE,
  });
  const switchTab = (t: Tab) => {
    setTab(t);
    setPage(1);
  };
  const enroll = useEnrollClass();
  const cancel = useCancelClassEnrollment();

  /** 403 và mất mạng đã có thông báo chung (GlobalErrorToast); lỗi nghiệp vụ hiện ở đây. */
  const showError = (err: unknown) => {
    const code = getErrorCode(err);
    if (code && code !== 'FORBIDDEN') void message.error(getErrorMessage(err));
  };

  const onEnroll = (c: GymClass) =>
    enroll.mutate(c.id, {
      onSuccess: () => void message.success('Đã đăng ký lớp'),
      onError: showError,
    });

  const onCancel = (c: GymClass) =>
    modal.confirm({
      title: 'Hủy đăng ký lớp này?',
      content: `${c.name}. Hủy rồi vẫn đăng ký lại được nếu lớp còn chỗ.`,
      okText: 'Hủy đăng ký',
      okButtonProps: { danger: true },
      cancelText: 'Giữ đăng ký',
      onOk: () =>
        cancel
          .mutateAsync(c.id)
          .then(() => void message.success('Đã hủy đăng ký'))
          .catch(showError),
    });

  const busyId = enroll.isPending ? enroll.variables : cancel.isPending ? cancel.variables : undefined;

  return (
    <div>
      <PageHeader title="Lớp học" description="Đăng ký lớp theo gói có quyền vào lớp." />
      <Segmented<Tab>
        aria-label="Nhóm lớp"
        value={tab}
        onChange={switchTab}
        options={[
          { label: 'Lớp sắp tới', value: 'ALL' },
          { label: 'Lớp của tôi', value: 'MINE' },
        ]}
        style={{ marginBottom: space.md }}
      />
      {isPending ? (
        <Skeleton active paragraph={{ rows: 6 }} />
      ) : isError ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : data.data.length === 0 ? (
        tab === 'MINE' ? (
          <EmptyState
            description="Bạn chưa đăng ký lớp nào"
            action={<Button onClick={() => switchTab('ALL')}>Xem lớp sắp tới</Button>}
          />
        ) : (
          <EmptyState
            description="Chưa có lớp nào sắp diễn ra"
            action={<Button onClick={() => navigate('/packages')}>Xem gói tập</Button>}
          />
        )
      ) : (
        <>
          <Row gutter={[space.md, space.md]}>
            {data.data.map((c) => (
              <Col key={c.id} xs={24} md={12} xl={8}>
                <ClassCard
                  gymClass={c}
                  busy={busyId === c.id}
                  onEnroll={() => onEnroll(c)}
                  onCancel={() => onCancel(c)}
                />
              </Col>
            ))}
          </Row>
          {data.meta.totalPages > 1 && (
            <Pagination
              current={data.meta.page}
              pageSize={PAGE_SIZE}
              total={data.meta.total}
              onChange={setPage}
              showSizeChanger={false}
              align="center"
              style={{ marginTop: space.lg }}
            />
          )}
        </>
      )}
    </div>
  );
};
