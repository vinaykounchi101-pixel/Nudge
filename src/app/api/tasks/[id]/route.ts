import { NextResponse } from "next/server";
import { getCurrentUserId } from "@/lib/constants";
import { ValidationError } from "@/lib/errors";
import { handleRoute, okResponse } from "@/server/api/response";
import { taskService } from "@/server/services/task.service";
import { taskIdParamSchema, updateTaskSchema } from "@/validation/task.schema";

interface RouteContext {
  params: Promise<{ id: string }>;
}

async function parseJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new ValidationError("Request body must be valid JSON.");
  }
}

export async function GET(_request: Request, context: RouteContext) {
  return handleRoute(async () => {
    const userId = getCurrentUserId();
    const { id } = taskIdParamSchema.parse(await context.params);
    const task = await taskService.getById(userId, id);
    return okResponse({ task });
  });
}

export async function PATCH(request: Request, context: RouteContext) {
  return handleRoute(async () => {
    const userId = getCurrentUserId();
    const { id } = taskIdParamSchema.parse(await context.params);
    const body = await parseJsonBody(request);
    const input = updateTaskSchema.parse(body);
    const task = await taskService.update(userId, id, input);
    return okResponse({ task });
  });
}

export async function DELETE(_request: Request, context: RouteContext) {
  return handleRoute(async () => {
    const userId = getCurrentUserId();
    const { id } = taskIdParamSchema.parse(await context.params);
    await taskService.delete(userId, id);
    return new NextResponse(null, { status: 204 });
  });
}
