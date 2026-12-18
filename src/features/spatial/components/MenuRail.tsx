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
    <nav aria-label="Spatial task views">
      <GlassPill
        variant="clear"
        className={cn(
          "flex items-center gap-1.5 p-1.5",
          isVertical ? "flex-col rounded-[28px]" : "flex-row overflow-x-auto",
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
                "glass-hit-target flex shrink-0 items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400",
                isVertical && "w-full flex-col gap-1 px-2.5 py-2.5 text-[11px]",
                active
                  ? "bg-sky-500/30 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]"
                  : "text-white/70 hover:bg-white/10 hover:text-white",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </GlassPill>
    </nav>
  );
}
