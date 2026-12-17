"use client";

import { ArrowUpDown, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type {
  ListTasksFilters,
  TaskPriority,
  TaskSortField,
  TaskStatusFilter,
} from "@/features/tasks/types/task";
import { cn } from "@/lib/utils";

interface TaskFiltersProps {
  filters: ListTasksFilters;
  onChange: (next: ListTasksFilters) => void;
  hideSearch?: boolean;
}

const STATUS_OPTIONS: { value: TaskStatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "completed", label: "Completed" },
];

export function TaskFilters({
  filters,
  onChange,
  hideSearch = false,
}: TaskFiltersProps) {
  return (
    <section
      aria-label="Task filters"
      className="flex flex-col gap-3 rounded-[var(--nudge-radius-md)] border border-[var(--nudge-border)] bg-[var(--nudge-surface)] p-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between"
    >
      <div className="flex flex-wrap items-center gap-2.5">
        <div
          role="group"
          aria-label="Filter by status"
          className="inline-flex rounded-[var(--nudge-radius-sm)] border border-[var(--nudge-border)] bg-[var(--nudge-surface-soft)] p-0.5"
        >
          {STATUS_OPTIONS.map((option) => {
            const active = filters.status === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ ...filters, status: option.value })}
                className={cn(
                  "rounded-[8px] px-3 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nudge-focus)]",
                  active
                    ? "bg-[var(--nudge-primary)] text-[var(--nudge-primary-fg)]"
                    : "text-[var(--nudge-text-secondary)] hover:text-[var(--nudge-text)]",
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <label className="flex items-center gap-1.5 text-xs text-[var(--nudge-text-secondary)]">
          <span>Priority</span>
          <select
            aria-label="Filter by priority"
            value={filters.priority ?? "ALL"}
            onChange={(e) =>
              onChange({
                ...filters,
                priority: e.target.value as TaskPriority | "ALL",
              })
            }
            className="h-8 rounded-[var(--nudge-radius-sm)] border border-[var(--nudge-border)] bg-[var(--nudge-surface)] px-2.5 text-xs font-medium text-[var(--nudge-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nudge-focus)]"
          >
            <option value="ALL">All</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
        </label>

        <label className="flex items-center gap-1.5 text-xs text-[var(--nudge-text-secondary)]">
          <span>Sort by</span>
          <select
            aria-label="Sort tasks by"
            value={filters.sortBy}
            onChange={(e) =>
              onChange({
                ...filters,
                sortBy: e.target.value as TaskSortField,
              })
            }
            className="h-8 rounded-[var(--nudge-radius-sm)] border border-[var(--nudge-border)] bg-[var(--nudge-surface)] px-2.5 text-xs font-medium text-[var(--nudge-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nudge-focus)]"
          >
            <option value="createdAt">Created</option>
            <option value="dueDate">Due date</option>
            <option value="priority">Priority</option>
          </select>
        </label>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          aria-label={`Sort order: ${filters.sortOrder === "asc" ? "ascending" : "descending"}`}
          onClick={() =>
            onChange({
              ...filters,
              sortOrder: filters.sortOrder === "asc" ? "desc" : "asc",
            })
          }
        >
          <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{filters.sortOrder === "asc" ? "Asc" : "Desc"}</span>
        </Button>
      </div>

      {!hideSearch ? (
        <div className="relative w-full sm:max-w-xs">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--nudge-text-muted)]"
          />
          <Input
            type="search"
            aria-label="Search tasks"
            placeholder="Search tasks..."
            value={filters.q ?? ""}
            onChange={(e) => onChange({ ...filters, q: e.target.value })}
            className="pr-8 pl-9"
          />
          {filters.q ? (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => onChange({ ...filters, q: "" })}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[var(--nudge-text-muted)] hover:text-[var(--nudge-text)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
