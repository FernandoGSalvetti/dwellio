import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { AppError, ErrorCode, registerPushTokenSchema } from '@dwellio/shared';
import { createAuthGuard } from '../plugins/auth-guard.js';
import type { JwtService } from '../services/jwt.service.js';
import type { PushTokenService } from '../services/push-token.service.js';

export const createPushTokenRoutes = (
  pushTokenService: PushTokenService,
  jwtService: JwtService,
): FastifyPluginAsync => {
  return async (app: FastifyInstance) => {
    app.post(
      '/me/push-tokens',
      { preHandler: createAuthGuard(jwtService) },
      async (request, reply) => {
        const { expoPushToken } = registerPushTokenSchema.parse(request.body);
        const userId = request.user?.id;
        /* v8 ignore next 7 */
        if (userId === undefined) {
          throw new AppError({
            code: ErrorCode.UNAUTHORIZED,
            statusCode: 401,
            message: 'Authentication required',
          });
        }
        const result = await pushTokenService.registerToken(userId, expoPushToken);
        return reply.status(200).send(result);
      },
    );
  };
};
