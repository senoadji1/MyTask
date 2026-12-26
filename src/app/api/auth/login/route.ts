import type { NextRequest } from "next/server";
import { apiSuccess } from "@/lib/api-response";
import { setAuthCookies } from "@/server/auth/cookies";
import { enforceRateLimit } from "@/server/auth/rate-limit";
import { handleApiError } from "@/server/errors/handle-api-error";
import { authService } from "@/server/services/auth.service";
import { loginSchema } from "@/server/validators/auth.validator";

export async function POST(request: NextRequest) {
  try {
    enforceRateLimit(request, "auth:login");
    const body: unknown = await request.json();
    const input = loginSchema.parse(body);
    const { user, accessToken, refreshToken } = await authService.login(input);

    const response = apiSuccess(user, "Login berhasil", 200);
    setAuthCookies(response, { accessToken, refreshToken });
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
