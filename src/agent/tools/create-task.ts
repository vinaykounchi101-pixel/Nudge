import { tool } from "ai";
import { z } from "zod";
import type { AgentContext } from "@/agent/core/context";
import { ValidationError } from "@/lib/errors";
import { taskService, type TaskService } from "@/server/services/task.service";
import { createTaskSchema } from "@/validation/task.schema";
import { executeToolSafely, serializeTaskForTool } from "./shared";

const createTaskToolSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000).nullable().optional(),
  dueDate: z.string().nullable().optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).optional(),
});

export function createCreateTaskTool(
  ctx: AgentContext,
  service: TaskService = taskService,
) {
  return tool({
    description:
      "Create a new task for the user. Use when the user asks to add, create, or remember a task. Dates must be ISO 8601 strings (e.g. 2026-12-20T17:00:00+05:30).",
    inputSchema: createTaskToolSchema,
    execute: async (input) =>
      executeToolSafely(
        ctx,
        "createTask",
        input,
        createTaskToolSchema,
        async (valid) => {
          const parsed = createTaskSchema.safeParse(valid);
          if (!parsed.success) {
            const message = parsed.error.issues
              .map(
                (issue) =>
                  `${issue.path.join(".") || "input"}: ${issue.message}`,
              )
              .join("; ");
            throw new ValidationError(message);
          }
          const task = await service.create(ctx.userId, parsed.data);
          return { task: serializeTaskForTool(task) };
        },
      ),
  });
}
