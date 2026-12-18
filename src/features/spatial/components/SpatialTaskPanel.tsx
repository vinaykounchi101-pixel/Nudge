"use client";

import { Plus, RotateCcw, Search, X } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  GlassSegmented,
  GlassSurface,
  type SegmentedOption,
} from "@/features/spatial/components/LiquidGlass";
import type { SpatialTaskView } from "@/features/spatial/components/MenuRail";
import { SpatialTaskPill } from "@/features/spatial/components/SpatialTaskPill";
import {
  useCompleteTaskMutation,
  useCreateTaskMutation,
  useDeleteTaskMutation,
  useTasksQuery,
  useUpdateTaskMutation,
} from "@/features/tasks/hooks/use-tasks";
import type {
  ListTasksFilters,
  TaskDto,
  TaskPriority,
  TaskStatusFilter,
  UpdateTaskPayload,
} from "@/features/tasks/types/task";

function getLocalTodayStartIso(): string {
  const now = new Date();
  return new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    0,
    0,
    0,
    0,
  ).toISOString();
}

interface SpatialTaskPanelProps {
  activeView: SpatialTaskView;
}

const STATUS_OPTIONS: readonly SegmentedOption<TaskStatusFilter>[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Active" },
  { value: "completed", label: "Done" },
];

const VIEW_TITLES: Record<SpatialTaskView, string> = {
  today: "Today",
  upcoming: "Upcoming",
  all: "All Tasks",
  completed: "Completed",
  high: "High Priority",
};

