import { App, Button, DatePicker, Form, Input, Modal } from 'antd';
import type { Dayjs } from 'dayjs';
import { useNavigate } from 'react-router-dom';
import { ApiErrorAlert } from '../../../app/feedback/ApiErrorAlert';
import { getErrorCode, getErrorDetails } from '../../../lib/errors';
import { useCreateMember } from '../../members/api';
import { useMembersBase } from '../../members/useMembersBase';

type NewMemberForm = {
  fullName: string;
  phone: string;
  email?: string;
  dob?: Dayjs;
  password: string;
};

/**
 * UC13 Thêm hội viên tại quầy: nhập hồ sơ và mật khẩu ban đầu (hội viên đổi lại sau ở Hồ sơ của tôi),
 * xong mở chi tiết để mua gói hộ. SĐT đã dùng: 409 PHONE_DUPLICATED kèm `details.memberId`.
 */
export const AddMemberModal = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const navigate = useNavigate();
  const base = useMembersBase();
  const { message } = App.useApp();
  const [form] = Form.useForm<NewMemberForm>();
  const create = useCreateMember();
  const duplicateId =
    getErrorCode(create.error) === 'PHONE_DUPLICATED'
      ? getErrorDetails<{ memberId?: string }>(create.error)?.memberId
      : undefined;

  const close = () => {
    form.resetFields();
    create.reset();
    onClose();
  };

  const submit = (v: NewMemberForm) =>
    create.mutate(
      {
        fullName: v.fullName.trim(),
        phone: v.phone.trim(),
        email: v.email?.trim() || null,
        dob: v.dob?.format('YYYY-MM-DD') ?? null,
        password: v.password,
      },
      {
        onSuccess: (member) => {
          void message.success('Đã thêm hội viên');
          close();
          navigate(`${base}/${member.id}`);
        },
      },
    );

  return (
    <Modal
      open={open}
      title="Thêm hội viên"
      okText="Thêm hội viên"
      cancelText="Đóng"
      okButtonProps={{ loading: create.isPending, htmlType: 'submit', form: 'add-member' }}
      onCancel={close}
      destroyOnClose
    >
      {create.isError && (
        <ApiErrorAlert
          error={create.error}
          action={
            duplicateId && (
              <Button size="small" onClick={() => navigate(`${base}/${duplicateId}`)}>
                Mở hồ sơ
              </Button>
            )
          }
        />
      )}
      <Form id="add-member" form={form} layout="vertical" onFinish={submit} requiredMark="optional">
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
        <Form.Item
          name="password"
          label="Mật khẩu ban đầu"
          extra="Hội viên đăng nhập bằng SĐT và mật khẩu này, rồi tự đổi trong Hồ sơ của tôi."
          rules={[
            { required: true, message: 'Nhập mật khẩu' },
            { min: 8, message: 'Mật khẩu tối thiểu 8 ký tự' },
          ]}
        >
          <Input.Password maxLength={72} autoComplete="new-password" />
        </Form.Item>
        <Form.Item name="email" label="Email" rules={[{ type: 'email', message: 'Email không hợp lệ' }]}>
          <Input maxLength={255} />
        </Form.Item>
        <Form.Item name="dob" label="Ngày sinh">
          <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
        </Form.Item>
      </Form>
    </Modal>
  );
};
