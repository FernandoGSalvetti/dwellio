import type { FastifyInstance, FastifyPluginAsync, FastifyRequest } from 'fastify';
import {
  AppError,
  ErrorCode,
  applyInviteSchema,
  createHomeSchema,
} from '@dwellio/shared';
import { createAuthGuard } from '../plugins/auth-guard.js';
import type { HouseholdService } from '../services/household.service.js';
import type { JwtService } from '../services/jwt.service.js';

const requireUserId = (request: FastifyRequest): string => {
  const userId = request.user?.id;
  /* v8 ignore next 7 */
  if (userId === undefined) {
    throw new AppError({
      code: ErrorCode.UNAUTHORIZED,
      statusCode: 401,
      message: 'Authentication required',
    });
  }
  return userId;
};

export const createHouseholdRoutes = (
  householdService: HouseholdService,
  jwtService: JwtService,
): FastifyPluginAsync => {
  const authGuard = createAuthGuard(jwtService);

  return async (app: FastifyInstance) => {
    app.post('/home', { preHandler: authGuard }, async (request, reply) => {
      const input = createHomeSchema.parse(request.body);
      const household = await householdService.createHome(requireUserId(request), input);
      return reply.status(201).send(household);
    });

    app.get('/home', { preHandler: authGuard }, async (request, reply) => {
      const household = await householdService.getHome(requireUserId(request));
      return reply.status(200).send(household);
    });

    app.post('/home/invites', { preHandler: authGuard }, async (request, reply) => {
      const invite = await householdService.regenerateInvite(requireUserId(request));
      return reply.status(200).send(invite);
    });

    app.post('/home/invites/apply', { preHandler: authGuard }, async (request, reply) => {
      const input = applyInviteSchema.parse(request.body);
      const household = await householdService.applyInvite(requireUserId(request), input);
      return reply.status(200).send(household);
    });
  };
};
