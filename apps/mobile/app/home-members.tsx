import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  Avatar,
  Button,
  Card,
  ChipButton,
  ErrorBanner,
  ScreenContainer,
  Typography,
  tokens,
} from '@dwellio/ui';
import { authApi } from '../src/api/auth.api';
import { householdApi } from '../src/api/household.api';
import { useAuthStore } from '../src/stores/auth.store';

export default function HomeMembersScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const refreshToken = useAuthStore((state) => state.refreshToken);
  const clearSession = useAuthStore((state) => state.clearSession);

  const { data: household, isLoading, isError } = useQuery({
    queryKey: ['home'],
    queryFn: householdApi.getHome,
  });

  const regenerateMutation = useMutation({
    mutationFn: householdApi.regenerateInvite,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['home'] });
    },
  });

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
        <Button
          label={t('common.signOut')}
          variant="outline"
          onPress={() => void handleSignOut()}
        />
      }
    >
      <View style={styles.header}>
        <Typography variant="title">
          {household?.name ?? t('home.manageHome')}
        </Typography>
        <ChipButton label={t('common.back')} onPress={() => router.back()} />
      </View>

      {isLoading ? (
        <ActivityIndicator size="large" color={tokens.colors.primary} />
      ) : isError || household === undefined ? (
        <ErrorBanner message={t('common.unexpectedError')} />
      ) : (
        <>
          <Card>
            <Typography variant="label">{t('home.inviteCodeLabel')}</Typography>
            <View style={styles.codeBox}>
              <Typography variant="code">{household.inviteCode}</Typography>
            </View>
            <View style={styles.regenWrap}>
              <Button
                label={t('home.regenerateCode')}
                variant="outline"
                loading={regenerateMutation.isPending}
                onPress={() => regenerateMutation.mutate()}
              />
            </View>
          </Card>

          <Card>
            <Typography variant="label">
              {t('home.membersTitle', { count: household.members.length })}
            </Typography>
            {household.members.map((member, index) => (
              <View
                key={member.id}
                style={[
                  styles.memberRow,
                  index === household.members.length - 1 ? styles.lastMember : null,
                ]}
              >
                <Avatar name={member.name} />
                <Typography variant="body">{member.name}</Typography>
              </View>
            ))}
          </Card>
        </>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: tokens.spacing.md,
  },
  codeBox: {
    backgroundColor: tokens.colors.primarySoft,
    borderRadius: tokens.radius.md,
    paddingVertical: 10,
    marginTop: tokens.spacing.xs,
  },
  regenWrap: {
    marginTop: tokens.spacing.md,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.spacing.sm,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: tokens.colors.divider,
  },
  lastMember: {
    borderBottomWidth: 0,
  },
});
