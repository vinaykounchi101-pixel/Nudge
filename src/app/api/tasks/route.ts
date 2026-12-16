import { getCurrentUserId } from "@/lib/constants";
import { ValidationError } from "@/lib/errors";
import { handleRoute, okResponse } from "@/server/api/response";
import { taskService } from "@/server/services/task.service";
import {
  createTaskSchema,
  listTasksQuerySchema,
} from "@/validation/task.schema";

async function parseJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new ValidationError("Request body must be valid JSON.");
  }
}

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
