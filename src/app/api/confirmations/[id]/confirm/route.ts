import { getCurrentUserId } from "@/lib/constants";
import { handleRoute, okResponse } from "@/server/api/response";
import { agentSettingsService } from "@/server/services/agent-settings.service";
import { confirmationService } from "@/server/services/confirmation.service";
import { confirmationIdParamSchema } from "@/validation/agent.schema";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(_request: Request, context: RouteContext) {
  return handleRoute(async () => {
    const userId = getCurrentUserId();
    await agentSettingsService.assertEnabled(userId);
    const { id } = confirmationIdParamSchema.parse(await context.params);
    const result = await confirmationService.confirm(userId, id);
    return okResponse(result);
  });
}
