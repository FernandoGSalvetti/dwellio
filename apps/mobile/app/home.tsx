import { useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  Button,
  Card,
  ChipButton,
  ErrorBanner,
  ScreenContainer,
  SegmentedTabs,
  TaskItemCard,
  Typography,
  tokens,
} from '@dwellio/ui';
import { householdApi } from '../src/api/household.api';
import { tasksApi } from '../src/api/tasks.api';
import { usePushNotifications } from '../src/hooks/use-push-notifications';
import { resolveLocale } from '../src/i18n';
import { formatDueDisplay, isTaskOverdue } from '../src/lib/date-utils';

type TaskFilter = 'all' | 'mine';

export default function HomeScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<TaskFilter>('all');
  const locale = resolveLocale(i18n.language);

  usePushNotifications(true);

  const { data: household } = useQuery({
    queryKey: ['home'],
    queryFn: householdApi.getHome,
  });

  const {
    data: tasks = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['tasks', filter],
    queryFn: () => tasksApi.list(filter === 'mine'),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, completed }: { id: string; completed: boolean }) =>
      tasksApi.update(id, { completed }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });

  const memberNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const member of household?.members ?? []) {
      map.set(member.id, member.name);
    }
    return map;
  }, [household]);

  return (
    <ScreenContainer
      footer={
        <Button
          label={t('tasks.newTask')}
          onPress={() => router.push('/task-form')}
        />
      }
    >
      <View style={styles.header}>
        <Typography variant="title">
          {household?.name ?? t('brand')}
        </Typography>
        <ChipButton
          label={t('home.manageHome')}
          selected
          onPress={() => router.push('/home-members')}
        />
      </View>

      <SegmentedTabs<TaskFilter>
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'all', label: t('tasks.tabAll') },
          { value: 'mine', label: t('tasks.tabMine') },
        ]}
      />

      {isLoading ? (
        <ActivityIndicator size="large" color={tokens.colors.primary} />
      ) : isError ? (
        <ErrorBanner message={t('common.unexpectedError')} />
      ) : tasks.length === 0 ? (
        <Card>
          <Typography variant="title">{t('tasks.emptyTitle')}</Typography>
          <Typography variant="subtitle">{t('tasks.emptySubtitle')}</Typography>
        </Card>
      ) : (
        tasks.map((task) => {
          const completed = task.completedAt !== null;
          const overdue = isTaskOverdue(task.dueAt, task.completedAt);
          return (
            <TaskItemCard
              key={task.id}
              title={task.title}
              assigneeName={memberNameById.get(task.assignedToUserId) ?? '—'}
              dueLabel={
                completed
                  ? t('tasks.completedBadge')
                  : formatDueDisplay(task.dueAt, locale)
              }
              completed={completed}
              overdue={overdue}
              onToggleComplete={() =>
                toggleMutation.mutate({ id: task.id, completed: !completed })
              }
              onPress={() => router.push(`/task-form?taskId=${task.id}`)}
            />
          );
        })
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: tokens.spacing.sm,
    marginBottom: tokens.spacing.md,
  },
});
