import { runAgent } from "@/agent/run-agent";
import { getCurrentUserId } from "@/lib/constants";
import { ValidationError } from "@/lib/errors";
import { handleRoute, parseJsonBody } from "@/server/api/response";
import {
  chatRequestSchema,
  extractUserMessageText,
} from "@/validation/chat.schema";

export const maxDuration = 60;

export async function POST(request: Request) {
  return handleRoute(async (requestId) => {
    const userId = getCurrentUserId();
    const body = await parseJsonBody(request);
    const parsed = chatRequestSchema.parse(body);
    const message = extractUserMessageText(parsed);

    if (!message) {
      throw new ValidationError("User message text cannot be empty.");
    }

    const result = await runAgent({
      userId,
      message,
      conversationId: parsed.conversationId,
      requestId,
    });

    return result.toUIMessageStreamResponse();
  });
}
