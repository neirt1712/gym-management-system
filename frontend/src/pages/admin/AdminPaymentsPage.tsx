import { Button, Card, DatePicker, Select, Space } from 'antd';
import type { TableColumnsType } from 'antd';
import type { Dayjs } from 'dayjs';
import { useState } from 'react';
import { StatusTag } from '../../app/feedback/StatusTag';
import { DataTable, EmptyState, ErrorState, PageHeader } from '../../components';
import { CashConfirmModal, type CashToCollect } from '../../features/counter/components/CashConfirmModal';
import { usePayments, type Payment, type PaymentListQuery } from '../../features/purchase/api';
import { formatDateTime, formatVND } from '../../lib/format';
import { space } from '../../theme/tokens';

type PaymentStatus = NonNullable<PaymentListQuery['status']>;
type Range = [Dayjs | null, Dayjs | null] | null;

const PAGE_SIZE = 20;
const STATUS_OPTIONS: { value: PaymentStatus; label: string }[] = [
  { value: 'PENDING', label: 'Chờ thu tiền' },
  { value: 'SUCCESS', label: 'Thành công' },
  { value: 'FAILED', label: 'Thất bại' },
];

/**
 * UC09 Giao dịch (`/admin/payments`): Admin xem mọi ngày, lọc theo ngày tạo, trạng thái.
 * UC08 Admin cũng thu được tiền mặt đang chờ (STAFF, ADMIN), dùng lại hộp thu tiền của quầy.
 */
export const AdminPaymentsPage = () => {
  const [range, setRange] = useState<Range>(null);
  const [status, setStatus] = useState<PaymentStatus>();
  const [page, setPage] = useState(1);
  const [collecting, setCollecting] = useState<CashToCollect | null>(null);

  const params: PaymentListQuery = {
    page,
    pageSize: PAGE_SIZE,
    ...(range?.[0] && range[1]
      ? { from: range[0].format('YYYY-MM-DD'), to: range[1].format('YYYY-MM-DD') }
      : {}),
    ...(status ? { status } : {}),
  };
  const { data, isPending, isFetching, isError, error, refetch } = usePayments(params);
  const filtered = !!range || !!status;

  const reset = () => {
    setRange(null);
    setStatus(undefined);
    setPage(1);
  };
  const filter =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      setPage(1);
    };

  const columns: TableColumnsType<Payment> = [
    { title: 'Tạo lúc', render: (_, p) => formatDateTime(p.createdAt) },
    { title: 'Hội viên', render: (_, p) => `${p.member.fullName} · ${p.member.memberCode}` },
    { title: 'Số tiền', render: (_, p) => <b>{formatVND(p.amount)}</b>, align: 'right' },
    { title: 'Trạng thái', render: (_, p) => <StatusTag kind="payment" value={p.status} /> },
    { title: 'Thanh toán lúc', render: (_, p) => (p.paidAt ? formatDateTime(p.paidAt) : '—') },
    { title: 'Người thu', render: (_, p) => p.confirmedBy?.fullName ?? '—' },
    {
      title: 'Thao tác',
      render: (_, p) =>
        p.status === 'PENDING' ? (
          <Button
            onClick={() =>
              setCollecting({ paymentId: p.id, amount: p.amount, memberName: p.member.fullName })
            }
          >
            Thu tiền
          </Button>
        ) : null,
    },
  ];

  return (
    <div>
      <PageHeader title="Giao dịch" description="Mọi khoản thu tiền mặt, mới nhất trước." />
      <Space wrap style={{ marginBottom: space.md }}>
        <DatePicker.RangePicker
          aria-label="Ngày tạo"
          format="DD/MM/YYYY"
          value={range}
          onChange={filter<Range>(setRange)}
          placeholder={['Từ ngày', 'Đến ngày']}
        />
        <Select<PaymentStatus>
          aria-label="Trạng thái"
          placeholder="Trạng thái"
          allowClear
          options={STATUS_OPTIONS}
          value={status}
          onChange={filter(setStatus)}
          style={{ width: 160 }}
        />
        <Button onClick={reset} disabled={!filtered}>
          Đặt lại
        </Button>
      </Space>
      {isError ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : (
        <Card>
          <DataTable<Payment>
            columns={columns}
            rows={data?.data}
            rowKey="id"
            loading={isPending || isFetching}
            meta={data?.meta}
            onPageChange={setPage}
            empty={
              <EmptyState
                description={filtered ? 'Không có giao dịch nào khớp bộ lọc' : 'Chưa có giao dịch nào'}
              />
            }
          />
        </Card>
      )}
      <CashConfirmModal target={collecting} onClose={() => setCollecting(null)} />
    </div>
  );
};
