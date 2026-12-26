import { App, Button, Form, Input, Modal, Radio, Space } from 'antd';
import { useState } from 'react';
import { ApiErrorAlert } from '../../../app/feedback/ApiErrorAlert';
import { space } from '../../../theme/tokens';
import {
  useAcceptAppointment,
  useCancelAppointment,
  useCompleteAppointment,
  useRejectAppointment,
  type Appointment,
} from '../api';

type Dialog = 'REJECT' | 'CANCEL' | 'COMPLETE' | null;
type Values = { reason?: string; note?: string; result?: 'COMPLETED' | 'NO_SHOW' };

const TITLE: Record<Exclude<Dialog, null>, string> = {
  REJECT: 'Từ chối lịch này?',
  CANCEL: 'Hủy lịch này?',
  COMPLETE: 'Xác nhận buổi tập',
};
const OK_TEXT: Record<Exclude<Dialog, null>, string> = {
  REJECT: 'Từ chối',
  CANCEL: 'Hủy lịch',
  COMPLETE: 'Xác nhận',
};

type Props = { appointment: Appointment };

/**
 * UC16, UC18 Nút theo `allowedActions` do BE tính cho người đang xem:
 * PT đồng ý hoặc từ chối lịch chờ; hội viên hoặc PT hủy trước giờ bắt đầu; PT, Admin xác nhận buổi đã qua.
 * Khóa nút khi đang gửi.
 */
export const AppointmentActions = ({ appointment: a }: Props) => {
  const { message } = App.useApp();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [form] = Form.useForm<Values>();
  const accept = useAcceptAppointment();
  const reject = useRejectAppointment();
  const cancel = useCancelAppointment();
  const complete = useCompleteAppointment();
  const busy = accept.isPending || reject.isPending || cancel.isPending || complete.isPending;
  const dialogError = reject.error ?? cancel.error ?? complete.error;
  const can = (action: Appointment['allowedActions'][number]) => a.allowedActions.includes(action);

  const open = (d: Exclude<Dialog, null>) => {
    reject.reset();
    cancel.reset();
    complete.reset();
    form.resetFields();
    setDialog(d);
  };
  const done = (text: string) => {
    void message.success(text);
    setDialog(null);
  };

  const submit = (v: Values) => {
    const note = v.note?.trim() || null;
    if (dialog === 'REJECT') {
      reject.mutate(
        { id: a.id, reason: (v.reason ?? '').trim() },
        { onSuccess: () => done('Đã từ chối lịch') },
      );
    } else if (dialog === 'CANCEL') {
      cancel.mutate({ id: a.id, reason: v.reason?.trim() || null }, { onSuccess: () => done('Đã hủy lịch') });
    } else if (dialog === 'COMPLETE') {
      complete.mutate(
        { id: a.id, result: v.result ?? 'COMPLETED', note },
        { onSuccess: () => done('Đã xác nhận buổi tập') },
      );
    }
  };

  if (a.allowedActions.length === 0) return null;

  return (
    <>
      <Space wrap>
        {can('ACCEPT') && (
          <Button
            type="primary"
            loading={accept.isPending}
            disabled={busy}
            onClick={() => accept.mutate(a.id, { onSuccess: () => void message.success('Đã đồng ý lịch') })}
          >
            Đồng ý
          </Button>
        )}
        {can('REJECT') && (
          <Button danger disabled={busy} onClick={() => open('REJECT')}>
            Từ chối
          </Button>
        )}
        {can('COMPLETE') && (
          <Button type="primary" disabled={busy} onClick={() => open('COMPLETE')}>
            Xác nhận buổi tập
          </Button>
        )}
        {can('CANCEL') && (
          <Button danger disabled={busy} onClick={() => open('CANCEL')}>
            Hủy lịch
          </Button>
        )}
      </Space>
      {accept.isError && (
        <div style={{ marginTop: space.md }}>
          <ApiErrorAlert error={accept.error} />
        </div>
      )}

      <Modal
        open={!!dialog}
        title={dialog ? TITLE[dialog] : ''}
        okText={dialog ? OK_TEXT[dialog] : ''}
        okButtonProps={{
          danger: dialog === 'REJECT' || dialog === 'CANCEL',
          loading: busy,
          htmlType: 'submit',
          form: 'appointment-action',
        }}
        cancelText="Đóng"
        onCancel={() => setDialog(null)}
        destroyOnClose
      >
        {dialogError && <ApiErrorAlert error={dialogError} />}
        <Form id="appointment-action" form={form} layout="vertical" onFinish={submit} requiredMark={false}>
          {dialog === 'REJECT' && (
            <Form.Item
              name="reason"
              label="Lý do"
              rules={[{ required: true, whitespace: true, message: 'Nhập lý do để hội viên biết' }]}
            >
              <Input.TextArea maxLength={500} autoSize={{ minRows: 2 }} />
            </Form.Item>
          )}
          {dialog === 'CANCEL' && (
            <Form.Item name="reason" label="Lý do (không bắt buộc)">
              <Input.TextArea maxLength={500} autoSize={{ minRows: 2 }} />
            </Form.Item>
          )}
          {dialog === 'COMPLETE' && (
            <>
              <Form.Item name="result" label="Kết quả" initialValue="COMPLETED">
                <Radio.Group>
                  <Radio value="COMPLETED">Đã tập</Radio>
                  <Radio value="NO_SHOW">Vắng mặt (vẫn trừ 1 buổi)</Radio>
                </Radio.Group>
              </Form.Item>
              <Form.Item name="note" label="Ghi chú">
                <Input.TextArea maxLength={500} autoSize={{ minRows: 2 }} />
              </Form.Item>
            </>
          )}
        </Form>
      </Modal>
    </>
  );
};
