import { App, Form, Input, InputNumber, Modal, Radio, Select } from 'antd';
import { useEffect } from 'react';
import { ApiErrorAlert } from '../../../app/feedback/ApiErrorAlert';
import { useUpdateTrainer, type Trainer } from '../api';
import { diffTrainer, type TrainerValues as Values } from '../diff';

/** UC33 Admin sửa hồ sơ PT. Ngừng nhận lịch: PT không nhận lịch mới, lịch đã có giữ nguyên. */
export const EditTrainerModal = ({ trainer, onClose }: { trainer: Trainer | null; onClose: () => void }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm<Values>();
  const update = useUpdateTrainer();

  useEffect(() => {
    if (!trainer) return;
    update.reset();
    form.setFieldsValue({
      fullName: trainer.fullName,
      specialties: trainer.specialties,
      bio: trainer.bio ?? '',
      experienceYears: trainer.experienceYears,
      status: trainer.status,
    });
    // Chỉ nạp lại khi mở cho PT khác
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trainer?.id]);

  const submit = (v: Values) => {
    if (!trainer) return;
    const body = diffTrainer(trainer, v);
    if (Object.keys(body).length === 0) return onClose();
    update.mutate(
      { id: trainer.id, body },
      {
        onSuccess: () => {
          void message.success('Đã lưu hồ sơ PT');
          onClose();
        },
      },
    );
  };

  return (
    <Modal
      open={!!trainer}
      title={trainer ? `Sửa hồ sơ PT: ${trainer.fullName}` : 'Sửa hồ sơ PT'}
      okText="Lưu thay đổi"
      cancelText="Đóng"
      okButtonProps={{ loading: update.isPending, htmlType: 'submit', form: 'edit-trainer' }}
      onCancel={onClose}
      destroyOnClose
    >
      {update.error && <ApiErrorAlert error={update.error} />}
      <Form<Values> id="edit-trainer" form={form} layout="vertical" requiredMark="optional" onFinish={submit}>
        <Form.Item
          name="fullName"
          label="Họ tên"
          rules={[{ required: true, whitespace: true, message: 'Nhập họ tên' }]}
        >
          <Input maxLength={100} />
        </Form.Item>
        <Form.Item
          name="specialties"
          label="Chuyên môn"
          extra="Gõ rồi nhấn Enter để thêm, tối đa 10."
          rules={[{ type: 'array', max: 10, message: 'Tối đa 10 chuyên môn' }]}
        >
          <Select mode="tags" open={false} tokenSeparators={[',']} maxTagTextLength={50} />
        </Form.Item>
        <Form.Item name="experienceYears" label="Số năm kinh nghiệm">
          <InputNumber<number> min={0} max={60} precision={0} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item name="bio" label="Giới thiệu">
          <Input.TextArea maxLength={1000} showCount autoSize={{ minRows: 3, maxRows: 6 }} />
        </Form.Item>
        <Form.Item name="status" label="Nhận lịch mới">
          <Radio.Group
            options={[
              { value: 'ACTIVE', label: 'Đang nhận lịch' },
              { value: 'INACTIVE', label: 'Ngừng nhận lịch' },
            ]}
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};
