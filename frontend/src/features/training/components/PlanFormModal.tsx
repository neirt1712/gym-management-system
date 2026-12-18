import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { App, Button, Card, Col, Form, Input, InputNumber, Modal, Row } from 'antd';
import { useEffect } from 'react';
import { ApiErrorAlert } from '../../../app/feedback/ApiErrorAlert';
import { space } from '../../../theme/tokens';
import { useCreateTrainingPlan, useUpdateTrainingPlan, type Exercise, type TrainingPlan } from '../api';

type Values = { title: string; progressPercent: number; exercises: Exercise[] };

type Props = { memberId: string; open: boolean; plan: TrainingPlan | null; onClose: () => void };

/** Ô trống trong form là `undefined`; API nhận `null`. */
const clean = (e: Exercise): Exercise => ({
  name: e.name.trim(),
  sets: e.sets ?? null,
  reps: e.reps ?? null,
  weightKg: e.weightKg ?? null,
  durationMinutes: e.durationMinutes ?? null,
  note: e.note?.trim() ? e.note.trim() : null,
});

const num = (min: number, label: string, precision = 0) => (
  <InputNumber<number> min={min} precision={precision} placeholder={label} style={{ width: '100%' }} />
);

/** UC30 PT lập hoặc sửa kế hoạch tập (tối đa 50 bài). Sửa thì gửi cả danh sách bài (openapi: thay cả danh sách). */
export const PlanFormModal = ({ memberId, open, plan, onClose }: Props) => {
  const { message } = App.useApp();
  const [form] = Form.useForm<Values>();
  const create = useCreateTrainingPlan(memberId);
  const update = useUpdateTrainingPlan(memberId);
  const mutation = plan ? update : create;

  useEffect(() => {
    if (!open) return;
    create.reset();
    update.reset();
    form.setFieldsValue(
      plan
        ? { title: plan.title, progressPercent: plan.progressPercent, exercises: plan.exercises }
        : { title: '', progressPercent: 0, exercises: [{ name: '' }] },
    );
    // Chỉ đặt lại khi mở hoặc đổi kế hoạch
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, plan?.id]);

  const submit = (v: Values) => {
    const body = {
      title: v.title.trim(),
      progressPercent: v.progressPercent,
      exercises: v.exercises.map(clean),
    };
    const done = {
      onSuccess: () => {
        void message.success(plan ? 'Đã lưu kế hoạch' : 'Đã lập kế hoạch');
        onClose();
      },
    };
    if (plan) update.mutate({ id: plan.id, body }, done);
    else create.mutate(body, done);
  };

  return (
    <Modal
      open={open}
      width={760}
      title={plan ? 'Sửa kế hoạch tập' : 'Lập kế hoạch tập'}
      okText={plan ? 'Lưu kế hoạch' : 'Lập kế hoạch'}
      cancelText="Đóng"
      okButtonProps={{ loading: mutation.isPending, htmlType: 'submit', form: 'plan-form' }}
      onCancel={onClose}
      destroyOnClose
    >
      {mutation.error && <ApiErrorAlert error={mutation.error} />}
      <Form<Values> id="plan-form" form={form} layout="vertical" requiredMark="optional" onFinish={submit}>
        <Row gutter={space.md}>
          <Col xs={24} md={16}>
            <Form.Item
              name="title"
              label="Mục tiêu"
              rules={[{ required: true, whitespace: true, message: 'Nhập mục tiêu kế hoạch' }]}
            >
              <Input maxLength={200} placeholder="Ví dụ: Giảm 5kg trong 8 tuần" />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item
              name="progressPercent"
              label="Tiến độ (%)"
              rules={[{ required: true, message: 'Nhập tiến độ' }]}
            >
              <InputNumber<number> min={0} max={100} precision={0} style={{ width: '100%' }} />
            </Form.Item>
          </Col>
        </Row>
        <Form.List name="exercises">
          {(fields, { add, remove }) => (
            <>
              {fields.map((f, i) => (
                <Card key={f.key} size="small" style={{ marginBottom: space.sm }}>
                  <Row gutter={space.sm} align="top">
                    <Col xs={24} md={10}>
                      <Form.Item
                        name={[f.name, 'name']}
                        label={`Bài ${i + 1}`}
                        rules={[{ required: true, whitespace: true, message: 'Nhập tên bài tập' }]}
                      >
                        <Input maxLength={100} placeholder="Squat" />
                      </Form.Item>
                    </Col>
                    <Col xs={12} md={3}>
                      <Form.Item name={[f.name, 'sets']} label="Hiệp">
                        {num(1, 'Hiệp')}
                      </Form.Item>
                    </Col>
                    <Col xs={12} md={3}>
                      <Form.Item name={[f.name, 'reps']} label="Lần">
                        {num(1, 'Lần')}
                      </Form.Item>
                    </Col>
                    <Col xs={12} md={4}>
                      <Form.Item name={[f.name, 'weightKg']} label="Tạ (kg)">
                        {num(0, 'kg', 1)}
                      </Form.Item>
                    </Col>
                    <Col xs={12} md={4}>
                      <Form.Item name={[f.name, 'durationMinutes']} label="Phút">
                        {num(1, 'Phút')}
                      </Form.Item>
                    </Col>
                    <Col flex="auto">
                      <Form.Item name={[f.name, 'note']} label="Ghi chú" style={{ marginBottom: 0 }}>
                        <Input maxLength={300} />
                      </Form.Item>
                    </Col>
                    <Col>
                      <Button
                        aria-label={`Xóa bài ${i + 1}`}
                        icon={<DeleteOutlined />}
                        onClick={() => remove(f.name)}
                        style={{ marginTop: space.xl - space.xs }}
                      />
                    </Col>
                  </Row>
                </Card>
              ))}
              <Button
                icon={<PlusOutlined />}
                onClick={() => add({ name: '' })}
                disabled={fields.length >= 50}
                block
              >
                Thêm bài tập
              </Button>
            </>
          )}
        </Form.List>
      </Form>
    </Modal>
  );
};
