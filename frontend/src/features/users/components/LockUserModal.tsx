import { App, Form, Input, Modal } from 'antd';
import { ApiErrorAlert } from '../../../app/feedback/ApiErrorAlert';
import { useUpdateUserStatus, type User } from '../api';

/** UC19 Khóa hoặc mở khóa tài khoản; lý do không bắt buộc. Khóa thì người đó bị đăng xuất mọi thiết bị. */
export const LockUserModal = ({ user, onClose }: { user: User | null; onClose: () => void }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm<{ reason?: string }>();
  const status = useUpdateUserStatus();
  const locking = user?.status === 'ACTIVE';

  const close = () => {
    form.resetFields();
    status.reset();
    onClose();
  };

  const submit = ({ reason }: { reason?: string }) => {
    if (!user) return;
    status.mutate(
      { id: user.id, body: { status: locking ? 'LOCKED' : 'ACTIVE', reason: reason?.trim() || null } },
      {
        onSuccess: () => {
          void message.success(locking ? 'Đã khóa tài khoản' : 'Đã mở khóa');
          close();
        },
      },
    );
  };

  return (
    <Modal
      open={!!user}
      title={locking ? `Khóa tài khoản ${user?.fullName}?` : `Mở khóa tài khoản ${user?.fullName}?`}
      okText={locking ? 'Khóa tài khoản' : 'Mở khóa'}
      okButtonProps={{ danger: locking, loading: status.isPending, htmlType: 'submit', form: 'user-lock' }}
      cancelText="Đóng"
      onCancel={close}
      destroyOnClose
    >
      {locking && <p>Người này bị đăng xuất khỏi mọi thiết bị ngay.</p>}
      {status.isError && <ApiErrorAlert error={status.error} />}
      <Form id="user-lock" form={form} layout="vertical" onFinish={submit} requiredMark={false}>
        <Form.Item name="reason" label="Lý do (không bắt buộc)">
          <Input.TextArea maxLength={500} autoSize={{ minRows: 2 }} />
        </Form.Item>
      </Form>
    </Modal>
  );
};
