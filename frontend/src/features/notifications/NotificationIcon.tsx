import {
  BellOutlined,
  CalendarOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  CloseCircleOutlined,
  ExclamationCircleOutlined,
  FieldTimeOutlined,
  NotificationOutlined,
  PauseCircleOutlined,
  PlayCircleOutlined,
  StopOutlined,
} from '@ant-design/icons';
import { Avatar, theme } from 'antd';
import type { ReactNode } from 'react';

type Tone = 'success' | 'error' | 'warning' | 'neutral';

/**
 * Biểu tượng theo `Notification.type` (openapi 0.2.3, Q27i). FE chỉ dùng `type` để chọn biểu tượng;
 * loại chưa có trong bảng thì dùng chuông mặc định.
 */
const BY_TYPE: Record<string, { icon: ReactNode; tone: Tone }> = {
  PAYMENT_SUCCESS: { icon: <CheckCircleOutlined />, tone: 'success' },
  PAYMENT_FAILED: { icon: <CloseCircleOutlined />, tone: 'error' },
  APPOINTMENT_PROPOSED: { icon: <CalendarOutlined />, tone: 'neutral' },
  APPOINTMENT_CONFIRMED: { icon: <CalendarOutlined />, tone: 'success' },
  APPOINTMENT_REJECTED: { icon: <CalendarOutlined />, tone: 'error' },
  APPOINTMENT_CANCELLED: { icon: <StopOutlined />, tone: 'error' },
  APPOINTMENT_REMINDER: { icon: <ClockCircleOutlined />, tone: 'neutral' },
  APPOINTMENT_CONFIRM_REMINDER: { icon: <ExclamationCircleOutlined />, tone: 'warning' },
  CLASS_CANCELLED: { icon: <StopOutlined />, tone: 'error' },
  SUBSCRIPTION_FROZEN: { icon: <PauseCircleOutlined />, tone: 'neutral' },
  SUBSCRIPTION_UNFROZEN: { icon: <PlayCircleOutlined />, tone: 'success' },
  SUBSCRIPTION_EXPIRING: { icon: <FieldTimeOutlined />, tone: 'warning' },
  BROADCAST: { icon: <NotificationOutlined />, tone: 'neutral' },
};

export const NotificationIcon = ({ type }: { type: string }) => {
  const { token } = theme.useToken();
  const def = BY_TYPE[type] ?? { icon: <BellOutlined />, tone: 'neutral' as Tone };
  const colors: Record<Tone, [string, string]> = {
    success: [token.colorSuccessBg, token.colorSuccess],
    error: [token.colorErrorBg, token.colorError],
    warning: [token.colorWarningBg, token.colorWarning],
    neutral: [token.colorFillSecondary, token.colorTextSecondary],
  };
  const [bg, fg] = colors[def.tone];
  return <Avatar icon={def.icon} style={{ backgroundColor: bg, color: fg }} aria-hidden />;
};
