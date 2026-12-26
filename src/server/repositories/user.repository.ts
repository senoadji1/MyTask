import type { User } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type PublicUserRecord = Pick<
  User,
  "id" | "name" | "email" | "createdAt"
>;

export interface CreateUserData {
  name: string;
  email: string;
  passwordHash: string;
}

const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  createdAt: true,
} as const;

export const userRepository = {
  findByEmail(email: string): Promise<User | null> {
    return prisma.user.findUnique({ where: { email } });
  },

  findById(id: string): Promise<PublicUserRecord | null> {
    return prisma.user.findUnique({
      where: { id },
      select: publicUserSelect,
    });
  },

  create(data: CreateUserData): Promise<PublicUserRecord> {
    return prisma.user.create({
      data,
      select: publicUserSelect,
    });
  },
};
