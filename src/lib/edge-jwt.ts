import { jwtVerify } from "jose";

export const ACCESS_TOKEN_COOKIE = "access_token";
export const REFRESH_TOKEN_COOKIE = "refresh_token";

const MIN_SECRET_LENGTH = 32;
const encoder = new TextEncoder();

function getEncodedSecret(
  envValue: string | undefined,
  otherEnvValue: string | undefined,
): Uint8Array | null {
  if (!envValue || envValue.length < MIN_SECRET_LENGTH) {
    return null;
  }
  if (otherEnvValue && envValue === otherEnvValue) {
    return null;
  }
  return encoder.encode(envValue);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}

export async function verifyEdgeAccessToken(
  token: string | undefined | null,
): Promise<boolean> {
  if (!token) {
    return false;
  }

  const secret = getEncodedSecret(
    process.env.JWT_ACCESS_SECRET,
    process.env.JWT_REFRESH_SECRET,
  );
  if (!secret) {
    return false;
  }

  try {
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"],
    });
    return isNonEmptyString(payload.sub);
  } catch {
    return false;
  }
}

export async function verifyEdgeRefreshToken(
  token: string | undefined | null,
): Promise<boolean> {
  if (!token) {
    return false;
  }

  const secret = getEncodedSecret(
    process.env.JWT_REFRESH_SECRET,
    process.env.JWT_ACCESS_SECRET,
  );
  if (!secret) {
    return false;
  }

  try {
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"],
    });
    return isNonEmptyString(payload.sub) && payload.type === "refresh";
  } catch {
    return false;
  }
}
