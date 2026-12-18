import { App, Form, Input, Modal, Select } from 'antd';
import { ApiErrorAlert } from '../../../app/feedback/ApiErrorAlert';
import { ROLE_LABEL } from '../../../app/roles';
import { useUpdateUserRole, useUpdateUserStatus, type User } from '../api';

export type ReasonDialog = { user: User; kind: 'STATUS' | 'ROLE' } | null;

/** UC34, UC35 Khóa/mở hoặc đổi vai trò, bắt buộc lý do (ghi nhật ký). */
export const ReasonModal = ({ dialog, onClose }: { dialog: ReasonDialog; onClose: () => void }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm<{ reason: string; role?: 'ADMIN' | 'STAFF' | 'TRAINER' }>();
  const status = useUpdateUserStatus();
  const role = useUpdateUserRole();
  const pending = status.isPending || role.isPending;
  const error = status.error ?? role.error;
  const locking = dialog?.kind === 'STATUS' && dialog.user.status === 'ACTIVE';

  const close = () => {
    form.resetFields();
    status.reset();
    role.reset();
    onClose();
  };

  const submit = ({ reason, role: newRole }: { reason: string; role?: 'ADMIN' | 'STAFF' | 'TRAINER' }) => {
    if (!dialog) return;
    const done = (text: string) => () => {
      void message.success(text);
      close();
    };
    if (dialog.kind === 'STATUS') {
      status.mutate(
        { id: dialog.user.id, body: { status: locking ? 'LOCKED' : 'ACTIVE', reason: reason.trim() } },
        { onSuccess: done(locking ? 'Đã khóa tài khoản' : 'Đã mở khóa') },
      );
    } else if (newRole) {
      role.mutate(
        { id: dialog.user.id, body: { role: newRole, reason: reason.trim() } },
        { onSuccess: done('Đã đổi vai trò') },
      );
    }
  };

  return (
    <Modal
      open={!!dialog}
      title={
        dialog?.kind === 'ROLE'
          ? `Đổi vai trò của ${dialog.user.fullName}?`
          : locking
            ? `Khóa tài khoản ${dialog?.user.fullName}?`
            : `Mở khóa tài khoản ${dialog?.user.fullName}?`
      }
      okText={dialog?.kind === 'ROLE' ? 'Đổi vai trò' : locking ? 'Khóa tài khoản' : 'Mở khóa'}
      okButtonProps={{ danger: locking, loading: pending, htmlType: 'submit', form: 'user-reason' }}
      cancelText="Đóng"
      onCancel={close}
      destroyOnClose
    >
      {locking && <p>Người này bị đăng xuất khỏi mọi thiết bị ngay.</p>}
      {error && <ApiErrorAlert error={error} />}
      <Form id="user-reason" form={form} layout="vertical" onFinish={submit} requiredMark={false}>
        {dialog?.kind === 'ROLE' && (
          <Form.Item name="role" label="Vai trò mới" rules={[{ required: true, message: 'Chọn vai trò' }]}>
            <Select
              options={(['ADMIN', 'STAFF', 'TRAINER'] as const)
                .filter((r) => r !== dialog.user.role)
                .map((r) => ({ value: r, label: ROLE_LABEL[r] }))}
            />
          </Form.Item>
        )}
        <Form.Item
          name="reason"
          label="Lý do"
          rules={[{ required: true, whitespace: true, message: 'Nhập lý do' }]}
        >
          <Input.TextArea maxLength={500} autoSize={{ minRows: 2 }} />
        </Form.Item>
      </Form>
    </Modal>
  );
};
