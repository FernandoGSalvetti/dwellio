import { eq } from 'drizzle-orm';
import type { Database } from '../db/index.js';
import { householdMembers, households, users } from '../db/schema.js';

export interface HouseholdRecord {
  id: string;
  name: string;
  inviteCode: string;
  createdAt: Date;
}

export interface HouseholdMemberRecord {
  id: string;
  nameEncrypted: string;
}

export interface HouseholdRepository {
  findByUserId(userId: string): Promise<HouseholdRecord | null>;
  findByInviteCode(inviteCode: string): Promise<HouseholdRecord | null>;
  createHouseholdWithMember(
    name: string,
    inviteCode: string,
    userId: string,
  ): Promise<HouseholdRecord>;
  updateInviteCode(householdId: string, inviteCode: string): Promise<void>;
  addMember(householdId: string, userId: string): Promise<void>;
  listMembers(householdId: string): Promise<HouseholdMemberRecord[]>;
}

/* v8 ignore start */
export class DrizzleHouseholdRepository implements HouseholdRepository {
  constructor(private readonly db: Database) {}

  public async findByUserId(userId: string): Promise<HouseholdRecord | null> {
    const [row] = await this.db
      .select({
        id: households.id,
        name: households.name,
        inviteCode: households.inviteCode,
        createdAt: households.createdAt,
      })
      .from(householdMembers)
      .innerJoin(households, eq(householdMembers.householdId, households.id))
      .where(eq(householdMembers.userId, userId))
      .limit(1);

    return row ?? null;
  }

  public async findByInviteCode(
    inviteCode: string,
  ): Promise<HouseholdRecord | null> {
    const [row] = await this.db
      .select()
      .from(households)
      .where(eq(households.inviteCode, inviteCode))
      .limit(1);

    return row ?? null;
  }

  public async createHouseholdWithMember(
    name: string,
    inviteCode: string,
    userId: string,
  ): Promise<HouseholdRecord> {
    return this.db.transaction(async (tx) => {
      const [created] = await tx
        .insert(households)
        .values({ name, inviteCode })
        .returning();

      if (created === undefined) {
        throw new Error('Failed to create household');
      }

      await tx.insert(householdMembers).values({
        householdId: created.id,
        userId,
      });

      return created;
    });
  }

  public async updateInviteCode(
    householdId: string,
    inviteCode: string,
  ): Promise<void> {
    await this.db
      .update(households)
      .set({ inviteCode })
      .where(eq(households.id, householdId));
  }

  public async addMember(householdId: string, userId: string): Promise<void> {
    await this.db
      .insert(householdMembers)
      .values({ householdId, userId })
      .onConflictDoNothing();
  }

  public async listMembers(
    householdId: string,
  ): Promise<HouseholdMemberRecord[]> {
    return this.db
      .select({
        id: users.id,
        nameEncrypted: users.nameEncrypted,
      })
      .from(householdMembers)
      .innerJoin(users, eq(householdMembers.userId, users.id))
      .where(eq(householdMembers.householdId, householdId));
  }
}
/* v8 ignore stop */
