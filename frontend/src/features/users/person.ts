import type { Dayjs } from 'dayjs';

/** Thông tin cá nhân sửa được (UpdateMemberRequest, UpdateUserRequest trong openapi). */
export type Person = {
  fullName: string;
  phone: string;
  email: string | null;
  dob: string | null;
  shift?: string | null;
};
export type PersonChanges = Partial<Person>;

export type PersonValues = {
  fullName: string;
  phone: string;
  email?: string;
  dob?: Dayjs | null;
  shift?: string;
};

/** Chỉ gửi field đã đổi (openapi: "Chỉ gửi field muốn đổi"). Ô bỏ trống gửi `null`. */
export const diffPerson = (before: Person, v: PersonValues, withShift: boolean): PersonChanges => {
  const after: Person = {
    fullName: v.fullName.trim(),
    phone: v.phone.trim(),
    email: v.email?.trim() || null,
    dob: v.dob ? v.dob.format('YYYY-MM-DD') : null,
    ...(withShift ? { shift: v.shift?.trim() || null } : {}),
  };
  return Object.fromEntries(
    (Object.keys(after) as (keyof Person)[])
      .filter((k) => after[k] !== (before[k] ?? null))
      .map((k) => [k, after[k]]),
  );
};
