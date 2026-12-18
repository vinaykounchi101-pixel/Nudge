"use client";

import {
  Calendar,
  CalendarClock,
  CheckCircle2,
  Flame,
  Layers,
} from "lucide-react";
import { GlassPill } from "@/features/spatial/components/LiquidGlass";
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
  orientation?: "vertical" | "horizontal";
}

const MENU_ITEMS: ReadonlyArray<{
  id: SpatialTaskView;
  label: string;
  icon: typeof Calendar;
}> = [
  { id: "today", label: "Today", icon: Calendar },
  { id: "upcoming", label: "Upcoming", icon: CalendarClock },
  { id: "all", label: "All", icon: Layers },
  { id: "completed", label: "Done", icon: CheckCircle2 },
  { id: "high", label: "High", icon: Flame },
];

export function MenuRail({
  activeView,
  onSelectView,
  orientation = "vertical",
}: MenuRailProps) {
  const isVertical = orientation === "vertical";

  return (
    <nav
      aria-label="Spatial task views"
      className={cn(!isVertical && "w-full max-w-full min-w-0")}
    >
      <GlassPill
        variant="clear"
        className={cn(
          "flex items-center gap-1 p-1",
          isVertical
            ? "flex-col gap-1.5 rounded-[28px] p-1.5"
            : "w-full max-w-full flex-row overflow-x-auto",
        )}
      >
        {MENU_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => onSelectView(item.id)}
              className={cn(
                "glass-hit-target flex shrink-0 items-center justify-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400",
                isVertical && "w-full flex-col gap-1 px-2.5 py-2.5 text-[11px]",
                active
                  ? "bg-sky-500/35 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.34)]"
                  : "text-white/75 hover:bg-white/10 hover:text-white",
              )}
            >
              <Icon className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </GlassPill>
    </nav>
  );
}
