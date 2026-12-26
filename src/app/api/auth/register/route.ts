import type { NextRequest } from "next/server";
import { apiSuccess } from "@/lib/api-response";
import { enforceRateLimit } from "@/server/auth/rate-limit";
import { handleApiError } from "@/server/errors/handle-api-error";
import { authService } from "@/server/services/auth.service";
import { registerSchema } from "@/server/validators/auth.validator";

export async function POST(request: NextRequest) {
  try {
    enforceRateLimit(request, "auth:register");
    const body: unknown = await request.json();
    const input = registerSchema.parse(body);
    const user = await authService.register(input);

    return apiSuccess(user, "Registrasi berhasil", 201);
  } catch (error) {
    return handleApiError(error);
  }
}
