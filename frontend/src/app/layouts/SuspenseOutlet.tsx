import { Skeleton } from 'antd';
import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';

/** Khung chờ khi tải code của màn (lazy route): Skeleton, không dùng spinner toàn trang (frontend-ui.md). */
export const SuspenseOutlet = () => (
  <Suspense fallback={<Skeleton active paragraph={{ rows: 6 }} aria-busy="true" />}>
    <Outlet />
  </Suspense>
);
