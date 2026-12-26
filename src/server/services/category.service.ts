import { AppError } from "@/server/errors/app-error";
import {
  categoryRepository,
  type CategoryWithTaskCount,
} from "@/server/repositories/category.repository";
import type {
  CreateCategoryInput,
  UpdateCategoryInput,
} from "@/server/validators/category.validator";

export interface CategoryDto {
  id: string;
  name: string;
  color: string;
  taskCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CategoryListResult {
  categories: CategoryDto[];
  uncategorizedCount: number;
}

const DUPLICATE_CATEGORY_MESSAGE = "Kategori dengan nama tersebut sudah ada";
const DUPLICATE_CATEGORY_FIELDS = { name: ["Nama kategori sudah digunakan"] };

function toCategoryDto(category: CategoryWithTaskCount): CategoryDto {
  return {
    id: category.id,
    name: category.name,
    color: category.color,
    taskCount: category._count?.tasks ?? 0,
    createdAt: category.createdAt,
    updatedAt: category.updatedAt,
  };
}

async function assertCategoryOwnership(
  userId: string,
  categoryId: string,
): Promise<CategoryWithTaskCount> {
  const existing = await categoryRepository.findById(categoryId);
  if (!existing) {
    throw AppError.notFound("Kategori tidak ditemukan");
  }
  if (existing.userId !== userId) {
    throw AppError.forbidden("Anda tidak memiliki izin untuk mengakses kategori ini");
  }
  return existing;
}

export const categoryService = {
  async list(userId: string): Promise<CategoryListResult> {
    const categories = await categoryRepository.findAllWithTaskCountByUserId(userId);
    const uncategorizedCount =
      await categoryRepository.countUncategorizedTasksByUserId(userId);

    return {
      categories: categories.map(toCategoryDto),
      uncategorizedCount,
    };
  },

  async create(userId: string, input: CreateCategoryInput): Promise<CategoryDto> {
    const duplicate = await categoryRepository.findByUserIdAndNameInsensitive(
      userId,
      input.name,
    );
    if (duplicate) {
      throw AppError.conflict(DUPLICATE_CATEGORY_MESSAGE, DUPLICATE_CATEGORY_FIELDS);
    }

    const created = await categoryRepository.create(userId, {
      name: input.name,
      color: input.color,
    });
    return toCategoryDto(created);
  },

  async update(
    userId: string,
    categoryId: string,
    input: UpdateCategoryInput,
  ): Promise<CategoryDto> {
    await assertCategoryOwnership(userId, categoryId);

    if (input.name !== undefined) {
      const duplicate = await categoryRepository.findByUserIdAndNameInsensitive(
        userId,
        input.name,
        categoryId,
      );
      if (duplicate) {
        throw AppError.conflict(DUPLICATE_CATEGORY_MESSAGE, DUPLICATE_CATEGORY_FIELDS);
      }
    }

    const updated = await categoryRepository.updateByIdAndUserId(
      categoryId,
      userId,
      {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.color !== undefined ? { color: input.color } : {}),
      },
    );

    return toCategoryDto(updated);
  },

  async remove(userId: string, categoryId: string): Promise<{ id: string }> {
    await assertCategoryOwnership(userId, categoryId);
    await categoryRepository.deleteByIdAndUserId(categoryId, userId);

    return { id: categoryId };
  },
};
