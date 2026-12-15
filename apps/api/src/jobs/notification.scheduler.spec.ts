import { describe, expect, it, vi } from 'vitest';
import type {
  DispatchSummary,
  NotificationLogger,
  NotificationService,
} from '../services/notification.service.js';
import {
  runNotificationTick,
  startNotificationScheduler,
} from './notification.scheduler.js';

const createMockLogger = (): NotificationLogger => ({
  info: vi.fn(),
  error: vi.fn(),
});

describe('notification.scheduler', () => {
  it('logs summary when tasks were checked and stays quiet when checked is 0', async () => {
    const logger = createMockLogger();
    const service = {
      dispatchDueTasks: vi
        .fn<() => Promise<DispatchSummary>>()
        .mockResolvedValueOnce({
          checked: 0,
          notified: 0,
          skippedNoTokens: 0,
          failed: 0,
        })
        .mockResolvedValueOnce({
          checked: 2,
          notified: 2,
          skippedNoTokens: 0,
          failed: 0,
        }),
    } as unknown as NotificationService;

    await runNotificationTick(service, logger);
    expect(logger.info).not.toHaveBeenCalled();

    await runNotificationTick(service, logger);
    expect(logger.info).toHaveBeenCalledTimes(1);
  });

  it('catches and logs unexpected job failures without crashing the process', async () => {
    const logger = createMockLogger();
    const service = {
      dispatchDueTasks: vi.fn().mockRejectedValue(new Error('DB connection lost')),
    } as unknown as NotificationService;

    await runNotificationTick(service, logger);
    expect(logger.error).toHaveBeenCalledTimes(1);
  });

  it('starts and stops the cron scheduler cleanly', () => {
    const logger = createMockLogger();
    const service = {
      dispatchDueTasks: vi.fn(),
    } as unknown as NotificationService;

    const handle = startNotificationScheduler(service, logger);
    expect(typeof handle.stop).toBe('function');
    handle.stop();
  });
});
