import type {
  Prisma,
  PrismaClient,
  TaskLog,
  TaskLogAction,
  TaskStatus,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type DbClient = PrismaClient | Prisma.TransactionClient;

export interface CreateTaskLogData {
  taskId: string;
  userId: string;
  action: TaskLogAction;
  fromStatus: TaskStatus | null;
  toStatus: TaskStatus;
}

export const taskLogRepository = {
  create(data: CreateTaskLogData, db: DbClient = prisma): Promise<TaskLog> {
    return db.taskLog.create({ data });
  },

  findByTaskId(taskId: string): Promise<TaskLog[]> {
    return prisma.taskLog.findMany({
      where: { taskId },
      orderBy: { createdAt: "desc" },
    });
  },
};
