import { Button, Card, Descriptions, Tag } from 'antd';
import type { MemberDetail } from '../../members/api';
import { formatDate, formatDateTime } from '../../../lib/format';
import { space } from '../../../theme/tokens';

type Props = { member: MemberDetail; onEdit: () => void; onReset: () => void };

/** Thẻ hồ sơ hội viên tại quầy: thông tin, đang trong phòng; nút sửa (UC20) và đặt lại mật khẩu/kích hoạt (Q15). */
export const MemberProfileCard = ({ member: m, onEdit, onReset }: Props) => (
  <Card title="Hồ sơ" extra={<Button onClick={onEdit}>Sửa hồ sơ</Button>}>
    <Descriptions column={1} size="small">
      <Descriptions.Item label="Họ tên">{m.fullName}</Descriptions.Item>
      <Descriptions.Item label="Số điện thoại">{m.phone}</Descriptions.Item>
      <Descriptions.Item label="Email">{m.email ?? '—'}</Descriptions.Item>
      <Descriptions.Item label="Ngày sinh">{m.dob ? formatDate(m.dob) : '—'}</Descriptions.Item>
      <Descriptions.Item label="Tham gia">{formatDate(m.createdAt)}</Descriptions.Item>
      <Descriptions.Item label="Trong phòng">
        {m.currentCheckIn ? (
          <Tag color="success">Từ {formatDateTime(m.currentCheckIn.checkedInAt)}</Tag>
        ) : (
          'Không'
        )}
      </Descriptions.Item>
    </Descriptions>
    <Button block style={{ marginTop: space.md }} onClick={onReset}>
      {m.accountActivated ? 'Đặt lại mật khẩu' : 'Kích hoạt tài khoản'}
    </Button>
  </Card>
);
