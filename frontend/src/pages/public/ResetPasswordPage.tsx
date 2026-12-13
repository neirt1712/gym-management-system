import { App, Button, Card, Form, Input, Result, Typography } from 'antd';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ApiErrorAlert } from '../../app/feedback/ApiErrorAlert';
import { useResetPassword } from '../../features/auth/passwordApi';
import { PASSWORD_RULES } from '../../features/auth/rules';
import { getErrorCode } from '../../lib/errors';
import { space } from '../../theme/tokens';

type Values = { newPassword: string; confirmPassword: string };

/**
 * UC04 Đặt lại mật khẩu (`/reset-password?token=...`, link trong email, hạn 30 phút, dùng một lần).
 * Thành công thì BE kích hoạt tài khoản nếu chưa kích hoạt và thu hồi mọi phiên cũ; FE về trang đăng nhập.
 */
export const ResetPasswordPage = () => {
  const { message } = App.useApp();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const token = params.get('token')?.trim() ?? '';
  const reset = useResetPassword();

  if (!token) {
    return (
      <div style={{ maxWidth: 400, margin: `${space.xl}px auto` }}>
        <Card>
          <Result
            status="warning"
            title="Link không hợp lệ"
            subTitle="Mở lại link trong email, hoặc gửi yêu cầu mới."
            extra={
              <Link to="/forgot-password">
                <Button type="primary">Gửi lại yêu cầu</Button>
              </Link>
            }
          />
        </Card>
      </div>
    );
  }

  const onFinish = (v: Values) =>
    reset.mutate(
      { token, newPassword: v.newPassword },
      {
        onSuccess: () => {
          void message.success('Đã đặt mật khẩu mới');
          navigate('/login', { replace: true });
        },
      },
    );

  return (
    <div style={{ maxWidth: 400, margin: `${space.xl}px auto` }}>
      <Card>
        <Typography.Title level={3} style={{ marginTop: 0 }}>
          Đặt mật khẩu mới
        </Typography.Title>
        {reset.error && (
          <ApiErrorAlert
            error={reset.error}
            action={
              getErrorCode(reset.error) === 'TOKEN_EXPIRED' ? (
                <Link to="/forgot-password">Gửi lại yêu cầu</Link>
              ) : undefined
            }
          />
        )}
        <Form<Values> name="reset-password" layout="vertical" requiredMark={false} onFinish={onFinish}>
          <Form.Item label="Mật khẩu mới" name="newPassword" rules={PASSWORD_RULES}>
            <Input.Password autoComplete="new-password" autoFocus />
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
          <Button type="primary" htmlType="submit" block loading={reset.isPending}>
            Đặt mật khẩu
          </Button>
        </Form>
      </Card>
    </div>
  );
};
