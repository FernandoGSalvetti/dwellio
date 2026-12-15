import type {
  ApplyInviteInput,
  CreateHomeInput,
  HouseholdDto,
  InviteCodeResponseDto,
} from '@dwellio/shared';
import { apiClient } from './auth.api';

export const householdApi = {
  getHome: () => apiClient.request<HouseholdDto>('/home', { method: 'GET' }),

  createHome: (input: CreateHomeInput) =>
    apiClient.request<HouseholdDto>('/home', {
      method: 'POST',
      body: input,
    }),

  regenerateInvite: () =>
    apiClient.request<InviteCodeResponseDto>('/home/invites', {
      method: 'POST',
    }),

  applyInvite: (input: ApplyInviteInput) =>
    apiClient.request<HouseholdDto>('/home/invites/apply', {
      method: 'POST',
      body: input,
    }),
};
