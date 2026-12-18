import type { TableColumnsType } from 'antd';
import { formatDateTime } from '../../lib/format';
import type { CheckIn } from './api';

const METHOD: Record<CheckIn['method'], string> = { QR: 'Mã QR', PHONE: 'Số điện thoại' };
const CHECKOUT: Record<NonNullable<CheckIn['checkoutType']>, string> = {
  SELF: 'Tự check-out',
  STAFF: 'Quầy check-out',
  AUTO: 'Tự đóng cuối ngày',
};

/** Cột bảng lịch sử ra vào (UC18), dùng chung cho quầy và hội viên. */
export const checkInColumns: TableColumnsType<CheckIn> = [
  { title: 'Vào lúc', render: (_, c) => formatDateTime(c.checkedInAt) },
  {
    title: 'Ra lúc',
    render: (_, c) => (c.checkedOutAt ? formatDateTime(c.checkedOutAt) : 'Đang trong phòng'),
  },
  { title: 'Cách vào', render: (_, c) => METHOD[c.method] },
  { title: 'Cách ra', render: (_, c) => (c.checkoutType ? CHECKOUT[c.checkoutType] : '—') },
];
