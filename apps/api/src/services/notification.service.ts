import type { NotificationRepository } from '../repositories/notification.repository.js';
import type { PushMessage, PushProvider } from './expo-push.provider.js';

export interface NotificationLogger {
  info(obj: Record<string, unknown>, msg: string): void;
  error(obj: Record<string, unknown>, msg: string): void;
}

export interface DispatchSummary {
  checked: number;
  notified: number;
  skippedNoTokens: number;
  failed: number;
}

const MS_PER_MINUTE = 60_000;

export class NotificationService {
  constructor(
    private readonly notificationRepository: NotificationRepository,
    private readonly pushProvider: PushProvider,
    private readonly leadMinutes: number,
    private readonly logger: NotificationLogger,
  ) {}

  public async dispatchDueTasks(now: Date = new Date()): Promise<DispatchSummary> {
    const cutoff = new Date(now.getTime() + this.leadMinutes * MS_PER_MINUTE);
    const dueTasks = await this.notificationRepository.findDueUnnotifiedTasks(cutoff);

    const summary: DispatchSummary = {
      checked: dueTasks.length,
      notified: 0,
      skippedNoTokens: 0,
      failed: 0,
    };

    if (dueTasks.length === 0) {
      return summary;
    }

    for (const task of dueTasks) {
      const tokens = await this.notificationRepository.findHouseholdPushTokens(
        task.householdId,
      );

      if (tokens.length === 0) {
        await this.notificationRepository.markTaskNotified(task.id, now);
        summary.skippedNoTokens += 1;
        this.logger.info(
          { taskId: task.id, householdId: task.householdId, status: 'no_tokens' },
          'Task due soon skipped: household has no registered push tokens',
        );
        continue;
      }

      const messages: PushMessage[] = tokens.map((token) => ({
        to: token,
        title: 'Task due soon',
        body: task.title,
        data: {
          taskId: task.id,
          householdId: task.householdId,
        },
      }));

      try {
        await this.pushProvider.send(messages);
        await this.notificationRepository.markTaskNotified(task.id, now);
        summary.notified += 1;
      } catch (error: unknown) {
        summary.failed += 1;
        const reason = error instanceof Error ? error.message : 'Unknown error';
        this.logger.error(
          {
            taskId: task.id,
            householdId: task.householdId,
            status: 'integration_failure',
            reason,
          },
          'Failed to dispatch push notification via Expo Push Service',
        );
      }
    }

    return summary;
  }
}
