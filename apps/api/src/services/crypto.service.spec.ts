import { describe, expect, it } from 'vitest';
import { CryptoService } from './crypto.service.js';

const TEST_KEY = '0123456789abcdef'.repeat(4);
const TEST_HMAC_KEY = 'hmac-secret-key-for-dwellio-tests-32+';

describe('CryptoService', () => {
  it('validates constructor keys', () => {
    expect(() => new CryptoService('short', TEST_HMAC_KEY)).toThrowError(
      /ENCRYPTION_KEY/,
    );
    expect(() => new CryptoService('z'.repeat(64), TEST_HMAC_KEY)).toThrowError(
      /ENCRYPTION_KEY/,
    );
    expect(() => new CryptoService(TEST_KEY, 'short')).toThrowError(
      /ENCRYPTION_HMAC_KEY/,
    );
  });

  it('encrypts with unique IV per call and decrypts back to original plaintext', () => {
    const crypto = new CryptoService(TEST_KEY, TEST_HMAC_KEY);
    const plaintext = 'Fernando Salvetti';

    const first = crypto.encrypt(plaintext);
    const second = crypto.encrypt(plaintext);

    expect(first).not.toBe(second);
    expect(first.startsWith('v1:')).toBe(true);
    expect(crypto.decrypt(first)).toBe(plaintext);
    expect(crypto.decrypt(second)).toBe(plaintext);
  });

  it('handles empty string round-trip', () => {
    const crypto = new CryptoService(TEST_KEY, TEST_HMAC_KEY);
    const encrypted = crypto.encrypt('');
    expect(crypto.decrypt(encrypted)).toBe('');
  });

  it('rejects tampered ciphertext, wrong auth tag, or malformed payloads', () => {
    const crypto = new CryptoService(TEST_KEY, TEST_HMAC_KEY);
    const encrypted = crypto.encrypt('sensitive@dwellio.app');
    const [version, iv, tag, data] = encrypted.split(':');

    const tamperedData = `${version}:${iv}:${tag}:${data?.slice(0, -2)}ff`;
    expect(() => crypto.decrypt(tamperedData)).toThrow();

    expect(() => crypto.decrypt('invalid-payload')).toThrowError(
      /Invalid encrypted payload format/,
    );
    expect(() => crypto.decrypt(`v2:${iv}:${tag}:${data}`)).toThrowError(
      /Invalid encrypted payload format/,
    );
    expect(() => crypto.decrypt(`v1:abcd:${tag}:${data}`)).toThrowError(
      /Invalid encrypted payload metadata/,
    );
  });

  it('hashes emails deterministically after normalization', () => {
    const crypto = new CryptoService(TEST_KEY, TEST_HMAC_KEY);
    const hashA = crypto.hashEmail('  User@Example.COM ');
    const hashB = crypto.hashEmail('user@example.com');
    const hashC = crypto.hashEmail('other@example.com');

    expect(hashA).toBe(hashB);
    expect(hashA).not.toBe(hashC);
    expect(hashA).toHaveLength(64);
  });

  it('hashes tokens deterministically and compares strings in constant time', () => {
    const crypto = new CryptoService(TEST_KEY, TEST_HMAC_KEY);
    const digest = crypto.hashToken('my-refresh-token');

    expect(digest).toHaveLength(64);
    expect(crypto.safeEqual(digest, crypto.hashToken('my-refresh-token'))).toBe(true);
    expect(crypto.safeEqual(digest, crypto.hashToken('other-token'))).toBe(false);
    expect(crypto.safeEqual('abc', 'abcd')).toBe(false);
  });
});
