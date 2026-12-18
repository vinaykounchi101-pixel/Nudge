// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SpatialWorkspace } from "@/features/spatial";

const mockUseTasksQuery = vi.fn();

vi.mock("@/features/tasks/hooks/use-tasks", () => ({
  useTasksQuery: (...args: unknown[]) => mockUseTasksQuery(...args),
  useCreateTaskMutation: () => ({ isPending: false, mutateAsync: vi.fn() }),
  useUpdateTaskMutation: () => ({ isPending: false, mutateAsync: vi.fn() }),
  useCompleteTaskMutation: () => ({ isPending: false, mutateAsync: vi.fn() }),
  useDeleteTaskMutation: () => ({ isPending: false, mutateAsync: vi.fn() }),
}));

vi.mock("@/features/agent/hooks/use-agent", () => ({
  agentKeys: {
    settings: ["agent", "settings"],
    conversations: ["agent", "conversations"],
    conversation: (id: string) => ["agent", "conversations", id],
  },
  useAgentSettingsQuery: () => ({
    data: {
      enabled: true,
      voiceLanguage: "auto",
      voiceAutoSend: false,
      voiceStyle: "indian-neutral",
      voiceTtsEnabled: false,
    },
  }),
  useUpdateAgentSettingsMutation: () => ({
    isPending: false,
    mutateAsync: vi.fn(),
  }),
  useConversationsQuery: () => ({ data: [] }),
  useConversationDetailQuery: () => ({ data: undefined }),
  useConfirmActionMutation: () => ({ isPending: false, mutateAsync: vi.fn() }),
  useCancelActionMutation: () => ({ isPending: false, mutateAsync: vi.fn() }),
}));

vi.mock("@/features/agent/hooks/use-voice-session", () => ({
  useVoiceSession: () => ({
    isListening: false,
    startListening: vi.fn(),
    stopListening: vi.fn(),
    speakText: vi.fn(),
    stopAudio: vi.fn(),
  }),
}));

function renderWithQuery(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>,
  );
}

describe("SpatialWorkspace", () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    });

    mockUseTasksQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: [
        {
          id: "task-1",
          userId: "local-user",
          title: "Verify spatial sync",
          description: "Shared PostgreSQL task",
          completed: false,
          dueDate: null,
          priority: "HIGH",
          createdAt: "2026-12-18T10:00:00.000Z",
          updatedAt: "2026-12-18T10:00:00.000Z",
        },
      ],
      refetch: vi.fn(),
    });
  });

  it("renders Nudge Spatial workspace with shared tasks, assistant, and Classic link", () => {
    renderWithQuery(<SpatialWorkspace />);

    expect(screen.getByText("Nudge Spatial")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: /classic/i }).getAttribute("href"),
    ).toBe("/");
    expect(screen.getByText("Verify spatial sync")).toBeTruthy();
    expect(screen.getByText("Nudge Assistant")).toBeTruthy();
    expect(screen.getByText("Live")).toBeTruthy();
  });
});
