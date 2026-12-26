import type { NextRequest } from "next/server";
import { apiSuccess } from "@/lib/api-response";
import { requireAuthUser } from "@/server/auth/get-auth-user";
import { handleApiError } from "@/server/errors/handle-api-error";
import { taskService } from "@/server/services/task.service";
import { taskIdParamSchema } from "@/server/validators/task.validator";

interface TaskLogsRouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(
  request: NextRequest,
  context: TaskLogsRouteContext,
) {
  try {
    const authUser = await requireAuthUser(request);
    const { id } = taskIdParamSchema.parse(await context.params);
    const logs = await taskService.getTaskLogs(authUser.id, id);

    return apiSuccess(logs, "Riwayat aktivitas tugas berhasil diambil", 200);
  } catch (error) {
    return handleApiError(error);
  }
}
