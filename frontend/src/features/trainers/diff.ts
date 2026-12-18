import type { Trainer, UpdateTrainerRequest } from './api';

export type TrainerValues = {
  fullName: string;
  specialties: string[];
  bio?: string;
  experienceYears?: number | null;
  status: Trainer['status'];
};

/** Chỉ gửi field đã đổi (openapi). */
export const diffTrainer = (t: Trainer, v: TrainerValues): UpdateTrainerRequest => {
  const body: UpdateTrainerRequest = {};
  const fullName = v.fullName.trim();
  const specialties = v.specialties.map((s) => s.trim()).filter(Boolean);
  const bio = v.bio?.trim() || null;
  const years = v.experienceYears ?? null;
  if (fullName !== t.fullName) body.fullName = fullName;
  if (specialties.join('\n') !== t.specialties.join('\n')) body.specialties = specialties;
  if (bio !== t.bio) body.bio = bio;
  if (years !== t.experienceYears) body.experienceYears = years;
  if (v.status !== t.status) body.status = v.status;
  return body;
};
