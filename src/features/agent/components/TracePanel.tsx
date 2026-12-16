"use client";

import { ChevronDown, ChevronRight, Activity } from "lucide-react";
import { useState } from "react";
import { useConversationTraceQuery } from "@/features/agent/hooks/use-agent";

interface TracePanelProps {
  conversationId: string | null;
}

export function TracePanel({ conversationId }: TracePanelProps) {
  const [open, setOpen] = useState(false);
  const traceQuery = useConversationTraceQuery(conversationId, open);
  const logs = traceQuery.data ?? [];

  if (!conversationId) {
    return null;
  }

  return (
    <div className="border-t border-neutral-200 bg-neutral-50/70 px-3 py-2 text-xs">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between text-left font-medium text-neutral-700 hover:text-neutral-900"
        aria-expanded={open}
      >
        <span className="inline-flex items-center gap-1.5">
          <Activity className="h-3.5 w-3.5" aria-hidden="true" />
          Execution Trace
        </span>
        {open ? (
          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        )}
      </button>

      {open && (
        <div className="mt-2 max-h-40 space-y-1.5 overflow-y-auto">
          {traceQuery.isLoading && (
            <p className="text-neutral-500">Loading trace...</p>
          )}
          {traceQuery.isError && (
            <p className="text-red-600">Could not load execution trace.</p>
          )}
          {!traceQuery.isLoading && logs.length === 0 && (
            <p className="text-neutral-500">No tool calls recorded yet.</p>
          )}
          {logs.map((log) => (
            <div
              key={log.id}
              className="rounded border border-neutral-200 bg-white px-2 py-1.5"
            >
              <div className="flex items-center justify-between font-medium text-neutral-800">
                <span>
                  #{log.stepIndex + 1} {log.toolName}
                </span>
                <span
                  className={
                    log.status === "success"
                      ? "text-emerald-700"
                      : "text-red-600"
                  }
                >
                  {log.status} · {log.durationMs}ms
                </span>
              </div>
              <p className="mt-0.5 truncate text-neutral-500">
                {JSON.stringify(log.arguments)}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
