"use client";

import { Check, Pencil, Trash2, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import type {
  TaskDto,
  TaskPriority,
  UpdateTaskPayload,
} from "@/features/tasks/types/task";
import { cn } from "@/lib/utils";

interface SpatialTaskPillProps {
  task: TaskDto;
  isBusy?: boolean;
  onToggleComplete: (task: TaskDto) => void;
  onUpdate: (id: string, payload: UpdateTaskPayload) => Promise<void>;
  onRequestDelete: (task: TaskDto) => void;
}

const PRIORITY_STYLES: Record<
  TaskPriority,
  { dot: string; label: string; badge: string }
> = {
  HIGH: {
    dot: "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.65)]",
    label: "High",
    badge: "border-amber-400/35 bg-amber-400/15 text-amber-200",
  },
  MEDIUM: {
    dot: "bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.55)]",
    label: "Med",
    badge: "border-sky-400/30 bg-sky-400/15 text-sky-200",
  },
  LOW: {
    dot: "bg-white/45",
    label: "Low",
    badge: "border-white/15 bg-white/10 text-white/75",
  },
};

function toDateInputValue(iso: string | null): string {
  if (!iso) return "";
  return iso.slice(0, 10);
}

function formatDueChip(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(date);
}

export function SpatialTaskPill({
  task,
  isBusy = false,
  onToggleComplete,
  onUpdate,
  onRequestDelete,
}: SpatialTaskPillProps) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description ?? "");
  const [priority, setPriority] = useState<TaskPriority>(task.priority);
  const [dueDate, setDueDate] = useState(toDateInputValue(task.dueDate));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const priorityMeta = PRIORITY_STYLES[task.priority];
  const dueLabel = formatDueChip(task.dueDate);

  const startEdit = () => {
    setTitle(task.title);
    setDescription(task.description ?? "");
    setPriority(task.priority);
    setDueDate(toDateInputValue(task.dueDate));
    setError(null);
    setEditing(true);
  };

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError("Title is required.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onUpdate(task.id, {
        title: trimmed,
        description: description.trim() ? description.trim() : null,
        priority,
        dueDate: dueDate ? new Date(`${dueDate}T12:00:00.000Z`).toISOString() : null,
      });
      setEditing(false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save task changes.",
      );
    } finally {
      setSaving(false);
    }
  };

  if (editing) {
    return (
      <form
        onSubmit={(e) => void handleSave(e)}
        className="rounded-2xl border border-white/25 bg-white/10 p-3 text-white"
      >
        <div className="space-y-2.5">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            aria-label="Edit task title"
            placeholder="Task title"
            className="w-full rounded-xl border border-white/20 bg-black/35 px-3 py-2 text-sm text-white placeholder:text-white/45 focus-visible:outline-2 focus-visible:outline-sky-400"
          />
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            aria-label="Edit task description"
            placeholder="Notes (optional)"
            className="w-full rounded-xl border border-white/15 bg-black/25 px-3 py-1.5 text-xs text-white/90 placeholder:text-white/40 focus-visible:outline-2 focus-visible:outline-sky-400"
          />
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              aria-label="Edit task priority"
              className="rounded-xl border border-white/20 bg-zinc-900/90 px-2.5 py-1.5 text-xs text-white focus-visible:outline-2 focus-visible:outline-sky-400"
            >
              <option value="LOW">Low priority</option>
              <option value="MEDIUM">Medium priority</option>
              <option value="HIGH">High priority</option>
            </select>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              aria-label="Edit due date"
              className="rounded-xl border border-white/20 bg-zinc-900/90 px-2.5 py-1.5 text-xs text-white focus-visible:outline-2 focus-visible:outline-sky-400"
            />
            <div className="ml-auto flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setEditing(false)}
                disabled={saving}
                className="glass-hit-target inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs text-white/85 hover:bg-white/20"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="glass-hit-target inline-flex items-center gap-1 rounded-full bg-sky-500 px-3 py-1 text-xs font-medium text-white hover:bg-sky-400 disabled:opacity-50"
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
          {error && <p className="text-xs text-rose-300">{error}</p>}
        </div>
      </form>
    );
  }

  return (
    <div
      className={cn(
        "group flex items-start gap-2 rounded-2xl border border-white/15 bg-white/[0.06] px-3 py-2.5 transition-all duration-150 hover:border-white/28 hover:bg-white/[0.11] sm:gap-2.5 sm:px-3.5",
        task.completed && "opacity-65",
      )}
    >
      <button
        type="button"
        onClick={() => onToggleComplete(task)}
        disabled={isBusy}
        aria-label={
          task.completed
            ? `Reopen task "${task.title}"`
            : `Complete task "${task.title}"`
        }
        aria-pressed={task.completed}
        className="glass-hit-target -m-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
      >
        <span
          className={cn(
            "flex h-5 w-5 items-center justify-center rounded-full border transition-colors duration-150",
            task.completed
              ? "border-sky-400 bg-sky-500 text-white shadow-[0_0_10px_rgba(56,189,248,0.45)]"
              : "border-white/40 bg-black/25 text-transparent group-hover:border-sky-400/80",
          )}
        >
          <Check className="h-3 w-3" aria-hidden="true" />
        </span>
      </button>

      <div className="min-w-0 flex-1 pt-0.5">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "inline-block h-2 w-2 shrink-0 rounded-full",
              priorityMeta.dot,
            )}
            aria-hidden="true"
          />
          <p
            className={cn(
              "min-w-0 flex-1 break-words text-[13.5px] leading-snug font-medium text-white",
              task.completed && "line-through text-white/60",
            )}
          >
            {task.title}
          </p>
        </div>

        {task.description && (
          <p className="mt-0.5 line-clamp-2 text-xs text-white/65">
            {task.description}
          </p>
        )}

        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <span
            className={cn(
              "rounded-full border px-2 py-0.5 text-[10px] font-medium",
              priorityMeta.badge,
            )}
          >
            {priorityMeta.label}
          </span>
          {dueLabel && (
            <span className="rounded-full border border-white/15 bg-white/10 px-2 py-0.5 text-[10px] text-white/75">
              {dueLabel}
            </span>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={startEdit}
          disabled={isBusy}
          aria-label={`Edit task "${task.title}"`}
          className="glass-hit-target flex h-8 w-8 items-center justify-center rounded-full text-white/65 transition hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-sky-400"
        >
          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onRequestDelete(task)}
          disabled={isBusy}
          aria-label={`Delete task "${task.title}"`}
          className="glass-hit-target flex h-8 w-8 items-center justify-center rounded-full text-white/65 transition hover:bg-rose-500/25 hover:text-rose-200 focus-visible:outline-2 focus-visible:outline-sky-400"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
