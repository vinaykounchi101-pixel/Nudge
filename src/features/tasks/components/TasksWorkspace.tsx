"use client";

import { Plus, SlidersHorizontal } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { TaskNavView } from "@/components/layout/Sidebar";
import { Button } from "@/components/ui/button";
import {
  DateStrip,
  getDayIsoBounds,
} from "@/features/tasks/components/DateStrip";
import { DeleteTaskDialog } from "@/features/tasks/components/DeleteTaskDialog";
import { QuickAddTask } from "@/features/tasks/components/QuickAddTask";
import { TaskFilters } from "@/features/tasks/components/TaskFilters";
import { TaskForm } from "@/features/tasks/components/TaskForm";
import { TaskList } from "@/features/tasks/components/TaskList";
import { TaskProgressCard } from "@/features/tasks/components/TaskProgressCard";
import {
  useCompleteTaskMutation,
  useCreateTaskMutation,
  useDeleteTaskMutation,
  useTasksQuery,
  useUpdateTaskMutation,
} from "@/features/tasks/hooks/use-tasks";
import type {
  CreateTaskPayload,
  ListTasksFilters,
  TaskDto,
  UpdateTaskPayload,
} from "@/features/tasks/types/task";

const DEFAULT_FILTERS: ListTasksFilters = {
  status: "all",
  priority: "ALL",
  q: "",
  sortBy: "createdAt",
  sortOrder: "desc",
};

const VIEW_TITLES: Record<TaskNavView, string> = {
  today: "Today",
  upcoming: "Upcoming",
  completed: "Completed",
  all: "All Tasks",
};

interface TasksWorkspaceProps {
  embedded?: boolean;
  activeView?: TaskNavView;
  externalQuery?: string;
  onStatsChange?: (completedCount: number, totalCount: number) => void;
}

