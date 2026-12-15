import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { ErrorCode } from '@dwellio/shared';
import { buildApp } from '../app.js';
import type {
  HouseholdMemberRecord,
  HouseholdRecord,
  HouseholdRepository,
} from '../repositories/household.repository.js';
import { CryptoService } from '../services/crypto.service.js';
import { HouseholdService } from '../services/household.service.js';
import { JwtService } from '../services/jwt.service.js';

class InMemoryHouseholdRepository implements HouseholdRepository {
  public readonly households = new Map<string, HouseholdRecord>();
  public readonly memberships = new Map<string, string>(); // userId -> householdId
  public readonly userNames = new Map<string, string>(); // userId -> nameEncrypted

  public async findByUserId(userId: string): Promise<HouseholdRecord | null> {
    const householdId = this.memberships.get(userId);
    if (householdId === undefined) {
      return null;
    }
    return this.households.get(householdId) ?? null;
  }

  public async findByInviteCode(
    inviteCode: string,
  ): Promise<HouseholdRecord | null> {
    for (const household of this.households.values()) {
      if (household.inviteCode === inviteCode) {
        return household;
      }
    }
    return null;
  }

  public async createHouseholdWithMember(
    name: string,
    inviteCode: string,
    userId: string,
  ): Promise<HouseholdRecord> {
    const record: HouseholdRecord = {
      id: randomUUID(),
      name,
      inviteCode,
      createdAt: new Date(),
    };
    this.households.set(record.id, record);
    this.memberships.set(userId, record.id);
    return record;
  }

  public async updateInviteCode(
    householdId: string,
    inviteCode: string,
  ): Promise<void> {
    const household = this.households.get(householdId);
    if (household !== undefined) {
      household.inviteCode = inviteCode;
    }
  }

  public async addMember(householdId: string, userId: string): Promise<void> {
    this.memberships.set(userId, householdId);
  }

  public async listMembers(
    householdId: string,
  ): Promise<HouseholdMemberRecord[]> {
    const members: HouseholdMemberRecord[] = [];
    for (const [userId, hId] of this.memberships.entries()) {
      if (hId === householdId) {
        members.push({
          id: userId,
          nameEncrypted: this.userNames.get(userId) ?? '',
        });
      }
    }
    return members;
  }
}

const createTestContext = () => {
  const repo = new InMemoryHouseholdRepository();
  const cryptoService = new CryptoService(
    '0123456789abcdef'.repeat(4),
    'hmac-secret-for-household-tests-32+',
  );
  const jwtService = new JwtService('jwt-secret-for-household-tests-32+', '15m');

  repo.userNames.set('user-1', cryptoService.encrypt('Fernando'));
  repo.userNames.set('user-2', cryptoService.encrypt('Maria'));
  repo.userNames.set('user-3', cryptoService.encrypt('Carlos'));

  const householdService = new HouseholdService(repo, cryptoService);
  const app = buildApp({ householdService, jwtService });

  return { app, repo, jwtService };
};

describe('household routes', () => {
  it('rejects unauthenticated requests with 401', async () => {
    const { app } = createTestContext();
    const res = await app.inject({ method: 'GET', url: '/home' });
    expect(res.statusCode).toBe(401);
    expect(res.json()).toMatchObject({ error: { code: ErrorCode.UNAUTHORIZED } });
  });

  it('creates home, decrypts member names, rejects duplicate creation, and returns 404 when user has no home', async () => {
    const { app, jwtService } = createTestContext();
    const token1 = await jwtService.signAccessToken('user-1');

    const noHomeRes = await app.inject({
      method: 'GET',
      url: '/home',
      headers: { authorization: `Bearer ${token1}` },
    });
    expect(noHomeRes.statusCode).toBe(404);

    const noInviteRes = await app.inject({
      method: 'POST',
      url: '/home/invites',
      headers: { authorization: `Bearer ${token1}` },
    });
    expect(noInviteRes.statusCode).toBe(404);

    const createRes = await app.inject({
      method: 'POST',
      url: '/home',
      headers: { authorization: `Bearer ${token1}` },
      payload: { name: 'Casa Salvetti' },
    });
    expect(createRes.statusCode).toBe(201);
    const created = createRes.json() as {
      id: string;
      name: string;
      inviteCode: string;
      members: Array<{ id: string; name: string }>;
    };
    expect(created.name).toBe('Casa Salvetti');
    expect(created.inviteCode).toHaveLength(8);
    expect(created.members).toEqual([{ id: 'user-1', name: 'Fernando' }]);

    const getRes = await app.inject({
      method: 'GET',
      url: '/home',
      headers: { authorization: `Bearer ${token1}` },
    });
    expect(getRes.statusCode).toBe(200);
    expect(getRes.json()).toEqual(created);

    const duplicateRes = await app.inject({
      method: 'POST',
      url: '/home',
      headers: { authorization: `Bearer ${token1}` },
      payload: { name: 'Outra Casa' },
    });
    expect(duplicateRes.statusCode).toBe(409);
    expect(duplicateRes.json()).toMatchObject({
      error: { code: ErrorCode.CONFLICT },
    });
  });

  it('regenerates invite code, applies invite idempotently, rejects invalid code (404) and cross-home conflict (409)', async () => {
    const { app, jwtService } = createTestContext();
    const token1 = await jwtService.signAccessToken('user-1');
    const token2 = await jwtService.signAccessToken('user-2');
    const token3 = await jwtService.signAccessToken('user-3');

    const create1 = await app.inject({
      method: 'POST',
      url: '/home',
      headers: { authorization: `Bearer ${token1}` },
      payload: { name: 'Casa 1' },
    });
    const { inviteCode: oldCode } = create1.json() as { inviteCode: string };

    const regenRes = await app.inject({
      method: 'POST',
      url: '/home/invites',
      headers: { authorization: `Bearer ${token1}` },
    });
    expect(regenRes.statusCode).toBe(200);
    const { inviteCode: newCode } = regenRes.json() as { inviteCode: string };
    expect(newCode).toHaveLength(8);
    expect(newCode).not.toBe(oldCode);

    const oldCodeRes = await app.inject({
      method: 'POST',
      url: '/home/invites/apply',
      headers: { authorization: `Bearer ${token2}` },
      payload: { inviteCode: oldCode },
    });
    expect(oldCodeRes.statusCode).toBe(404);

    const joinRes = await app.inject({
      method: 'POST',
      url: '/home/invites/apply',
      headers: { authorization: `Bearer ${token2}` },
      payload: { inviteCode: `  ${newCode.toLowerCase()}  ` },
    });
    expect(joinRes.statusCode).toBe(200);
    expect((joinRes.json() as { members: unknown[] }).members).toHaveLength(2);

    // Idempotent apply on same home
    const idempotentRes = await app.inject({
      method: 'POST',
      url: '/home/invites/apply',
      headers: { authorization: `Bearer ${token2}` },
      payload: { inviteCode: newCode },
    });
    expect(idempotentRes.statusCode).toBe(200);

    // User 3 creates another home and tries to join Casa 1 -> 409
    await app.inject({
      method: 'POST',
      url: '/home',
      headers: { authorization: `Bearer ${token3}` },
      payload: { name: 'Casa 3' },
    });
    const conflictRes = await app.inject({
      method: 'POST',
      url: '/home/invites/apply',
      headers: { authorization: `Bearer ${token3}` },
      payload: { inviteCode: newCode },
    });
    expect(conflictRes.statusCode).toBe(409);
  });
});
