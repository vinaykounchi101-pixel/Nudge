import { tool } from "ai";
import { z } from "zod";
import type { AgentContext } from "@/agent/core/context";
import { taskService, type TaskService } from "@/server/services/task.service";
import { executeToolSafely, serializeTaskForTool } from "./shared";

const getPendingTasksInputSchema = z.object({
  limit: z.number().int().min(1).max(100).optional(),
});

export function createGetPendingTasksTool(
  ctx: AgentContext,
  service: TaskService = taskService,
) {
  return tool({
    description:
      "List the user's incomplete (pending) tasks, sorted by due date ascending. Use when the user asks what is pending, due soon, or on their plate.",
    inputSchema: getPendingTasksInputSchema,
    execute: async (input) =>
      executeToolSafely(
        ctx,
        "getPendingTasks",
        input,
        getPendingTasksInputSchema,
        async (valid) => {
          const tasks = await service.getPending(ctx.userId, valid.limit);
          return {
            tasks: tasks.map(serializeTaskForTool),
            count: tasks.length,
          };
        },
      ),
  });
}
