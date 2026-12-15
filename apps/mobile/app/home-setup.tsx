import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  AppError,
  ErrorCode,
  applyInviteSchema,
  createHomeSchema,
} from '@dwellio/shared';
import {
  Button,
  ErrorBanner,
  ScreenContainer,
  SegmentedTabs,
  TextField,
  Typography,
  tokens,
} from '@dwellio/ui';
import { authApi } from '../src/api/auth.api.js';
import { householdApi } from '../src/api/household.api.js';
import { useAuthStore } from '../src/stores/auth.store.js';

type SetupMode = 'create' | 'join';

export default function HomeSetupScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const refreshToken = useAuthStore((state) => state.refreshToken);
  const clearSession = useAuthStore((state) => state.clearSession);

  const [mode, setMode] = useState<SetupMode>('create');
  const [homeName, setHomeName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const createMutation = useMutation({
    mutationFn: householdApi.createHome,
    onSuccess: () => router.replace('/home'),
    onError: (error: unknown) => {
      if (error instanceof AppError && error.code === ErrorCode.CONFLICT) {
        setErrorMessage(t('home.alreadyInHome'));
        return;
      }
      setErrorMessage(t('common.unexpectedError'));
    },
  });

  const joinMutation = useMutation({
    mutationFn: householdApi.applyInvite,
    onSuccess: () => router.replace('/home'),
    onError: (error: unknown) => {
      if (error instanceof AppError && error.code === ErrorCode.NOT_FOUND) {
        setErrorMessage(t('home.invalidInviteCode'));
        return;
      }
      if (error instanceof AppError && error.code === ErrorCode.CONFLICT) {
        setErrorMessage(t('home.alreadyInHome'));
        return;
      }
      setErrorMessage(t('common.unexpectedError'));
    },
  });

  const handleSubmit = () => {
    setErrorMessage(null);
    if (mode === 'create') {
      const parsed = createHomeSchema.safeParse({ name: homeName });
      if (!parsed.success) {
        setErrorMessage(t('auth.validationError'));
        return;
      }
      createMutation.mutate(parsed.data);
      return;
    }

    const parsed = applyInviteSchema.safeParse({ inviteCode });
    if (!parsed.success) {
      setErrorMessage(t('auth.validationError'));
      return;
    }
    joinMutation.mutate(parsed.data);
  };

  const handleSignOut = async () => {
    if (refreshToken !== null) {
      try {
        await authApi.logout({ refreshToken });
      } catch {
        // best-effort logout
      }
    }
    await clearSession();
    router.replace('/login');
  };

  return (
    <ScreenContainer
      footer={
        <Pressable onPress={() => void handleSignOut()} style={styles.linkWrap}>
          <Text style={styles.linkStrong}>{t('common.signOutAccount')}</Text>
        </Pressable>
      }
    >
      <Typography variant="title">{t('home.setupTitle')}</Typography>
      <Typography variant="subtitle">{t('home.setupSubtitle')}</Typography>

      <SegmentedTabs<SetupMode>
        value={mode}
        onChange={(next) => {
          setErrorMessage(null);
          setMode(next);
        }}
        options={[
          { value: 'create', label: t('home.tabCreate') },
          { value: 'join', label: t('home.tabJoin') },
        ]}
      />

      {errorMessage !== null ? <ErrorBanner message={errorMessage} /> : null}

      {mode === 'create' ? (
        <TextField
          label={t('home.nameLabel')}
          value={homeName}
          onChangeText={setHomeName}
          placeholder={t('home.namePlaceholder')}
          autoCapitalize="words"
        />
      ) : (
        <TextField
          label={t('home.inviteCodeLabel')}
          value={inviteCode}
          onChangeText={setInviteCode}
          placeholder={t('home.inviteCodePlaceholder')}
          autoCapitalize="characters"
        />
      )}

      <Button
        label={mode === 'create' ? t('home.createAction') : t('home.joinAction')}
        onPress={handleSubmit}
        loading={createMutation.isPending || joinMutation.isPending}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  linkWrap: {
    alignItems: 'center',
    paddingVertical: tokens.spacing.sm,
  },
  linkStrong: {
    fontFamily: tokens.typography.fontFamily.bold,
    fontSize: tokens.typography.size.sm,
    color: tokens.colors.primary,
  },
});
