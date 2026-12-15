import { describe, expect, it } from 'vitest';
import { PasswordService } from './password.service.js';

describe('PasswordService', () => {
  it('hashes passwords with argon2id and verifies matching and non-matching passwords', async () => {
    const service = new PasswordService();
    const hash = await service.hash('StrongPass123!');

    expect(hash.startsWith('$argon2id$')).toBe(true);
    expect(await service.verify(hash, 'StrongPass123!')).toBe(true);
    expect(await service.verify(hash, 'WrongPass123!')).toBe(false);
  });

  it('returns false for malformed hashes without throwing', async () => {
    const service = new PasswordService();
    expect(await service.verify('not-a-valid-hash', 'StrongPass123!')).toBe(false);
  });
});
