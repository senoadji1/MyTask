import type { NextRequest } from "next/server";
import { apiSuccess } from "@/lib/api-response";
import { requireAuthUser } from "@/server/auth/get-auth-user";
import { handleApiError } from "@/server/errors/handle-api-error";
import { categoryService } from "@/server/services/category.service";
import {
  categoryIdParamSchema,
  updateCategorySchema,
} from "@/server/validators/category.validator";

interface CategoryRouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(
  request: NextRequest,
  context: CategoryRouteContext,
) {
  try {
    const authUser = await requireAuthUser(request);
    const { id } = categoryIdParamSchema.parse(await context.params);
    const body: unknown = await request.json();
    const input = updateCategorySchema.parse(body);
    const data = await categoryService.update(authUser.id, id, input);

    return apiSuccess(data, "Kategori berhasil diperbarui", 200);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  context: CategoryRouteContext,
) {
  try {
    const authUser = await requireAuthUser(request);
    const { id } = categoryIdParamSchema.parse(await context.params);
    const data = await categoryService.remove(authUser.id, id);

    return apiSuccess(data, "Kategori berhasil dihapus", 200);
  } catch (error) {
    return handleApiError(error);
  }
}
