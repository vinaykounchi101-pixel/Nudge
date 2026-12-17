"use client";

import { MessageSquarePlus, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { ConversationDto } from "@/features/agent/types/agent";

interface ConversationSidebarProps {
  conversations: ConversationDto[];
  activeConversationId: string | null;
  isLoading?: boolean;
  errorMessage?: string | null;
  onRetry?: () => void;
  onSelect: (id: string | null) => void;
  onRename: (id: string, title: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function ConversationSidebar({
  conversations,
  activeConversationId,
  isLoading = false,
  errorMessage = null,
  onRetry,
  onSelect,
  onRename,
  onDelete,
}: ConversationSidebarProps) {
  const [renaming, setRenaming] = useState<ConversationDto | null>(null);
  const [renameTitle, setRenameTitle] = useState("");
  const [deleting, setDeleting] = useState<ConversationDto | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleRenameSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!renaming || !renameTitle.trim()) return;
    setBusy(true);
    try {
      await onRename(renaming.id, renameTitle.trim());
      setRenaming(null);
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleting) return;
    setBusy(true);
    try {
      await onDelete(deleting.id);
      if (activeConversationId === deleting.id) {
        onSelect(null);
      }
      setDeleting(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="border-b border-[var(--nudge-border)] bg-[var(--nudge-surface-soft)] px-3 py-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold tracking-wider text-[var(--nudge-text-muted)] uppercase">
          Conversations
        </span>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={() => onSelect(null)}
        >
          <MessageSquarePlus className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
          New Chat
        </Button>
      </div>

      {isLoading && (
        <p className="mt-2 text-xs text-[var(--nudge-text-muted)]">
          Loading conversations...
        </p>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="mt-2 flex items-center justify-between gap-2 rounded-[var(--nudge-radius-sm)] border border-[var(--nudge-danger-text)]/30 bg-[var(--nudge-danger)]/40 px-2.5 py-1.5 text-xs text-[var(--nudge-danger-text)]"
        >
          <span>{errorMessage}</span>
          {onRetry && (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={onRetry}
            >
              Retry
            </Button>
          )}
        </div>
      )}

      {conversations.length > 0 && (
        <ul
          className="mt-2 flex max-h-28 flex-col gap-1 overflow-y-auto"
          aria-label="Conversation history"
        >
          {conversations.map((conv) => {
            const isActive = conv.id === activeConversationId;
            return (
              <li
                key={conv.id}
                className={`flex items-center justify-between gap-1 rounded-[var(--nudge-radius-sm)] px-2.5 py-1.5 text-xs transition-colors ${
                  isActive
                    ? "bg-[var(--nudge-primary-soft)] font-medium text-[var(--nudge-primary)]"
                    : "bg-[var(--nudge-surface)] text-[var(--nudge-text-secondary)] hover:bg-[var(--nudge-surface-muted)] hover:text-[var(--nudge-text)]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelect(conv.id)}
                  className="min-h-11 min-w-0 flex-1 truncate text-left font-medium lg:min-h-8"
                >
                  {conv.title || "Untitled conversation"}
                </button>
                <div className="flex shrink-0 items-center gap-0.5">
                  <button
                    type="button"
                    aria-label={`Rename ${conv.title || "conversation"}`}
                    onClick={() => {
                      setRenaming(conv);
                      setRenameTitle(conv.title || "");
                    }}
                    className="inline-flex h-9 w-9 items-center justify-center rounded hover:bg-[var(--nudge-surface-muted)] lg:h-7 lg:w-7"
                  >
                    <Pencil
                      className="h-3.5 w-3.5 lg:h-3 lg:w-3"
                      aria-hidden="true"
                    />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${conv.title || "conversation"}`}
                    onClick={() => setDeleting(conv)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded text-[var(--nudge-danger-text)] hover:bg-[var(--nudge-danger)] lg:h-7 lg:w-7"
                  >
                    <Trash2
                      className="h-3.5 w-3.5 lg:h-3 lg:w-3"
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Dialog
        open={Boolean(renaming)}
        onClose={() => !busy && setRenaming(null)}
        title="Rename Conversation"
      >
        <form onSubmit={handleRenameSubmit} className="space-y-4">
          <Input
            value={renameTitle}
            onChange={(e) => setRenameTitle(e.target.value)}
            placeholder="Conversation title"
            maxLength={200}
            required
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => setRenaming(null)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={busy || !renameTitle.trim()}>
              Save
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={Boolean(deleting)}
        onClose={() => !busy && setDeleting(null)}
        title="Delete Conversation"
        description="This will permanently delete this conversation and its message history."
      >
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={busy}
            onClick={() => setDeleting(null)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="danger"
            disabled={busy}
            onClick={handleConfirmDelete}
          >
            Delete
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
