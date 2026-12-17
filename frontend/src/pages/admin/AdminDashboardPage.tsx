import { DownOutlined } from '@ant-design/icons';
import { App, Button, DatePicker, Dropdown, Space } from 'antd';
import type { Dayjs } from 'dayjs';
import { useState } from 'react';
import { PageHeader } from '../../components';
import { useExportReport, type DateRange, type ExportQuery } from '../../features/reports/api';
import { ExpiringCard } from '../../features/reports/components/ExpiringCard';
import { OverviewStats } from '../../features/reports/components/OverviewStats';
import { RevenueCard } from '../../features/reports/components/RevenueCard';
import { getErrorCode, getErrorMessage } from '../../lib/errors';
import { space } from '../../theme/tokens';

type Range = [Dayjs | null, Dayjs | null] | null;

const EXPORTS: { key: ExportQuery['report']; label: string }[] = [
  { key: 'overview', label: 'Tổng quan' },
  { key: 'revenue', label: 'Doanh thu' },
  { key: 'expiring-subscriptions', label: 'Gói sắp hết hạn' },
];

/**
 * UC39–UC41 Tổng quan Admin (`/admin`): số liệu, doanh thu, gói sắp hết hạn, xuất Excel.
 * Không chọn khoảng ngày thì BE lấy tháng hiện tại. Không thêm thư viện biểu đồ (Q28b).
 */
export const AdminDashboardPage = () => {
  const { message } = App.useApp();
  const [range, setRange] = useState<Range>(null);
  const [days, setDays] = useState(7);
  const exporter = useExportReport();

  const dates: DateRange =
    range?.[0] && range[1] ? { from: range[0].format('YYYY-MM-DD'), to: range[1].format('YYYY-MM-DD') } : {};

  const exportReport = (report: ExportQuery['report']) =>
    exporter.mutate(
      { report, ...dates, ...(report === 'expiring-subscriptions' ? { days } : {}) },
      {
        onSuccess: () => void message.success('Đã tải file Excel'),
        onError: (err) => {
          if (getErrorCode(err) !== 'FORBIDDEN') void message.error(getErrorMessage(err));
        },
      },
    );

  return (
    <div>
      <PageHeader
        title="Tổng quan"
        description="Số liệu theo khoảng ngày. Không chọn ngày thì lấy tháng hiện tại."
        extra={
          <Dropdown
            trigger={['click']}
            disabled={exporter.isPending}
            menu={{ items: EXPORTS, onClick: ({ key }) => exportReport(key as ExportQuery['report']) }}
          >
            <Button type="primary" loading={exporter.isPending}>
              <Space size={space.xs}>
                Xuất Excel
                <DownOutlined />
              </Space>
            </Button>
          </Dropdown>
        }
      />
      <Space wrap style={{ marginBottom: space.md }}>
        <DatePicker.RangePicker
          aria-label="Khoảng ngày"
          format="DD/MM/YYYY"
          value={range}
          onChange={(v) => setRange(v)}
          allowClear
          placeholder={['Từ ngày', 'Đến ngày']}
        />
        <Button onClick={() => setRange(null)} disabled={!range}>
          Đặt lại
        </Button>
      </Space>
      <OverviewStats range={dates} />
      <RevenueCard range={dates} />
      <ExpiringCard days={days} onDaysChange={setDays} />
    </div>
  );
};
