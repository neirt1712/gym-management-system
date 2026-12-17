import { Alert, App, Button, Card, Checkbox, Form, Input } from 'antd';
import { useState } from 'react';
import { ApiErrorAlert } from '../../app/feedback/ApiErrorAlert';
import { ROLE_LABEL, type Role } from '../../app/roles';
import { PageHeader } from '../../components';
import { useBroadcastNotification, type BroadcastRequest } from '../../features/notifications/api';
import { space } from '../../theme/tokens';

const ROLES: Role[] = ['MEMBER', 'TRAINER', 'STAFF', 'ADMIN'];
const ROLE_OPTIONS = ROLES.map((r) => ({ value: r, label: ROLE_LABEL[r] }));

/**
 * UC43 Gửi thông báo (`/admin/notifications`): chỉ trong ứng dụng (quyết định 2), chọn người nhận theo vai trò
 * (Q20g). Gửi rồi không thu hồi được nên phải xác nhận trước.
 */
export const AdminNotificationsPage = () => {
  const { modal, message } = App.useApp();
  const [form] = Form.useForm<BroadcastRequest>();
  const broadcast = useBroadcastNotification();
  const [sentTo, setSentTo] = useState<number | null>(null);

  const send = (v: BroadcastRequest) => {
    const body = { title: v.title.trim(), body: v.body.trim(), roles: v.roles };
    modal.confirm({
      title: 'Gửi thông báo này?',
      content: `Người nhận: mọi tài khoản đang hoạt động thuộc vai trò ${v.roles.map((r) => ROLE_LABEL[r]).join(', ')}. Gửi rồi không thu hồi được.`,
      okText: 'Gửi thông báo',
      cancelText: 'Xem lại',
      onOk: () =>
        broadcast
          .mutateAsync(body)
          .then((res) => {
            setSentTo(res.recipientCount);
            form.resetFields();
            void message.success('Đã gửi thông báo');
          })
          .catch(() => undefined),
    });
  };

  return (
    <div>
      <PageHeader
        title="Gửi thông báo"
        description="Thông báo hiện trong chuông của người nhận. Không gửi SMS hay email."
      />
      <Card style={{ maxWidth: 720 }}>
        {sentTo !== null && (
          <Alert
            type="success"
            showIcon
            closable
            onClose={() => setSentTo(null)}
            style={{ marginBottom: space.md }}
            message={`Đã gửi tới ${sentTo} người nhận.`}
          />
        )}
        {broadcast.error && <ApiErrorAlert error={broadcast.error} />}
        <Form<BroadcastRequest>
          form={form}
          layout="vertical"
          requiredMark={false}
          initialValues={{ roles: ['MEMBER'] }}
          onFinish={send}
        >
          <Form.Item
            name="roles"
            label="Gửi tới"
            rules={[{ required: true, message: 'Chọn ít nhất một vai trò' }]}
          >
            <Checkbox.Group options={ROLE_OPTIONS} />
          </Form.Item>
          <Form.Item
            name="title"
            label="Tiêu đề"
            rules={[{ required: true, whitespace: true, message: 'Nhập tiêu đề' }]}
          >
            <Input maxLength={100} showCount />
          </Form.Item>
          <Form.Item
            name="body"
            label="Nội dung"
            rules={[{ required: true, whitespace: true, message: 'Nhập nội dung' }]}
          >
            <Input.TextArea maxLength={1000} showCount autoSize={{ minRows: 4, maxRows: 10 }} />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={broadcast.isPending}>
            Gửi thông báo
          </Button>
        </Form>
      </Card>
    </div>
  );
};
