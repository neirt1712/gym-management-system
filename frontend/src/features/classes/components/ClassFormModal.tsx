import { App, Col, DatePicker, Form, Input, InputNumber, Modal, Row, Select } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { useEffect } from 'react';
import { ApiErrorAlert } from '../../../app/feedback/ApiErrorAlert';
import { TZ } from '../../../lib/format';
import { space } from '../../../theme/tokens';
import { useTrainers } from '../../trainers/api';
import { useCreateClass, useUpdateClass, type GymClass, type UpdateClassRequest } from '../api';

type FormValues = {
  name: string;
  description?: string;
  trainerId: string;
  capacity: number;
  startsAt: Dayjs;
  endsAt: Dayjs;
  cancelBeforeMinutes: number;
};

type Props = {
  open: boolean;
  /** Có lớp thì là sửa; không có thì là tạo mới. */
  gymClass?: GymClass;
  onClose: () => void;
};

const toFormValues = (c?: GymClass): Partial<FormValues> =>
  c
    ? {
        name: c.name,
        description: c.description ?? undefined,
        trainerId: c.trainer.id,
        capacity: c.capacity,
        startsAt: dayjs(c.startsAt).tz(TZ),
        endsAt: dayjs(c.endsAt).tz(TZ),
        cancelBeforeMinutes: c.cancelBeforeMinutes,
      }
    : { capacity: 15, cancelBeforeMinutes: 120 };

/** Giờ đã chọn trên lịch (giờ Việt Nam) → ISO 8601 +07:00. */
const toIso = (d: Dayjs) => d.tz(TZ, true).format();

/**
 * UC36 Tạo hoặc sửa một buổi lớp (Admin). Sửa thì chỉ gửi field đã đổi, để BE chỉ kiểm trùng lịch khi đổi PT hoặc giờ.
 * Giờ ở tương lai, kết thúc sau bắt đầu, PT đang hoạt động: BE kiểm và trả `400 VALIDATION_ERROR`.
 */
export const ClassFormModal = ({ open, gymClass, onClose }: Props) => {
  const { message } = App.useApp();
  const [form] = Form.useForm<FormValues>();
  const create = useCreateClass();
  const update = useUpdateClass();
  const trainers = useTrainers({ pageSize: 100, status: 'ACTIVE' });
  const editing = !!gymClass;
  const error = create.error ?? update.error;

  useEffect(() => {
    if (open) {
      form.resetFields();
      form.setFieldsValue(toFormValues(gymClass));
      create.reset();
      update.reset();
    }
    // Chỉ nạp lại khi mở hộp thoại hoặc đổi lớp đang sửa
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, gymClass?.id]);

  const submit = async (v: FormValues) => {
    const body = {
      name: v.name.trim(),
      description: v.description?.trim() || null,
      trainerId: v.trainerId,
      capacity: v.capacity,
      startsAt: toIso(v.startsAt),
      endsAt: toIso(v.endsAt),
      cancelBeforeMinutes: v.cancelBeforeMinutes,
    };
    try {
      if (gymClass) {
        const old = toFormValues(gymClass);
        const changed: UpdateClassRequest = {};
        if (body.name !== gymClass.name) changed.name = body.name;
        if (body.description !== gymClass.description) changed.description = body.description;
        if (body.trainerId !== gymClass.trainer.id) changed.trainerId = body.trainerId;
        if (body.capacity !== gymClass.capacity) changed.capacity = body.capacity;
        if (!v.startsAt.isSame(old.startsAt)) changed.startsAt = body.startsAt;
        if (!v.endsAt.isSame(old.endsAt)) changed.endsAt = body.endsAt;
        if (body.cancelBeforeMinutes !== gymClass.cancelBeforeMinutes)
          changed.cancelBeforeMinutes = body.cancelBeforeMinutes;
        if (Object.keys(changed).length > 0) await update.mutateAsync({ id: gymClass.id, body: changed });
      } else {
        await create.mutateAsync(body);
      }
      void message.success('Đã lưu lớp');
      onClose();
    } catch {
      // Lỗi hiện trong hộp thoại qua ApiErrorAlert
    }
  };

  return (
    <Modal
      open={open}
      title={editing ? `Sửa lớp ${gymClass.name}` : 'Thêm lớp'}
      okText="Lưu lớp"
      cancelText="Đóng"
      okButtonProps={{
        loading: create.isPending || update.isPending,
        htmlType: 'submit',
        form: 'class-form',
      }}
      onCancel={onClose}
      width={640}
      destroyOnClose
    >
      {error && <ApiErrorAlert error={error} />}
      <Form
        id="class-form"
        form={form}
        layout="vertical"
        onFinish={(v) => void submit(v)}
        requiredMark="optional"
      >
        <Form.Item
          name="name"
          label="Tên lớp"
          rules={[{ required: true, whitespace: true, message: 'Nhập tên lớp' }]}
        >
          <Input maxLength={100} />
        </Form.Item>
        <Form.Item name="description" label="Mô tả">
          <Input.TextArea maxLength={2000} autoSize={{ minRows: 2, maxRows: 5 }} />
        </Form.Item>
        <Form.Item
          name="trainerId"
          label="Huấn luyện viên (PT)"
          rules={[{ required: true, message: 'Chọn PT dạy lớp' }]}
        >
          <Select
            showSearch
            optionFilterProp="label"
            loading={trainers.isPending}
            options={trainers.data?.data.map((t) => ({ value: t.id, label: t.fullName }))}
            placeholder="Chọn PT"
          />
        </Form.Item>
        <Row gutter={space.md}>
          <Col xs={24} sm={12}>
            <Form.Item
              name="startsAt"
              label="Bắt đầu"
              rules={[{ required: true, message: 'Chọn giờ bắt đầu' }]}
            >
              <DatePicker
                showTime={{ format: 'HH:mm', minuteStep: 5 }}
                format="HH:mm DD/MM/YYYY"
                style={{ width: '100%' }}
              />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item
              name="endsAt"
              label="Kết thúc"
              dependencies={['startsAt']}
              rules={[
                { required: true, message: 'Chọn giờ kết thúc' },
                ({ getFieldValue }) => ({
                  validator: (_, value?: Dayjs) => {
                    const start = getFieldValue('startsAt') as Dayjs | undefined;
                    return !value || !start || value.isAfter(start)
                      ? Promise.resolve()
                      : Promise.reject(new Error('Giờ kết thúc phải sau giờ bắt đầu'));
                  },
                }),
              ]}
            >
              <DatePicker
                showTime={{ format: 'HH:mm', minuteStep: 5 }}
                format="HH:mm DD/MM/YYYY"
                style={{ width: '100%' }}
              />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={space.md}>
          <Col xs={12}>
            <Form.Item
              name="capacity"
              label="Sức chứa"
              rules={[{ required: true, message: 'Nhập sức chứa' }]}
            >
              <InputNumber<number> min={1} max={200} precision={0} style={{ width: '100%' }} />
            </Form.Item>
          </Col>
          <Col xs={12}>
            <Form.Item
              name="cancelBeforeMinutes"
              label="Hạn hủy đăng ký (phút trước giờ học)"
              rules={[{ required: true, message: 'Nhập số phút' }]}
            >
              <InputNumber<number> min={0} max={1440} precision={0} style={{ width: '100%' }} />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  );
};
