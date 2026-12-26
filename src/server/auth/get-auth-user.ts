import type { NextRequest } from "next/server";
import { ACCESS_TOKEN_COOKIE } from "@/server/auth/cookies";
import { verifyAccessToken } from "@/server/auth/jwt";
import { AppError } from "@/server/errors/app-error";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
}

function extractAccessToken(request: NextRequest): string | null {
  const cookieToken = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
  if (cookieToken) {
    return cookieToken;
  }

  const authHeader = request.headers.get("authorization");
  if (!authHeader) {
    return null;
  }

  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

export async function requireAuthUser(
  request: NextRequest,
): Promise<AuthUser> {
  const token = extractAccessToken(request);
  if (!token) {
    throw AppError.unauthorized();
  }

  try {
    const payload = await verifyAccessToken(token);
    return {
      id: payload.sub,
      email: payload.email,
      name: payload.name,
    };
  } catch {
    throw AppError.unauthorized("Sesi tidak valid atau sudah berakhir");
  }
}
