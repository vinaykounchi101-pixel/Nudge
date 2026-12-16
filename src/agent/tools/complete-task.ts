import { tool } from "ai";
import { z } from "zod";
import type { AgentContext } from "@/agent/core/context";
import { taskService, type TaskService } from "@/server/services/task.service";
import { taskIdParamSchema } from "@/validation/task.schema";
import { executeToolSafely, serializeTaskForTool } from "./shared";

const completeTaskInputSchema = z.object({
  id: z.string().uuid("Invalid task ID."),
});

export function createCompleteTaskTool(
  ctx: AgentContext,
  service: TaskService = taskService,
) {
  return tool({
    description:
      "Mark a task as completed by its UUID. Idempotent: if already completed, returns the task.",
    inputSchema: completeTaskInputSchema,
    execute: async (input) =>
      executeToolSafely(
        ctx,
        "completeTask",
        input,
        taskIdParamSchema,
        async (valid) => {
          const task = await service.complete(ctx.userId, valid.id);
          return { task: serializeTaskForTool(task) };
        },
      ),
  });
}
