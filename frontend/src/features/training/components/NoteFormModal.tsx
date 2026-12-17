import { App, Form, Input, InputNumber, Modal, Select } from 'antd';
import { useEffect } from 'react';
import { ApiErrorAlert } from '../../../app/feedback/ApiErrorAlert';
import { useCreateTrainingNote, type TrainingPlan } from '../api';

type Values = { content: string; planId?: string; progressPercent?: number | null };

type Props = { memberId: string; plans: TrainingPlan[]; open: boolean; onClose: () => void };

/** UC29 PT ghi chú; chọn kế hoạch và nhập tiến độ thì BE cập nhật tiến độ kế hoạch đó. */
export const NoteFormModal = ({ memberId, plans, open, onClose }: Props) => {
  const { message } = App.useApp();
  const [form] = Form.useForm<Values>();
  const create = useCreateTrainingNote(memberId);
  const planId = Form.useWatch('planId', form);

  useEffect(() => {
    if (open) {
      form.resetFields();
      create.reset();
    }
    // Chỉ đặt lại khi mở
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const submit = (v: Values) =>
    create.mutate(
      {
        content: v.content.trim(),
        planId: v.planId ?? null,
        progressPercent: v.planId ? (v.progressPercent ?? null) : null,
      },
      {
        onSuccess: () => {
          void message.success('Đã lưu ghi chú');
          onClose();
        },
      },
    );

  return (
    <Modal
      open={open}
      title="Ghi chú buổi tập"
      okText="Lưu ghi chú"
      cancelText="Đóng"
      okButtonProps={{ loading: create.isPending, htmlType: 'submit', form: 'note-form' }}
      onCancel={onClose}
      destroyOnClose
    >
      {create.error && <ApiErrorAlert error={create.error} />}
      <Form<Values> id="note-form" form={form} layout="vertical" requiredMark="optional" onFinish={submit}>
        <Form.Item
          name="content"
          label="Tình trạng, tiến độ"
          rules={[{ required: true, whitespace: true, message: 'Nhập nội dung ghi chú' }]}
        >
          <Input.TextArea maxLength={2000} showCount autoSize={{ minRows: 3, maxRows: 8 }} />
        </Form.Item>
        <Form.Item name="planId" label="Kế hoạch liên quan">
          <Select
            allowClear
            placeholder="Ghi chú chung"
            options={plans.map((p) => ({ value: p.id, label: p.title }))}
          />
        </Form.Item>
        {planId && (
          <Form.Item name="progressPercent" label="Tiến độ kế hoạch (%)">
            <InputNumber<number> min={0} max={100} precision={0} style={{ width: '100%' }} />
          </Form.Item>
        )}
      </Form>
    </Modal>
  );
};
