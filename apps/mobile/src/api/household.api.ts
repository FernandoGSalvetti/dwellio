import type {
  ApplyInviteInput,
  CreateHomeInput,
  HouseholdDto,
} from '@dwellio/shared';
import { apiClient } from './auth.api.js';

export const householdApi = {
  getHome: () => apiClient.request<HouseholdDto>('/home', { method: 'GET' }),

  createHome: (input: CreateHomeInput) =>
    apiClient.request<HouseholdDto>('/home', {
      method: 'POST',
      body: input,
    }),

  applyInvite: (input: ApplyInviteInput) =>
    apiClient.request<HouseholdDto>('/home/invites/apply', {
      method: 'POST',
      body: input,
    }),
};
