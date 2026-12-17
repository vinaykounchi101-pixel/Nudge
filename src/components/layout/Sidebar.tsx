"use client";

import {
  Calendar,
  CalendarClock,
  CheckCircle2,
  ChevronsLeft,
  ChevronsRight,
  ListTodo,
  Moon,
  Settings,
  Sun,
} from "lucide-react";
import type { NudgeTheme } from "@/providers/theme-provider";
import { cn } from "@/lib/utils";

export type TaskNavView = "today" | "upcoming" | "completed" | "all";

interface SidebarProps {
  activeView: TaskNavView;
  onSelectView: (view: TaskNavView) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onOpenSettings: () => void;
  theme: NudgeTheme;
  onToggleTheme: () => void;
}

const NAV_ITEMS: {
  id: TaskNavView;
  label: string;
  icon: typeof Calendar;
}[] = [
  { id: "today", label: "Today", icon: Calendar },
  { id: "upcoming", label: "Upcoming", icon: CalendarClock },
  { id: "completed", label: "Completed", icon: CheckCircle2 },
  { id: "all", label: "All Tasks", icon: ListTodo },
];

export function NudgeLogoMark() {
  return (
    <span
      className="inline-flex h-7 w-7 shrink-0 items-center justify-center gap-0.5 rounded-[9px] bg-[var(--nudge-primary-soft)] p-1"
      aria-hidden="true"
    >
      <span className="h-4 w-2 rounded-full bg-[var(--nudge-primary)]" />
      <span className="h-4 w-2 rounded-full bg-[var(--nudge-primary)] opacity-80" />
    </span>
  );
}

export function Sidebar({
  activeView,
  onSelectView,
  collapsed,
  onToggleCollapse,
  onOpenSettings,
  theme,
  onToggleTheme,
}: SidebarProps) {
  return (
    <aside
      aria-label="Primary navigation"
      className={cn(
        "hidden shrink-0 flex-col justify-between border-r border-[var(--nudge-border)] bg-[var(--nudge-sidebar)] transition-[width] duration-200 lg:flex",
        collapsed ? "w-[76px] px-3 py-5" : "w-[260px] px-4 py-5",
      )}
    >
      <div>
        <div
          className={cn(
            "mb-6 flex items-center",
            collapsed ? "justify-center" : "justify-between px-1",
          )}
        >
          <div className="flex items-center gap-2.5 overflow-hidden">
            <NudgeLogoMark />
            {!collapsed ? (
              <span className="text-lg font-semibold tracking-tight text-[var(--nudge-text)]">
                Nudge
              </span>
            ) : null}
          </div>
          {!collapsed ? (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Collapse sidebar"
              className="rounded-lg p-1.5 text-[var(--nudge-text-muted)] transition-colors hover:bg-[var(--nudge-surface-soft)] hover:text-[var(--nudge-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nudge-focus)]"
            >
              <ChevronsLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {collapsed ? (
          <div className="mb-4 flex justify-center">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              className="rounded-lg p-1.5 text-[var(--nudge-text-muted)] transition-colors hover:bg-[var(--nudge-surface-soft)] hover:text-[var(--nudge-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nudge-focus)]"
            >
              <ChevronsRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : null}

        <nav aria-label="Task views" className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                aria-current={active ? "page" : undefined}
                title={collapsed ? item.label : undefined}
                className={cn(
                  "flex w-full items-center gap-3 rounded-[var(--nudge-radius-sm)] px-3 py-2.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nudge-focus)]",
                  collapsed && "justify-center px-0",
                  active
                    ? "bg-[var(--nudge-primary-soft)] text-[var(--nudge-primary)]"
                    : "text-[var(--nudge-text-secondary)] hover:bg-[var(--nudge-surface-soft)] hover:text-[var(--nudge-text)]",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!collapsed ? <span>{item.label}</span> : null}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-[var(--nudge-border)] pt-4">
        <button
          type="button"
          onClick={onToggleTheme}
          title={
            collapsed
              ? theme === "light"
                ? "Switch to dark theme"
                : "Switch to light theme"
              : undefined
          }
          aria-label={
            theme === "light" ? "Switch to dark theme" : "Switch to light theme"
          }
          className={cn(
            "flex w-full items-center gap-3 rounded-[var(--nudge-radius-sm)] px-3 py-2 text-sm font-medium text-[var(--nudge-text-secondary)] transition-colors hover:bg-[var(--nudge-surface-soft)] hover:text-[var(--nudge-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nudge-focus)]",
            collapsed && "justify-center px-0",
          )}
        >
          {theme === "light" ? (
            <Moon className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <Sun className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          {!collapsed ? (
            <span>{theme === "light" ? "Dark theme" : "Light theme"}</span>
          ) : null}
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          title={collapsed ? "Settings" : undefined}
          aria-label="Open settings"
          className={cn(
            "flex w-full items-center gap-3 rounded-[var(--nudge-radius-sm)] px-3 py-2 text-sm font-medium text-[var(--nudge-text-secondary)] transition-colors hover:bg-[var(--nudge-surface-soft)] hover:text-[var(--nudge-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nudge-focus)]",
            collapsed && "justify-center px-0",
          )}
        >
          <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
          {!collapsed ? <span>Settings</span> : null}
        </button>

        <div
          className={cn(
            "mt-2 flex items-center gap-2.5 rounded-[var(--nudge-radius-md)] border border-[var(--nudge-border)] bg-[var(--nudge-surface-soft)] px-2.5 py-2",
            collapsed && "justify-center px-0",
          )}
        >
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--nudge-primary-soft)] text-xs font-semibold text-[var(--nudge-primary)]"
            aria-hidden="true"
          >
            N
          </span>
          {!collapsed ? (
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[var(--nudge-text)]">
                Personal Workspace
              </p>
              <p className="truncate text-[11px] text-[var(--nudge-text-muted)]">
                Local Session
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </aside>
  );
}
