import type { FastifyReply, FastifyRequest } from 'fastify';
import { AppError, ErrorCode } from '@dwellio/shared';
import type { JwtService } from '../services/jwt.service.js';

declare module 'fastify' {
  interface FastifyRequest {
    user?: {
      id: string;
    };
  }
}

export const createAuthGuard = (jwtService: JwtService) => {
  return async (request: FastifyRequest, _reply: FastifyReply): Promise<void> => {
    const authHeader = request.headers.authorization;
    if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
      throw new AppError({
        code: ErrorCode.UNAUTHORIZED,
        statusCode: 401,
        message: 'Missing or invalid authorization header',
      });
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (token.length === 0) {
      throw new AppError({
        code: ErrorCode.UNAUTHORIZED,
        statusCode: 401,
        message: 'Missing access token',
      });
    }

    const { userId } = await jwtService.verifyAccessToken(token);
    request.user = { id: userId };
  };
};
