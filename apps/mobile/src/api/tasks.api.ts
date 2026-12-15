import type {
  CreateTaskInput,
  TaskDto,
  UpdateTaskInput,
} from '@dwellio/shared';
import { apiClient } from './auth.api';

export const tasksApi = {
  list: (assignedToMe = false) =>
    apiClient.request<TaskDto[]>(
      assignedToMe ? '/home/tasks?assignedTo=me' : '/home/tasks',
      { method: 'GET' },
    ),

  create: (input: CreateTaskInput) =>
    apiClient.request<TaskDto>('/home/tasks', {
      method: 'POST',
      body: input,
    }),

  update: (id: string, input: UpdateTaskInput) =>
    apiClient.request<TaskDto>(`/home/tasks/${id}`, {
      method: 'PATCH',
      body: input,
    }),

  remove: (id: string) =>
    apiClient.request<void>(`/home/tasks/${id}`, {
      method: 'DELETE',
    }),
};
