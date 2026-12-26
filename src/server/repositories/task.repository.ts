import type { Prisma, Task } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { DbClient } from "@/server/repositories/task-log.repository";

export const taskCategorySelect = {
  id: true,
  name: true,
  color: true,
} satisfies Prisma.CategorySelect;

export type TaskWithCategory = Prisma.TaskGetPayload<{
  include: { category: { select: typeof taskCategorySelect } };
}>;

export type TaskWithDetails = Prisma.TaskGetPayload<{
  include: {
    category: { select: typeof taskCategorySelect };
    logs: true;
  };
}>;

export interface FindManyTasksPaginatedParams {
  where: Prisma.TaskWhereInput;
  orderBy: Prisma.TaskOrderByWithRelationInput[];
  skip: number;
  take: number;
}

export const taskRepository = {
  async findManyPaginated({
    where,
    orderBy,
    skip,
    take,
  }: FindManyTasksPaginatedParams): Promise<{
    items: TaskWithCategory[];
    total: number;
  }> {
    const [items, total] = await prisma.$transaction([
      prisma.task.findMany({
        where,
        orderBy,
        skip,
        take,
        include: { category: { select: taskCategorySelect } },
      }),
      prisma.task.count({ where }),
    ]);

    return { items, total };
  },

  findById(id: string): Promise<Task | null> {
    return prisma.task.findUnique({ where: { id } });
  },

  findByIdWithDetails(id: string): Promise<TaskWithDetails | null> {
    return prisma.task.findUnique({
      where: { id },
      include: {
        category: { select: taskCategorySelect },
        logs: { orderBy: { createdAt: "desc" } },
      },
    });
  },

  create(
    data: Prisma.TaskUncheckedCreateInput,
    db: DbClient = prisma,
  ): Promise<TaskWithCategory> {
    return db.task.create({
      data,
      include: { category: { select: taskCategorySelect } },
    });
  },

  update(
    id: string,
    data: Prisma.TaskUncheckedUpdateInput,
    db: DbClient = prisma,
  ): Promise<TaskWithCategory> {
    return db.task.update({
      where: { id },
      data,
      include: { category: { select: taskCategorySelect } },
    });
  },

  deleteById(id: string): Promise<Task> {
    return prisma.task.delete({ where: { id } });
  },
};
