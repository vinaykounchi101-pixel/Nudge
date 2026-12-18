"use client";

import {
  Calendar,
  CalendarClock,
  CheckCircle2,
  Flame,
  Layers,
} from "lucide-react";
import {
  GlassDock,
  GlassPill,
} from "@/features/spatial/components/LiquidGlass";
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
  variant?: "rail" | "dock";
}

const MENU_ITEMS: ReadonlyArray<{
  id: SpatialTaskView;
  label: string;
  icon: typeof Calendar;
}> = [
  { id: "today", label: "Today", icon: Calendar },
  { id: "upcoming", label: "Upcoming", icon: CalendarClock },
  { id: "all", label: "All Tasks", icon: Layers },
  { id: "completed", label: "Completed", icon: CheckCircle2 },
  { id: "high", label: "High Priority", icon: Flame },
];

export function MenuRail({
  activeView,
  onSelectView,
  variant = "rail",
}: MenuRailProps) {
  if (variant === "dock") {
    return (
      <nav
        aria-label="Spatial task views"
        className="pointer-events-none fixed right-0 bottom-0 left-0 z-30 flex justify-center px-3 pt-2"
        style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}
      >
        <GlassDock className="pointer-events-auto w-full max-w-[360px] gap-1 px-2 py-1.5">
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
                  "flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400",
                  active
                    ? "bg-sky-500/35 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.34)]"
                    : "text-white/70 hover:bg-white/10 hover:text-white",
                )}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </button>
            );
          })}
        </GlassDock>
      </nav>
    );
  }

  return (
    <nav aria-label="Spatial task views">
      <GlassPill
        variant="clear"
        className="flex flex-col items-center gap-1.5 rounded-full px-1.5 py-2"
      >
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
                "flex h-10 w-10 items-center justify-center rounded-full transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400",
                active
                  ? "bg-white/20 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.38)]"
                  : "text-white/65 hover:bg-white/10 hover:text-white",
              )}
            >
              <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>
          );
        })}
      </GlassPill>
    </nav>
  );
}
