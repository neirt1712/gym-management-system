import { lazy, type ComponentType } from 'react';
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router-dom';
import { LoginPage } from '../pages/public/LoginPage';
import { PackagesPage } from '../pages/public/PackagesPage';
import { RequireAuth } from './guards/RequireAuth';
import { RequireRole } from './guards/RequireRole';
import { AppLayout } from './layouts/AppLayout';
import { PublicLayout } from './layouts/PublicLayout';
import { SuspenseOutlet } from './layouts/SuspenseOutlet';
import { NAV_BY_ROLE } from './navigation';
import { ForbiddenPage } from './pages/ForbiddenPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PlaceholderPage } from './pages/PlaceholderPage';
import type { Role } from './roles';

/** Tách code theo màn (lazy route): lần đầu chỉ tải trang đăng nhập và danh mục gói. Màn export tên, không export default. */
const page = <K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K) =>
  lazy(() => load().then((m) => ({ default: m[name] })));

const AdminClassesPage = page(() => import('../pages/admin/AdminClassesPage'), 'AdminClassesPage');
const AdminDashboardPage = page(() => import('../pages/admin/AdminDashboardPage'), 'AdminDashboardPage');
const AdminNotificationsPage = page(
  () => import('../pages/admin/AdminNotificationsPage'),
  'AdminNotificationsPage',
);
const AdminPackagesPage = page(() => import('../pages/admin/AdminPackagesPage'), 'AdminPackagesPage');
const AdminPaymentsPage = page(() => import('../pages/admin/AdminPaymentsPage'), 'AdminPaymentsPage');
const AdminTrainersPage = page(() => import('../pages/admin/AdminTrainersPage'), 'AdminTrainersPage');
const AdminUsersPage = page(() => import('../pages/admin/AdminUsersPage'), 'AdminUsersPage');
const AppointmentDetailPage = page(
  () => import('../pages/shared/AppointmentDetailPage'),
  'AppointmentDetailPage',
);
const AppointmentsPage = page(() => import('../pages/member/AppointmentsPage'), 'AppointmentsPage');
const CheckInPage = page(() => import('../pages/staff/CheckInPage'), 'CheckInPage');
const ForgotPasswordPage = page(() => import('../pages/public/ForgotPasswordPage'), 'ForgotPasswordPage');
const MemberClassesPage = page(() => import('../pages/member/MemberClassesPage'), 'MemberClassesPage');
const MemberHomePage = page(() => import('../pages/member/MemberHomePage'), 'MemberHomePage');
const MemberTrainingPage = page(() => import('../pages/member/MemberTrainingPage'), 'MemberTrainingPage');
const NotificationsPage = page(() => import('../pages/NotificationsPage'), 'NotificationsPage');
const OrderDetailPage = page(() => import('../pages/member/OrderDetailPage'), 'OrderDetailPage');
const OrdersPage = page(() => import('../pages/member/OrdersPage'), 'OrdersPage');
const ProfilePage = page(() => import('../pages/member/ProfilePage'), 'ProfilePage');
const PurchasePage = page(() => import('../pages/member/PurchasePage'), 'PurchasePage');
const PackageDetailPage = page(() => import('../pages/public/PackageDetailPage'), 'PackageDetailPage');
const RegisterPage = page(() => import('../pages/public/RegisterPage'), 'RegisterPage');
const ResetPasswordPage = page(() => import('../pages/public/ResetPasswordPage'), 'ResetPasswordPage');
const StaffMemberDetailPage = page(
  () => import('../pages/staff/StaffMemberDetailPage'),
  'StaffMemberDetailPage',
);
const StaffMembersPage = page(() => import('../pages/staff/StaffMembersPage'), 'StaffMembersPage');
const StaffClassesPage = page(() => import('../pages/staff/StaffClassesPage'), 'StaffClassesPage');
const StaffPaymentsPage = page(() => import('../pages/staff/StaffPaymentsPage'), 'StaffPaymentsPage');
const SubscriptionDetailPage = page(
  () => import('../pages/member/SubscriptionDetailPage'),
  'SubscriptionDetailPage',
);
const TrainerClassesPage = page(() => import('../pages/trainer/TrainerClassesPage'), 'TrainerClassesPage');
const TrainerAvailabilityPage = page(
  () => import('../pages/trainer/TrainerAvailabilityPage'),
  'TrainerAvailabilityPage',
);
const TrainerMemberDetailPage = page(
  () => import('../pages/trainer/TrainerMemberDetailPage'),
  'TrainerMemberDetailPage',
);
const TrainerMembersPage = page(() => import('../pages/trainer/TrainerMembersPage'), 'TrainerMembersPage');
const TrainerProfilePage = page(() => import('../pages/public/TrainerProfilePage'), 'TrainerProfilePage');
const TrainersPage = page(() => import('../pages/public/TrainersPage'), 'TrainersPage');

