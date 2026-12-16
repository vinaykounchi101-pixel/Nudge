import { getCurrentUserId } from "@/lib/constants";
import { handleRoute, okResponse } from "@/server/api/response";
import { confirmationService } from "@/server/services/confirmation.service";
import { confirmationIdParamSchema } from "@/validation/agent.schema";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(_request: Request, context: RouteContext) {
  return handleRoute(async () => {
    const userId = getCurrentUserId();
    const { id } = confirmationIdParamSchema.parse(await context.params);
    const confirmation = await confirmationService.cancel(userId, id);
    return okResponse({ confirmation });
  });
}
