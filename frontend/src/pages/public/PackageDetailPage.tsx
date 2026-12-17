import { ArrowLeftOutlined, CheckOutlined } from '@ant-design/icons';
import { Alert, Button, Card, Descriptions, Skeleton, Space, Tag, Typography } from 'antd';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PageError } from '../../app/feedback/PageError';
import { useAuth } from '../../features/auth';
import { usePackage } from '../../features/purchase/api';
import { formatDuration, formatVND } from '../../lib/format';
import { space } from '../../theme/tokens';

/** UC07 Chi tiết gói (`/packages/:id`, công khai). Gói đã ngừng bán vẫn xem được nhưng không mua được. */
export const PackageDetailPage = () => {
  const { id = '' } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: pkg, isPending, isError, error, refetch } = usePackage(id);
  const canBuy = !user || user.role === 'MEMBER';

  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      <Link to="/packages">
        <ArrowLeftOutlined aria-hidden /> Tất cả gói
      </Link>
      {isPending ? (
        <Card style={{ marginTop: space.md }}>
          <Skeleton active paragraph={{ rows: 6 }} />
        </Card>
      ) : isError ? (
        <PageError error={error} onRetry={() => void refetch()} />
      ) : (
        <>
          <Space align="center" style={{ marginTop: space.md }}>
            <Typography.Title level={2} style={{ margin: 0 }}>
              {pkg.name}
            </Typography.Title>
            <Tag>{pkg.type === 'PT' ? 'PT' : 'Gym'}</Tag>
          </Space>
          {pkg.status === 'INACTIVE' && (
            <Alert
              type="warning"
              showIcon
              style={{ marginTop: space.md }}
              message="Gói này đã ngừng bán. Xem các gói đang bán để chọn gói khác."
            />
          )}
          <Card style={{ marginTop: space.md }}>
            <Typography.Title level={3} style={{ marginTop: 0 }}>
              {formatVND(pkg.price)}
            </Typography.Title>
            {pkg.description && <Typography.Paragraph>{pkg.description}</Typography.Paragraph>}
            <Descriptions column={1} size="small">
              <Descriptions.Item label="Thời hạn">
                {formatDuration(pkg.durationValue, pkg.durationUnit)}
              </Descriptions.Item>
              {pkg.totalSessions !== null && (
                <Descriptions.Item label="Buổi PT">
                  {pkg.totalSessions} buổi, {pkg.sessionMinutes} phút/buổi
                </Descriptions.Item>
              )}
              <Descriptions.Item label="Lớp học">{pkg.includesClass ? 'Có' : 'Không'}</Descriptions.Item>
            </Descriptions>
            {pkg.benefits.length > 0 && (
              <Space direction="vertical" size={space.xs} style={{ marginTop: space.md }}>
                {pkg.benefits.map((b) => (
                  <Typography.Text key={b}>
                    <CheckOutlined aria-hidden style={{ marginRight: space.sm }} />
                    {b}
                  </Typography.Text>
                ))}
              </Space>
            )}
            {canBuy && pkg.status === 'ACTIVE' && (
              <Button
                type="primary"
                block
                style={{ marginTop: space.lg }}
                onClick={() => navigate(`/member/purchase/${pkg.id}`)}
              >
                Mua gói
              </Button>
            )}
          </Card>
        </>
      )}
    </div>
  );
};
