"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";

interface DateStripProps {
  selectedDate: string | null; // YYYY-MM-DD local date or null
  onSelectDate: (dateKey: string | null) => void;
}

export function toLocalDateKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function getDayIsoBounds(dateKey: string): {
  dueAfter: string;
  dueBefore: string;
} {
  const [y, m, d] = dateKey.split("-").map(Number);
  const start = new Date(y ?? 2026, (m ?? 1) - 1, d ?? 1, 0, 0, 0, 0);
  const end = new Date(y ?? 2026, (m ?? 1) - 1, d ?? 1, 23, 59, 59, 999);
  return {
    dueAfter: start.toISOString(),
    dueBefore: end.toISOString(),
  };
}

function getWeekStart(baseDate: Date, weekOffset: number): Date {
  const copy = new Date(baseDate);
  const day = copy.getDay(); // 0 = Sun, 1 = Mon...
  const diffToMonday = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diffToMonday + weekOffset * 7);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

export function DateStrip({ selectedDate, onSelectDate }: DateStripProps) {
  const [weekOffset, setWeekOffset] = useState(0);
  const todayKey = toLocalDateKey(new Date());

  const days = useMemo(() => {
    const monday = getWeekStart(new Date(), weekOffset);
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(monday);
      date.setDate(monday.getDate() + index);
      return {
        key: toLocalDateKey(date),
        weekday: new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(
          date,
        ),
        dayNumber: date.getDate(),
      };
    });
  }, [weekOffset]);

  return (
    <div
      aria-label="Week date filter"
      className="flex items-center gap-1.5 sm:gap-2"
    >
      <button
        type="button"
        aria-label="Previous week"
        onClick={() => setWeekOffset((prev) => prev - 1)}
        className="flex h-9 w-8 shrink-0 items-center justify-center rounded-[var(--nudge-radius-sm)] border border-[var(--nudge-border)] bg-[var(--nudge-surface)] text-[var(--nudge-text-secondary)] transition-colors hover:bg-[var(--nudge-surface-soft)] hover:text-[var(--nudge-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nudge-focus)]"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
      </button>

      <div className="grid flex-1 grid-cols-7 gap-1 sm:gap-2">
        {days.map((day) => {
          const isSelected = selectedDate === day.key;
          const isToday = day.key === todayKey;

          return (
            <button
              key={day.key}
              type="button"
              aria-pressed={isSelected}
              aria-label={`Filter by ${day.weekday} ${day.dayNumber}`}
              onClick={() => onSelectDate(isSelected ? null : day.key)}
              className={cn(
                "flex flex-col items-center justify-center rounded-[var(--nudge-radius-md)] border py-2 text-center transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nudge-focus)]",
                isSelected
                  ? "border-[var(--nudge-primary)] bg-[var(--nudge-primary-soft)] text-[var(--nudge-primary)]"
                  : isToday
                    ? "border-[var(--nudge-border-strong)] bg-[var(--nudge-surface)] text-[var(--nudge-text)]"
                    : "border-transparent bg-[var(--nudge-surface)] text-[var(--nudge-text-secondary)] hover:border-[var(--nudge-border)] hover:bg-[var(--nudge-surface-soft)]",
              )}
            >
              <span className="text-[11px] font-medium">{day.weekday}</span>
              <span className="mt-0.5 text-sm font-semibold">
                {day.dayNumber}
              </span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        aria-label="Next week"
        onClick={() => setWeekOffset((prev) => prev + 1)}
        className="flex h-9 w-8 shrink-0 items-center justify-center rounded-[var(--nudge-radius-sm)] border border-[var(--nudge-border)] bg-[var(--nudge-surface)] text-[var(--nudge-text-secondary)] transition-colors hover:bg-[var(--nudge-surface-soft)] hover:text-[var(--nudge-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nudge-focus)]"
      >
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
