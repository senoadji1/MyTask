import type { Prisma, Task, TaskLog } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/server/errors/app-error";
import { categoryRepository } from "@/server/repositories/category.repository";
import { taskLogRepository } from "@/server/repositories/task-log.repository";
import {
  taskRepository,
  type TaskWithCategory,
  type TaskWithDetails,
} from "@/server/repositories/task.repository";
import type {
  CreateTaskInput,
  TaskQueryInput,
  UpdateTaskInput,
} from "@/server/validators/task.validator";
import type { PaginationMeta } from "@/types/api";

export interface TaskListResult {
  items: TaskWithCategory[];
  meta: PaginationMeta;
}

async function assertCategoryOwnership(
  categoryId: string,
  userId: string,
): Promise<void> {
  const category = await categoryRepository.findById(categoryId);
  if (!category) {
    throw AppError.notFound("Kategori tidak ditemukan");
  }
  if (category.userId !== userId) {
    throw AppError.forbidden(
      "Anda tidak memiliki izin untuk menggunakan kategori ini",
    );
  }
}

async function assertTaskOwnership(
  taskId: string,
  userId: string,
): Promise<Task> {
  const task = await taskRepository.findById(taskId);
  if (!task) {
    throw AppError.notFound("Tugas tidak ditemukan");
  }
  if (task.userId !== userId) {
    throw AppError.forbidden(
      "Anda tidak memiliki izin untuk mengakses tugas ini",
    );
  }
  return task;
}

function buildTaskOrderBy(
  sortBy: TaskQueryInput["sortBy"],
  order: TaskQueryInput["order"],
): Prisma.TaskOrderByWithRelationInput[] {
  if (sortBy === "dueDate") {
    return [{ dueDate: { sort: order, nulls: "last" } }, { createdAt: "desc" }];
  }
  if (sortBy === "priority") {
    return [{ priority: order }, { createdAt: "desc" }];
  }
  return [{ createdAt: order }];
}

export const taskService = {
  async listTasks(
    userId: string,
    query: TaskQueryInput,
  ): Promise<TaskListResult> {
    const where: Prisma.TaskWhereInput = { userId };

    if (query.status) {
      where.status = query.status;
    }
    if (query.priority) {
      where.priority = query.priority;
    }
    if (query.categoryId) {
      where.categoryId =
        query.categoryId === "uncategorized" ? null : query.categoryId;
    }
    if (query.search) {
      where.title = { contains: query.search, mode: "insensitive" };
    }

    const skip = (query.page - 1) * query.limit;
    const { items, total } = await taskRepository.findManyPaginated({
      where,
      orderBy: buildTaskOrderBy(query.sortBy, query.order),
      skip,
      take: query.limit,
    });

    return {
      items,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  },

  async createTask(
    userId: string,
    input: CreateTaskInput,
  ): Promise<TaskWithCategory> {
    if (typeof input.categoryId === "string") {
      await assertCategoryOwnership(input.categoryId, userId);
    }

    return prisma.$transaction(async (tx) => {
      const task = await taskRepository.create(
        {
          userId,
          title: input.title,
          ...(input.description !== undefined
            ? { description: input.description }
            : {}),
          ...(input.status !== undefined ? { status: input.status } : {}),
          ...(input.priority !== undefined ? { priority: input.priority } : {}),
          ...(input.dueDate !== undefined ? { dueDate: input.dueDate } : {}),
          ...(input.categoryId !== undefined
            ? { categoryId: input.categoryId }
            : {}),
        },
        tx,
      );

      await taskLogRepository.create(
        {
          taskId: task.id,
          userId,
          action: "CREATED",
          fromStatus: null,
          toStatus: task.status,
        },
        tx,
      );

      return task;
    });
  },

  async getTaskDetail(
    userId: string,
    taskId: string,
  ): Promise<TaskWithDetails> {
    const task = await taskRepository.findByIdWithDetails(taskId);
    if (!task) {
      throw AppError.notFound("Tugas tidak ditemukan");
    }
    if (task.userId !== userId) {
      throw AppError.forbidden(
        "Anda tidak memiliki izin untuk mengakses tugas ini",
      );
    }
    return task;
  },

  async updateTask(
    userId: string,
    taskId: string,
    input: UpdateTaskInput,
  ): Promise<TaskWithCategory> {
    const existing = await assertTaskOwnership(taskId, userId);

    if (typeof input.categoryId === "string") {
      await assertCategoryOwnership(input.categoryId, userId);
    }

    const data: Prisma.TaskUncheckedUpdateInput = {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined
        ? { description: input.description }
        : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.priority !== undefined ? { priority: input.priority } : {}),
      ...(input.dueDate !== undefined ? { dueDate: input.dueDate } : {}),
      ...(input.categoryId !== undefined
        ? { categoryId: input.categoryId }
        : {}),
    };

    const nextStatus = input.status;
    if (nextStatus !== undefined && nextStatus !== existing.status) {
      return prisma.$transaction(async (tx) => {
        const updated = await taskRepository.update(taskId, data, tx);
        await taskLogRepository.create(
          {
            taskId,
            userId,
            action: "STATUS_CHANGED",
            fromStatus: existing.status,
            toStatus: nextStatus,
          },
          tx,
        );
        return updated;
      });
    }

    return taskRepository.update(taskId, data);
  },

  async deleteTask(userId: string, taskId: string): Promise<{ id: string }> {
    await assertTaskOwnership(taskId, userId);
    await taskRepository.deleteById(taskId);
    return { id: taskId };
  },

  async getTaskLogs(userId: string, taskId: string): Promise<TaskLog[]> {
    await assertTaskOwnership(taskId, userId);
    return taskLogRepository.findByTaskId(taskId);
  },
};
