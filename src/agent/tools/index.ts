import type { AgentContext } from "@/agent/core/context";
import type { ConfirmationService } from "@/server/services/confirmation.service";
import type { TaskService } from "@/server/services/task.service";
import { createCompleteTaskTool } from "./complete-task";
import { createCreateTaskTool } from "./create-task";
import { createDeleteTaskTool } from "./delete-task";
import { createGetAllTasksTool } from "./get-all-tasks";
import { createGetPendingTasksTool } from "./get-pending-tasks";
import { createGetTaskByIdTool } from "./get-task-by-id";
import { createUpdateTaskTool } from "./update-task";

export const APPROVED_TOOL_NAMES = [
  "createTask",
  "getAllTasks",
  "getTaskById",
  "updateTask",
  "deleteTask",
  "completeTask",
  "getPendingTasks",
] as const;

export type ApprovedToolName = (typeof APPROVED_TOOL_NAMES)[number];

export interface BuildTaskToolsDeps {
  taskService?: TaskService;
  confirmationService?: ConfirmationService;
}

export function buildTaskTools(ctx: AgentContext, deps?: BuildTaskToolsDeps) {
  return {
    createTask: createCreateTaskTool(ctx, deps?.taskService),
    getAllTasks: createGetAllTasksTool(ctx, deps?.taskService),
    getTaskById: createGetTaskByIdTool(ctx, deps?.taskService),
    updateTask: createUpdateTaskTool(ctx, deps?.taskService),
    deleteTask: createDeleteTaskTool(ctx, deps?.confirmationService),
    completeTask: createCompleteTaskTool(ctx, deps?.taskService),
    getPendingTasks: createGetPendingTasksTool(ctx, deps?.taskService),
  };
}
