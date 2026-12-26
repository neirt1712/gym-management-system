import type { AppointmentStatus } from '@prisma/client';
import type { AuthUser } from '../../common/http/request-context';

export type AppointmentAction = 'ACCEPT' | 'REJECT' | 'CANCEL' | 'COMPLETE';

export type ActionContext = {
  status: AppointmentStatus;
  startsAt: Date;
  endsAt: Date;
  memberUserId: string;
  trainerUserId: string;
};

/**
 * Hành động người gọi được làm với một lịch PT (UC16, UC18, rut-gon-20uc.md mục 4):
 * - PENDING: PT của lịch ACCEPT, REJECT; hội viên của lịch CANCEL (trước giờ bắt đầu);
 * - CONFIRMED, chưa tới giờ bắt đầu: hội viên hoặc PT của lịch CANCEL;
 * - CONFIRMED, đã qua giờ kết thúc: PT của lịch hoặc ADMIN COMPLETE;
 * - còn lại (gồm STAFF): [].
 */
export const allowedActions = (
  user: AuthUser,
  ctx: ActionContext,
  now: Date = new Date(),
): AppointmentAction[] => {
  const isMember = user.role === 'MEMBER' && user.id === ctx.memberUserId;
  const isTrainer = user.role === 'TRAINER' && user.id === ctx.trainerUserId;
  const beforeStart = now < ctx.startsAt;
  const actions: AppointmentAction[] = [];

  if (ctx.status === 'PENDING') {
    if (isTrainer) actions.push('ACCEPT', 'REJECT');
    if (isMember && beforeStart) actions.push('CANCEL');
  }
  if (ctx.status === 'CONFIRMED') {
    if ((isMember || isTrainer) && beforeStart) actions.push('CANCEL');
    if (now >= ctx.endsAt && (isTrainer || user.role === 'ADMIN')) actions.push('COMPLETE');
  }
  return actions;
};
