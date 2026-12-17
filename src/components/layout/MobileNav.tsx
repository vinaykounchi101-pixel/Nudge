"use client";

import { Calendar, CalendarClock, CheckCircle2, Sparkles } from "lucide-react";
import type { TaskNavView } from "@/components/layout/Sidebar";
import { cn } from "@/lib/utils";

interface MobileNavProps {
  activeView: TaskNavView;
  mode: "classic" | "agentic";
  onSelectView: (view: TaskNavView) => void;
  onSelectAgentic: () => void;
}

export function MobileNav({
  activeView,
  mode,
  onSelectView,
  onSelectAgentic,
}: MobileNavProps) {
  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-[var(--nudge-border)] bg-[var(--nudge-surface)] px-2 py-1.5 backdrop-blur-sm md:hidden"
    >
      <button
        type="button"
        onClick={() => onSelectView("today")}
        aria-current={
          mode === "classic" && activeView === "today" ? "page" : undefined
        }
        className={cn(
          "flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-lg text-[11px] font-medium transition-colors",
          mode === "classic" && activeView === "today"
            ? "text-[var(--nudge-primary)]"
            : "text-[var(--nudge-text-secondary)]",
        )}
      >
        <Calendar className="h-4 w-4" aria-hidden="true" />
        <span>Today</span>
      </button>

      <button
        type="button"
        onClick={() => onSelectView("upcoming")}
        aria-current={
          mode === "classic" && activeView === "upcoming" ? "page" : undefined
        }
        className={cn(
          "flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-lg text-[11px] font-medium transition-colors",
          mode === "classic" && activeView === "upcoming"
            ? "text-[var(--nudge-primary)]"
            : "text-[var(--nudge-text-secondary)]",
        )}
      >
        <CalendarClock className="h-4 w-4" aria-hidden="true" />
        <span>Upcoming</span>
      </button>

      <button
        type="button"
        onClick={() => onSelectView("completed")}
        aria-current={
          mode === "classic" && activeView === "completed" ? "page" : undefined
        }
        className={cn(
          "flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-lg text-[11px] font-medium transition-colors",
          mode === "classic" && activeView === "completed"
            ? "text-[var(--nudge-primary)]"
            : "text-[var(--nudge-text-secondary)]",
        )}
      >
        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
        <span>Completed</span>
      </button>

      <button
        type="button"
        onClick={onSelectAgentic}
        aria-current={mode === "agentic" ? "page" : undefined}
        className={cn(
          "flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-lg text-[11px] font-medium transition-colors",
          mode === "agentic"
            ? "text-[var(--nudge-primary)]"
            : "text-[var(--nudge-text-secondary)]",
        )}
      >
        <Sparkles className="h-4 w-4" aria-hidden="true" />
        <span>Assistant</span>
      </button>
    </nav>
  );
}
