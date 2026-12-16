"use client";

import { CheckCircle2, Loader2, Wrench, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface ToolCallCardProps {
  toolName: string;
  args?: Record<string, unknown>;
  result?: Record<string, unknown>;
  status: "running" | "success" | "error";
}

function summarizeResult(result?: Record<string, unknown>): string | null {
  if (!result) return null;
  if (result.ok === false) {
    const err = result.error as { message?: string } | undefined;
    return err?.message ?? "Tool failed";
  }
  const data = result.data as Record<string, unknown> | undefined;
  if (!data) return "Done";
  if (typeof data.summary === "string") return data.summary;
  if (typeof data.count === "number") return `${data.count} task(s)`;
  const task = data.task as { title?: string } | undefined;
  if (task?.title) return task.title;
  return "Completed";
}

export function ToolCallCard({
  toolName,
  args,
  result,
  status,
}: ToolCallCardProps) {
  const summary = summarizeResult(result);

  return (
    <div
      className="my-1.5 rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs"
      data-testid={`tool-card-${toolName}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-medium text-neutral-800">
          <Wrench className="h-3.5 w-3.5 text-neutral-500" aria-hidden="true" />
          <span>{toolName}</span>
        </div>
        <Badge
          variant={
            status === "error"
              ? "overdue"
              : status === "success"
                ? "low"
                : "neutral"
          }
        >
          {status === "running" && (
            <span className="inline-flex items-center gap-1">
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
              Running
            </span>
          )}
          {status === "success" && (
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              Success
            </span>
          )}
          {status === "error" && (
            <span className="inline-flex items-center gap-1">
              <XCircle className="h-3 w-3" aria-hidden="true" />
              Error
            </span>
          )}
        </Badge>
      </div>
      {args && Object.keys(args).length > 0 && (
        <p className="mt-1 truncate text-neutral-500">
          Args: {JSON.stringify(args)}
        </p>
      )}
      {summary && <p className="mt-1 text-neutral-700">{summary}</p>}
    </div>
  );
}
