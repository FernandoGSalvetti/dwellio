import { useEffect } from 'react';
import { Platform } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import * as Notifications from 'expo-notifications';
import { pushApi } from '../api/push.api';

export const usePushNotifications = (enabled: boolean): void => {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!enabled || Platform.OS === 'web') {
      return;
    }

    let cancelled = false;

    void (async () => {
      try {
        const { status: existingStatus } =
          await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;
        if (existingStatus !== 'granted') {
          const { status } = await Notifications.requestPermissionsAsync();
          finalStatus = status;
        }
        if (finalStatus !== 'granted' || cancelled) {
          return;
        }

        const tokenData = await Notifications.getExpoPushTokenAsync();
        if (!cancelled && tokenData.data.length > 0) {
          await pushApi.register(tokenData.data);
        }
      } catch {
        // Best-effort: simulators or denied permissions do not block app usage
      }
    })();

    const subscription = Notifications.addNotificationResponseReceivedListener(
      () => {
        void queryClient.invalidateQueries({ queryKey: ['tasks'] });
      },
    );

    return () => {
      cancelled = true;
      subscription.remove();
    };
  }, [enabled, queryClient]);
};
