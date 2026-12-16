import { getCurrentUserId } from "@/lib/constants";
import { handleRoute, okResponse } from "@/server/api/response";
import { toolCallLogService } from "@/server/services/tool-call-log.service";
import { conversationIdParamSchema } from "@/validation/conversation.schema";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  return handleRoute(async () => {
    const userId = getCurrentUserId();
    const { id } = conversationIdParamSchema.parse(await context.params);
    const logs = await toolCallLogService.listForConversation(userId, id);
    return okResponse({ logs });
  });
}
