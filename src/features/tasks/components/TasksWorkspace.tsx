"use client";

import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { DeleteTaskDialog } from "@/features/tasks/components/DeleteTaskDialog";
import { TaskFilters } from "@/features/tasks/components/TaskFilters";
import { TaskForm } from "@/features/tasks/components/TaskForm";
import { TaskList } from "@/features/tasks/components/TaskList";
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

interface TasksWorkspaceProps {
  embedded?: boolean;
}

export function TasksWorkspace({ embedded = false }: TasksWorkspaceProps) {
  const [filters, setFilters] = useState<ListTasksFilters>(DEFAULT_FILTERS);
  const [debouncedQuery, setDebouncedQuery] = useState(DEFAULT_FILTERS.q ?? "");
  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskDto | null>(null);
  const [deletingTask, setDeletingTask] = useState<TaskDto | null>(null);
  const [busyTaskId, setBusyTaskId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    const raw = filters.q ?? "";
    if (raw === "") {
      setDebouncedQuery("");
      return;
    }
    const timer = window.setTimeout(() => {
      setDebouncedQuery(raw);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [filters.q]);

  const tasksQuery = useTasksQuery({ ...filters, q: debouncedQuery });
  const createMutation = useCreateTaskMutation();
  const updateMutation = useUpdateTaskMutation();
  const completeMutation = useCompleteTaskMutation();
  const deleteMutation = useDeleteTaskMutation();

  const tasks = tasksQuery.data ?? [];
  const hasActiveFilters =
    filters.status !== "all" ||
    (filters.priority !== undefined && filters.priority !== "ALL") ||
    Boolean(filters.q && filters.q.trim().length > 0);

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
    : "mx-auto min-h-screen w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-12";

  return (
    <Container className={containerClass}>
      <header className="flex flex-col gap-4 border-b border-neutral-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium tracking-widest text-neutral-500 uppercase">
            Classic Workspace
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-neutral-900 sm:text-3xl">
            Nudge Tasks
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Capture, prioritize, and complete your tasks cleanly.
          </p>
        </div>

        <Button
          type="button"
          onClick={openCreateForm}
          className="w-full sm:w-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New task
        </Button>
      </header>

      <div className="mt-6 space-y-5">
        <TaskFilters filters={filters} onChange={setFilters} />

        {actionError ? (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
          >
            {actionError}
          </p>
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
