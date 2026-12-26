import type { AuthUser } from '../../common/http/request-context';
import { allowedActions, type ActionContext } from './allowed-actions';

const member: AuthUser = { id: 'u-member', role: 'MEMBER', tokenVersion: 0 };
const trainer: AuthUser = { id: 'u-trainer', role: 'TRAINER', tokenVersion: 0 };
const otherMember: AuthUser = { id: 'u-other', role: 'MEMBER', tokenVersion: 0 };
const staff: AuthUser = { id: 'u-staff', role: 'STAFF', tokenVersion: 0 };
const admin: AuthUser = { id: 'u-admin', role: 'ADMIN', tokenVersion: 0 };

const now = new Date('2026-11-10T10:00:00+07:00');
const base: ActionContext = {
  status: 'PENDING',
  startsAt: new Date('2026-11-12T18:00:00+07:00'),
  endsAt: new Date('2026-11-12T19:00:00+07:00'),
  memberUserId: member.id,
  trainerUserId: trainer.id,
};

describe('UC16 allowedActions', () => {
  it('PENDING: PT được ACCEPT, REJECT; hội viên được CANCEL', () => {
    expect(allowedActions(trainer, base, now)).toEqual(['ACCEPT', 'REJECT']);
    expect(allowedActions(member, base, now)).toEqual(['CANCEL']);
  });

  it('PENDING đã qua giờ bắt đầu: PT chỉ còn REJECT, hội viên không còn CANCEL', () => {
    const late = new Date('2026-11-12T18:05:00+07:00');
    expect(allowedActions(trainer, base, late)).toEqual(['REJECT']);
    expect(allowedActions(member, base, late)).toEqual([]);
  });

  it('CONFIRMED chưa tới giờ: hai bên được CANCEL', () => {
    const ctx: ActionContext = { ...base, status: 'CONFIRMED' };
    expect(allowedActions(member, ctx, now)).toEqual(['CANCEL']);
    expect(allowedActions(trainer, ctx, now)).toEqual(['CANCEL']);
  });

  it('UC18 CONFIRMED đã qua giờ kết thúc: PT và Admin được COMPLETE; hội viên không', () => {
    const ctx: ActionContext = { ...base, status: 'CONFIRMED' };
    const later = new Date('2026-11-12T19:30:00+07:00');
    expect(allowedActions(trainer, ctx, later)).toEqual(['COMPLETE']);
    expect(allowedActions(admin, ctx, later)).toEqual(['COMPLETE']);
    expect(allowedActions(member, ctx, later)).toEqual([]);
  });

  it('Staff, người ngoài lịch và lịch đã kết thúc không có hành động nào', () => {
    expect(allowedActions(staff, base, now)).toEqual([]);
    expect(allowedActions(otherMember, base, now)).toEqual([]);
    expect(allowedActions(trainer, { ...base, status: 'CANCELLED' }, now)).toEqual([]);
  });
});
