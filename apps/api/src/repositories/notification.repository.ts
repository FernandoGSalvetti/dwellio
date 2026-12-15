import { and, eq, isNull, lte } from 'drizzle-orm';
import type { Database } from '../db/index.js';
import { householdMembers, pushTokens, tasks } from '../db/schema.js';

export interface DueTaskRecord {
  id: string;
  householdId: string;
  title: string;
  dueAt: Date;
}

export interface NotificationRepository {
  findDueUnnotifiedTasks(cutoff: Date): Promise<DueTaskRecord[]>;
  findHouseholdPushTokens(householdId: string): Promise<string[]>;
  markTaskNotified(taskId: string, notifiedAt: Date): Promise<void>;
}

/* v8 ignore start */
export class DrizzleNotificationRepository implements NotificationRepository {
  constructor(private readonly db: Database) {}

  public async findDueUnnotifiedTasks(cutoff: Date): Promise<DueTaskRecord[]> {
    return this.db
      .select({
        id: tasks.id,
        householdId: tasks.householdId,
        title: tasks.title,
        dueAt: tasks.dueAt,
      })
      .from(tasks)
      .where(
        and(
          isNull(tasks.completedAt),
          isNull(tasks.notifiedAt),
          lte(tasks.dueAt, cutoff),
        ),
      );
  }

  public async findHouseholdPushTokens(householdId: string): Promise<string[]> {
    const rows = await this.db
      .select({ expoPushToken: pushTokens.expoPushToken })
      .from(householdMembers)
      .innerJoin(pushTokens, eq(householdMembers.userId, pushTokens.userId))
      .where(eq(householdMembers.householdId, householdId));

    return rows.map((row) => row.expoPushToken);
  }

  public async markTaskNotified(taskId: string, notifiedAt: Date): Promise<void> {
    await this.db
      .update(tasks)
      .set({ notifiedAt })
      .where(and(eq(tasks.id, taskId), isNull(tasks.notifiedAt)));
  }
}
/* v8 ignore stop */
