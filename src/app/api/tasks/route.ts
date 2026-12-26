import type { NextRequest } from "next/server";
import { apiSuccess } from "@/lib/api-response";
import { requireAuthUser } from "@/server/auth/get-auth-user";
import { handleApiError } from "@/server/errors/handle-api-error";
import { taskService } from "@/server/services/task.service";
import {
  createTaskSchema,
  parseTaskQuery,
} from "@/server/validators/task.validator";

export async function GET(request: NextRequest) {
  try {
    const authUser = await requireAuthUser(request);
    const query = parseTaskQuery(request.nextUrl.searchParams);
    const { items, meta } = await taskService.listTasks(authUser.id, query);

    return apiSuccess(items, "Daftar tugas berhasil diambil", 200, meta);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const authUser = await requireAuthUser(request);
    const body: unknown = await request.json();
    const input = createTaskSchema.parse(body);
    const task = await taskService.createTask(authUser.id, input);

    return apiSuccess(task, "Tugas berhasil dibuat", 201);
  } catch (error) {
    return handleApiError(error);
  }
}
