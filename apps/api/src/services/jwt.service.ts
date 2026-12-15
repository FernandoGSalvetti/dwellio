import { SignJWT, jwtVerify } from 'jose';
import { AppError, ErrorCode } from '@dwellio/shared';

export interface AccessTokenPayload {
  userId: string;
}

export class JwtService {
  private readonly secretKey: Uint8Array;
  private readonly accessTtl: string;

  constructor(secret: string, accessTtl = '15m') {
    if (secret.length < 32) {
      throw new Error('JWT_ACCESS_SECRET must be at least 32 characters');
    }
    this.secretKey = new TextEncoder().encode(secret);
    this.accessTtl = accessTtl;
  }

  public async signAccessToken(userId: string): Promise<string> {
    return new SignJWT({})
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(userId)
      .setIssuedAt()
      .setExpirationTime(this.accessTtl)
      .sign(this.secretKey);
  }

  public async verifyAccessToken(token: string): Promise<AccessTokenPayload> {
    try {
      const { payload } = await jwtVerify(token, this.secretKey, {
        algorithms: ['HS256'],
      });
      if (typeof payload.sub !== 'string' || payload.sub.length === 0) {
        throw new AppError({
          code: ErrorCode.UNAUTHORIZED,
          statusCode: 401,
          message: 'Invalid access token subject',
        });
      }
      return { userId: payload.sub };
    } catch (error: unknown) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError({
        code: ErrorCode.UNAUTHORIZED,
        statusCode: 401,
        message: 'Invalid or expired access token',
      });
    }
  }
}
