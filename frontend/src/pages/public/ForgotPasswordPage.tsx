import { Button, Card, Form, Input, Result, Typography } from 'antd';
import { Link } from 'react-router-dom';
import { ApiErrorAlert } from '../../app/feedback/ApiErrorAlert';
import { useForgotPassword, type ForgotPasswordRequest } from '../../features/auth/passwordApi';
import { PHONE_RULES } from '../../features/auth/rules';
import { space } from '../../theme/tokens';

/** Câu bắt buộc theo openapi (Q16, Q17a): tài khoản không có email vẫn nhận 202. */
const NO_EMAIL_HINT = 'Không nhận được email thì liên hệ quầy để đặt lại mật khẩu.';

/**
 * UC04 Quên mật khẩu (`/forgot-password`): nhập số điện thoại, BE gửi link đặt mật khẩu tới email của tài khoản.
 * Luôn báo cùng một câu dù SĐT có đăng ký hay không, để người lạ không dò được SĐT.
 */
export const ForgotPasswordPage = () => {
  const forgot = useForgotPassword();

  return (
    <div style={{ maxWidth: 400, margin: `${space.xl}px auto` }}>
      <Card>
        {forgot.isSuccess ? (
          <Result
            status="success"
            title="Đã gửi yêu cầu"
            subTitle={
              <>
                Nếu số điện thoại đã đăng ký và có email, link đặt mật khẩu đã được gửi tới email đó, dùng
                được trong 30 phút. {NO_EMAIL_HINT}
              </>
            }
            extra={
              <Link to="/login">
                <Button type="primary">Về trang đăng nhập</Button>
              </Link>
            }
          />
        ) : (
          <>
            <Typography.Title level={3} style={{ marginTop: 0 }}>
              Quên mật khẩu
            </Typography.Title>
            <Typography.Paragraph type="secondary">
              Nhập số điện thoại đăng nhập. Chúng tôi gửi link đặt mật khẩu tới email của tài khoản. Tài khoản
              tạo tại quầy cũng kích hoạt bằng cách này.
            </Typography.Paragraph>
            {forgot.error && <ApiErrorAlert error={forgot.error} />}
            <Form<ForgotPasswordRequest>
              name="forgot-password"
              layout="vertical"
              requiredMark={false}
              onFinish={(v) => forgot.mutate({ phone: v.phone.trim() })}
            >
              <Form.Item label="Số điện thoại" name="phone" rules={PHONE_RULES}>
                <Input autoComplete="username" inputMode="tel" autoFocus />
              </Form.Item>
              <Button type="primary" htmlType="submit" block loading={forgot.isPending}>
                Gửi link đặt mật khẩu
              </Button>
            </Form>
            <Typography.Paragraph type="secondary" style={{ marginTop: space.md, marginBottom: 0 }}>
              {NO_EMAIL_HINT}
            </Typography.Paragraph>
            <div style={{ marginTop: space.md }}>
              <Link to="/login">Về trang đăng nhập</Link>
            </div>
          </>
        )}
      </Card>
    </div>
  );
};
