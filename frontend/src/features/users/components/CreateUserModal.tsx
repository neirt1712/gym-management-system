import { App, Form, Input, Modal, Radio } from 'antd';
import { ApiErrorAlert } from '../../../app/feedback/ApiErrorAlert';
import { useCreateUser } from '../api';

type NewUser = {
  role: 'STAFF' | 'TRAINER';
  fullName: string;
  phone: string;
  email?: string;
  password: string;
  shift?: string;
  specialties?: string;
  experienceYears?: string;
};

/** UC32 Tạo tài khoản Staff hoặc PT. */
export const CreateUserModal = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm<NewUser>();
  const role = Form.useWatch('role', form);
  const create = useCreateUser();

  const close = () => {
    form.resetFields();
    create.reset();
    onClose();
  };

  const submit = (v: NewUser) =>
    create.mutate(
      {
        role: v.role,
        fullName: v.fullName.trim(),
        phone: v.phone.trim(),
        email: v.email?.trim() || null,
        password: v.password,
        ...(v.role === 'STAFF' ? { shift: v.shift?.trim() || null } : {}),
        ...(v.role === 'TRAINER'
          ? {
              trainer: {
                specialties: (v.specialties ?? '')
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean),
                experienceYears: v.experienceYears ? Number(v.experienceYears) : null,
              },
            }
          : {}),
      },
      {
        onSuccess: () => {
          void message.success('Đã tạo tài khoản');
          close();
        },
      },
    );

  return (
    <Modal
      open={open}
      title="Tạo tài khoản"
      okText="Tạo tài khoản"
      cancelText="Đóng"
      okButtonProps={{ loading: create.isPending, htmlType: 'submit', form: 'create-user' }}
      onCancel={close}
      destroyOnClose
    >
      {create.isError && <ApiErrorAlert error={create.error} />}
      <Form
        id="create-user"
        form={form}
        layout="vertical"
        initialValues={{ role: 'STAFF' }}
        onFinish={submit}
        requiredMark="optional"
      >
        <Form.Item name="role" label="Vai trò">
          <Radio.Group>
            <Radio value="STAFF">Nhân viên quầy</Radio>
            <Radio value="TRAINER">Huấn luyện viên (PT)</Radio>
          </Radio.Group>
        </Form.Item>
        <Form.Item
          name="fullName"
          label="Họ tên"
          rules={[{ required: true, whitespace: true, message: 'Nhập họ tên' }]}
        >
          <Input maxLength={100} />
        </Form.Item>
        <Form.Item
          name="phone"
          label="Số điện thoại"
          rules={[
            { required: true, message: 'Nhập số điện thoại' },
            { pattern: /^0\d{9}$/, message: 'Số điện thoại gồm 10 số, bắt đầu bằng 0' },
          ]}
        >
          <Input inputMode="tel" maxLength={10} />
        </Form.Item>
        <Form.Item name="email" label="Email" rules={[{ type: 'email', message: 'Email không hợp lệ' }]}>
          <Input maxLength={255} />
        </Form.Item>
        <Form.Item
          name="password"
          label="Mật khẩu ban đầu"
          rules={[
            { required: true, message: 'Nhập mật khẩu' },
            { min: 8, max: 72, message: 'Mật khẩu từ 8 đến 72 ký tự' },
          ]}
        >
          <Input.Password />
        </Form.Item>
        {role === 'STAFF' && (
          <Form.Item name="shift" label="Ca làm">
            <Input maxLength={50} placeholder="Ví dụ: Ca sáng" />
          </Form.Item>
        )}
        {role === 'TRAINER' && (
          <>
            <Form.Item
              name="specialties"
              label="Chuyên môn"
              extra="Cách nhau bằng dấu phẩy, ví dụ: Tăng cơ, Yoga"
            >
              <Input />
            </Form.Item>
            <Form.Item name="experienceYears" label="Số năm kinh nghiệm">
              <Input inputMode="numeric" maxLength={2} />
            </Form.Item>
          </>
        )}
      </Form>
    </Modal>
  );
};
