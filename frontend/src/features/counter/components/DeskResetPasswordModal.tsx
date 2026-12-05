import { Alert, App, Form, Input, Modal } from 'antd';
import { useEffect } from 'react';
import { ApiErrorAlert } from '../../../app/feedback/ApiErrorAlert';
import { space } from '../../../theme/tokens';
import { PASSWORD_RULES } from '../../auth/rules';
import { useDeskResetPassword } from '../../members/api';

export type DeskResetTarget = { id: string; fullName: string; phone: string; activated: boolean };

type Props = { target: DeskResetTarget | null; onClose: () => void };

type Values = { newPassword: string; confirmPassword: string };

/**
 * Q15 Đặt lại mật khẩu hoặc kích hoạt tài khoản tại quầy cho khách không có email.
 * Nhân viên đối chiếu SĐT với khách, rồi **khách tự gõ** mật khẩu mới (không có mật khẩu tạm).
 */
export const DeskResetPasswordModal = ({ target, onClose }: Props) => {
  const { message } = App.useApp();
  const [form] = Form.useForm<Values>();
  const reset = useDeskResetPassword();
  const action = target?.activated ? 'Đặt lại mật khẩu' : 'Kích hoạt tài khoản';

  useEffect(() => {
    if (target) {
      form.resetFields();
      reset.reset();
    }
    // Chỉ đặt lại khi mở cho hội viên khác
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target?.id]);

  const submit = (v: Values) => {
    if (!target) return;
    reset.mutate(
      { id: target.id, newPassword: v.newPassword },
      {
        onSuccess: () => {
          void message.success(target.activated ? 'Đã đặt mật khẩu mới' : 'Đã kích hoạt tài khoản');
          onClose();
        },
      },
    );
  };

  return (
    <Modal
      open={!!target}
      title={target ? `${action}: ${target.fullName}` : action}
      okText={action}
      cancelText="Đóng"
      okButtonProps={{ loading: reset.isPending, htmlType: 'submit', form: 'desk-reset-form' }}
      onCancel={onClose}
      destroyOnClose
    >
      <Alert
        type="info"
        showIcon
        style={{ marginBottom: space.md }}
        message={`Đối chiếu số điện thoại ${target?.phone ?? ''} với khách, rồi mời khách tự gõ mật khẩu mới.`}
        description="Khách đăng nhập được ngay sau khi lưu. Các phiên đăng nhập cũ bị đăng xuất."
      />
      {reset.error && <ApiErrorAlert error={reset.error} />}
      <Form<Values> id="desk-reset-form" form={form} layout="vertical" requiredMark={false} onFinish={submit}>
        <Form.Item label="Mật khẩu mới" name="newPassword" rules={PASSWORD_RULES}>
          <Input.Password autoComplete="new-password" />
        </Form.Item>
        <Form.Item
          label="Nhập lại mật khẩu mới"
          name="confirmPassword"
          dependencies={['newPassword']}
          rules={[
            { required: true, message: 'Nhập lại mật khẩu mới.' },
            ({ getFieldValue }) => ({
              validator: (_, value) =>
                !value || value === getFieldValue('newPassword')
                  ? Promise.resolve()
                  : Promise.reject(new Error('Hai mật khẩu chưa khớp.')),
            }),
          ]}
        >
          <Input.Password autoComplete="new-password" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
