import { describe, expect, it } from 'vitest';
import type { GymClass } from './api';
import { classActionFor } from './rules';

const NOW = new Date('2026-12-06T10:00:00+07:00');
const base: GymClass = {
  id: 'c1',
  name: 'Yoga buổi tối',
  description: null,
  trainer: { id: 't1', fullName: 'PT Yoga', avatarUrl: null },
  capacity: 15,
  enrolledCount: 3,
  availableSlots: 12,
  startsAt: '2026-12-06T19:00:00+07:00',
  endsAt: '2026-12-06T20:00:00+07:00',
  cancelBeforeMinutes: 120,
  cancelDeadline: '2026-12-06T17:00:00+07:00',
  status: 'SCHEDULED',
  myEnrollment: null,
};
const enrolled = { ...base, myEnrollment: { id: 'e1', createdAt: '2026-12-05T09:00:00+07:00' } };

describe('classActionFor (UC37)', () => {
  it('chưa đăng ký, còn chỗ, chưa bắt đầu thì cho đăng ký', () => {
    expect(classActionFor(base, NOW)).toEqual({ kind: 'ENROLL' });
  });

  it('hết chỗ thì khóa nút', () => {
    expect(classActionFor({ ...base, availableSlots: 0 }, NOW)).toEqual({
      kind: 'DISABLED',
      reason: 'Lớp đã đủ chỗ',
    });
  });

  it('đã đăng ký, còn trước hạn hủy thì cho hủy', () => {
    expect(classActionFor(enrolled, NOW)).toEqual({ kind: 'CANCEL' });
  });

  it('đã đăng ký, quá hạn hủy thì khóa nút', () => {
    expect(classActionFor(enrolled, new Date('2026-12-06T18:00:00+07:00'))).toEqual({
      kind: 'DISABLED',
      reason: 'Đã quá hạn hủy',
    });
  });

  it('lớp đã hủy hoặc đã bắt đầu thì không đăng ký được', () => {
    expect(classActionFor({ ...base, status: 'CANCELLED' }, NOW).kind).toBe('DISABLED');
    expect(classActionFor(base, new Date('2026-12-06T19:30:00+07:00'))).toEqual({
      kind: 'DISABLED',
      reason: 'Lớp đã bắt đầu',
    });
  });
});
