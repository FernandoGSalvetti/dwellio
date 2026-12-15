import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import {
  loginSchema,
  logoutSchema,
  refreshTokenSchema,
  registerSchema,
} from '@dwellio/shared';
import type { AuthService } from '../services/auth.service.js';

export const createAuthRoutes = (authService: AuthService): FastifyPluginAsync => {
  return async (app: FastifyInstance) => {
    app.post('/auth/register', async (request, reply) => {
      const input = registerSchema.parse(request.body);
      const session = await authService.register(input);
      return reply.status(201).send(session);
    });

    app.post('/auth/login', async (request, reply) => {
      const input = loginSchema.parse(request.body);
      const session = await authService.login(input);
      return reply.status(200).send(session);
    });

    app.post('/auth/refresh', async (request, reply) => {
      const input = refreshTokenSchema.parse(request.body);
      const tokens = await authService.refresh(input);
      return reply.status(200).send(tokens);
    });

    app.post('/auth/logout', async (request, reply) => {
      const input = logoutSchema.parse(request.body);
      await authService.logout(input);
      return reply.status(204).send();
    });
  };
};
