import { tool } from "ai";
import type { AgentContext } from "@/agent/core/context";
import { taskService, type TaskService } from "@/server/services/task.service";
import { createTaskSchema } from "@/validation/task.schema";
import { executeToolSafely, serializeTaskForTool } from "./shared";

export function createCreateTaskTool(
  ctx: AgentContext,
  service: TaskService = taskService,
) {
  return tool({
    description:
      "Create a new task for the user. Use when the user asks to add, create, or remember a task. Dates must be ISO 8601 strings (e.g. 2026-12-20T17:00:00+05:30).",
    inputSchema: createTaskSchema,
    execute: async (input) =>
      executeToolSafely(
        ctx,
        "createTask",
        input,
        createTaskSchema,
        async (valid) => {
          const task = await service.create(ctx.userId, valid);
          return { task: serializeTaskForTool(task) };
        },
      ),
  });
}
