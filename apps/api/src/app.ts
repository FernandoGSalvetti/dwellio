import Fastify from 'fastify';
import { baseRoutes } from './route.js';

export const buildApp = () => {
    const app = Fastify({
        logger: true,
    });
    app.register(baseRoutes);
    return app;
}

export const app = buildApp();