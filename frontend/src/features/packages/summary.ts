import type { Package } from '../purchase/api';
import { formatDuration } from '../../lib/format';

/** Thời hạn, số buổi PT và quyền lớp học viết thành một dòng. */
export const packageSummary = (pkg: Package) =>
  [
    formatDuration(pkg.durationValue, pkg.durationUnit),
    pkg.totalSessions !== null ? `${pkg.totalSessions} buổi PT, ${pkg.sessionMinutes} phút/buổi` : null,
    pkg.includesClass ? 'Có lớp học' : null,
  ]
    .filter(Boolean)
    .join(' · ');
