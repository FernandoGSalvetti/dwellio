import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppError, ErrorCode } from '@dwellio/shared';
import { tokens } from '@dwellio/ui';
import { householdApi } from '../src/api/household.api.js';
import { useAuthStore } from '../src/stores/auth.store.js';

export default function IndexScreen() {
  const router = useRouter();
  const accessToken = useAuthStore((state) => state.accessToken);

  useEffect(() => {
    if (accessToken === null) {
      router.replace('/login');
      return;
    }

    let cancelled = false;
    void (async () => {
      try {
        await householdApi.getHome();
        if (!cancelled) {
          router.replace('/home');
        }
      } catch (error: unknown) {
        if (cancelled) {
          return;
        }
        if (error instanceof AppError && error.code === ErrorCode.NOT_FOUND) {
          router.replace('/home-setup');
          return;
        }
        router.replace('/login');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [accessToken, router]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={tokens.colors.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: tokens.colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
