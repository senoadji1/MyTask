import { SignJWT, jwtVerify } from "jose";

const MIN_SECRET_LENGTH = 32;
const ACCESS_TOKEN_EXP = "15m";
const REFRESH_TOKEN_EXP = "7d";
const encoder = new TextEncoder();

export interface AccessTokenPayload {
  sub: string;
  email: string;
  name: string;
}

export interface RefreshTokenPayload {
  sub: string;
  type: "refresh";
}

function getValidatedSecrets(): {
  accessSecret: Uint8Array;
  refreshSecret: Uint8Array;
} {
  const access = process.env.JWT_ACCESS_SECRET;
  const refresh = process.env.JWT_REFRESH_SECRET;

  if (!access || access.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `JWT_ACCESS_SECRET wajib diisi minimal ${MIN_SECRET_LENGTH} karakter`,
    );
  }
  if (!refresh || refresh.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `JWT_REFRESH_SECRET wajib diisi minimal ${MIN_SECRET_LENGTH} karakter`,
    );
  }
  if (access === refresh) {
    throw new Error(
      "JWT_ACCESS_SECRET dan JWT_REFRESH_SECRET tidak boleh sama",
    );
  }

  return {
    accessSecret: encoder.encode(access),
    refreshSecret: encoder.encode(refresh),
  };
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}

export function signAccessToken(payload: AccessTokenPayload): Promise<string> {
  const { accessSecret } = getValidatedSecrets();

  return new SignJWT({ email: payload.email, name: payload.name })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(ACCESS_TOKEN_EXP)
    .sign(accessSecret);
}

export function signRefreshToken(userId: string): Promise<string> {
  const { refreshSecret } = getValidatedSecrets();

  return new SignJWT({ type: "refresh" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(REFRESH_TOKEN_EXP)
    .sign(refreshSecret);
}

export async function verifyAccessToken(
  token: string,
): Promise<AccessTokenPayload> {
  const { accessSecret } = getValidatedSecrets();
  const { payload } = await jwtVerify(token, accessSecret, {
    algorithms: ["HS256"],
  });

  if (
    !isNonEmptyString(payload.sub) ||
    !isNonEmptyString(payload.email) ||
    !isNonEmptyString(payload.name)
  ) {
    throw new Error("Invalid access token claims");
  }

  return {
    sub: payload.sub,
    email: payload.email,
    name: payload.name,
  };
}

export async function verifyRefreshToken(
  token: string,
): Promise<RefreshTokenPayload> {
  const { refreshSecret } = getValidatedSecrets();
  const { payload } = await jwtVerify(token, refreshSecret, {
    algorithms: ["HS256"],
  });

  if (!isNonEmptyString(payload.sub) || payload.type !== "refresh") {
    throw new Error("Invalid refresh token claims");
  }

  return {
    sub: payload.sub,
    type: "refresh",
  };
}
