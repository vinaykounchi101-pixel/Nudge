"use client";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import type { TaskDto } from "@/features/tasks/types/task";

interface DeleteTaskDialogProps {
  task: TaskDto | null;
  isDeleting: boolean;
  errorMessage: string | null;
  onCancel: () => void;
  onConfirm: (task: TaskDto) => Promise<void>;
}

export function DeleteTaskDialog({
  task,
  isDeleting,
  errorMessage,
  onCancel,
  onConfirm,
}: DeleteTaskDialogProps) {
  return (
    <Dialog
      open={task !== null}
      onClose={onCancel}
      title="Delete task?"
      description={
        task
          ? `Are you sure you want to delete "${task.title}"? This action cannot be undone.`
          : undefined
      }
    >
      {errorMessage ? (
        <p
          role="alert"
          className="mb-3 text-xs font-medium text-[var(--nudge-danger-text)]"
        >
          {errorMessage}
        </p>
      ) : null}
      <div className="flex items-center justify-end gap-2">
        <Button
          type="button"
          variant="secondary"
          onClick={onCancel}
          disabled={isDeleting}
        >
          Cancel
        </Button>
        <Button
          type="button"
          variant="danger"
          disabled={isDeleting || !task}
          onClick={() => {
            if (task) {
              void onConfirm(task);
            }
          }}
        >
          {isDeleting ? "Deleting..." : "Delete"}
        </Button>
      </div>
    </Dialog>
  );
}
