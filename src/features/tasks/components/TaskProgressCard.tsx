"use client";

import { Calendar, CheckSquare, Clock } from "lucide-react";

interface TaskProgressCardProps {
  completedCount: number;
  totalCount: number;
}

export function TaskProgressCard({
  completedCount,
  totalCount,
}: TaskProgressCardProps) {
  const remainingCount = Math.max(0, totalCount - completedCount);
  const percent =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percent / 100) * circumference;

  return (
    <section
      aria-label="Task progress summary"
      className="flex flex-col gap-4 rounded-[var(--nudge-radius-lg)] border border-[var(--nudge-border)] bg-[var(--nudge-surface)] p-4 shadow-[var(--nudge-shadow)] sm:flex-row sm:items-center sm:justify-between sm:px-5"
    >
      <div className="flex items-center gap-4">
        <div className="relative h-12 w-12 shrink-0" aria-hidden="true">
          <svg className="h-12 w-12 -rotate-90" viewBox="0 0 48 48">
            <circle
              cx="24"
              cy="24"
              r={radius}
              fill="none"
              stroke="var(--nudge-primary-soft)"
              strokeWidth="4.5"
            />
            <circle
              cx="24"
              cy="24"
              r={radius}
              fill="none"
              stroke="var(--nudge-primary)"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
            />
          </svg>
        </div>

        <div>
          <p className="text-sm font-semibold text-[var(--nudge-text)]">
            {completedCount} of {totalCount} completed
          </p>
          <p className="mt-0.5 text-xs text-[var(--nudge-text-secondary)]">
            {percent}% &bull; {remainingCount}{" "}
            {remainingCount === 1 ? "task" : "tasks"} remaining
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 border-t border-[var(--nudge-border)] pt-3 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-6">
        <div className="flex items-center gap-2">
          <CheckSquare
            className="h-4 w-4 text-[var(--nudge-primary)]"
            aria-hidden="true"
          />
          <div>
            <p className="text-sm font-semibold text-[var(--nudge-text)]">
              {completedCount}
            </p>
            <p className="text-[11px] text-[var(--nudge-text-muted)]">
              Completed
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Clock
            className="h-4 w-4 text-[var(--nudge-text-secondary)]"
            aria-hidden="true"
          />
          <div>
            <p className="text-sm font-semibold text-[var(--nudge-text)]">
              {remainingCount}
            </p>
            <p className="text-[11px] text-[var(--nudge-text-muted)]">
              Remaining
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Calendar
            className="h-4 w-4 text-[var(--nudge-text-secondary)]"
            aria-hidden="true"
          />
          <div>
            <p className="text-sm font-semibold text-[var(--nudge-text)]">
              {totalCount}
            </p>
            <p className="text-[11px] text-[var(--nudge-text-muted)]">Total</p>
          </div>
        </div>
      </div>
    </section>
  );
}
