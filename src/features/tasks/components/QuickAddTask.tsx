"use client";

import { CornerDownLeft, Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import type { CreateTaskPayload } from "@/features/tasks/types/task";

interface QuickAddTaskProps {
  isCreating: boolean;
  onCreate: (payload: CreateTaskPayload) => Promise<void>;
}

export function QuickAddTask({ isCreating, onCreate }: QuickAddTaskProps) {
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isCreating) return;

    const trimmed = title.trim();
    if (!trimmed) return;
    if (trimmed.length > 200) {
      setError("Title must be at most 200 characters.");
      return;
    }

    setError(null);
    try {
      await onCreate({ title: trimmed, priority: "MEDIUM" });
      setTitle("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add task.");
    }
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-1.5">
      <div className="flex items-center gap-2 rounded-[var(--nudge-radius-md)] border border-[var(--nudge-border)] bg-[var(--nudge-surface)] px-3.5 py-2.5 shadow-[var(--nudge-shadow)] focus-within:border-[var(--nudge-primary)] focus-within:ring-2 focus-within:ring-[var(--nudge-focus)]">
        <Plus
          className="h-4 w-4 shrink-0 text-[var(--nudge-text-muted)]"
          aria-hidden="true"
        />
        <input
          type="text"
          aria-label="Quick add task"
          placeholder="Add a task..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          disabled={isCreating}
          maxLength={200}
          className="min-w-0 flex-1 bg-transparent text-sm text-[var(--nudge-text)] placeholder:text-[var(--nudge-text-muted)] focus:outline-none"
        />
        <button
          type="submit"
          disabled={isCreating || title.trim().length === 0}
          className="inline-flex items-center gap-1 rounded-lg border border-[var(--nudge-border)] bg-[var(--nudge-surface-soft)] px-2.5 py-1 text-xs font-medium text-[var(--nudge-text-secondary)] transition-colors hover:text-[var(--nudge-text)] disabled:opacity-50"
        >
          <CornerDownLeft className="h-3 w-3" aria-hidden="true" />
          <span>{isCreating ? "Adding..." : "Enter"}</span>
        </button>
      </div>
      {error ? (
        <p role="alert" className="text-xs text-[var(--nudge-danger-text)]">
          {error}
        </p>
      ) : null}
    </form>
  );
}
