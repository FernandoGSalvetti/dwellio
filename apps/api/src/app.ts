import Fastify, { type FastifyInstance } from 'fastify';
import { registerErrorHandler } from './plugins/error-handler.js';
import { baseRoutes } from './route.js';

export const buildApp = (): FastifyInstance => {
  const app = Fastify({
    logger: true,
  });

  registerErrorHandler(app);
  app.register(baseRoutes);

  return app;
};
