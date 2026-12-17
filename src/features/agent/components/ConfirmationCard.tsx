"use client";

import { AlertTriangle, Check, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  useCancelActionMutation,
  useConfirmActionMutation,
} from "@/features/agent/hooks/use-agent";
import type { PersistedConfirmationStatus } from "@/features/agent/types/agent";

interface ConfirmationCardProps {
  confirmationId: string;
  title: string;
  summary: string;
  agentEnabled: boolean;
  persistedStatus?: PersistedConfirmationStatus;
  onResolved?: (outcome: "confirmed" | "cancelled", title: string) => void;
}

type CardResolution = "pending" | "confirmed" | "cancelled" | "expired";

function toResolution(status?: PersistedConfirmationStatus): CardResolution {
  switch (status) {
    case "CONFIRMED":
      return "confirmed";
    case "CANCELLED":
      return "cancelled";
    case "EXPIRED":
      return "expired";
    default:
      return "pending";
  }
}

export function ConfirmationCard({
  confirmationId,
  title,
  summary,
  agentEnabled,
  persistedStatus,
  onResolved,
}: ConfirmationCardProps) {
  const [resolution, setResolution] = useState<CardResolution>(() =>
    toResolution(persistedStatus),
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (persistedStatus && persistedStatus !== "PENDING") {
      setResolution(toResolution(persistedStatus));
    }
  }, [persistedStatus]);

  const confirmMutation = useConfirmActionMutation();
  const cancelMutation = useCancelActionMutation();

  const busy = confirmMutation.isPending || cancelMutation.isPending;

  async function handleConfirm() {
    setErrorMessage(null);
    try {
      await confirmMutation.mutateAsync(confirmationId);
      setResolution("confirmed");
      onResolved?.("confirmed", title);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not confirm deletion.",
      );
    }
  }

  async function handleCancel() {
    setErrorMessage(null);
    try {
      await cancelMutation.mutateAsync(confirmationId);
      setResolution("cancelled");
      onResolved?.("cancelled", title);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not cancel deletion.",
      );
    }
  }

  return (
    <div
      className="my-2 rounded-[var(--nudge-radius-md)] border border-[var(--nudge-warning-text)]/30 bg-[var(--nudge-warning)]/60 p-3 text-xs text-[var(--nudge-warning-text)]"
      role="region"
      aria-label="Destructive action confirmation"
    >
      <div className="flex items-start gap-2">
        <AlertTriangle
          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--nudge-warning-text)]"
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">Confirm Deletion</p>
          <p className="mt-0.5 opacity-90">{summary}</p>
        </div>
      </div>

      {errorMessage && (
        <p
          role="alert"
          className="mt-2 font-medium text-[var(--nudge-danger-text)]"
        >
          {errorMessage}
        </p>
      )}

      {resolution === "pending" ? (
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="danger"
            disabled={busy || !agentEnabled}
            onClick={handleConfirm}
          >
            <Check className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
            Confirm Delete
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={busy}
            onClick={handleCancel}
          >
            <X className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
            Cancel
          </Button>
          {!agentEnabled && (
            <span className="opacity-90">
              Enable agent to confirm deletion.
            </span>
          )}
        </div>
      ) : (
        <p className="mt-2 font-medium">
          {resolution === "confirmed"
            ? `Deleted "${title}".`
            : resolution === "expired"
              ? `Confirmation expired for "${title}".`
              : `Cancelled deletion of "${title}".`}
        </p>
      )}
    </div>
  );
}
