import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { createTaskSchema, updateTaskSchema } from '@dwellio/shared';
import {
  Button,
  ChipButton,
  ErrorBanner,
  ScreenContainer,
  TextField,
  Typography,
  tokens,
} from '@dwellio/ui';
import { householdApi } from '../src/api/household.api';
import { tasksApi } from '../src/api/tasks.api';
import { resolveLocale } from '../src/i18n';
import { formatDueInput, parseDueInput } from '../src/lib/date-utils';

export default function TaskFormScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { taskId } = useLocalSearchParams<{ taskId?: string }>();
  const isEditing = typeof taskId === 'string' && taskId.length > 0;
  const locale = resolveLocale(i18n.language);

  const { data: household } = useQuery({
    queryKey: ['home'],
    queryFn: householdApi.getHome,
  });

  const { data: allTasks } = useQuery({
    queryKey: ['tasks', 'all'],
    queryFn: () => tasksApi.list(false),
    enabled: isEditing,
  });

  const [title, setTitle] = useState('');
  const [assignedToUserId, setAssignedToUserId] = useState('');
  const [dueInput, setDueInput] = useState(() => {
    const oneHourLater = new Date(Date.now() + 60 * 60 * 1000);
    return formatDueInput(oneHourLater, locale);
  });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isEditing && assignedToUserId.length === 0 && household?.members[0]) {
      setAssignedToUserId(household.members[0].id);
    }
  }, [isEditing, assignedToUserId, household]);

  useEffect(() => {
    if (!isEditing || allTasks === undefined) {
      return;
    }
    const existing = allTasks.find((task) => task.id === taskId);
    if (existing !== undefined) {
      setTitle(existing.title);
      setAssignedToUserId(existing.assignedToUserId);
      setDueInput(formatDueInput(new Date(existing.dueAt), locale));
    }
  }, [isEditing, taskId, allTasks, locale]);

  const saveMutation = useMutation({
    mutationFn: async (payload: {
      title: string;
      dueAt: string;
      assignedToUserId: string;
    }) => {
      if (isEditing && taskId !== undefined) {
        return tasksApi.update(taskId, payload);
      }
      return tasksApi.create(payload);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['tasks'] });
      router.back();
    },
    onError: () => {
      setErrorMessage(t('common.unexpectedError'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => tasksApi.remove(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['tasks'] });
      router.back();
    },
    onError: () => {
      setErrorMessage(t('common.unexpectedError'));
    },
  });

  const handleSave = () => {
    setErrorMessage(null);
    const dueAt = parseDueInput(dueInput, locale);
    if (dueAt === null) {
      setErrorMessage(t('tasks.invalidDate'));
      return;
    }

    const candidate = { title, dueAt, assignedToUserId };
    const parsed = isEditing
      ? updateTaskSchema.safeParse(candidate)
      : createTaskSchema.safeParse(candidate);

    if (!parsed.success) {
      setErrorMessage(t('auth.validationError'));
      return;
    }

    saveMutation.mutate(candidate);
  };

  return (
    <ScreenContainer
      footer={
        <View style={styles.footerActions}>
          <Button
            label={t('tasks.saveAction')}
            onPress={handleSave}
            loading={saveMutation.isPending}
          />
          {isEditing && taskId !== undefined ? (
            <Button
              label={t('tasks.deleteAction')}
              variant="outline"
              loading={deleteMutation.isPending}
              onPress={() => deleteMutation.mutate(taskId)}
            />
          ) : null}
        </View>
      }
    >
      <View style={styles.header}>
        <Typography variant="title">
          {isEditing ? t('tasks.editTitle') : t('tasks.createTitle')}
        </Typography>
        <ChipButton label={t('common.back')} onPress={() => router.back()} />
      </View>

      {errorMessage !== null ? <ErrorBanner message={errorMessage} /> : null}

      <TextField
        label={t('tasks.titleLabel')}
        value={title}
        onChangeText={setTitle}
        placeholder={t('tasks.titlePlaceholder')}
        autoCapitalize="sentences"
      />

      <Typography variant="label">{t('tasks.assigneeLabel')}</Typography>
      <View style={styles.chips}>
        {(household?.members ?? []).map((member) => (
          <ChipButton
            key={member.id}
            label={member.name}
            selected={member.id === assignedToUserId}
            onPress={() => setAssignedToUserId(member.id)}
          />
        ))}
      </View>

      <TextField
        label={t('tasks.dueLabel')}
        value={dueInput}
        onChangeText={setDueInput}
        placeholder={t('tasks.duePlaceholder')}
      />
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
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: tokens.spacing.sm,
    marginBottom: tokens.spacing.md,
  },
  footerActions: {
    gap: tokens.spacing.sm,
  },
});
