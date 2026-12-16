import { tool } from "ai";
import { z } from "zod";
import type { AgentContext } from "@/agent/core/context";
import {
  confirmationService,
  type ConfirmationService,
} from "@/server/services/confirmation.service";
import { taskIdParamSchema } from "@/validation/task.schema";
import { executeToolSafely } from "./shared";

const deleteTaskInputSchema = z.object({
  id: z.string().uuid("Invalid task ID."),
});

export function createDeleteTaskTool(
  ctx: AgentContext,
  service: ConfirmationService = confirmationService,
) {
  return tool({
    description:
      "Request deletion of a task by its UUID. This creates a pending confirmation that the user must explicitly confirm in the UI; it never deletes the task immediately.",
    inputSchema: deleteTaskInputSchema,
    execute: async (input) =>
      executeToolSafely(
        ctx,
        "deleteTask",
        input,
        taskIdParamSchema,
        async (valid) => {
          const pending = await service.requestDeleteTask(
            ctx.userId,
            valid.id,
            ctx.conversationId,
            ctx.now,
          );
          const title =
            typeof pending.payload.title === "string"
              ? pending.payload.title
              : "Task";
          return {
            status: "confirmation_required" as const,
            confirmationId: pending.id,
            actionType: pending.actionType,
            taskId: valid.id,
            title,
            expiresAt: pending.expiresAt.toISOString(),
            summary: `Confirmation required to delete task "${title}".`,
          };
        },
      ),
  });
}
