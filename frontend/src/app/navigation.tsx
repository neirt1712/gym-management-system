import {
  AppstoreOutlined,
  CalendarOutlined,
  DashboardOutlined,
  FileTextOutlined,
  HomeOutlined,
  IdcardOutlined,
  LoginOutlined,
  TeamOutlined,
  UserOutlined,
  WalletOutlined,
} from '@ant-design/icons';
import type { ReactNode } from 'react';
import type { Role } from './roles';

/**
 * Mục menu theo vai trò, bản rút gọn 20 UC (docs/handoff/rut-gon-20uc.md).
 * uc và owner dùng cho trang tạm; người làm màn thay trang tạm bằng màn thật.
 */
export type NavItem = { path: string; label: string; icon: ReactNode; uc: string; owner: 'Sơn' | 'Bằng' };

export const NAV_BY_ROLE: Record<Role, NavItem[]> = {
  MEMBER: [
    { path: '/member', label: 'Tổng quan', icon: <HomeOutlined />, uc: 'UC07, UC11', owner: 'Sơn' },
    {
      path: '/member/appointments',
      label: 'Lịch tập',
      icon: <CalendarOutlined />,
      uc: 'UC15–UC17',
      owner: 'Sơn',
    },
    {
      path: '/member/orders',
      label: 'Đơn và thanh toán',
      icon: <FileTextOutlined />,
      uc: 'UC09',
      owner: 'Sơn',
    },
  ],
  TRAINER: [
    {
      path: '/trainer/schedule',
      label: 'Lịch tập',
      icon: <CalendarOutlined />,
      uc: 'UC16–UC18',
      owner: 'Sơn',
    },
  ],
  STAFF: [
    { path: '/staff/check-in', label: 'Check-in', icon: <LoginOutlined />, uc: 'UC10, UC11', owner: 'Bằng' },
    {
      path: '/staff/members',
      label: 'Hội viên',
      icon: <TeamOutlined />,
      uc: 'UC06, UC12, UC13',
      owner: 'Bằng',
    },
    {
      path: '/staff/payments',
      label: 'Thanh toán',
      icon: <WalletOutlined />,
      uc: 'UC08, UC09',
      owner: 'Bằng',
    },
  ],
  ADMIN: [
    { path: '/admin', label: 'Tổng quan', icon: <DashboardOutlined />, uc: 'UC20', owner: 'Bằng' },
    { path: '/admin/packages', label: 'Gói tập', icon: <AppstoreOutlined />, uc: 'UC05', owner: 'Bằng' },
    { path: '/admin/members', label: 'Hội viên', icon: <TeamOutlined />, uc: 'UC12, UC13', owner: 'Bằng' },
    { path: '/admin/users', label: 'Tài khoản', icon: <UserOutlined />, uc: 'UC19', owner: 'Bằng' },
    {
      path: '/admin/trainers',
      label: 'Huấn luyện viên',
      icon: <IdcardOutlined />,
      uc: 'UC14, UC19',
      owner: 'Bằng',
    },
    {
      path: '/admin/payments',
      label: 'Giao dịch',
      icon: <WalletOutlined />,
      uc: 'UC08, UC09',
      owner: 'Bằng',
    },
  ],
};

/** Mục menu khớp đường dẫn hiện tại (khớp tiền tố dài nhất). */
export const activeNavPath = (items: NavItem[], pathname: string): string | undefined =>
  items
    .filter((i) => pathname === i.path || pathname.startsWith(`${i.path}/`))
    .sort((a, b) => b.path.length - a.path.length)[0]?.path;
