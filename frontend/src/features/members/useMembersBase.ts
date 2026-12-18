import { useAuth } from '../auth';

/** Q14: Admin dùng chung màn hội viên của quầy dưới `/admin/members`; quầy dùng `/staff/members`. */
export const useMembersBase = () => (useAuth().user?.role === 'ADMIN' ? '/admin/members' : '/staff/members');
