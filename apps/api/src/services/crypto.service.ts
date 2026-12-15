import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from 'node:crypto';
import { normalizeEmail } from '@dwellio/shared';

const ALGORITHM = 'aes-256-gcm';
const CIPHER_VERSION = 'v1';
const IV_LENGTH_BYTES = 12;
const AUTH_TAG_LENGTH_BYTES = 16;
const HEX_REGEX = /^[0-9a-fA-F]+$/;

export class CryptoService {
  private readonly encryptionKey: Buffer;
  private readonly hmacKey: Buffer;

  constructor(encryptionKeyHex: string, hmacKey: string) {
    if (!HEX_REGEX.test(encryptionKeyHex) || encryptionKeyHex.length !== 64) {
      throw new Error('ENCRYPTION_KEY must be a 64-character hex string');
    }
    if (hmacKey.length < 32) {
      throw new Error('ENCRYPTION_HMAC_KEY must be at least 32 characters');
    }

    this.encryptionKey = Buffer.from(encryptionKeyHex, 'hex');
    this.hmacKey = Buffer.from(hmacKey, 'utf8');
  }

  public encrypt(plaintext: string): string {
    const iv = randomBytes(IV_LENGTH_BYTES);
    const cipher = createCipheriv(ALGORITHM, this.encryptionKey, iv);
    const encrypted = Buffer.concat([
      cipher.update(plaintext, 'utf8'),
      cipher.final(),
    ]);
    const authTag = cipher.getAuthTag();

    return [
      CIPHER_VERSION,
      iv.toString('hex'),
      authTag.toString('hex'),
      encrypted.toString('hex'),
    ].join(':');
  }

  public decrypt(payload: string): string {
    const parts = payload.split(':');
    if (parts.length !== 4) {
      throw new Error('Invalid encrypted payload format');
    }

    const [version, ivHex, authTagHex, ciphertextHex] = parts;
    if (
      version !== CIPHER_VERSION ||
      ivHex === undefined ||
      authTagHex === undefined ||
      ciphertextHex === undefined ||
      !HEX_REGEX.test(ivHex) ||
      !HEX_REGEX.test(authTagHex) ||
      (ciphertextHex.length > 0 && !HEX_REGEX.test(ciphertextHex))
    ) {
      throw new Error('Invalid encrypted payload format');
    }

    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');
    if (iv.length !== IV_LENGTH_BYTES || authTag.length !== AUTH_TAG_LENGTH_BYTES) {
      throw new Error('Invalid encrypted payload metadata');
    }

    const ciphertext = Buffer.from(ciphertextHex, 'hex');
    const decipher = createDecipheriv(ALGORITHM, this.encryptionKey, iv);
    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  }

  public hashEmail(email: string): string {
    const normalized = normalizeEmail(email);
    return createHmac('sha256', this.hmacKey).update(normalized, 'utf8').digest('hex');
  }

  public hashToken(token: string): string {
    return createHash('sha256').update(token, 'utf8').digest('hex');
  }

  public safeEqual(a: string, b: string): boolean {
    const bufferA = Buffer.from(a, 'utf8');
    const bufferB = Buffer.from(b, 'utf8');
    if (bufferA.length !== bufferB.length) {
      return false;
    }
    return timingSafeEqual(bufferA, bufferB);
  }
}
