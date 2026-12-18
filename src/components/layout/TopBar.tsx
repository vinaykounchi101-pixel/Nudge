"use client";

import { Moon, Search, Settings, Sparkles, Sun, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import type { NudgeTheme } from "@/providers/theme-provider";
import { cn } from "@/lib/utils";

interface TopBarProps {
  mode: "classic" | "agentic";
  onChangeMode: (mode: "classic" | "agentic") => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  completedCount: number;
  totalCount: number;
  theme: NudgeTheme;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
}

function getGreeting(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function TopBar({
  mode,
  onChangeMode,
  searchQuery,
  onSearchChange,
  completedCount,
  totalCount,
  theme,
  onToggleTheme,
  onOpenSettings,
}: TopBarProps) {
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const now = new Date();
  const formattedDate = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(now);
  const greeting = getGreeting(now.getHours());
  const percentDone =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <header className="flex flex-col gap-4 border-b border-[var(--nudge-border)] bg-[var(--nudge-bg)] px-4 py-4 sm:px-7 sm:py-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[var(--nudge-text-secondary)]">
            {formattedDate}
          </p>
          <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-[var(--nudge-text)] sm:text-2xl">
            {greeting}{" "}
            <span role="img" aria-label="wave">
              👋
            </span>
          </h1>
          <p className="mt-0.5 text-xs text-[var(--nudge-text-secondary)] sm:text-sm">
            {totalCount > 0
              ? `Keep the momentum going. You're ${percentDone}% done.`
              : "Capture, clarify, and organize your tasks calmly."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search */}
          <div className="relative w-full sm:w-56 md:w-64">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--nudge-text-muted)]"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="search"
              aria-label="Search tasks"
              placeholder="Search tasks..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="h-9 w-full rounded-[var(--nudge-radius-sm)] border border-[var(--nudge-border)] bg-[var(--nudge-surface)] pr-12 pl-9 text-sm text-[var(--nudge-text)] placeholder:text-[var(--nudge-text-muted)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nudge-focus)]"
            />
            {searchQuery ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => onSearchChange("")}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[var(--nudge-text-muted)] hover:text-[var(--nudge-text)]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : (
              <kbd className="pointer-events-none absolute top-1/2 right-2.5 hidden -translate-y-1/2 rounded border border-[var(--nudge-border)] bg-[var(--nudge-surface-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--nudge-text-muted)] sm:inline-block">
                ⌘K
              </kbd>
            )}
          </div>

          {/* Classic / Agentic Segmented Switch */}
          <div
            role="group"
            aria-label="Workspace mode"
            className="inline-flex rounded-[var(--nudge-radius-sm)] border border-[var(--nudge-border)] bg-[var(--nudge-surface)] p-0.5"
          >
            <button
              type="button"
              aria-pressed={mode === "classic"}
              onClick={() => onChangeMode("classic")}
              className={cn(
                "rounded-[8px] px-3 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nudge-focus)]",
                mode === "classic"
                  ? "bg-[var(--nudge-primary)] text-[var(--nudge-primary-fg)]"
                  : "text-[var(--nudge-text-secondary)] hover:text-[var(--nudge-text)]",
              )}
            >
              Classic
            </button>
            <button
              type="button"
              aria-pressed={mode === "agentic"}
              onClick={() => onChangeMode("agentic")}
              className={cn(
                "inline-flex items-center gap-1 rounded-[8px] px-3 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nudge-focus)]",
                mode === "agentic"
                  ? "bg-[var(--nudge-primary)] text-[var(--nudge-primary-fg)]"
                  : "text-[var(--nudge-text-secondary)] hover:text-[var(--nudge-text)]",
              )}
            >
              <span>Agentic</span>
              <Sparkles className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>

          <Link
            href="/spatial"
            aria-label="Open Spatial Liquid Glass experience"
            className="inline-flex h-9 items-center gap-1 rounded-[var(--nudge-radius-sm)] border border-[var(--nudge-border)] bg-[var(--nudge-surface)] px-3 text-xs font-medium text-[var(--nudge-text-secondary)] transition-colors hover:bg-[var(--nudge-surface-soft)] hover:text-[var(--nudge-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nudge-focus)]"
          >
            <span>Spatial</span>
          </Link>

          {/* Mobile/Tablet Theme & Settings quick buttons */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              theme === "light"
                ? "Switch to dark theme"
                : "Switch to light theme"
            }
            className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--nudge-radius-sm)] border border-[var(--nudge-border)] bg-[var(--nudge-surface)] text-[var(--nudge-text-secondary)] transition-colors hover:bg-[var(--nudge-surface-soft)] hover:text-[var(--nudge-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nudge-focus)] lg:hidden"
          >
            {theme === "light" ? (
              <Moon className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Sun className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open settings"
            className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--nudge-radius-sm)] border border-[var(--nudge-border)] bg-[var(--nudge-surface)] text-[var(--nudge-text-secondary)] transition-colors hover:bg-[var(--nudge-surface-soft)] hover:text-[var(--nudge-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nudge-focus)] lg:h-9 lg:w-9"
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
}
