import { App, Form, Input, InputNumber, Modal, Typography } from 'antd';
import { useEffect } from 'react';
import { ApiErrorAlert } from '../../../app/feedback/ApiErrorAlert';
import { getErrorCode, getErrorDetails } from '../../../lib/errors';
import { useFreezeSubscription, type FreezeSubscriptionRequest } from '../../subscriptions/api';

export type FreezeTarget = { id: string; packageName: string; memberName: string };

type Props = { target: FreezeTarget | null; onClose: () => void };

/**
 * UC11 Bảo lưu gói tại quầy: số ngày (1–30) và lý do. Bảo lưu bắt đầu từ hôm nay, tối đa 1 lần mỗi gói.
 * Ngày bắt đầu, ngày tự mở lại do BE tính; FE không tự tính.
 */
export const FreezeSubscriptionModal = ({ target, onClose }: Props) => {
  const { message } = App.useApp();
  const [form] = Form.useForm<FreezeSubscriptionRequest>();
  const freeze = useFreezeSubscription();
  const blockedCount =
    getErrorCode(freeze.error) === 'FREEZE_BLOCKED_BY_APPOINTMENTS'
      ? (getErrorDetails<{ appointmentIds?: string[] }>(freeze.error)?.appointmentIds?.length ?? 0)
      : 0;

  useEffect(() => {
    if (target) {
      form.resetFields();
      freeze.reset();
    }
    // Chỉ đặt lại khi mở cho gói khác
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target?.id]);

  const submit = (v: FreezeSubscriptionRequest) => {
    if (!target) return;
    freeze.mutate(
      { id: target.id, body: { days: v.days, reason: v.reason.trim() } },
      {
        onSuccess: () => {
          void message.success('Đã bảo lưu gói');
          onClose();
        },
      },
    );
  };

  return (
    <Modal
      open={!!target}
      title={target ? `Bảo lưu gói ${target.packageName}` : 'Bảo lưu gói'}
      okText="Bảo lưu gói"
      cancelText="Đóng"
      okButtonProps={{ loading: freeze.isPending, htmlType: 'submit', form: 'freeze-form' }}
      onCancel={onClose}
      destroyOnClose
    >
      <Typography.Paragraph type="secondary">
        Hội viên {target?.memberName}. Bảo lưu bắt đầu từ hôm nay, mỗi gói chỉ bảo lưu một lần. Hết số ngày
        thì gói tự mở lại và ngày kết thúc được cộng thêm.
      </Typography.Paragraph>
      {freeze.error && <ApiErrorAlert error={freeze.error} />}
      {blockedCount > 0 && (
        <Typography.Paragraph>
          Số lịch PT sắp tới còn vướng: <Typography.Text strong>{blockedCount}</Typography.Text>. Hội viên cần
          hủy hoặc PT xác nhận xong các lịch này.
        </Typography.Paragraph>
      )}
      <Form<FreezeSubscriptionRequest>
        id="freeze-form"
        form={form}
        layout="vertical"
        requiredMark="optional"
        onFinish={submit}
      >
        <Form.Item
          name="days"
          label="Số ngày bảo lưu"
          rules={[{ required: true, message: 'Nhập số ngày, từ 1 đến 30' }]}
        >
          <InputNumber<number> min={1} max={30} precision={0} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item
          name="reason"
          label="Lý do"
          rules={[{ required: true, whitespace: true, message: 'Nhập lý do bảo lưu' }]}
        >
          <Input.TextArea maxLength={500} autoSize={{ minRows: 2, maxRows: 4 }} />
        </Form.Item>
      </Form>
    </Modal>
  );
};
