import { getCurrentUserId } from "@/lib/constants";
import { handleRoute, okResponse } from "@/server/api/response";
import { conversationService } from "@/server/services/conversation.service";
import { createConversationSchema } from "@/validation/conversation.schema";

export async function GET() {
  return handleRoute(async () => {
    const userId = getCurrentUserId();
    const conversations = await conversationService.list(userId);
    return okResponse({ conversations });
  });
}

export async function POST(request: Request) {
  return handleRoute(async () => {
    const userId = getCurrentUserId();
    const rawText = await request.text();
    const body = rawText.trim().length > 0 ? JSON.parse(rawText) : {};
    const parsed = createConversationSchema.parse(body);
    const conversation = await conversationService.create(userId, parsed.title);
    return okResponse({ conversation }, 201);
  });
}
