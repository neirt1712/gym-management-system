import type { Package } from '../purchase/api';
import { formatDuration } from '../../lib/format';

/** Thời hạn và số buổi PT viết thành một dòng. */
export const packageSummary = (pkg: Package) =>
  [
    formatDuration(pkg.durationValue, pkg.durationUnit),
    pkg.totalSessions !== null ? `${pkg.totalSessions} buổi PT, ${pkg.sessionMinutes} phút/buổi` : null,
  ]
    .filter(Boolean)
    .join(' · ');
