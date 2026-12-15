import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { AppError, ErrorCode, registerSchema } from '@dwellio/shared';
import {
  Button,
  ErrorBanner,
  ScreenContainer,
  TextField,
  Typography,
  tokens,
} from '@dwellio/ui';
import { authApi } from '../src/api/auth.api.js';
import { useAuthStore } from '../src/stores/auth.store.js';

export default function RegisterScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const setSession = useAuthStore((state) => state.setSession);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const registerMutation = useMutation({
    mutationFn: authApi.register,
    onSuccess: async (session) => {
      await setSession(session.user, {
        accessToken: session.accessToken,
        refreshToken: session.refreshToken,
      });
      router.replace('/');
    },
    onError: (error: unknown) => {
      if (error instanceof AppError && error.code === ErrorCode.CONFLICT) {
        setErrorMessage(t('auth.emailAlreadyUsed'));
        return;
      }
      setErrorMessage(t('common.unexpectedError'));
    },
  });

  const handleSubmit = () => {
    setErrorMessage(null);
    const parsed = registerSchema.safeParse({ name, email, password });
    if (!parsed.success) {
      setErrorMessage(t('auth.validationError'));
      return;
    }
    registerMutation.mutate(parsed.data);
  };

  return (
    <ScreenContainer
      footer={
        <Pressable onPress={() => router.replace('/login')} style={styles.linkWrap}>
          <Text style={styles.linkText}>
            {t('auth.hasAccount')}{' '}
            <Text style={styles.linkStrong}>{t('auth.loginAction')}</Text>
          </Text>
        </Pressable>
      }
    >
      <Typography variant="brand">{t('brand')}</Typography>
      <Typography variant="title">{t('auth.registerTitle')}</Typography>
      <Typography variant="subtitle">{t('auth.registerSubtitle')}</Typography>

      {errorMessage !== null ? <ErrorBanner message={errorMessage} /> : null}

      <TextField
        label={t('auth.nameLabel')}
        value={name}
        onChangeText={setName}
        placeholder={t('auth.namePlaceholder')}
        autoCapitalize="words"
      />
      <TextField
        label={t('auth.emailLabel')}
        value={email}
        onChangeText={setEmail}
        placeholder={t('auth.emailPlaceholder')}
        keyboardType="email-address"
      />
      <TextField
        label={t('auth.passwordMinLabel')}
        value={password}
        onChangeText={setPassword}
        placeholder={t('auth.passwordPlaceholder')}
        secureTextEntry
      />

      <Button
        label={t('auth.registerAction')}
        onPress={handleSubmit}
        loading={registerMutation.isPending}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  linkWrap: {
    alignItems: 'center',
    paddingVertical: tokens.spacing.sm,
  },
  linkText: {
    fontFamily: tokens.typography.fontFamily.regular,
    fontSize: tokens.typography.size.sm,
    color: tokens.colors.muted,
  },
  linkStrong: {
    fontFamily: tokens.typography.fontFamily.bold,
    color: tokens.colors.primary,
  },
});
