import { DatePicker, Form, Input, Modal } from 'antd';
import dayjs from 'dayjs';
import { useEffect } from 'react';
import { ApiErrorAlert } from '../../../app/feedback/ApiErrorAlert';
import { PHONE_RULES } from '../../auth/rules';
import { diffPerson, type Person, type PersonChanges, type PersonValues as Values } from '../person';

type Props = {
  title: string;
  /** null: đóng hộp. */
  person: Person | null;
  /** Ca làm chỉ có ở tài khoản Staff. */
  withShift?: boolean;
  pending: boolean;
  error: unknown;
  onSubmit: (changes: PersonChanges) => void;
  onClose: () => void;
};

/** Hộp sửa thông tin cá nhân dùng chung: hội viên tại quầy (UC20) và tài khoản ở màn Admin (UC33). */
export const EditPersonModal = ({
  title,
  person,
  withShift = false,
  pending,
  error,
  onSubmit,
  onClose,
}: Props) => {
  const [form] = Form.useForm<Values>();

  useEffect(() => {
    if (person)
      form.setFieldsValue({
        fullName: person.fullName,
        phone: person.phone,
        email: person.email ?? '',
        dob: person.dob ? dayjs(person.dob) : null,
        shift: person.shift ?? '',
      });
    // Chỉ nạp lại khi mở cho người khác
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [person]);

  const submit = (v: Values) => {
    if (!person) return;
    const changes = diffPerson(person, v, withShift);
    if (Object.keys(changes).length === 0) onClose();
    else onSubmit(changes);
  };

  return (
    <Modal
      open={!!person}
      title={title}
      okText="Lưu thay đổi"
      cancelText="Đóng"
      okButtonProps={{ loading: pending, htmlType: 'submit', form: 'edit-person' }}
      onCancel={onClose}
      destroyOnClose
    >
      {error !== null && error !== undefined && <ApiErrorAlert error={error} />}
      <Form<Values> id="edit-person" form={form} layout="vertical" requiredMark="optional" onFinish={submit}>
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
          rules={PHONE_RULES}
          extra="Đổi số điện thoại thì người dùng đăng nhập bằng số mới."
        >
          <Input inputMode="tel" maxLength={10} />
        </Form.Item>
        <Form.Item name="email" label="Email" rules={[{ type: 'email', message: 'Email chưa đúng dạng' }]}>
          <Input maxLength={255} />
        </Form.Item>
        <Form.Item name="dob" label="Ngày sinh">
          <DatePicker
            format="DD/MM/YYYY"
            style={{ width: '100%' }}
            disabledDate={(d) => d.isAfter(dayjs())}
          />
        </Form.Item>
        {withShift && (
          <Form.Item name="shift" label="Ca làm">
            <Input maxLength={50} placeholder="Ví dụ: Ca sáng" />
          </Form.Item>
        )}
      </Form>
    </Modal>
  );
};
