import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { AppError, ErrorCode, loginSchema } from '@dwellio/shared';
import {
  Button,
  ErrorBanner,
  LinkText,
  ScreenContainer,
  TextField,
  Typography,
} from '@dwellio/ui';
import { authApi } from '../src/api/auth.api';
import { useAuthStore } from '../src/stores/auth.store';

export default function LoginScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const setSession = useAuthStore((state) => state.setSession);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loginMutation = useMutation({
    mutationFn: authApi.login,
    onSuccess: async (session) => {
      await setSession(session.user, {
        accessToken: session.accessToken,
        refreshToken: session.refreshToken,
      });
      router.replace('/');
    },
    onError: (error: unknown) => {
      if (error instanceof AppError && error.code === ErrorCode.UNAUTHORIZED) {
        setErrorMessage(t('auth.invalidCredentials'));
        return;
      }
      setErrorMessage(t('common.unexpectedError'));
    },
  });

  const handleSubmit = () => {
    setErrorMessage(null);
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setErrorMessage(t('auth.validationError'));
      return;
    }
    loginMutation.mutate(parsed.data);
  };

  return (
    <ScreenContainer
      footer={
        <LinkText
          prefix={t('auth.noAccount')}
          actionLabel={t('auth.registerAction')}
          onPress={() => router.replace('/register')}
        />
      }
    >
      <Typography variant="brand">{t('brand')}</Typography>
      <Typography variant="title">{t('auth.loginTitle')}</Typography>
      <Typography variant="subtitle">{t('auth.loginSubtitle')}</Typography>

      {errorMessage !== null ? <ErrorBanner message={errorMessage} /> : null}

      <TextField
        label={t('auth.emailLabel')}
        value={email}
        onChangeText={setEmail}
        placeholder={t('auth.emailPlaceholder')}
        keyboardType="email-address"
      />
      <TextField
        label={t('auth.passwordLabel')}
        value={password}
        onChangeText={setPassword}
        placeholder={t('auth.passwordPlaceholder')}
        secureTextEntry
        showPasswordToggle
        showPasswordLabel={t('auth.showPassword')}
        hidePasswordLabel={t('auth.hidePassword')}
      />

      <Button
        label={t('auth.loginAction')}
        onPress={handleSubmit}
        loading={loginMutation.isPending}
      />
    </ScreenContainer>
  );
}
