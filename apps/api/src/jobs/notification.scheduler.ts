import cron from 'node-cron';
import type {
  NotificationLogger,
  NotificationService,
} from '../services/notification.service.js';

export interface SchedulerHandle {
  stop: () => void;
}

export const runNotificationTick = async (
  notificationService: NotificationService,
  logger: NotificationLogger,
): Promise<void> => {
  try {
    const summary = await notificationService.dispatchDueTasks(new Date());
    if (summary.checked > 0) {
      logger.info({ ...summary }, 'Notification dispatch tick completed');
    }
  } catch (error: unknown) {
    const reason = error instanceof Error ? error.message : 'Unknown error';
    logger.error(
      { status: 'job_failure', reason },
      'Notification scheduler tick failed',
    );
  }
};

export const startNotificationScheduler = (
  notificationService: NotificationService,
  logger: NotificationLogger,
  expression = '* * * * *',
): SchedulerHandle => {
  const task = cron.schedule(expression, () => {
    void runNotificationTick(notificationService, logger);
  });

  return {
    stop: () => {
      task.stop();
    },
  };
};
