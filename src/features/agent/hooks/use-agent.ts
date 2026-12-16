"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AgentSettingsPatchInput } from "@/features/agent/types/agent";
import {
  cancelPendingAction,
  confirmPendingAction,
  createConversation,
  deleteConversation,
  fetchAgentSettings,
  fetchConversationDetail,
  fetchConversations,
  fetchConversationTrace,
  renameConversation,
  updateAgentSettings,
} from "@/features/agent/utils/agent-api";

export const agentKeys = {
  settings: ["agent", "settings"] as const,
  conversations: ["agent", "conversations"] as const,
  conversation: (id: string) => ["agent", "conversations", id] as const,
  trace: (id: string) => ["agent", "trace", id] as const,
};

export function useAgentSettingsQuery() {
  return useQuery({
    queryKey: agentKeys.settings,
    queryFn: fetchAgentSettings,
  });
}

export function useUpdateAgentSettingsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: boolean | AgentSettingsPatchInput) =>
      updateAgentSettings(input),
    onSuccess: (data) => {
      queryClient.setQueryData(agentKeys.settings, data);
    },
  });
}

export function useConversationsQuery() {
  return useQuery({
    queryKey: agentKeys.conversations,
    queryFn: fetchConversations,
  });
}

export function useConversationDetailQuery(id: string | null) {
  return useQuery({
    queryKey: id
      ? agentKeys.conversation(id)
      : ["agent", "conversations", "none"],
    queryFn: () => fetchConversationDetail(id!),
    enabled: Boolean(id),
  });
}

export function useCreateConversationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (title?: string) => createConversation(title),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: agentKeys.conversations });
    },
  });
}

export function useRenameConversationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, title }: { id: string; title: string }) =>
      renameConversation(id, title),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({ queryKey: agentKeys.conversations });
      void queryClient.invalidateQueries({
        queryKey: agentKeys.conversation(vars.id),
      });
    },
  });
}

export function useDeleteConversationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteConversation(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: agentKeys.conversations });
    },
  });
}

export function useConversationTraceQuery(id: string | null, enabled = false) {
  return useQuery({
    queryKey: id ? agentKeys.trace(id) : ["agent", "trace", "none"],
    queryFn: () => fetchConversationTrace(id!),
    enabled: Boolean(id) && enabled,
  });
}

export function useConfirmActionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => confirmPendingAction(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
  });
}

export function useCancelActionMutation() {
  return useMutation({
    mutationFn: (id: string) => cancelPendingAction(id),
  });
}
