import { z } from "zod";

export const agentSettingsUpdateSchema = z.object({
  enabled: z.boolean(),
});

export const confirmationIdParamSchema = z.object({
  id: z.string().uuid("Invalid confirmation ID."),
});

export type AgentSettingsUpdateInput = z.infer<
  typeof agentSettingsUpdateSchema
>;
