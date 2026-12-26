import { apiSuccess } from "@/lib/api-response";
import { clearAuthCookies } from "@/server/auth/cookies";
import { handleApiError } from "@/server/errors/handle-api-error";

export async function POST() {
  try {
    const response = apiSuccess(null, "Logout berhasil", 200);
    clearAuthCookies(response);
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
