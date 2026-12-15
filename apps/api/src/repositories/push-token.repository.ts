import type { Database } from '../db/index.js';
import { pushTokens } from '../db/schema.js';

export interface PushTokenRecord {
  id: string;
  userId: string;
  expoPushToken: string;
  createdAt: Date;
}

export interface PushTokenRepository {
  upsert(userId: string, expoPushToken: string): Promise<PushTokenRecord>;
}

/* v8 ignore start */
export class DrizzlePushTokenRepository implements PushTokenRepository {
  constructor(private readonly db: Database) {}

  public async upsert(
    userId: string,
    expoPushToken: string,
  ): Promise<PushTokenRecord> {
    const [record] = await this.db
      .insert(pushTokens)
      .values({ userId, expoPushToken })
      .onConflictDoUpdate({
        target: pushTokens.expoPushToken,
        set: { userId },
      })
      .returning();

    if (record === undefined) {
      throw new Error('Failed to upsert push token');
    }
    return record;
  }
}
/* v8 ignore stop */
