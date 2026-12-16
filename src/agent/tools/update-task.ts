import { tool } from "ai";
import { z } from "zod";
import type { AgentContext } from "@/agent/core/context";
import { taskService, type TaskService } from "@/server/services/task.service";
import { updateTaskSchema } from "@/validation/task.schema";
import { executeToolSafely, serializeTaskForTool } from "./shared";

const updateTaskToolSchema = z
  .object({
    id: z.string().uuid("Invalid task ID."),
    title: z.string().trim().min(1).max(200).optional(),
    description: z.string().trim().max(2000).nullable().optional(),
    dueDate: z.string().nullable().optional(),
    priority: z.enum(["LOW", "MEDIUM", "HIGH"]).optional(),
    completed: z.boolean().optional(),
  })
  .refine(
    (data) =>
      data.title !== undefined ||
      data.description !== undefined ||
      data.dueDate !== undefined ||
      data.priority !== undefined ||
      data.completed !== undefined,
    { message: "At least one field to update must be provided." },
  );

export function createUpdateTaskTool(
  ctx: AgentContext,
  service: TaskService = taskService,
) {
  return tool({
    description:
      "Update an existing task's title, description, priority (LOW/MEDIUM/HIGH), dueDate (ISO 8601 string or null to clear), or completed status (false to reopen). Requires the task UUID.",
    inputSchema: updateTaskToolSchema,
    execute: async (input) =>
      executeToolSafely(
        ctx,
        "updateTask",
        input,
        updateTaskToolSchema,
        async (valid) => {
          const { id, ...patch } = valid;
          const validatedPatch = updateTaskSchema.parse(patch);
          const task = await service.update(ctx.userId, id, validatedPatch);
          return { task: serializeTaskForTool(task) };
        },
      ),
  });
}
