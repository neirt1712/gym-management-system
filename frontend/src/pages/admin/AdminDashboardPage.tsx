import { Button, DatePicker, Space } from 'antd';
import type { Dayjs } from 'dayjs';
import { useState } from 'react';
import { PageHeader } from '../../components';
import type { DateRange } from '../../features/reports/api';
import { OverviewStats } from '../../features/reports/components/OverviewStats';
import { RevenueCard } from '../../features/reports/components/RevenueCard';
import { space } from '../../theme/tokens';

type Range = [Dayjs | null, Dayjs | null] | null;

/**
 * UC20 Tổng quan Admin (`/admin`): số liệu hội viên, check-in, buổi PT và doanh thu theo khoảng ngày.
 * Không chọn khoảng ngày thì BE lấy tháng hiện tại. Không dùng thư viện biểu đồ (Q28b).
 */
export const AdminDashboardPage = () => {
  const [range, setRange] = useState<Range>(null);
  const dates: DateRange =
    range?.[0] && range[1] ? { from: range[0].format('YYYY-MM-DD'), to: range[1].format('YYYY-MM-DD') } : {};

  return (
    <div>
      <PageHeader
        title="Tổng quan"
        description="Số liệu theo khoảng ngày. Không chọn ngày thì lấy tháng hiện tại."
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
    </div>
  );
};
