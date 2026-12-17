"use client";

import { useState } from "react";
import { MobileNav } from "@/components/layout/MobileNav";
import { Sidebar, type TaskNavView } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import { ChatPanel } from "@/features/agent/components/ChatPanel";
import { SettingsModal } from "@/features/agent/components/SettingsModal";
import {
  useAgentSettingsQuery,
  useUpdateAgentSettingsMutation,
} from "@/features/agent/hooks/use-agent";
import { TasksWorkspace } from "@/features/tasks";
import { useTheme } from "@/providers/theme-provider";

export function HybridWorkspace() {
  const { theme, setTheme, toggleTheme } = useTheme();
  const [activeView, setActiveView] = useState<TaskNavView>("today");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mode, setMode] = useState<"classic" | "agentic">("agentic");
  const [searchQuery, setSearchQuery] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [stats, setStats] = useState({ completed: 0, total: 0 });

  const settingsQuery = useAgentSettingsQuery();
  const updateSettings = useUpdateAgentSettingsMutation();
  const agentEnabled = settingsQuery.data?.enabled ?? true;

  function handleToggleAgent(nextEnabled: boolean) {
    updateSettings.mutate(nextEnabled);
  }

  return (
    <div className="flex min-h-screen bg-[var(--nudge-bg)] text-[var(--nudge-text)]">
      <Sidebar
        activeView={activeView}
        onSelectView={(view) => {
          setActiveView(view);
        }}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        onOpenSettings={() => setSettingsOpen(true)}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <div className="flex min-w-0 flex-1 flex-col pb-20 lg:pb-0">
        <TopBar
          mode={mode}
          onChangeMode={setMode}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          completedCount={stats.completed}
          totalCount={stats.total}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        <main className="mx-auto flex w-full max-w-[1440px] flex-1 gap-6 px-4 py-5 sm:px-7 sm:py-6">
          <div
            className={`min-w-0 flex-1 ${
              mode === "agentic" ? "hidden lg:block" : "block"
            }`}
          >
            <TasksWorkspace
              embedded
              activeView={activeView}
              externalQuery={searchQuery}
              onStatsChange={(completed, total) =>
                setStats((prev) =>
                  prev.completed === completed && prev.total === total
                    ? prev
                    : { completed, total },
                )
              }
            />
          </div>

          {mode === "agentic" ? (
            <div className="w-full shrink-0 lg:w-[380px] xl:w-[400px]">
              <ChatPanel
                agentEnabled={agentEnabled}
                onEnableAgent={() => handleToggleAgent(true)}
                onReturnToManual={() => setMode("classic")}
              />
            </div>
          ) : null}
        </main>
      </div>

      <MobileNav
        activeView={activeView}
        mode={mode}
        onSelectView={(view) => {
          setActiveView(view);
          setMode("classic");
        }}
        onSelectAgentic={() => setMode("agentic")}
      />

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        theme={theme}
        onSetTheme={setTheme}
        agentEnabled={agentEnabled}
        isSettingsLoading={settingsQuery.isLoading}
        isUpdating={updateSettings.isPending}
        voiceLanguage={settingsQuery.data?.voiceLanguage ?? "auto"}
        voiceStyle={settingsQuery.data?.voiceStyle ?? "indian-neutral"}
        voiceTtsEnabled={settingsQuery.data?.voiceTtsEnabled ?? false}
        voiceAutoSend={settingsQuery.data?.voiceAutoSend ?? false}
        onToggleAgent={handleToggleAgent}
        onUpdateVoiceSettings={(patch) => updateSettings.mutate(patch)}
      />
    </div>
  );
}
