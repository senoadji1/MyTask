import type { NextRequest } from "next/server";
import { apiSuccess } from "@/lib/api-response";
import { requireAuthUser } from "@/server/auth/get-auth-user";
import { handleApiError } from "@/server/errors/handle-api-error";
import { categoryService } from "@/server/services/category.service";
import { createCategorySchema } from "@/server/validators/category.validator";

export async function GET(request: NextRequest) {
  try {
    const authUser = await requireAuthUser(request);
    const data = await categoryService.list(authUser.id);

    return apiSuccess(data, "Daftar kategori berhasil diambil", 200);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const authUser = await requireAuthUser(request);
    const body: unknown = await request.json();
    const input = createCategorySchema.parse(body);
    const data = await categoryService.create(authUser.id, input);

    return apiSuccess(data, "Kategori berhasil dibuat", 201);
  } catch (error) {
    return handleApiError(error);
  }
}
