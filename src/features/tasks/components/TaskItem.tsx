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
        "group flex flex-col gap-3 rounded-[var(--nudge-radius-md)] border px-4 py-3.5 transition-colors duration-150 sm:flex-row sm:items-center sm:justify-between",
        overdue
          ? "border-[var(--nudge-danger-text)]/30 bg-[var(--nudge-danger)]/25"
          : "border-[var(--nudge-border)] bg-[var(--nudge-surface)] hover:border-[var(--nudge-border-strong)]",
        task.completed && "bg-[var(--nudge-surface-soft)]/70 opacity-75",
      )}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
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
            "relative mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors duration-150 before:absolute before:-inset-2.5 before:content-[''] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nudge-focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nudge-ring-offset)] sm:mt-0 sm:before:hidden",
            task.completed
              ? "border-[var(--nudge-primary)] bg-[var(--nudge-primary)] text-[var(--nudge-primary-fg)]"
              : "border-[var(--nudge-border-strong)] bg-[var(--nudge-surface)] hover:border-[var(--nudge-primary)]",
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
                "text-sm font-medium break-words text-[var(--nudge-text)]",
                task.completed && "line-through text-[var(--nudge-text-muted)]",
              )}
            >
              {task.title}
            </h3>
            {overdue ? <Badge variant="overdue">Overdue</Badge> : null}
          </div>

          {task.description ? (
            <p
              className={cn(
                "mt-0.5 text-xs break-words text-[var(--nudge-text-secondary)]",
                task.completed && "text-[var(--nudge-text-muted)]",
              )}
            >
              {task.description}
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 pl-8 sm:justify-end sm:pl-0">
        {formattedDue ? (
          <span
            className={cn(
              "inline-flex items-center gap-1.5 text-xs",
              overdue
                ? "font-medium text-[var(--nudge-danger-text)]"
                : "text-[var(--nudge-text-secondary)]",
            )}
          >
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{formattedDue}</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs text-[var(--nudge-text-muted)]">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            <span>No time</span>
          </span>
        )}

        <Badge variant={priorityInfo.variant}>{priorityInfo.label}</Badge>

        <div className="flex items-center gap-0.5">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Edit "${task.title}"`}
            disabled={isBusy}
            onClick={() => onEdit(task)}
            className="h-10 w-10 sm:h-8 sm:w-8"
          >
            <Pencil className="h-4 w-4 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Delete "${task.title}"`}
            disabled={isBusy}
            onClick={() => onDelete(task)}
            className="h-10 w-10 text-[var(--nudge-text-muted)] hover:bg-[var(--nudge-danger)] hover:text-[var(--nudge-danger-text)] sm:h-8 sm:w-8"
          >
            <Trash2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </li>
  );
}
