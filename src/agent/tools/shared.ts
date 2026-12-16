import type { ZodType, ZodTypeDef } from "zod";
import type { AgentContext } from "@/agent/core/context";
import { fail, ok, type ToolResultEnvelope } from "@/agent/shared/envelope";
import { AppError } from "@/lib/errors";

export interface TaskLike {
  id: string;
  title: string;
  description: string | null;
  completed: boolean;
  priority: "LOW" | "MEDIUM" | "HIGH";
  dueDate: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface SerializedTask {
  id: string;
  title: string;
  description: string | null;
  completed: boolean;
  priority: "LOW" | "MEDIUM" | "HIGH";
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export function serializeTaskForTool(task: TaskLike): SerializedTask {
  return {
    id: task.id,
    title: task.title,
    description: task.description,
    completed: task.completed,
    priority: task.priority,
    dueDate: task.dueDate ? task.dueDate.toISOString() : null,
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
  };
}

export async function executeToolSafely<TInput, TOutput>(
  ctx: AgentContext,
  toolName: string,
  rawArgs: unknown,
  schema: ZodType<TInput, ZodTypeDef, unknown>,
  handler: (input: TInput) => Promise<TOutput>,
): Promise<ToolResultEnvelope<TOutput>> {
  const startedAt = Date.now();
  const safeArgs =
    typeof rawArgs === "object" && rawArgs !== null
      ? (rawArgs as Record<string, unknown>)
      : {};

  const parsed = schema.safeParse(rawArgs);
  if (!parsed.success) {
    const message = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "input"}: ${issue.message}`)
      .join("; ");
    const envelope = fail("VALIDATION_ERROR", message);
    ctx.onToolTrace?.({
      toolName,
      arguments: safeArgs,
      result: envelope as unknown as Record<string, unknown>,
      status: "error",
      durationMs: Date.now() - startedAt,
    });
    return envelope;
  }

  try {
    const data = await handler(parsed.data);
    const envelope = ok(data);
    ctx.onToolTrace?.({
      toolName,
      arguments: safeArgs,
      result: envelope as unknown as Record<string, unknown>,
      status: "success",
      durationMs: Date.now() - startedAt,
    });
    return envelope;
  } catch (err) {
    const envelope =
      err instanceof AppError
        ? fail(err.code, err.message)
        : fail("INTERNAL", "Tool execution failed.");
    ctx.onToolTrace?.({
      toolName,
      arguments: safeArgs,
      result: envelope as unknown as Record<string, unknown>,
      status: "error",
      durationMs: Date.now() - startedAt,
    });
    return envelope;
  }
}
