import { NextResponse } from "next/server";
import { getCurrentUserId } from "@/lib/constants";
import { handleRoute, okResponse, parseJsonBody } from "@/server/api/response";
import { confirmationService } from "@/server/services/confirmation.service";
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
    const confirmations = await confirmationService.listForConversation(
      userId,
      id,
    );
    return okResponse({
      ...data,
      confirmations: confirmations.map((c) => ({
        id: c.id,
        status: c.status,
        actionType: c.actionType,
        expiresAt: c.expiresAt.toISOString(),
        resolvedAt: c.resolvedAt ? c.resolvedAt.toISOString() : null,
      })),
    });
  });
}

export async function PATCH(request: Request, context: RouteContext) {
  return handleRoute(async () => {
    const userId = getCurrentUserId();
    const { id } = conversationIdParamSchema.parse(await context.params);
    const body = await parseJsonBody(request);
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
