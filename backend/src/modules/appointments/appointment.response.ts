import type { Prisma } from '@prisma/client';
import type { AuthUser } from '../../common/http/request-context';
import { toVnDateTime } from '../members/member.response';
import { toMemberRef, toUserRef } from '../orders/order.response';
import { allowedActions } from './allowed-actions';

export const APPOINTMENT_INCLUDE = {
  member: { include: { user: true } },
  trainer: { include: { user: true } },
  subscription: { select: { id: true, packageName: true, sessionMinutes: true } },
  completer: true,
} satisfies Prisma.AppointmentInclude;

export type AppointmentEntity = Prisma.AppointmentGetPayload<{ include: typeof APPOINTMENT_INCLUDE }>;

/** Lịch PT trả về cho client; `allowedActions` tính cho người gọi. */
export const toAppointmentResponse = (a: AppointmentEntity, user: AuthUser, now: Date = new Date()) => ({
  id: a.id,
  member: toMemberRef(a.member),
  trainer: { id: a.trainer.id, fullName: a.trainer.user.fullName },
  subscription: { id: a.subscription.id, packageName: a.subscription.packageName },
  status: a.status,
  startsAt: toVnDateTime(a.startsAt),
  endsAt: toVnDateTime(a.endsAt),
  note: a.note,
  completedBy: a.completer ? toUserRef(a.completer) : null,
  completedAt: a.completedAt ? toVnDateTime(a.completedAt) : null,
  allowedActions: allowedActions(
    user,
    {
      status: a.status,
      startsAt: a.startsAt,
      endsAt: a.endsAt,
      memberUserId: a.member.userId,
      trainerUserId: a.trainer.userId,
    },
    now,
  ),
});
