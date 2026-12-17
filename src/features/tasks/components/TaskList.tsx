"use client";

import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TaskItem } from "@/features/tasks/components/TaskItem";
import type { TaskDto } from "@/features/tasks/types/task";

interface TaskListProps {
  tasks: TaskDto[];
  isLoading: boolean;
  errorMessage: string | null;
  hasActiveFilters: boolean;
  busyTaskId: string | null;
  onRetry: () => void;
  onCreateFirst: () => void;
  onToggleComplete: (task: TaskDto) => void;
  onEdit: (task: TaskDto) => void;
  onDelete: (task: TaskDto) => void;
}

export function TaskList({
  tasks,
  isLoading,
  errorMessage,
  hasActiveFilters,
  busyTaskId,
  onRetry,
  onCreateFirst,
  onToggleComplete,
  onEdit,
  onDelete,
}: TaskListProps) {
  if (isLoading) {
    return (
      <div role="status" aria-label="Loading tasks" className="space-y-2.5">
        {[0, 1, 2].map((index) => (
          <div
            key={index}
            className="h-16 animate-pulse rounded-[var(--nudge-radius-md)] border border-[var(--nudge-border)] bg-[var(--nudge-surface-soft)]"
          />
        ))}
      </div>
    );
  }

  if (errorMessage) {
    return (
      <div
        role="alert"
        className="flex flex-col items-start justify-between gap-3 rounded-[var(--nudge-radius-md)] border border-[var(--nudge-danger-text)]/30 bg-[var(--nudge-danger)]/40 p-4 sm:flex-row sm:items-center"
      >
        <div className="flex items-start gap-2.5">
          <AlertCircle
            className="mt-0.5 h-5 w-5 shrink-0 text-[var(--nudge-danger-text)]"
            aria-hidden="true"
          />
          <div>
            <p className="text-sm font-medium text-[var(--nudge-danger-text)]">
              Could not load tasks
            </p>
            <p className="mt-0.5 text-xs text-[var(--nudge-text-secondary)]">
              {errorMessage}
            </p>
          </div>
        </div>
        <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
          Retry
        </Button>
      </div>
    );
  }

  if (tasks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-[var(--nudge-radius-lg)] border border-dashed border-[var(--nudge-border)] bg-[var(--nudge-surface-soft)]/50 px-6 py-12 text-center">
        <CheckCircle2
          className="h-8 w-8 text-[var(--nudge-text-muted)]"
          aria-hidden="true"
        />
        <h3 className="mt-3 text-sm font-medium text-[var(--nudge-text)]">
          {hasActiveFilters ? "No matching tasks" : "No tasks yet"}
        </h3>
        <p className="mt-1 max-w-sm text-xs text-[var(--nudge-text-secondary)]">
          {hasActiveFilters
            ? "Try adjusting your filters or search query."
            : "Create your first task to start organizing your day."}
        </p>
        {!hasActiveFilters ? (
          <Button
            type="button"
            size="sm"
            className="mt-4"
            onClick={onCreateFirst}
          >
            Add a task
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <ul className="space-y-2.5" aria-label="Tasks">
      {tasks.map((task) => (
        <TaskItem
          key={task.id}
          task={task}
          isBusy={busyTaskId === task.id}
          onToggleComplete={onToggleComplete}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </ul>
  );
}
