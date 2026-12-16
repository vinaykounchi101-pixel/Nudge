// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AgentToggleControl } from "@/features/agent/components/AgentToggleControl";
import { ConfirmationCard } from "@/features/agent/components/ConfirmationCard";
import { ToolCallCard } from "@/features/agent/components/ToolCallCard";

afterEach(() => {
  cleanup();
});

describe("Agent UI components", () => {
  it("renders accessible AgentToggleControl and invokes onToggle", () => {
    const onToggle = vi.fn();
    render(<AgentToggleControl enabled={true} onToggle={onToggle} />);

    expect(screen.getByText("Agent Enabled")).toBeTruthy();
    const toggle = screen.getByRole("switch", { name: "Toggle AI Agent" });
    expect(toggle.getAttribute("aria-checked")).toBe("true");

    fireEvent.click(toggle);
    expect(onToggle).toHaveBeenCalledWith(false);
  });

  it("renders ToolCallCard with status and summary", () => {
    render(
      <ToolCallCard
        toolName="createTask"
        args={{ title: "Buy milk" }}
        result={{ ok: true, data: { task: { title: "Buy milk" } } }}
        status="success"
      />,
    );

    expect(screen.getByText("createTask")).toBeTruthy();
    expect(screen.getByText("Success")).toBeTruthy();
    expect(screen.getByText("Buy milk")).toBeTruthy();
  });

  it("disables Confirm Delete button when agentEnabled is false", () => {
    const qc = new QueryClient();
    render(
      <QueryClientProvider client={qc}>
        <ConfirmationCard
          confirmationId="11111111-1111-4111-8111-111111111111"
          title="Buy milk"
          summary='Confirmation required to delete task "Buy milk".'
          agentEnabled={false}
        />
      </QueryClientProvider>,
    );

    const confirmBtn = screen.getByRole("button", { name: /Confirm Delete/i });
    expect((confirmBtn as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText("Enable agent to confirm deletion.")).toBeTruthy();
  });
});
