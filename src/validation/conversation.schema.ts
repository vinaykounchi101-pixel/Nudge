import { z } from "zod";

export const conversationIdParamSchema = z.object({
  id: z.string().uuid("Invalid conversation ID."),
});

export const createConversationSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Conversation title cannot be empty.")
    .max(200, "Conversation title must be at most 200 characters.")
    .optional(),
});

export const updateConversationSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Conversation title cannot be empty.")
    .max(200, "Conversation title must be at most 200 characters."),
});

export type CreateConversationInput = z.infer<typeof createConversationSchema>;
export type UpdateConversationInput = z.infer<typeof updateConversationSchema>;
