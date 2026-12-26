import type { NextRequest } from "next/server";
import { apiSuccess } from "@/lib/api-response";
import { requireAuthUser } from "@/server/auth/get-auth-user";
import { handleApiError } from "@/server/errors/handle-api-error";
import { authService } from "@/server/services/auth.service";

export async function GET(request: NextRequest) {
  try {
    const authUser = await requireAuthUser(request);
    const user = await authService.getMe(authUser.id);

    return apiSuccess(user, "Data pengguna berhasil diambil", 200);
  } catch (error) {
    return handleApiError(error);
  }
}
