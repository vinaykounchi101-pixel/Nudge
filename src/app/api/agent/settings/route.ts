import { getCurrentUserId } from "@/lib/constants";
import { handleRoute, okResponse } from "@/server/api/response";
import { agentSettingsService } from "@/server/services/agent-settings.service";
import { agentSettingsUpdateSchema } from "@/validation/agent.schema";

export async function GET() {
  return handleRoute(async () => {
    const userId = getCurrentUserId();
    const status = await agentSettingsService.getStatus(userId);
    return okResponse({
      enabled: status.enabled,
      updatedAt: status.updatedAt ? status.updatedAt.toISOString() : null,
    });
  });
}

export async function PATCH(request: Request) {
  return handleRoute(async () => {
    const userId = getCurrentUserId();
    const body = await request.json();
    const parsed = agentSettingsUpdateSchema.parse(body);
    const status = await agentSettingsService.setEnabled(
      userId,
      parsed.enabled,
    );
    return okResponse({
      enabled: status.enabled,
      updatedAt: status.updatedAt ? status.updatedAt.toISOString() : null,
    });
  });
}
