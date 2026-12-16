import type { TaskDto } from "@/features/tasks/types/task";

/**
 * Returns true when a pending task has a valid due date strictly in the past.
 */
export function isTaskOverdue(
  task: Pick<TaskDto, "completed" | "dueDate">,
  now: Date = new Date(),
): boolean {
  if (task.completed || !task.dueDate) {
    return false;
  }

  const due = new Date(task.dueDate);
  if (Number.isNaN(due.getTime())) {
    return false;
  }

  return due.getTime() < now.getTime();
}

export function formatTaskDueDate(isoString: string | null): string | null {
  if (!isoString) {
    return null;
  }

  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

/**
 * Converts a UTC ISO string into a `datetime-local` input value (`YYYY-MM-DDTHH:mm`).
 */
export function toDateTimeLocalValue(isoString: string | null): string {
  if (!isoString) {
    return "";
  }

  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * Converts a `datetime-local` input string into a UTC ISO 8601 string, or null if empty.
 */
export function fromDateTimeLocalValue(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return parsed.toISOString();
}
