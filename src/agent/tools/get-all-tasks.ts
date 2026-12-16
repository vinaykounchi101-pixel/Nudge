import { tool } from "ai";
import { z } from "zod";
import type { AgentContext } from "@/agent/core/context";
import { taskService, type TaskService } from "@/server/services/task.service";
import { listTasksQuerySchema } from "@/validation/task.schema";
import { executeToolSafely, serializeTaskForTool } from "./shared";

const getAllTasksInputSchema = z.object({
  status: z.enum(["all", "pending", "completed"]).optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).optional(),
  dueBefore: z.string().optional(),
  dueAfter: z.string().optional(),
  search: z.string().trim().max(200).optional(),
  sortBy: z.enum(["createdAt", "dueDate", "priority"]).optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
  limit: z.number().int().min(1).max(100).optional(),
});

export function createGetAllTasksTool(
  ctx: AgentContext,
  service: TaskService = taskService,
) {
  return tool({
    description:
      "List or search the user's tasks with optional filters (status, priority, dueBefore/dueAfter ISO dates, search text, sortBy, sortOrder, limit). Use this to find tasks by title/keyword before updating, completing, or deleting by ID.",
    inputSchema: getAllTasksInputSchema,
    execute: async (input) =>
      executeToolSafely(
        ctx,
        "getAllTasks",
        input,
        getAllTasksInputSchema,
        async (valid) => {
          const query = listTasksQuerySchema.parse({
            status: valid.status,
            priority: valid.priority,
            dueBefore: valid.dueBefore,
            dueAfter: valid.dueAfter,
            q: valid.search,
            sortBy: valid.sortBy,
            sortOrder: valid.sortOrder,
            limit: valid.limit,
          });
          const tasks = await service.list(ctx.userId, query);
          return {
            tasks: tasks.map(serializeTaskForTool),
            count: tasks.length,
          };
        },
      ),
  });
}
