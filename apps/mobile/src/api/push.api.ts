import type { PushTokenResponseDto } from '@dwellio/shared';
import { apiClient } from './auth.api';

export const pushApi = {
  register: (expoPushToken: string) =>
    apiClient.request<PushTokenResponseDto>('/me/push-tokens', {
      method: 'POST',
      body: { expoPushToken },
    }),
};
