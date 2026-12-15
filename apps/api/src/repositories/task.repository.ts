import { and, asc, eq } from 'drizzle-orm';
import type { Database } from '../db/index.js';
import { tasks } from '../db/schema.js';

export interface TaskRecord {
  id: string;
  householdId: string;
  assignedToUserId: string;
  title: string;
  dueAt: Date;
  notifiedAt: Date | null;
  completedAt: Date | null;
  createdAt: Date;
}

export interface CreateTaskData {
  householdId: string;
  assignedToUserId: string;
  title: string;
  dueAt: Date;
}

export interface UpdateTaskData {
  title?: string;
  dueAt?: Date;
  assignedToUserId?: string;
  notifiedAt?: Date | null;
  completedAt?: Date | null;
}

export interface TaskRepository {
  listByHousehold(
    householdId: string,
    assignedToUserId?: string,
  ): Promise<TaskRecord[]>;
  findByIdInHousehold(id: string, householdId: string): Promise<TaskRecord | null>;
  create(data: CreateTaskData): Promise<TaskRecord>;
  updateInHousehold(
    id: string,
    householdId: string,
    data: UpdateTaskData,
  ): Promise<TaskRecord | null>;
  deleteInHousehold(id: string, householdId: string): Promise<boolean>;
}

/* v8 ignore start */
export class DrizzleTaskRepository implements TaskRepository {
  constructor(private readonly db: Database) {}

  public async listByHousehold(
    householdId: string,
    assignedToUserId?: string,
  ): Promise<TaskRecord[]> {
    const condition =
      assignedToUserId !== undefined
        ? and(
            eq(tasks.householdId, householdId),
            eq(tasks.assignedToUserId, assignedToUserId),
          )
        : eq(tasks.householdId, householdId);

    return this.db
      .select()
      .from(tasks)
      .where(condition)
      .orderBy(asc(tasks.dueAt));
  }

  public async findByIdInHousehold(
    id: string,
    householdId: string,
  ): Promise<TaskRecord | null> {
    const [row] = await this.db
      .select()
      .from(tasks)
      .where(and(eq(tasks.id, id), eq(tasks.householdId, householdId)))
      .limit(1);
    return row ?? null;
  }

  public async create(data: CreateTaskData): Promise<TaskRecord> {
    const [created] = await this.db.insert(tasks).values(data).returning();
    if (created === undefined) {
      throw new Error('Failed to create task');
    }
    return created;
  }

  public async updateInHousehold(
    id: string,
    householdId: string,
    data: UpdateTaskData,
  ): Promise<TaskRecord | null> {
    const [updated] = await this.db
      .update(tasks)
      .set(data)
      .where(and(eq(tasks.id, id), eq(tasks.householdId, householdId)))
      .returning();
    return updated ?? null;
  }

  public async deleteInHousehold(
    id: string,
    householdId: string,
  ): Promise<boolean> {
    const deleted = await this.db
      .delete(tasks)
      .where(and(eq(tasks.id, id), eq(tasks.householdId, householdId)))
      .returning({ id: tasks.id });
    return deleted.length > 0;
  }
}
/* v8 ignore stop */
