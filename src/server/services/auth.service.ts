import { signAccessToken, signRefreshToken, verifyRefreshToken } from "@/server/auth/jwt";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import { AppError } from "@/server/errors/app-error";
import {
  userRepository,
  type PublicUserRecord,
} from "@/server/repositories/user.repository";
import type { LoginInput, RegisterInput } from "@/server/validators/auth.validator";

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
}

export interface AuthSession {
  user: PublicUser;
  accessToken: string;
  refreshToken: string;
}

const INVALID_CREDENTIALS_MESSAGE = "Email atau password salah";

function toPublicUser(user: PublicUserRecord): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
}

async function issueTokenPair(
  user: PublicUserRecord,
): Promise<{ accessToken: string; refreshToken: string }> {
  const [accessToken, refreshToken] = await Promise.all([
    signAccessToken({
      sub: user.id,
      email: user.email,
      name: user.name,
    }),
    signRefreshToken(user.id),
  ]);

  return { accessToken, refreshToken };
}

export const authService = {
  async register(input: RegisterInput): Promise<PublicUser> {
    const existing = await userRepository.findByEmail(input.email);
    if (existing) {
      throw AppError.conflict("Email sudah terdaftar", {
        email: ["Email sudah terdaftar"],
      });
    }

    const passwordHash = await hashPassword(input.password);
    const created = await userRepository.create({
      name: input.name,
      email: input.email,
      passwordHash,
    });

    return toPublicUser(created);
  },

  async login(input: LoginInput): Promise<AuthSession> {
    const user = await userRepository.findByEmail(input.email);
    if (!user) {
      throw AppError.unauthorized(INVALID_CREDENTIALS_MESSAGE);
    }

    const isPasswordValid = await verifyPassword(
      input.password,
      user.passwordHash,
    );
    if (!isPasswordValid) {
      throw AppError.unauthorized(INVALID_CREDENTIALS_MESSAGE);
    }

    const tokens = await issueTokenPair(user);
    return {
      user: toPublicUser(user),
      ...tokens,
    };
  },

  async refresh(refreshToken: string | undefined): Promise<AuthSession> {
    if (!refreshToken) {
      throw AppError.unauthorized("Refresh token tidak ditemukan");
    }

    let userId: string;
    try {
      const payload = await verifyRefreshToken(refreshToken);
      userId = payload.sub;
    } catch {
      throw AppError.unauthorized("Refresh token tidak valid atau sudah berakhir");
    }

    const user = await userRepository.findById(userId);
    if (!user) {
      throw AppError.unauthorized();
    }

    const tokens = await issueTokenPair(user);
    return {
      user: toPublicUser(user),
      ...tokens,
    };
  },

  async getMe(userId: string): Promise<PublicUser> {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw AppError.unauthorized();
    }

    return toPublicUser(user);
  },
};