/**
 * Bản đồ route: docs/design/fe-architecture.md.
 * Làm xong màn nào thì thay PlaceholderPage của route đó bằng màn thật (route chi tiết :id thêm khi làm màn).
 */
const placeholder = (path: string, title: string, uc: string, owner: string): RouteObject => ({
  path,
  element: <PlaceholderPage title={title} uc={uc} owner={owner} />,
});

/** Màn đã làm xong, thay trang tạm cùng đường dẫn; route chi tiết (:id) không có trong menu. */
const READY: Record<string, RouteObject['element']> = {
  '/member': <MemberHomePage />,
  '/member/orders': <OrdersPage />,
  '/member/classes': <MemberClassesPage />,
  '/admin': <AdminDashboardPage />,
  '/admin/packages': <AdminPackagesPage />,
  '/admin/payments': <AdminPaymentsPage />,
  '/admin/notifications': <AdminNotificationsPage />,
  '/admin/users': <AdminUsersPage />,
  '/admin/trainers': <AdminTrainersPage />,
  '/admin/classes': <AdminClassesPage />,
  '/member/appointments': <AppointmentsPage />,
  '/trainer/schedule': <AppointmentsPage />,
  '/trainer/availability': <TrainerAvailabilityPage />,
  '/trainer/members': <TrainerMembersPage />,
  '/member/training': <MemberTrainingPage />,
  '/staff/check-in': <CheckInPage />,
  '/staff/members': <StaffMembersPage />,
  '/admin/members': <StaffMembersPage />,
  '/staff/payments': <StaffPaymentsPage />,
  '/staff/classes': <StaffClassesPage />,
  '/trainer/classes': <TrainerClassesPage />,
};

const EXTRA_ROUTES: Partial<Record<Role, RouteObject[]>> = {
  MEMBER: [
    { path: '/member/purchase/:packageId', element: <PurchasePage /> },
    { path: '/member/orders/:id', element: <OrderDetailPage /> },
    { path: '/member/subscriptions/:id', element: <SubscriptionDetailPage /> },
    { path: '/member/appointments/:id', element: <AppointmentDetailPage /> },
  ],
  TRAINER: [
    { path: '/trainer/appointments/:id', element: <AppointmentDetailPage /> },
    { path: '/trainer/members/:id', element: <TrainerMemberDetailPage /> },
  ],
  STAFF: [{ path: '/staff/members/:id', element: <StaffMemberDetailPage /> }],
  ADMIN: [{ path: '/admin/members/:id', element: <StaffMemberDetailPage /> }],
};

const roleRoutes = (role: Role): RouteObject => ({
  element: <RequireRole roles={[role]} />,
  children: [
    ...NAV_BY_ROLE[role].map((i) =>
      READY[i.path] ? { path: i.path, element: READY[i.path] } : placeholder(i.path, i.label, i.uc, i.owner),
    ),
    ...(EXTRA_ROUTES[role] ?? []),
  ],
});

export const routes: RouteObject[] = [
  {
    element: <PublicLayout />,
    children: [
      {
        element: <SuspenseOutlet />,
        children: [
          // Q28b: chưa có trang chủ riêng, khách vào thẳng danh mục gói.
          { path: '/', element: <Navigate to="/packages" replace /> },
          { path: '/packages', element: <PackagesPage /> },
          { path: '/packages/:id', element: <PackageDetailPage /> },
          { path: '/trainers', element: <TrainersPage /> },
          { path: '/trainers/:id', element: <TrainerProfilePage /> },
          { path: '/login', element: <LoginPage /> },
          { path: '/register', element: <RegisterPage /> },
          { path: '/forgot-password', element: <ForgotPasswordPage /> },
          { path: '/reset-password', element: <ResetPasswordPage /> },
          // Q28a: không có API kích hoạt công khai. Có email thì kích hoạt qua link quên mật khẩu, không thì tại quầy (Q15).
          { path: '/activate', element: <Navigate to="/forgot-password" replace /> },
        ],
      },
    ],
  },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppLayout />,
        children: [
          {
            element: <SuspenseOutlet />,
            children: [
              { path: '/me/profile', element: <ProfilePage /> },
              { path: '/notifications', element: <NotificationsPage /> },
              roleRoutes('MEMBER'),
              roleRoutes('TRAINER'),
              roleRoutes('STAFF'),
              roleRoutes('ADMIN'),
            ],
          },
        ],
      },
    ],
  },
  { path: '/403', element: <ForbiddenPage /> },
  { path: '*', element: <NotFoundPage /> },
];

export const createAppRouter = () => createBrowserRouter(routes);
