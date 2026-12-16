"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { AgentToggleControl } from "@/features/agent/components/AgentToggleControl";
import { ChatPanel } from "@/features/agent/components/ChatPanel";
import {
  useAgentSettingsQuery,
  useUpdateAgentSettingsMutation,
} from "@/features/agent/hooks/use-agent";
import { TasksWorkspace } from "@/features/tasks";

export function HybridWorkspace() {
  const [mobileTab, setMobileTab] = useState<"tasks" | "agent">("tasks");
  const [showAgentDesktop, setShowAgentDesktop] = useState(true);

  const settingsQuery = useAgentSettingsQuery();
  const updateSettings = useUpdateAgentSettingsMutation();
  const agentEnabled = settingsQuery.data?.enabled ?? true;

  function handleToggleAgent(nextEnabled: boolean) {
    updateSettings.mutate(nextEnabled);
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-7xl px-4 py-6 sm:px-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-4">
        <div className="flex items-center gap-3">
          <span className="text-lg font-semibold tracking-tight text-neutral-900">
            Nudge
          </span>
          <span className="hidden text-xs text-neutral-500 sm:inline">
            Classic + Agentic Productivity
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <AgentToggleControl
            enabled={agentEnabled}
            isLoading={settingsQuery.isLoading}
            isUpdating={updateSettings.isPending}
            onToggle={handleToggleAgent}
          />
          <Button
            type="button"
            size="sm"
            variant="secondary"
            className="hidden lg:inline-flex"
            onClick={() => setShowAgentDesktop((prev) => !prev)}
          >
            {showAgentDesktop ? "Focus Manual Tasks" : "Show Agent Panel"}
          </Button>
        </div>
      </div>

      {/* Mobile tab switcher */}
      <div
        role="tablist"
        aria-label="Workspace mode"
        className="mb-4 grid grid-cols-2 gap-2 lg:hidden"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === "tasks"}
          onClick={() => setMobileTab("tasks")}
          className={`rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
            mobileTab === "tasks"
              ? "bg-neutral-900 text-white"
              : "border border-neutral-200 bg-white text-neutral-700"
          }`}
        >
          Tasks (Manual)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === "agent"}
          onClick={() => setMobileTab("agent")}
          className={`rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
            mobileTab === "agent"
              ? "bg-neutral-900 text-white"
              : "border border-neutral-200 bg-white text-neutral-700"
          }`}
        >
          AI Agent
        </button>
      </div>

      <div
        className={`grid gap-6 ${
          showAgentDesktop ? "lg:grid-cols-12" : "lg:grid-cols-1"
        }`}
      >
        <div
          className={`${
            mobileTab === "tasks" ? "block" : "hidden lg:block"
          } ${showAgentDesktop ? "lg:col-span-7" : "lg:col-span-12"}`}
        >
          <TasksWorkspace embedded />
        </div>

        {showAgentDesktop && (
          <div
            className={`${
              mobileTab === "agent" ? "block" : "hidden lg:block"
            } lg:col-span-5`}
          >
            <ChatPanel
              agentEnabled={agentEnabled}
              onEnableAgent={() => handleToggleAgent(true)}
              onReturnToManual={() => setMobileTab("tasks")}
            />
          </div>
        )}
      </div>
    </main>
  );
}
