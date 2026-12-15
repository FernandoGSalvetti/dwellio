import { describe, expect, it, vi } from 'vitest';
import type {
  DueTaskRecord,
  NotificationRepository,
} from '../repositories/notification.repository.js';
import type { PushMessage, PushProvider } from './expo-push.provider.js';
import {
  NotificationService,
  type NotificationLogger,
} from './notification.service.js';

class InMemoryNotificationRepository implements NotificationRepository {
  public readonly tasks = new Map<string, DueTaskRecord & { notifiedAt: Date | null }>();
  public readonly tokensByHousehold = new Map<string, string[]>();

  public async findDueUnnotifiedTasks(cutoff: Date): Promise<DueTaskRecord[]> {
    return [...this.tasks.values()]
      .filter(
        (task) =>
          task.notifiedAt === null && task.dueAt.getTime() <= cutoff.getTime(),
      )
      .map(({ id, householdId, title, dueAt }) => ({ id, householdId, title, dueAt }));
  }

  public async findHouseholdPushTokens(householdId: string): Promise<string[]> {
    return this.tokensByHousehold.get(householdId) ?? [];
  }

  public async markTaskNotified(taskId: string, notifiedAt: Date): Promise<void> {
    const task = this.tasks.get(taskId);
    if (task !== undefined && task.notifiedAt === null) {
      task.notifiedAt = notifiedAt;
    }
  }
}

const createMockLogger = (): NotificationLogger => ({
  info: vi.fn(),
  error: vi.fn(),
});

describe('NotificationService', () => {
  it('returns zero counts and skips push provider when no tasks are due', async () => {
    const repo = new InMemoryNotificationRepository();
    const provider: PushProvider = { send: vi.fn().mockResolvedValue(undefined) };
    const logger = createMockLogger();
    const service = new NotificationService(repo, provider, 15, logger);

    const summary = await service.dispatchDueTasks(new Date('2026-12-16T10:00:00Z'));

    expect(summary).toEqual({
      checked: 0,
      notified: 0,
      skippedNoTokens: 0,
      failed: 0,
    });
    expect(provider.send).not.toHaveBeenCalled();
  });

  it('broadcasts to all household push tokens, marks notifiedAt, and is idempotent', async () => {
    const repo = new InMemoryNotificationRepository();
    const now = new Date('2026-12-16T10:00:00Z');
    repo.tasks.set('task-1', {
      id: 'task-1',
      householdId: 'home-1',
      title: 'Take out trash',
      dueAt: new Date('2026-12-16T10:10:00Z'),
      notifiedAt: null,
    });
    repo.tokensByHousehold.set('home-1', [
      'ExponentPushToken[member-1]',
      'ExponentPushToken[member-2]',
    ]);

    const sentBatches: PushMessage[][] = [];
    const provider: PushProvider = {
      send: vi.fn(async (messages: PushMessage[]) => {
        sentBatches.push(messages);
      }),
    };
    const service = new NotificationService(repo, provider, 15, createMockLogger());

    const first = await service.dispatchDueTasks(now);
    expect(first).toEqual({
      checked: 1,
      notified: 1,
      skippedNoTokens: 0,
      failed: 0,
    });
    expect(sentBatches[0]).toHaveLength(2);
    expect(repo.tasks.get('task-1')?.notifiedAt).toEqual(now);

    const second = await service.dispatchDueTasks(now);
    expect(second).toEqual({
      checked: 0,
      notified: 0,
      skippedNoTokens: 0,
      failed: 0,
    });
  });

  it('marks task as notified and counts skippedNoTokens when household has no push tokens', async () => {
    const repo = new InMemoryNotificationRepository();
    const now = new Date('2026-12-16T10:00:00Z');
    repo.tasks.set('task-2', {
      id: 'task-2',
      householdId: 'home-empty',
      title: 'Water plants',
      dueAt: new Date('2026-12-16T10:05:00Z'),
      notifiedAt: null,
    });

    const provider: PushProvider = { send: vi.fn().mockResolvedValue(undefined) };
    const logger = createMockLogger();
    const service = new NotificationService(repo, provider, 15, logger);

    const summary = await service.dispatchDueTasks(now);
    expect(summary).toEqual({
      checked: 1,
      notified: 0,
      skippedNoTokens: 1,
      failed: 0,
    });
    expect(provider.send).not.toHaveBeenCalled();
    expect(repo.tasks.get('task-2')?.notifiedAt).toEqual(now);
    expect(logger.info).toHaveBeenCalledTimes(1);
  });

  it('does NOT mark notifiedAt and logs integration failure when PushProvider throws', async () => {
    const repo = new InMemoryNotificationRepository();
    const now = new Date('2026-12-16T10:00:00Z');
    repo.tasks.set('task-3', {
      id: 'task-3',
      householdId: 'home-1',
      title: 'Feed dog',
      dueAt: new Date('2026-12-16T10:05:00Z'),
      notifiedAt: null,
    });
    repo.tokensByHousehold.set('home-1', ['ExponentPushToken[member-1]']);

    const provider: PushProvider = {
      send: vi.fn().mockRejectedValue(new Error('Expo Push Service returned HTTP 503')),
    };
    const logger = createMockLogger();
    const service = new NotificationService(repo, provider, 15, logger);

    const summary = await service.dispatchDueTasks(now);
    expect(summary).toEqual({
      checked: 1,
      notified: 0,
      skippedNoTokens: 0,
      failed: 1,
    });
    expect(repo.tasks.get('task-3')?.notifiedAt).toBeNull();
    expect(logger.error).toHaveBeenCalledTimes(1);
  });
});
