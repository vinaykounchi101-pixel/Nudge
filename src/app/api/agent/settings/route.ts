import { getCurrentUserId } from "@/lib/constants";
import { handleRoute, okResponse, parseJsonBody } from "@/server/api/response";
import { agentSettingsService } from "@/server/services/agent-settings.service";
import { agentSettingsUpdateSchema } from "@/validation/agent.schema";

function formatSettingsResponse(status: {
  enabled: boolean;
  voiceLanguage: string;
  voiceAutoSend: boolean;
  voiceTtsEnabled: boolean;
  voiceStyle: string;
  updatedAt: Date | null;
}) {
  return {
    enabled: status.enabled,
    voiceLanguage: status.voiceLanguage,
    voiceAutoSend: status.voiceAutoSend,
    voiceTtsEnabled: status.voiceTtsEnabled,
    voiceStyle: status.voiceStyle,
    updatedAt: status.updatedAt ? status.updatedAt.toISOString() : null,
  };
}

export async function GET() {
  return handleRoute(async () => {
    const userId = getCurrentUserId();
    const status = await agentSettingsService.getStatus(userId);
    return okResponse(formatSettingsResponse(status));
  });
}

export async function PATCH(request: Request) {
  return handleRoute(async () => {
    const userId = getCurrentUserId();
    const body = await parseJsonBody(request);
    const parsed = agentSettingsUpdateSchema.parse(body);
    const status = await agentSettingsService.updateSettings(userId, parsed);
    return okResponse(formatSettingsResponse(status));
  });
}