export function SpatialTaskPanel({ activeView }: SpatialTaskPanelProps) {
  const [statusOverride, setStatusOverride] = useState<TaskStatusFilter>("all");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);

  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newPriority, setNewPriority] = useState<TaskPriority>("MEDIUM");
  const [newDueDate, setNewDueDate] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TaskDto | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 220);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const filters = useMemo<ListTasksFilters>(() => {
    const startIso = getLocalTodayStartIso();
    const base: ListTasksFilters = {
      status: activeView === "completed" ? "completed" : statusOverride,
      priority: activeView === "high" ? "HIGH" : "ALL",
      q: debouncedSearch || undefined,
      sortBy: activeView === "upcoming" || activeView === "today" ? "dueDate" : "createdAt",
      sortOrder: activeView === "upcoming" || activeView === "today" ? "asc" : "desc",
    };

    if (activeView === "upcoming") {
      base.dueAfter = startIso;
    }

    return base;
  }, [activeView, statusOverride, debouncedSearch]);

  const tasksQuery = useTasksQuery(filters);
  const createMutation = useCreateTaskMutation();
  const updateMutation = useUpdateTaskMutation();
  const completeMutation = useCompleteTaskMutation();
  const deleteMutation = useDeleteTaskMutation();

  const tasks = tasksQuery.data ?? [];
  const isMutating =
    createMutation.isPending ||
    updateMutation.isPending ||
    completeMutation.isPending ||
    deleteMutation.isPending;

  const handleCreateTask = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) {
      setFormError("Please enter a task title.");
      return;
    }

    setFormError(null);
    try {
      await createMutation.mutateAsync({
        title: trimmed,
        description: newDescription.trim() ? newDescription.trim() : null,
        priority: newPriority,
        dueDate: newDueDate
          ? new Date(`${newDueDate}T12:00:00.000Z`).toISOString()
          : null,
      });
      setNewTitle("");
      setNewDescription("");
      setNewDueDate("");
      setNewPriority("MEDIUM");
      setShowAddForm(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Unable to create task.",
      );
    }
  };

  const handleToggleComplete = (task: TaskDto) => {
    if (task.completed) {
      void updateMutation.mutateAsync({
        id: task.id,
        payload: { completed: false },
      });
    } else {
      void completeMutation.mutateAsync(task.id);
    }
  };

  const handleUpdateTask = async (id: string, payload: UpdateTaskPayload) => {
    await updateMutation.mutateAsync({ id, payload });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await deleteMutation.mutateAsync(deleteTarget.id);
    setDeleteTarget(null);
  };

  return (
    <GlassSurface
      variant="frosted"
      data-agent-avoid="true"
      className="relative flex h-full min-h-0 flex-1 flex-col rounded-[28px] p-3.5 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
        <div className="flex items-baseline gap-2">
          <h2 className="text-lg font-semibold tracking-tight text-white">
            {VIEW_TITLES[activeView]}
          </h2>
          <span className="text-xs font-medium text-white/65">
            {tasksQuery.isLoading
              ? "Syncing..."
              : `· ${tasks.length} ${tasks.length === 1 ? "task" : "tasks"}`}
          </span>
        </div>

        {activeView !== "completed" && (
          <GlassSegmented
            options={STATUS_OPTIONS}
            value={statusOverride}
            onChange={setStatusOverride}
            ariaLabel="Filter tasks by status"
          />
        )}
      </div>

      <div className="relative mb-3">
        <Search
          className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-white/55"
          aria-hidden="true"
        />
        <input
          type="search"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          aria-label="Search spatial tasks"
          placeholder="Search tasks, notes, or priority..."
          className="w-full rounded-full border border-white/18 bg-black/25 py-2 pr-9 pl-9 text-xs text-white placeholder:text-white/50 focus-visible:outline-2 focus-visible:outline-sky-400"
        />
        {searchInput && (
          <button
            type="button"
            onClick={() => setSearchInput("")}
            aria-label="Clear task search"
            className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-white/60 hover:text-white"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {showAddForm && (
        <form
          onSubmit={(e) => void handleCreateTask(e)}
          className="relative z-10 mb-3 space-y-2.5 rounded-2xl border border-white/20 bg-white/10 p-3"
        >
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            aria-label="New task title"
            placeholder="What needs to be done?"
            autoFocus
            className="w-full rounded-xl border border-white/20 bg-black/35 px-3 py-2 text-sm text-white placeholder:text-white/45 focus-visible:outline-2 focus-visible:outline-sky-400"
          />
          <input
            type="text"
            value={newDescription}
            onChange={(e) => setNewDescription(e.target.value)}
            aria-label="New task description"
            placeholder="Notes (optional)"
            className="w-full rounded-xl border border-white/15 bg-black/25 px-3 py-1.5 text-xs text-white placeholder:text-white/40 focus-visible:outline-2 focus-visible:outline-sky-400"
          />
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={newPriority}
              onChange={(e) => setNewPriority(e.target.value as TaskPriority)}
              aria-label="New task priority"
              className="rounded-xl border border-white/20 bg-zinc-900/90 px-2.5 py-1.5 text-xs text-white focus-visible:outline-2 focus-visible:outline-sky-400"
            >
              <option value="LOW">Low priority</option>
              <option value="MEDIUM">Medium priority</option>
              <option value="HIGH">High priority</option>
            </select>
            <input
              type="date"
              value={newDueDate}
              onChange={(e) => setNewDueDate(e.target.value)}
              aria-label="New task due date"
              className="rounded-xl border border-white/20 bg-zinc-900/90 px-2.5 py-1.5 text-xs text-white focus-visible:outline-2 focus-visible:outline-sky-400"
            />
            <div className="ml-auto flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="glass-hit-target rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs text-white/85 hover:bg-white/20"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createMutation.isPending}
                className="glass-hit-target rounded-full bg-sky-500 px-3.5 py-1 text-xs font-medium text-white hover:bg-sky-400 disabled:opacity-50"
              >
                {createMutation.isPending ? "Creating..." : "Create"}
              </button>
            </div>
          </div>
          {formError && <p className="text-xs text-rose-300">{formError}</p>}
        </form>
      )}

      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
        {tasksQuery.isLoading ? (
          <div className="space-y-2 py-4">
            <div className="h-14 animate-pulse rounded-2xl bg-white/10" />
            <div className="h-14 animate-pulse rounded-2xl bg-white/10" />
            <div className="h-14 animate-pulse rounded-2xl bg-white/10" />
          </div>
        ) : tasksQuery.isError ? (
          <div className="rounded-2xl border border-rose-400/30 bg-rose-500/15 p-4 text-xs text-rose-100">
            <p className="font-medium">
              Unable to load tasks
              {tasksQuery.error instanceof Error
                ? `: ${tasksQuery.error.message}`
                : "."}
            </p>
            <button
              type="button"
              onClick={() => void tasksQuery.refetch()}
              className="mt-2 inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white hover:bg-white/25"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Retry
            </button>
          </div>
        ) : tasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-white/[0.03] px-4 py-10 text-center">
            <p className="text-sm font-medium text-white/85">
              No tasks match this view
            </p>
            <p className="mt-1 text-xs text-white/55">
              Add a task above or ask Nudge Assistant to create one for you.
            </p>
          </div>
        ) : (
          tasks.map((task) => (
            <SpatialTaskPill
              key={task.id}
              task={task}
              isBusy={isMutating}
              onToggleComplete={handleToggleComplete}
              onUpdate={handleUpdateTask}
              onRequestDelete={setDeleteTarget}
            />
          ))
        )}
      </div>

      {!showAddForm && (
        <div className="pt-3">
          <button
            type="button"
            onClick={() => {
              setFormError(null);
              if (activeView === "today" && !newDueDate) {
                const now = new Date();
                const pad = (n: number) => String(n).padStart(2, "0");
                setNewDueDate(
                  `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
                );
              }
              setShowAddForm(true);
            }}
            className="glass-hit-target flex w-full items-center justify-center gap-1.5 rounded-full border border-white/20 bg-white/[0.08] py-2.5 text-xs font-medium text-white/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] transition-all duration-150 hover:border-white/30 hover:bg-white/[0.14] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add task</span>
          </button>
        </div>
      )}

      {deleteTarget && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="spatial-delete-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
        >
          <GlassSurface
            variant="deep"
            className="w-full max-w-sm space-y-3 rounded-2xl p-5"
          >
            <h3
              id="spatial-delete-title"
              className="text-base font-semibold text-white"
            >
              Delete task?
            </h3>
            <p className="text-xs leading-relaxed text-white/75">
              Are you sure you want to permanently delete{" "}
              <span className="font-medium text-white">
                &ldquo;{deleteTarget.title}&rdquo;
              </span>
              ?
            </p>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleteMutation.isPending}
                className="glass-hit-target rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-medium text-white hover:bg-white/20"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                disabled={deleteMutation.isPending}
                className="glass-hit-target rounded-full bg-rose-500 px-4 py-1.5 text-xs font-medium text-white hover:bg-rose-400 disabled:opacity-50"
              >
                {deleteMutation.isPending ? "Deleting..." : "Delete"}
              </button>
            </div>
          </GlassSurface>
        </div>
      )}
    </GlassSurface>
  );
}
