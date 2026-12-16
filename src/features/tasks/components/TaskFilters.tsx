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
}

const STATUS_OPTIONS: { value: TaskStatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "completed", label: "Completed" },
];

export function TaskFilters({ filters, onChange }: TaskFiltersProps) {
  return (
    <section
      aria-label="Task filters"
      className="flex flex-col gap-3 rounded-2xl border border-neutral-200 bg-neutral-50/60 p-3 sm:p-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="group"
          aria-label="Filter by status"
          className="inline-flex w-full rounded-xl border border-neutral-200 bg-white p-1 sm:w-auto"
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
                  "flex-1 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 sm:flex-none",
                  active
                    ? "bg-neutral-900 text-white"
                    : "text-neutral-600 hover:text-neutral-900",
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <div className="relative flex-1 sm:max-w-xs">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-400"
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
              className="absolute top-1/2 right-2.5 -translate-y-1/2 text-neutral-400 hover:text-neutral-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-1.5 text-xs text-neutral-600">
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
            className="h-8 rounded-lg border border-neutral-200 bg-white px-2.5 text-xs font-medium text-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900"
          >
            <option value="ALL">All</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
        </label>

        <label className="flex items-center gap-1.5 text-xs text-neutral-600">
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
            className="h-8 rounded-lg border border-neutral-200 bg-white px-2.5 text-xs font-medium text-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900"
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
          {filters.sortOrder === "asc" ? "Asc" : "Desc"}
        </Button>
      </div>
    </section>
  );
}
