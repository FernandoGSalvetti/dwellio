import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { ErrorCode, type TaskDto } from '@dwellio/shared';
import { buildApp } from '../app.js';
import type {
  HouseholdMemberRecord,
  HouseholdRecord,
  HouseholdRepository,
} from '../repositories/household.repository.js';
import type {
  CreateTaskData,
  TaskRecord,
  TaskRepository,
  UpdateTaskData,
} from '../repositories/task.repository.js';
import { JwtService } from '../services/jwt.service.js';
import { TaskService } from '../services/task.service.js';

const USER_1 = '11111111-1111-4111-8111-111111111111';
const USER_2 = '22222222-2222-4222-8222-222222222222';
const USER_3 = '33333333-3333-4333-8333-333333333333';
const USER_NO_HOME = '44444444-4444-4444-8444-444444444444';

class StubHouseholdRepository implements HouseholdRepository {
  public readonly households = new Map<string, HouseholdRecord>();
  public readonly memberships = new Map<string, string>();

  public async findByUserId(userId: string): Promise<HouseholdRecord | null> {
    const hId = this.memberships.get(userId);
    return hId !== undefined ? (this.households.get(hId) ?? null) : null;
  }

  public async findByInviteCode(): Promise<HouseholdRecord | null> {
    return null;
  }

  public async createHouseholdWithMember(): Promise<HouseholdRecord> {
    throw new Error('Not used');
  }

  public async updateInviteCode(): Promise<void> {}
  public async addMember(): Promise<void> {}

  public async listMembers(
    householdId: string,
  ): Promise<HouseholdMemberRecord[]> {
    const list: HouseholdMemberRecord[] = [];
    for (const [uId, hId] of this.memberships.entries()) {
      if (hId === householdId) {
        list.push({ id: uId, nameEncrypted: 'enc' });
      }
    }
    return list;
  }
}

class InMemoryTaskRepository implements TaskRepository {
  public readonly tasks = new Map<string, TaskRecord>();

  public async listByHousehold(
    householdId: string,
    assignedToUserId?: string,
  ): Promise<TaskRecord[]> {
    return [...this.tasks.values()]
      .filter(
        (t) =>
          t.householdId === householdId &&
          (assignedToUserId === undefined || t.assignedToUserId === assignedToUserId),
      )
      .sort((a, b) => a.dueAt.getTime() - b.dueAt.getTime());
  }

  public async findByIdInHousehold(
    id: string,
    householdId: string,
  ): Promise<TaskRecord | null> {
    const task = this.tasks.get(id);
    if (task === undefined || task.householdId !== householdId) {
      return null;
    }
    return task;
  }

  public async create(data: CreateTaskData): Promise<TaskRecord> {
    const record: TaskRecord = {
      id: randomUUID(),
      ...data,
      notifiedAt: null,
      completedAt: null,
      createdAt: new Date(),
    };
    this.tasks.set(record.id, record);
    return record;
  }

  public async updateInHousehold(
    id: string,
    householdId: string,
    data: UpdateTaskData,
  ): Promise<TaskRecord | null> {
    const existing = await this.findByIdInHousehold(id, householdId);
    if (existing === null) {
      return null;
    }
    if (data.title !== undefined) existing.title = data.title;
    if (data.dueAt !== undefined) existing.dueAt = data.dueAt;
    if (data.assignedToUserId !== undefined) {
      existing.assignedToUserId = data.assignedToUserId;
    }
    if (data.notifiedAt !== undefined) existing.notifiedAt = data.notifiedAt;
    if (data.completedAt !== undefined) existing.completedAt = data.completedAt;
    return existing;
  }

  public async deleteInHousehold(
    id: string,
    householdId: string,
  ): Promise<boolean> {
    const existing = await this.findByIdInHousehold(id, householdId);
    if (existing === null) {
      return false;
    }
    this.tasks.delete(id);
    return true;
  }
}

const createTestContext = () => {
  const householdRepo = new StubHouseholdRepository();
  const h1: HouseholdRecord = {
    id: 'aaaa1111-1111-4111-8111-111111111111',
    name: 'Home 1',
    inviteCode: 'HOME1111',
    createdAt: new Date(),
  };
  const h2: HouseholdRecord = {
    id: 'bbbb2222-2222-4222-8222-222222222222',
    name: 'Home 2',
    inviteCode: 'HOME2222',
    createdAt: new Date(),
  };
  householdRepo.households.set(h1.id, h1);
  householdRepo.households.set(h2.id, h2);
  householdRepo.memberships.set(USER_1, h1.id);
  householdRepo.memberships.set(USER_2, h1.id);
  householdRepo.memberships.set(USER_3, h2.id);

  const taskRepo = new InMemoryTaskRepository();
  const jwtService = new JwtService('jwt-task-secret-with-at-least-32-chars', '15m');
  const taskService = new TaskService(taskRepo, householdRepo);
  const app = buildApp({ taskService, jwtService });

  return { app, taskRepo, jwtService };
};