export function TasksWorkspace({
  embedded = false,
  activeView = "today",
  externalQuery,
  onStatsChange,
}: TasksWorkspaceProps) {
  const [filters, setFilters] = useState<ListTasksFilters>(DEFAULT_FILTERS);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [debouncedQuery, setDebouncedQuery] = useState(DEFAULT_FILTERS.q ?? "");
  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskDto | null>(null);
  const [deletingTask, setDeletingTask] = useState<TaskDto | null>(null);
  const [busyTaskId, setBusyTaskId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const effectiveRawQuery =
    externalQuery !== undefined ? externalQuery : (filters.q ?? "");

  useEffect(() => {
    if (effectiveRawQuery === "") {
      setDebouncedQuery("");
      return;
    }
    const timer = window.setTimeout(() => {
      setDebouncedQuery(effectiveRawQuery);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [effectiveRawQuery]);

  // Reset date filter when leaving Today view
  useEffect(() => {
    if (activeView !== "today" && selectedDate !== null) {
      setSelectedDate(null);
    }
  }, [activeView, selectedDate]);

  const effectiveFilters = useMemo<ListTasksFilters>(() => {
    const base: ListTasksFilters = {
      ...filters,
      q: debouncedQuery,
    };

    if (activeView === "completed") {
      base.status = "completed";
    } else if (activeView === "upcoming") {
      base.status = "pending";
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);
      base.dueAfter = startOfToday.toISOString();
      base.sortBy = "dueDate";
      base.sortOrder = "asc";
    } else if (activeView === "today" && selectedDate) {
      const bounds = getDayIsoBounds(selectedDate);
      base.dueAfter = bounds.dueAfter;
      base.dueBefore = bounds.dueBefore;
    }

    return base;
  }, [activeView, debouncedQuery, filters, selectedDate]);

  const tasksQuery = useTasksQuery(effectiveFilters);
  const createMutation = useCreateTaskMutation();
  const updateMutation = useUpdateTaskMutation();
  const completeMutation = useCompleteTaskMutation();
  const deleteMutation = useDeleteTaskMutation();

  const tasks = useMemo(() => tasksQuery.data ?? [], [tasksQuery.data]);
  const completedCount = useMemo(
    () => tasks.filter((task) => task.completed).length,
    [tasks],
  );

  useEffect(() => {
    onStatsChange?.(completedCount, tasks.length);
  }, [completedCount, tasks.length, onStatsChange]);

  const hasActiveFilters =
    filters.status !== "all" ||
    (filters.priority !== undefined && filters.priority !== "ALL") ||
    Boolean(effectiveRawQuery.trim().length > 0) ||
    selectedDate !== null;

  function openCreateForm() {
    setActionError(null);
    createMutation.reset();
    updateMutation.reset();
    setEditingTask(null);
    setFormOpen(true);
  }

  function openEditForm(task: TaskDto) {
    setActionError(null);
    createMutation.reset();
    updateMutation.reset();
    setEditingTask(task);
    setFormOpen(true);
  }

  async function handleCreate(payload: CreateTaskPayload) {
    await createMutation.mutateAsync(payload);
    setFormOpen(false);
  }

  async function handleQuickCreate(payload: CreateTaskPayload) {
    await createMutation.mutateAsync(payload);
  }

  async function handleUpdate(id: string, payload: UpdateTaskPayload) {
    await updateMutation.mutateAsync({ id, payload });
    setFormOpen(false);
    setEditingTask(null);
  }

  async function handleToggleComplete(task: TaskDto) {
    setActionError(null);
    setBusyTaskId(task.id);
    try {
      if (task.completed) {
        await updateMutation.mutateAsync({
          id: task.id,
          payload: { completed: false },
        });
      } else {
        await completeMutation.mutateAsync(task.id);
      }
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Could not update task status.",
      );
    } finally {
      setBusyTaskId(null);
    }
  }

  async function handleConfirmDelete(task: TaskDto) {
    await deleteMutation.mutateAsync(task.id);
    setDeletingTask(null);
  }

  const formServerError =
    createMutation.error?.message ?? updateMutation.error?.message ?? null;

  const Container = embedded ? "section" : "main";
  const containerClass = embedded
    ? "w-full"
    : "mx-auto min-h-screen w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-10";

  return (
    <Container className={containerClass}>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="text-xl font-semibold tracking-tight text-[var(--nudge-text)] sm:text-2xl">
            {VIEW_TITLES[activeView]}
          </h2>
          {selectedDate ? (
            <button
              type="button"
              onClick={() => setSelectedDate(null)}
              className="rounded-full bg-[var(--nudge-primary-soft)] px-2.5 py-0.5 text-xs font-medium text-[var(--nudge-primary)] hover:opacity-85"
            >
              {selectedDate} &times;
            </button>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            aria-expanded={showFilters}
            onClick={() => setShowFilters((prev) => !prev)}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Filters</span>
          </Button>

          <Button type="button" aria-label="New task" onClick={openCreateForm}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add task</span>
          </Button>
        </div>
      </header>

      <div className="mt-4 space-y-4">
        <TaskProgressCard
          completedCount={completedCount}
          totalCount={tasks.length}
        />

        {activeView === "today" ? (
          <DateStrip
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
          />
        ) : null}

        {showFilters || !embedded ? (
          <TaskFilters
            filters={filters}
            onChange={setFilters}
            hideSearch={externalQuery !== undefined}
          />
        ) : null}

        {actionError ? (
          <div
            role="alert"
            className="rounded-[var(--nudge-radius-md)] border border-[var(--nudge-danger-text)]/30 bg-[var(--nudge-danger)]/40 px-4 py-2.5 text-xs font-medium text-[var(--nudge-danger-text)]"
          >
            {actionError}
          </div>
        ) : null}

        <TaskList
          tasks={tasks}
          isLoading={tasksQuery.isLoading}
          errorMessage={tasksQuery.error ? tasksQuery.error.message : null}
          hasActiveFilters={hasActiveFilters}
          busyTaskId={busyTaskId}
          onRetry={() => void tasksQuery.refetch()}
          onCreateFirst={openCreateForm}
          onToggleComplete={(task) => void handleToggleComplete(task)}
          onEdit={openEditForm}
          onDelete={(task) => {
            deleteMutation.reset();
            setDeletingTask(task);
          }}
        />

        <QuickAddTask
          isCreating={createMutation.isPending}
          onCreate={handleQuickCreate}
        />
      </div>

      <TaskForm
        open={formOpen}
        task={editingTask}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
        serverError={formServerError}
        onClose={() => {
          setFormOpen(false);
          setEditingTask(null);
        }}
        onCreate={handleCreate}
        onUpdate={handleUpdate}
      />

      <DeleteTaskDialog
        task={deletingTask}
        isDeleting={deleteMutation.isPending}
        errorMessage={
          deleteMutation.error ? deleteMutation.error.message : null
        }
        onCancel={() => setDeletingTask(null)}
        onConfirm={handleConfirmDelete}
      />
    </Container>
  );
}
