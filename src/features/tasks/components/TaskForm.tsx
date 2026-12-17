"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type {
  CreateTaskPayload,
  TaskDto,
  TaskPriority,
  UpdateTaskPayload,
} from "@/features/tasks/types/task";
import {
  fromDateTimeLocalValue,
  toDateTimeLocalValue,
} from "@/features/tasks/utils/task-dates";

interface TaskFormProps {
  open: boolean;
  task: TaskDto | null;
  isSubmitting: boolean;
  serverError: string | null;
  onClose: () => void;
  onCreate: (payload: CreateTaskPayload) => Promise<void>;
  onUpdate: (id: string, payload: UpdateTaskPayload) => Promise<void>;
}

export function TaskForm({
  open,
  task,
  isSubmitting,
  serverError,
  onClose,
  onCreate,
  onUpdate,
}: TaskFormProps) {
  const isEditing = task !== null;
  const titleId = useId();
  const descId = useId();
  const priorityId = useId();
  const dueDateId = useId();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("MEDIUM");
  const [dueDateLocal, setDueDateLocal] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (task) {
      setTitle(task.title);
      setDescription(task.description ?? "");
      setPriority(task.priority);
      setDueDateLocal(toDateTimeLocalValue(task.dueDate));
    } else {
      setTitle("");
      setDescription("");
      setPriority("MEDIUM");
      setDueDateLocal("");
    }
    setValidationError(null);
  }, [open, task]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const trimmedTitle = title.trim();

    if (trimmedTitle.length === 0) {
      setValidationError("Title is required.");
      return;
    }
    if (trimmedTitle.length > 200) {
      setValidationError("Title must be at most 200 characters.");
      return;
    }
    if (description.trim().length > 2000) {
      setValidationError("Description must be at most 2000 characters.");
      return;
    }

    setValidationError(null);
    const trimmedDesc = description.trim();
    const dueDateIso = fromDateTimeLocalValue(dueDateLocal);

    try {
      if (isEditing && task) {
        await onUpdate(task.id, {
          title: trimmedTitle,
          description: trimmedDesc.length > 0 ? trimmedDesc : null,
          priority,
          dueDate: dueDateIso,
        });
      } else {
        await onCreate({
          title: trimmedTitle,
          description: trimmedDesc.length > 0 ? trimmedDesc : null,
          priority,
          dueDate: dueDateIso,
        });
      }
    } catch {
      // Mutation error state is surfaced via serverError prop without unhandled rejection.
    }
  }

  const displayedError = validationError ?? serverError;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isEditing ? "Edit task" : "New task"}
      description={
        isEditing
          ? "Update the task details below."
          : "Add a task to your list."
      }
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <div>
          <label
            htmlFor={titleId}
            className="block text-xs font-medium text-[var(--nudge-text-secondary)]"
          >
            Title <span className="text-[var(--nudge-danger-text)]">*</span>
          </label>
          <Input
            id={titleId}
            name="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Review sprint plan"
            maxLength={200}
            autoFocus
            className="mt-1.5"
          />
        </div>

        <div>
          <label
            htmlFor={descId}
            className="block text-xs font-medium text-[var(--nudge-text-secondary)]"
          >
            Description
          </label>
          <textarea
            id={descId}
            name="description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional notes..."
            maxLength={2000}
            className="mt-1.5 flex w-full rounded-[var(--nudge-radius-sm)] border border-[var(--nudge-border)] bg-[var(--nudge-surface)] px-3 py-2 text-sm text-[var(--nudge-text)] placeholder:text-[var(--nudge-text-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nudge-focus)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--nudge-ring-offset)]"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor={priorityId}
              className="block text-xs font-medium text-[var(--nudge-text-secondary)]"
            >
              Priority
            </label>
            <select
              id={priorityId}
              name="priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="mt-1.5 flex h-9 w-full rounded-[var(--nudge-radius-sm)] border border-[var(--nudge-border)] bg-[var(--nudge-surface)] px-3 text-sm text-[var(--nudge-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nudge-focus)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--nudge-ring-offset)]"
            >
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor={dueDateId}
                className="block text-xs font-medium text-[var(--nudge-text-secondary)]"
              >
                Due date
              </label>
              {dueDateLocal ? (
                <button
                  type="button"
                  onClick={() => setDueDateLocal("")}
                  className="text-xs text-[var(--nudge-text-muted)] underline hover:text-[var(--nudge-text)]"
                >
                  Clear
                </button>
              ) : null}
            </div>
            <Input
              id={dueDateId}
              name="dueDate"
              type="datetime-local"
              value={dueDateLocal}
              onChange={(e) => setDueDateLocal(e.target.value)}
              className="mt-1.5"
            />
          </div>
        </div>

        {displayedError ? (
          <p
            role="alert"
            className="text-xs font-medium text-[var(--nudge-danger-text)]"
          >
            {displayedError}
          </p>
        ) : null}

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting
              ? isEditing
                ? "Saving..."
                : "Creating..."
              : isEditing
                ? "Save changes"
                : "Create task"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
