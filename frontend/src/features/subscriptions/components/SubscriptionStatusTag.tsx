import { Tag } from 'antd';
import { StatusTag } from '../../../app/feedback/StatusTag';
import type { components } from '../../../api/schema';
import { formatDate } from '../../../lib/format';
import { notStartedYet } from '../period';

type Props = { sub: { status: components['schemas']['SubscriptionStatus']; startsOn: string } };

/** Trạng thái gói; gói `ACTIVE` chưa tới ngày bắt đầu (gia hạn trước, Q24i) hiện "Chưa bắt đầu". */
export const SubscriptionStatusTag = ({ sub }: Props) =>
  notStartedYet(sub) ? (
    <Tag>Chưa bắt đầu, từ {formatDate(sub.startsOn)}</Tag>
  ) : (
    <StatusTag kind="subscription" value={sub.status} />
  );