describe('task routes', () => {
  it('enforces auth (401), household membership (404), and same-household assignee (400)', async () => {
    const { app, jwtService } = createTestContext();

    const unauth = await app.inject({ method: 'GET', url: '/home/tasks' });
    expect(unauth.statusCode).toBe(401);

    const noHomeToken = await jwtService.signAccessToken(USER_NO_HOME);
    const noHomeRes = await app.inject({
      method: 'GET',
      url: '/home/tasks',
      headers: { authorization: `Bearer ${noHomeToken}` },
    });
    expect(noHomeRes.statusCode).toBe(404);

    const token1 = await jwtService.signAccessToken(USER_1);
    const foreignAssigneeRes = await app.inject({
      method: 'POST',
      url: '/home/tasks',
      headers: { authorization: `Bearer ${token1}` },
      payload: {
        title: 'Invalid assignee',
        dueAt: '2026-12-16T10:00:00.000Z',
        assignedToUserId: USER_3,
      },
    });
    expect(foreignAssigneeRes.statusCode).toBe(400);
    expect(foreignAssigneeRes.json()).toMatchObject({
      error: { code: ErrorCode.VALIDATION_ERROR },
    });
  });

  it('creates, lists ordered by dueAt ASC, filters ?assignedTo=me, updates (completed + dueAt resets notifiedAt), and isolates cross-home', async () => {
    const { app, taskRepo, jwtService } = createTestContext();
    const token1 = await jwtService.signAccessToken(USER_1);
    const token3 = await jwtService.signAccessToken(USER_3);

    const createLater = await app.inject({
      method: 'POST',
      url: '/home/tasks',
      headers: { authorization: `Bearer ${token1}` },
      payload: {
        title: 'Wash dishes',
        dueAt: '2026-12-17T10:00:00.000Z',
        assignedToUserId: USER_2,
      },
    });
    expect(createLater.statusCode).toBe(201);

    const createEarlier = await app.inject({
      method: 'POST',
      url: '/home/tasks',
      headers: { authorization: `Bearer ${token1}` },
      payload: {
        title: 'Take out trash',
        dueAt: '2026-12-16T10:00:00.000Z',
        assignedToUserId: USER_1,
      },
    });
    expect(createEarlier.statusCode).toBe(201);
    const task1 = createEarlier.json() as TaskDto;

    // List all ordered by dueAt ASC
    const listAll = await app.inject({
      method: 'GET',
      url: '/home/tasks',
      headers: { authorization: `Bearer ${token1}` },
    });
    expect(listAll.statusCode).toBe(200);
    const allTasks = listAll.json() as TaskDto[];
    expect(allTasks.map((t) => t.title)).toEqual(['Take out trash', 'Wash dishes']);

    // Filter ?assignedTo=me
    const listMine = await app.inject({
      method: 'GET',
      url: '/home/tasks?assignedTo=me',
      headers: { authorization: `Bearer ${token1}` },
    });
    expect(listMine.statusCode).toBe(200);
    expect((listMine.json() as TaskDto[]).map((t) => t.id)).toEqual([task1.id]);

    // Mark notifiedAt manually, then update dueAt -> notifiedAt must reset to null
    const stored = taskRepo.tasks.get(task1.id);
    if (stored !== undefined) {
      stored.notifiedAt = new Date('2026-12-16T09:00:00.000Z');
    }

    const patchRes = await app.inject({
      method: 'PATCH',
      url: `/home/tasks/${task1.id}`,
      headers: { authorization: `Bearer ${token1}` },
      payload: {
        title: 'Take out recycling',
        dueAt: '2026-12-18T10:00:00.000Z',
        assignedToUserId: USER_2,
        completed: true,
      },
    });
    expect(patchRes.statusCode).toBe(200);
    const patched = patchRes.json() as TaskDto;
    expect(patched.title).toBe('Take out recycling');
    expect(patched.assignedToUserId).toBe(USER_2);
    expect(patched.completedAt).not.toBeNull();
    expect(patched.notifiedAt).toBeNull();

    // Uncomplete
    const uncompleteRes = await app.inject({
      method: 'PATCH',
      url: `/home/tasks/${task1.id}`,
      headers: { authorization: `Bearer ${token1}` },
      payload: { completed: false },
    });
    expect(uncompleteRes.statusCode).toBe(200);
    expect((uncompleteRes.json() as TaskDto).completedAt).toBeNull();

    // Cross-home user cannot PATCH or DELETE -> 404
    const crossPatch = await app.inject({
      method: 'PATCH',
      url: `/home/tasks/${task1.id}`,
      headers: { authorization: `Bearer ${token3}` },
      payload: { completed: true },
    });
    expect(crossPatch.statusCode).toBe(404);

    const crossDelete = await app.inject({
      method: 'DELETE',
      url: `/home/tasks/${task1.id}`,
      headers: { authorization: `Bearer ${token3}` },
    });
    expect(crossDelete.statusCode).toBe(404);

    // Invalid UUID param -> 400
    const badIdRes = await app.inject({
      method: 'DELETE',
      url: '/home/tasks/not-a-uuid',
      headers: { authorization: `Bearer ${token1}` },
    });
    expect(badIdRes.statusCode).toBe(400);

    // Delete from own home -> 204
    const deleteRes = await app.inject({
      method: 'DELETE',
      url: `/home/tasks/${task1.id}`,
      headers: { authorization: `Bearer ${token1}` },
    });
    expect(deleteRes.statusCode).toBe(204);
  });
});
