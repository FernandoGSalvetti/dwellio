import {
  AppError,
  ErrorCode,
  type CreateTaskInput,
  type TaskDto,
  type UpdateTaskInput,
} from '@dwellio/shared';
import type { HouseholdRepository } from '../repositories/household.repository.js';
import type {
  TaskRecord,
  TaskRepository,
  UpdateTaskData,
} from '../repositories/task.repository.js';

const toTaskDto = (record: TaskRecord): TaskDto => ({
  id: record.id,
  householdId: record.householdId,
  assignedToUserId: record.assignedToUserId,
  title: record.title,
  dueAt: record.dueAt.toISOString(),
  notifiedAt: record.notifiedAt ? record.notifiedAt.toISOString() : null,
  completedAt: record.completedAt ? record.completedAt.toISOString() : null,
  createdAt: record.createdAt.toISOString(),
});

export class TaskService {
  constructor(
    private readonly taskRepository: TaskRepository,
    private readonly householdRepository: HouseholdRepository,
  ) {}

  public async listTasks(
    userId: string,
    assignedToMe: boolean,
  ): Promise<TaskDto[]> {
    const householdId = await this.requireHouseholdId(userId);
    const records = await this.taskRepository.listByHousehold(
      householdId,
      assignedToMe ? userId : undefined,
    );
    return records.map(toTaskDto);
  }

  public async createTask(
    userId: string,
    input: CreateTaskInput,
  ): Promise<TaskDto> {
    const householdId = await this.requireHouseholdId(userId);
    await this.assertMemberOfHousehold(householdId, input.assignedToUserId);

    const created = await this.taskRepository.create({
      householdId,
      assignedToUserId: input.assignedToUserId,
      title: input.title,
      dueAt: new Date(input.dueAt),
    });
    return toTaskDto(created);
  }

  public async updateTask(
    userId: string,
    taskId: string,
    input: UpdateTaskInput,
  ): Promise<TaskDto> {
    const householdId = await this.requireHouseholdId(userId);
    const existing = await this.taskRepository.findByIdInHousehold(
      taskId,
      householdId,
    );
    if (existing === null) {
      throw new AppError({
        code: ErrorCode.NOT_FOUND,
        statusCode: 404,
        message: 'Task not found',
      });
    }

    if (input.assignedToUserId !== undefined) {
      await this.assertMemberOfHousehold(householdId, input.assignedToUserId);
    }

    const updateData: UpdateTaskData = {};
    if (input.title !== undefined) {
      updateData.title = input.title;
    }
    if (input.assignedToUserId !== undefined) {
      updateData.assignedToUserId = input.assignedToUserId;
    }
    if (input.dueAt !== undefined) {
      updateData.dueAt = new Date(input.dueAt);
      updateData.notifiedAt = null;
    }
    if (input.completed !== undefined) {
      updateData.completedAt = input.completed ? new Date() : null;
    }

    const updated = await this.taskRepository.updateInHousehold(
      taskId,
      householdId,
      updateData,
    );
    /* v8 ignore next 7 */
    if (updated === null) {
      throw new AppError({
        code: ErrorCode.NOT_FOUND,
        statusCode: 404,
        message: 'Task not found',
      });
    }
    return toTaskDto(updated);
  }

  public async deleteTask(userId: string, taskId: string): Promise<void> {
    const householdId = await this.requireHouseholdId(userId);
    const deleted = await this.taskRepository.deleteInHousehold(taskId, householdId);
    if (!deleted) {
      throw new AppError({
        code: ErrorCode.NOT_FOUND,
        statusCode: 404,
        message: 'Task not found',
      });
    }
  }

  private async requireHouseholdId(userId: string): Promise<string> {
    const household = await this.householdRepository.findByUserId(userId);
    if (household === null) {
      throw new AppError({
        code: ErrorCode.NOT_FOUND,
        statusCode: 404,
        message: 'User does not belong to a household',
      });
    }
    return household.id;
  }

  private async assertMemberOfHousehold(
    householdId: string,
    targetUserId: string,
  ): Promise<void> {
    const members = await this.householdRepository.listMembers(householdId);
    const isMember = members.some((member) => member.id === targetUserId);
    if (!isMember) {
      throw new AppError({
        code: ErrorCode.VALIDATION_ERROR,
        statusCode: 400,
        message: 'Assignee must belong to the same household',
      });
    }
  }
}
