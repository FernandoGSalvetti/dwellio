import { z } from 'zod';
import { nonEmptyStringSchema, uuidSchema } from './common.dto.js';

export const createTaskSchema = z.object({
  title: nonEmptyStringSchema.max(200),
  dueAt: z.iso.datetime(),
  assignedToUserId: uuidSchema,
});

export const updateTaskSchema = z
  .object({
    title: nonEmptyStringSchema.max(200).optional(),
    dueAt: z.iso.datetime().optional(),
    assignedToUserId: uuidSchema.optional(),
    completed: z.boolean().optional(),
  })
  .refine(
    (data) =>
      data.title !== undefined ||
      data.dueAt !== undefined ||
      data.assignedToUserId !== undefined ||
      data.completed !== undefined,
    { message: 'At least one field must be provided' },
  );

export const listTasksQuerySchema = z.object({
  assignedTo: z.literal('me').optional(),
});

export const taskIdParamsSchema = z.object({
  id: uuidSchema,
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>;
export type TaskIdParams = z.infer<typeof taskIdParamsSchema>;

export interface TaskDto {
  id: string;
  householdId: string;
  assignedToUserId: string;
  title: string;
  dueAt: string;
  notifiedAt: string | null;
  completedAt: string | null;
  createdAt: string;
}
