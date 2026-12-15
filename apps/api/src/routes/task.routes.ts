import type { FastifyInstance, FastifyPluginAsync, FastifyRequest } from 'fastify';
import {
  AppError,
  ErrorCode,
  createTaskSchema,
  listTasksQuerySchema,
  taskIdParamsSchema,
  updateTaskSchema,
} from '@dwellio/shared';
import { createAuthGuard } from '../plugins/auth-guard.js';
import type { JwtService } from '../services/jwt.service.js';
import type { TaskService } from '../services/task.service.js';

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

export const createTaskRoutes = (
  taskService: TaskService,
  jwtService: JwtService,
): FastifyPluginAsync => {
  const authGuard = createAuthGuard(jwtService);

  return async (app: FastifyInstance) => {
    app.get('/home/tasks', { preHandler: authGuard }, async (request, reply) => {
      const query = listTasksQuerySchema.parse(request.query);
      const tasks = await taskService.listTasks(
        requireUserId(request),
        query.assignedTo === 'me',
      );
      return reply.status(200).send(tasks);
    });

    app.post('/home/tasks', { preHandler: authGuard }, async (request, reply) => {
      const input = createTaskSchema.parse(request.body);
      const task = await taskService.createTask(requireUserId(request), input);
      return reply.status(201).send(task);
    });

    app.patch('/home/tasks/:id', { preHandler: authGuard }, async (request, reply) => {
      const { id } = taskIdParamsSchema.parse(request.params);
      const input = updateTaskSchema.parse(request.body);
      const task = await taskService.updateTask(requireUserId(request), id, input);
      return reply.status(200).send(task);
    });

    app.delete('/home/tasks/:id', { preHandler: authGuard }, async (request, reply) => {
      const { id } = taskIdParamsSchema.parse(request.params);
      await taskService.deleteTask(requireUserId(request), id);
      return reply.status(204).send();
    });
  };
};
