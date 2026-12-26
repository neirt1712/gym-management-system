import { MenuOutlined } from '@ant-design/icons';
import { Button, Grid, Layout, Menu, Space, Typography, theme } from 'antd';
import { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../features/auth';
import { space } from '../../theme/tokens';
import { activeNavPath, NAV_BY_ROLE } from '../navigation';
import { ROLE_HOME } from '../roles';
import { NotificationBell } from './NotificationBell';
import { UserMenu } from './UserMenu';

/** Chừa cuối trang trên điện thoại cho thanh nút chính dính đáy của PageHeader (cao 64px). */
const MOBILE_BOTTOM_GAP = space.xl * 2;

/**
 * Khung chung sau đăng nhập: menu trái theo vai trò, thanh trên có menu tài khoản.
 * Điện thoại (< 768px): menu ẩn, mở bằng nút ở góc trái thanh trên và nổi đè lên nội dung.
 */
export const AppLayout = () => {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const { token } = theme.useToken();
  const screens = Grid.useBreakpoint();
  // Chỉ coi là điện thoại khi đo được kích thước; jsdom không đo được thì giữ bố cục thường.
  const mobile = screens.md === false;
  const [menuOpen, setMenuOpen] = useState(false);
  const items = user ? NAV_BY_ROLE[user.role] : [];
  const selected = activeNavPath(items, pathname);
  const closeOnMobile = () => mobile && setMenuOpen(false);

  return (
    <Layout style={{ minHeight: '100vh' }}>
      {mobile && menuOpen && (
        <div
          aria-hidden
          onClick={() => setMenuOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 20, background: token.colorBgMask }}
        />
      )}
      <Layout.Sider
        width={232}
        theme="light"
        collapsedWidth={0}
        collapsed={mobile && !menuOpen}
        trigger={null}
        style={mobile ? { position: 'fixed', insetBlock: 0, insetInlineStart: 0, zIndex: 21 } : undefined}
      >
        <Link
          to={user ? ROLE_HOME[user.role] : '/'}
          onClick={closeOnMobile}
          style={{ display: 'block', padding: space.md }}
        >
          <Typography.Title level={4} style={{ margin: 0, color: token.colorPrimary }}>
            Phòng gym
          </Typography.Title>
        </Link>
        <Menu
          mode="inline"
          selectedKeys={selected ? [selected] : []}
          onClick={closeOnMobile}
          items={items.map((i) => ({ key: i.path, icon: i.icon, label: <Link to={i.path}>{i.label}</Link> }))}
          style={{ borderInlineEnd: 'none' }}
        />
      </Layout.Sider>
      <Layout>
        <Layout.Header
          style={{
            display: 'flex',
            justifyContent: mobile ? 'space-between' : 'flex-end',
            alignItems: 'center',
            paddingInline: mobile ? space.md : space.lg,
            borderBottom: `1px solid ${token.colorBorderSecondary}`,
          }}
        >
          {mobile && (
            <Button
              type="text"
              icon={<MenuOutlined />}
              aria-label="Mở menu"
              onClick={() => setMenuOpen(true)}
            />
          )}
          <Space size={space.sm}>
            <NotificationBell />
            <UserMenu />
          </Space>
        </Layout.Header>
        <Layout.Content
          style={{
            padding: mobile ? space.md : space.lg,
            paddingBottom: mobile ? space.md + MOBILE_BOTTOM_GAP : space.lg,
          }}
        >
          <Outlet />
        </Layout.Content>
      </Layout>
    </Layout>
  );
};
