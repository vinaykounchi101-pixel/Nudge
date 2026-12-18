"use client";

import {
  Calendar,
  CalendarClock,
  CheckCircle2,
  Flame,
  Layers,
} from "lucide-react";
import { GlassDock } from "@/features/spatial/components/LiquidGlass";
import { cn } from "@/lib/utils";

export type SpatialTaskView =
  | "today"
  | "upcoming"
  | "all"
  | "completed"
  | "high";

interface MenuRailProps {
  activeView: SpatialTaskView;
  onSelectView: (view: SpatialTaskView) => void;
}

const MENU_ITEMS: ReadonlyArray<{
  id: SpatialTaskView;
  label: string;
  shortLabel: string;
  icon: typeof Calendar;
}> = [
  { id: "today", label: "Today", shortLabel: "Today", icon: Calendar },
  {
    id: "upcoming",
    label: "Upcoming",
    shortLabel: "Upcoming",
    icon: CalendarClock,
  },
  { id: "all", label: "All Tasks", shortLabel: "All", icon: Layers },
  {
    id: "completed",
    label: "Completed",
    shortLabel: "Done",
    icon: CheckCircle2,
  },
  { id: "high", label: "High Priority", shortLabel: "High", icon: Flame },
];

export function MenuRail({ activeView, onSelectView }: MenuRailProps) {
  return (
    <nav
      aria-label="Spatial task views"
      data-testid="spatial-nav-dock"
      className="pointer-events-none fixed right-0 bottom-0 left-0 z-30 flex justify-center px-3 pt-2"
      style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}
    >
      <GlassDock className="pointer-events-auto max-w-full gap-1 px-2 py-1.5 sm:gap-1.5 sm:px-2.5">
        {MENU_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-label={item.label}
              aria-pressed={active}
              title={item.label}
              onClick={() => onSelectView(item.id)}
              className={cn(
                "flex min-h-[40px] min-w-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 sm:min-h-[38px] sm:px-3.5",
                active
                  ? "bg-sky-500/35 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.34)]"
                  : "text-white/75 hover:bg-white/10 hover:text-white",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{item.shortLabel}</span>
            </button>
          );
        })}
      </GlassDock>
    </nav>
  );
}
