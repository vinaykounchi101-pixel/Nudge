import { NextResponse } from "next/server";
import { getCurrentUserId } from "@/lib/constants";
import { handleRoute, okResponse } from "@/server/api/response";
import { conversationService } from "@/server/services/conversation.service";
import {
  conversationIdParamSchema,
  updateConversationSchema,
} from "@/validation/conversation.schema";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  return handleRoute(async () => {
    const userId = getCurrentUserId();
    const { id } = conversationIdParamSchema.parse(await context.params);
    const data = await conversationService.getWithMessages(userId, id);
    return okResponse(data);
  });
}

export async function PATCH(request: Request, context: RouteContext) {
  return handleRoute(async () => {
    const userId = getCurrentUserId();
    const { id } = conversationIdParamSchema.parse(await context.params);
    const body = await request.json();
    const parsed = updateConversationSchema.parse(body);
    const conversation = await conversationService.updateTitle(
      userId,
      id,
      parsed.title,
    );
    return okResponse({ conversation });
  });
}

export async function DELETE(_request: Request, context: RouteContext) {
  return handleRoute(async () => {
    const userId = getCurrentUserId();
    const { id } = conversationIdParamSchema.parse(await context.params);
    await conversationService.delete(userId, id);
    return new NextResponse(null, { status: 204 });
  });
}
