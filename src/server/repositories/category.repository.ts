import type { Category } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface CategoryWithTaskCount extends Category {
  _count?: {
    tasks: number;
  };
}

export interface CreateCategoryData {
  name: string;
  color: string;
}

export interface UpdateCategoryData {
  name?: string;
  color?: string;
}

const taskCountInclude = {
  _count: {
    select: { tasks: true },
  },
} as const;

export const categoryRepository = {
  findAllWithTaskCountByUserId(userId: string): Promise<CategoryWithTaskCount[]> {
    return prisma.category.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
      include: taskCountInclude,
    });
  },

  countUncategorizedTasksByUserId(userId: string): Promise<number> {
    return prisma.task.count({
      where: { userId, categoryId: null },
    });
  },

  findById(id: string): Promise<CategoryWithTaskCount | null> {
    return prisma.category.findUnique({
      where: { id },
      include: taskCountInclude,
    });
  },

  findByUserIdAndNameInsensitive(
    userId: string,
    name: string,
    excludeId?: string,
  ): Promise<Category | null> {
    return prisma.category.findFirst({
      where: {
        userId,
        name: { equals: name, mode: "insensitive" },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
    });
  },

  create(userId: string, data: CreateCategoryData): Promise<Category> {
    return prisma.category.create({
      data: {
        userId,
        name: data.name,
        color: data.color,
      },
    });
  },

  updateByIdAndUserId(
    id: string,
    userId: string,
    data: UpdateCategoryData,
  ): Promise<CategoryWithTaskCount> {
    return prisma.category.update({
      where: { id, userId },
      data,
      include: taskCountInclude,
    });
  },

  deleteByIdAndUserId(id: string, userId: string): Promise<Category> {
    return prisma.category.delete({
      where: { id, userId },
    });
  },
};
