import { z } from "zod";
import { VOICE_LANGUAGES, VOICE_STYLES } from "./voice.schema";

export const agentSettingsUpdateSchema = z
  .object({
    enabled: z.boolean().optional(),
    voiceLanguage: z.enum(VOICE_LANGUAGES).optional(),
    voiceAutoSend: z.boolean().optional(),
    voiceTtsEnabled: z.boolean().optional(),
    voiceStyle: z.enum(VOICE_STYLES).optional(),
  })
  .refine(
    (value) =>
      value.enabled !== undefined ||
      value.voiceLanguage !== undefined ||
      value.voiceAutoSend !== undefined ||
      value.voiceTtsEnabled !== undefined ||
      value.voiceStyle !== undefined,
    { message: "At least one agent setting field must be provided." },
  );

export const confirmationIdParamSchema = z.object({
  id: z.string().uuid("Invalid confirmation ID."),
});

export type AgentSettingsUpdateInput = z.infer<
  typeof agentSettingsUpdateSchema
>;
