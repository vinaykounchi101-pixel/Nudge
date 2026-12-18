"use client";

import { X } from "lucide-react";
import { examples, getExample } from "open-bot-avatar";
import { GlassSurface } from "@/features/spatial/components/LiquidGlass";
import { useAgentCrew } from "./AgentCrewProvider";
import { BotAvatar } from "./BotAvatar";

function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function ActivityDrawer() {
  const ctx = useAgentCrew();
  if (!ctx || !ctx.activityOpen) return null;

  const { crew, setActivityOpen, clearActivity } = ctx;

  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex justify-end bg-black/35 p-3 backdrop-blur-[2px] sm:p-5">
      <GlassSurface
        variant="deep"
        data-testid="agent-activity-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Agent Activity"
        className="my-auto flex h-full max-h-[82dvh] w-full max-w-[380px] flex-col overflow-hidden rounded-[28px] p-4 shadow-[0_28px_72px_rgba(0,0,0,0.75)]"
      >
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/12 pb-3">
          <div>
            <h2 className="text-base font-semibold text-white">Activity</h2>
            <p className="text-xs text-white/60">
              Verified Nudge Assistant plans and outcomes
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {crew.activityLog.length > 0 && (
              <button
                type="button"
                onClick={clearActivity}
                className="cursor-pointer rounded-full border border-white/16 bg-white/[0.09] px-2.5 py-1 text-xs text-white/80 hover:bg-white/[0.18]"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              aria-label="Close activity log"
              onClick={() => setActivityOpen(false)}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="mt-3 min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
          {crew.activityLog.length === 0 ? (
            <div className="flex h-full min-h-[160px] items-center justify-center px-4 text-center text-xs text-white/55">
              Send a message to Nudge Assistant to see live agent plans and
              verified task outcomes here.
            </div>
          ) : (
            crew.activityLog.map((entry) => {
              const def = getExample(entry.botShapeId) ?? examples[0]!;
              const badgeColor =
                entry.status === "success"
                  ? "bg-emerald-400"
                  : entry.status === "blocked"
                    ? "bg-amber-400"
                    : "bg-sky-400";
              return (
                <div
                  key={entry.id}
                  data-testid="activity-log-entry"
                  className="flex items-start gap-2.5 rounded-2xl border border-white/14 bg-white/[0.07] px-3 py-2.5"
                >
                  <BotAvatar
                    definition={def}
                    color={entry.botColor}
                    size={28}
                    still
                    label=""
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-white">
                        {entry.botName}{" "}
                        <span className="font-normal text-white/55 capitalize">
                          · {entry.role}
                        </span>
                      </span>
                      <span className="shrink-0 text-[10px] text-white/45">
                        {formatTime(entry.timestamp)}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-white/85">
                      {entry.step}
                    </p>
                    <div className="mt-1 flex items-center gap-1.5">
                      <span
                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${badgeColor}`}
                      />
                      <span className="truncate text-[11px] text-white/65">
                        {entry.result}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </GlassSurface>
    </div>
  );
}
