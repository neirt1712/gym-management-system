import type { GymClass } from './api';

/**
 * Trạng thái nút của một lớp với hội viên đang xem. Chỉ so các giá trị BE trả về (`myEnrollment`, `availableSlots`,
 * `startsAt`, `cancelDeadline`), không tự tính ngày. BE vẫn kiểm lại và trả mã lỗi nếu điều kiện đã đổi.
 */
export type ClassAction = { kind: 'ENROLL' } | { kind: 'CANCEL' } | { kind: 'DISABLED'; reason: string };

export const classActionFor = (c: GymClass, now: Date = new Date()): ClassAction => {
  if (c.status === 'CANCELLED') return { kind: 'DISABLED', reason: 'Lớp đã hủy' };
  const started = new Date(c.startsAt).getTime() <= now.getTime();
  if (c.myEnrollment) {
    if (new Date(c.cancelDeadline).getTime() <= now.getTime())
      return { kind: 'DISABLED', reason: started ? 'Lớp đã bắt đầu' : 'Đã quá hạn hủy' };
    return { kind: 'CANCEL' };
  }
  if (started) return { kind: 'DISABLED', reason: 'Lớp đã bắt đầu' };
  if (c.availableSlots <= 0) return { kind: 'DISABLED', reason: 'Lớp đã đủ chỗ' };
  return { kind: 'ENROLL' };
};
