import Fastify, { type FastifyInstance } from 'fastify';
import { registerErrorHandler } from './plugins/error-handler.js';
import { baseRoutes } from './route.js';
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
  authService?: AuthService;
  pushTokenService?: PushTokenService;
  householdService?: HouseholdService;
  taskService?: TaskService;
  jwtService?: JwtService;
}

export const buildApp = (deps: AppDependencies = {}): FastifyInstance => {
  const app = Fastify({
    logger: true,
  });

  registerErrorHandler(app);
  app.register(baseRoutes);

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
