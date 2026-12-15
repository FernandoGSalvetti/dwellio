import { z } from 'zod';
import { nonEmptyStringSchema } from './common.dto.js';

export const createHomeSchema = z.object({
  name: nonEmptyStringSchema.max(120),
});

export const applyInviteSchema = z.object({
  inviteCode: nonEmptyStringSchema.max(32).transform((code) => code.toUpperCase()),
});

export type CreateHomeInput = z.infer<typeof createHomeSchema>;
export type ApplyInviteInput = z.infer<typeof applyInviteSchema>;

export interface HouseholdMemberDto {
  id: string;
  name: string;
}

export interface HouseholdDto {
  id: string;
  name: string;
  inviteCode: string;
  members: HouseholdMemberDto[];
}

export interface InviteCodeResponseDto {
  inviteCode: string;
}
