"use client";

import { Calendar, Check, Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { TaskDto, TaskPriority } from "@/features/tasks/types/task";
import {
  formatTaskDueDate,
  isTaskOverdue,
} from "@/features/tasks/utils/task-dates";
import { cn } from "@/lib/utils";

interface TaskItemProps {
  task: TaskDto;
  isBusy?: boolean;
  onToggleComplete: (task: TaskDto) => void;
  onEdit: (task: TaskDto) => void;
  onDelete: (task: TaskDto) => void;
}

const PRIORITY_BADGE: Record<
  TaskPriority,
  { label: string; variant: "low" | "medium" | "high" }
> = {
  LOW: { label: "Low", variant: "low" },
  MEDIUM: { label: "Medium", variant: "medium" },
  HIGH: { label: "High", variant: "high" },
};

export function TaskItem({
  task,
  isBusy = false,
  onToggleComplete,
  onEdit,
  onDelete,
}: TaskItemProps) {
  const overdue = isTaskOverdue(task);
  const formattedDue = formatTaskDueDate(task.dueDate);
  const priorityInfo = PRIORITY_BADGE[task.priority];

  return (
    <li
      data-testid={`task-item-${task.id}`}
      data-overdue={overdue ? "true" : "false"}
      className={cn(
        "group flex flex-col gap-3 rounded-2xl border p-4 transition-colors sm:flex-row sm:items-start sm:justify-between",
        overdue
          ? "border-red-200 bg-red-50/40"
          : "border-neutral-200 bg-white hover:border-neutral-300",
        task.completed && "bg-neutral-50/70 opacity-80",
      )}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <button
          type="button"
          role="checkbox"
          aria-checked={task.completed}
          aria-label={
            task.completed
              ? `Reopen "${task.title}"`
              : `Complete "${task.title}"`
          }
          disabled={isBusy}
          onClick={() => onToggleComplete(task)}
          className={cn(
            "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2",
            task.completed
              ? "border-neutral-900 bg-neutral-900 text-white"
              : "border-neutral-300 bg-white hover:border-neutral-500",
          )}
        >
          {task.completed ? (
            <Check className="h-3 w-3" aria-hidden="true" />
          ) : null}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3
              className={cn(
                "text-sm font-medium break-words text-neutral-900",
                task.completed && "line-through text-neutral-500",
              )}
            >
              {task.title}
            </h3>
            <Badge variant={priorityInfo.variant}>{priorityInfo.label}</Badge>
            {overdue ? <Badge variant="overdue">Overdue</Badge> : null}
          </div>

          {task.description ? (
            <p
              className={cn(
                "mt-1 text-sm break-words text-neutral-600",
                task.completed && "text-neutral-400",
              )}
            >
              {task.description}
            </p>
          ) : null}

          {formattedDue ? (
            <p
              className={cn(
                "mt-2 inline-flex items-center gap-1.5 text-xs",
                overdue ? "font-medium text-red-700" : "text-neutral-500",
              )}
            >
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Due {formattedDue}</span>
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex shrink-0 items-center justify-end gap-1">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Edit "${task.title}"`}
          disabled={isBusy}
          onClick={() => onEdit(task)}
        >
          <Pencil className="h-4 w-4" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Delete "${task.title}"`}
          disabled={isBusy}
          onClick={() => onDelete(task)}
          className="text-neutral-500 hover:bg-red-50 hover:text-red-600"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </li>
  );
}
