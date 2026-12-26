import type { NextRequest } from "next/server";
import { apiSuccess } from "@/lib/api-response";
import { REFRESH_TOKEN_COOKIE, setAuthCookies } from "@/server/auth/cookies";
import { handleApiError } from "@/server/errors/handle-api-error";
import { authService } from "@/server/services/auth.service";

export async function POST(request: NextRequest) {
  try {
    const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
    const { user, accessToken, refreshToken: newRefreshToken } =
      await authService.refresh(refreshToken);

    const response = apiSuccess(user, "Token berhasil diperbarui", 200);
    setAuthCookies(response, { accessToken, refreshToken: newRefreshToken });
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
