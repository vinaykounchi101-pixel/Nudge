import { tool } from "ai";
import { z } from "zod";
import type { AgentContext } from "@/agent/core/context";
import { taskService, type TaskService } from "@/server/services/task.service";
import { taskIdParamSchema } from "@/validation/task.schema";
import { executeToolSafely, serializeTaskForTool } from "./shared";

const getTaskByIdInputSchema = z.object({
  id: z.string().uuid("Invalid task ID."),
});

export function createGetTaskByIdTool(
  ctx: AgentContext,
  service: TaskService = taskService,
) {
  return tool({
    description:
      "Retrieve a single task by its UUID. Use when you already have the exact task ID and need its full details.",
    inputSchema: getTaskByIdInputSchema,
    execute: async (input) =>
      executeToolSafely(
        ctx,
        "getTaskById",
        input,
        taskIdParamSchema,
        async (valid) => {
          const task = await service.getById(ctx.userId, valid.id);
          return { task: serializeTaskForTool(task) };
        },
      ),
  });
}
