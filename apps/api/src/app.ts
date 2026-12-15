import cors from '@fastify/cors';
import Fastify, { type FastifyInstance } from 'fastify';
import { registerErrorHandler } from './plugins/error-handler.js';
import { createAuthRoutes } from './routes/auth.routes.js';
import { createHouseholdRoutes } from './routes/household.routes.js';
import { createPushTokenRoutes } from './routes/push-token.routes.js';
import { createTaskRoutes } from './routes/task.routes.js';
import type { AuthService } from './services/auth.service.js';
import type { HouseholdService } from './services/household.service.js';
import type { JwtService } from './services/jwt.service.js';
import type { PushTokenService } from './services/push-token.service.js';
import type { TaskService } from './services/task.service.js';

export interface AppDependencies {
  corsOrigin?: string;
  authService?: AuthService;
  pushTokenService?: PushTokenService;
  householdService?: HouseholdService;
  taskService?: TaskService;
  jwtService?: JwtService;
}

const toOriginMatcher = (pattern: string): string | RegExp => {
  if (!pattern.includes('*')) {
    return pattern;
  }
  const escaped = pattern
    .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
    .replace(/\*/g, '[^/]+');
  return new RegExp(`^${escaped}$`);
};

const parseCorsOrigins = (raw?: string): Array<string | RegExp> => {
  if (raw === undefined || raw.trim().length === 0) {
    return ['http://localhost:8081'];
  }
  return raw
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0)
    .map(toOriginMatcher);
};

export const buildApp = (deps: AppDependencies = {}): FastifyInstance => {
  const app = Fastify({
    logger: true,
  });

  app.register(cors, {
    origin: parseCorsOrigins(deps.corsOrigin),
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  registerErrorHandler(app);

  if (deps.authService !== undefined) {
    app.register(createAuthRoutes(deps.authService));
  }

  if (deps.pushTokenService !== undefined && deps.jwtService !== undefined) {
    app.register(createPushTokenRoutes(deps.pushTokenService, deps.jwtService));
  }

  if (deps.householdService !== undefined && deps.jwtService !== undefined) {
    app.register(createHouseholdRoutes(deps.householdService, deps.jwtService));
  }

  if (deps.taskService !== undefined && deps.jwtService !== undefined) {
    app.register(createTaskRoutes(deps.taskService, deps.jwtService));
  }

  return app;
};
