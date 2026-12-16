import { z } from "zod";

const incomingMessageSchema = z.object({
  id: z.string().optional(),
  role: z.enum(["user", "assistant", "system"]).default("user"),
  content: z.string().max(8000).optional(),
  parts: z.array(z.unknown()).optional(),
});

export const chatRequestSchema = z
  .object({
    conversationId: z.string().uuid("Invalid conversation ID.").optional(),
    message: z.string().trim().min(1).max(4000).optional(),
    messages: z.array(incomingMessageSchema).min(1).max(100).optional(),
  })
  .refine(
    (data) =>
      typeof data.message === "string" ||
      (Array.isArray(data.messages) && data.messages.length > 0),
    {
      message: "Either message or messages must be provided.",
    },
  );

export type ChatRequestInput = z.infer<typeof chatRequestSchema>;

export function extractUserMessageText(input: ChatRequestInput): string {
  if (input.message && input.message.trim().length > 0) {
    return input.message.trim();
  }

  const messages = input.messages ?? [];
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const msg = messages[i];
    if (!msg || msg.role !== "user") {
      continue;
    }

    if (typeof msg.content === "string" && msg.content.trim().length > 0) {
      return msg.content.trim();
    }

    if (Array.isArray(msg.parts)) {
      const textParts = msg.parts
        .filter(
          (part): part is { type: "text"; text: string } =>
            typeof part === "object" &&
            part !== null &&
            (part as Record<string, unknown>).type === "text" &&
            typeof (part as Record<string, unknown>).text === "string",
        )
        .map((part) => part.text.trim())
        .filter(Boolean);

      if (textParts.length > 0) {
        return textParts.join("\n");
      }
    }
  }

  return "";
}
