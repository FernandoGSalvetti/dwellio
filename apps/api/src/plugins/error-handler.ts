import type { FastifyInstance } from 'fastify';
import { ZodError } from 'zod';
import { AppError, ErrorCode } from '@dwellio/shared';

export const registerErrorHandler = (app: FastifyInstance): void => {
  app.setErrorHandler((error, request, reply) => {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send(error.toJSON());
    }

    if (error instanceof ZodError) {
      const validationError = new AppError({
        code: ErrorCode.VALIDATION_ERROR,
        statusCode: 400,
        message: 'Validation failed',
        details: {
          issues: error.issues.map((issue) => ({
            path: issue.path.join('.'),
            message: issue.message,
          })),
        },
      });
      return reply.status(validationError.statusCode).send(validationError.toJSON());
    }

    const errorName = error instanceof Error ? error.name : 'UnknownError';
    request.log.error({ err: { name: errorName } }, 'Unhandled application error');

    const internalError = new AppError({
      code: ErrorCode.INTERNAL_ERROR,
      statusCode: 500,
      message: 'Internal server error',
    });
    return reply.status(internalError.statusCode).send(internalError.toJSON());
  });
};
