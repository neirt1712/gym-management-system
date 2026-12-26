import { Button, Card, Col, Empty, Input, Row, Segmented, Select, Skeleton, Space, Typography } from 'antd';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageError } from '../../app/feedback/PageError';
import { useAuth } from '../../features/auth';
import { usePackages, type PackageListQuery } from '../../features/packages/api';
import { PackageCard } from '../../features/packages/components/PackageCard';
import { space } from '../../theme/tokens';

type TypeFilter = 'ALL' | NonNullable<PackageListQuery['type']>;

const TYPE_OPTIONS: { label: string; value: TypeFilter }[] = [
  { label: 'Tất cả', value: 'ALL' },
  { label: 'Gym', value: 'GYM' },
  { label: 'PT', value: 'PT' },
];

/** Mức giá gửi lên dạng `minPrice`/`maxPrice` (VND). */
const PRICE_OPTIONS = [
  { label: 'Dưới 1 triệu', value: 'lt1', range: { maxPrice: 999_999 } },
  { label: '1–3 triệu', value: '1to3', range: { minPrice: 1_000_000, maxPrice: 3_000_000 } },
  { label: 'Trên 3 triệu', value: 'gt3', range: { minPrice: 3_000_001 } },
];

/** Thời hạn gửi lên dạng `durationUnit` + `durationValue`. */
const DURATION_OPTIONS = [1, 3, 6, 12].map((m) => ({ label: `${m} tháng`, value: m }));

/** Đủ chỗ cho mọi gói đang bán, không cần phân trang. */
const PAGE_SIZE = 100;

/**
 * UC04 Danh mục gói (`/packages`, công khai): tìm theo tên, lọc loại, giá, thời hạn;
 * tên gói dẫn sang chi tiết `/packages/:id`; nút "Mua gói" dẫn sang UC06.
 */
export const PackagesPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [type, setType] = useState<TypeFilter>('ALL');
  const [price, setPrice] = useState<string>();
  const [months, setMonths] = useState<number>();

  const params: PackageListQuery = {
    pageSize: PAGE_SIZE,
    ...(q ? { q } : {}),
    ...(type !== 'ALL' ? { type } : {}),
    ...(PRICE_OPTIONS.find((o) => o.value === price)?.range ?? {}),
    ...(months ? { durationUnit: 'MONTH' as const, durationValue: months } : {}),
  };
  const { data, isPending, isError, error, refetch } = usePackages(params);

  // Chưa đăng nhập vẫn thấy nút: bấm thì RequireAuth đưa tới đăng nhập rồi quay lại trang mua
  const canBuy = !user || user.role === 'MEMBER';
  const resetFilters = () => {
    setQ('');
    setType('ALL');
    setPrice(undefined);
    setMonths(undefined);
  };

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>
      <Typography.Title level={2} style={{ marginTop: 0 }}>
        Gói tập
      </Typography.Title>
      <Typography.Paragraph type="secondary">
        Chọn gói phù hợp rồi mua trực tuyến hoặc tại quầy.
      </Typography.Paragraph>

      <Space
        wrap
        size={space.md}
        style={{ marginBottom: space.lg, width: '100%', justifyContent: 'space-between' }}
      >
        <Space wrap size={space.md}>
          <Input.Search
            aria-label="Tìm gói theo tên"
            placeholder="Tìm theo tên gói"
            allowClear
            defaultValue={q}
            key={q === '' ? 'empty' : 'filled'}
            onSearch={(value) => setQ(value.trim())}
            style={{ width: 280 }}
          />
          <Segmented aria-label="Loại gói" options={TYPE_OPTIONS} value={type} onChange={setType} />
          <Select
            aria-label="Mức giá"
            placeholder="Mức giá"
            allowClear
            options={PRICE_OPTIONS}
            value={price}
            onChange={setPrice}
            style={{ width: 160 }}
          />
          <Select
            aria-label="Thời hạn"
            placeholder="Thời hạn"
            allowClear
            options={DURATION_OPTIONS}
            value={months}
            onChange={setMonths}
            style={{ width: 140 }}
          />
        </Space>
        <Button onClick={resetFilters}>Đặt lại</Button>
      </Space>

      {isPending ? (
        <Row gutter={[space.lg, space.lg]} aria-busy="true">
          {[0, 1, 2].map((i) => (
            <Col key={i} xs={24} md={12} xl={8}>
              <Card>
                <Skeleton active paragraph={{ rows: 5 }} />
              </Card>
            </Col>
          ))}
        </Row>
      ) : isError ? (
        <PageError error={error} onRetry={() => void refetch()} />
      ) : data.data.length === 0 ? (
        <Card>
          <Empty description="Không có gói nào khớp bộ lọc">
            <Button onClick={resetFilters}>Xem tất cả gói</Button>
          </Empty>
        </Card>
      ) : (
        <Row gutter={[space.lg, space.lg]}>
          {data.data.map((pkg) => (
            <Col key={pkg.id} xs={24} md={12} xl={8}>
              <PackageCard pkg={pkg} canBuy={canBuy} onBuy={() => navigate(`/member/purchase/${pkg.id}`)} />
            </Col>
          ))}
        </Row>
      )}
    </div>
  );
};
