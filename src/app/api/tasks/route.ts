import { getCurrentUserId } from "@/lib/constants";
import { handleRoute, okResponse, parseJsonBody } from "@/server/api/response";
import { taskService } from "@/server/services/task.service";
import {
  createTaskSchema,
  listTasksQuerySchema,
} from "@/validation/task.schema";

export async function GET(request: Request) {
  return handleRoute(async () => {
    const userId = getCurrentUserId();
    const { searchParams } = new URL(request.url);
    const rawQuery = Object.fromEntries(searchParams.entries());
    const query = listTasksQuerySchema.parse(rawQuery);
    const tasks = await taskService.list(userId, query);
    return okResponse({ tasks });
  });
}

export async function POST(request: Request) {
  return handleRoute(async () => {
    const userId = getCurrentUserId();
    const body = await parseJsonBody(request);
    const input = createTaskSchema.parse(body);
    const task = await taskService.create(userId, input);
    return okResponse({ task }, 201);
  });
}
