import { CheckOutlined } from '@ant-design/icons';
import { Button, Card, Space, Tag, Typography } from 'antd';
import { Link } from 'react-router-dom';
import type { Package } from '../../purchase/api';
import { formatVND } from '../../../lib/format';
import { packageSummary } from '../summary';
import { space } from '../../../theme/tokens';

type Props = {
  pkg: Package;
  canBuy: boolean;
  onBuy: () => void;
};

/** Thẻ một gói trong danh mục UC04: giá, thời hạn, quyền lợi, mua. */
export const PackageCard = ({ pkg, canBuy, onBuy }: Props) => (
  <Card
    title={<Link to={`/packages/${pkg.id}`}>{pkg.name}</Link>}
    extra={<Tag>{pkg.type === 'PT' ? 'PT' : 'Gym'}</Tag>}
    style={{ height: '100%' }}
    styles={{ body: { display: 'flex', flexDirection: 'column', gap: space.md, height: '100%' } }}
  >
    <div>
      <Typography.Title level={3} style={{ margin: 0 }}>
        {formatVND(pkg.price)}
      </Typography.Title>
      <Typography.Text type="secondary">{packageSummary(pkg)}</Typography.Text>
    </div>
    {pkg.description && <Typography.Paragraph style={{ margin: 0 }}>{pkg.description}</Typography.Paragraph>}
    {pkg.benefits.length > 0 && (
      <Space direction="vertical" size={space.xs}>
        {pkg.benefits.map((b) => (
          <Typography.Text key={b}>
            <CheckOutlined aria-hidden style={{ marginRight: space.sm }} />
            {b}
          </Typography.Text>
        ))}
      </Space>
    )}
    {canBuy && (
      <Button block onClick={onBuy} style={{ marginTop: 'auto' }}>
        Mua gói
      </Button>
    )}
  </Card>
);
