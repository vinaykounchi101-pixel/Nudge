import { getCurrentUserId } from "@/lib/constants";
import { handleRoute, okResponse } from "@/server/api/response";
import { taskService } from "@/server/services/task.service";
import { taskIdParamSchema } from "@/validation/task.schema";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(_request: Request, context: RouteContext) {
  return handleRoute(async () => {
    const userId = getCurrentUserId();
    const { id } = taskIdParamSchema.parse(await context.params);
    const task = await taskService.complete(userId, id);
    return okResponse({ task });
  });
}
