import type { NextRequest } from "next/server";
import { apiSuccess } from "@/lib/api-response";
import { requireAuthUser } from "@/server/auth/get-auth-user";
import { handleApiError } from "@/server/errors/handle-api-error";
import { taskService } from "@/server/services/task.service";
import {
  taskIdParamSchema,
  updateTaskSchema,
} from "@/server/validators/task.validator";

interface TaskRouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, context: TaskRouteContext) {
  try {
    const authUser = await requireAuthUser(request);
    const { id } = taskIdParamSchema.parse(await context.params);
    const task = await taskService.getTaskDetail(authUser.id, id);

    return apiSuccess(task, "Detail tugas berhasil diambil", 200);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest, context: TaskRouteContext) {
  try {
    const authUser = await requireAuthUser(request);
    const { id } = taskIdParamSchema.parse(await context.params);
    const body: unknown = await request.json();
    const input = updateTaskSchema.parse(body);
    const task = await taskService.updateTask(authUser.id, id, input);

    return apiSuccess(task, "Tugas berhasil diperbarui", 200);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, context: TaskRouteContext) {
  try {
    const authUser = await requireAuthUser(request);
    const { id } = taskIdParamSchema.parse(await context.params);
    const data = await taskService.deleteTask(authUser.id, id);

    return apiSuccess(data, "Tugas berhasil dihapus", 200);
  } catch (error) {
    return handleApiError(error);
  }
}
