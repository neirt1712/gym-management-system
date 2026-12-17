import dayjs from 'dayjs';
import { TZ } from '../../lib/format';

/**
 * Q24i: gói gia hạn có `startsOn` ở tương lai vẫn `ACTIVE` ngay khi trả tiền; FE so `startsOn` với hôm nay (giờ VN)
 * để hiện "Chưa bắt đầu". Chỉ dùng để hiển thị, không tính ngày nghiệp vụ.
 */
export const notStartedYet = (sub: { status: string; startsOn: string }) =>
  sub.status === 'ACTIVE' && sub.startsOn > dayjs().tz(TZ).format('YYYY-MM-DD');
