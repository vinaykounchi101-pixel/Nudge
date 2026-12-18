import { voiceProviderFactory } from "@/agent/providers/voice";
import { getCurrentUserId } from "@/lib/constants";
import { handleRoute, okResponse, parseJsonBody } from "@/server/api/response";
import { voiceService } from "@/server/services/voice.service";
import { voiceSynthesizeSchema } from "@/validation/voice.schema";

export const maxDuration = 60;

export async function POST(request: Request) {
  return handleRoute(async () => {
    const userId = getCurrentUserId();
    const body = await parseJsonBody(request);
    const parsed = voiceSynthesizeSchema.parse(body);

    const result = await voiceService.synthesize(
      userId,
      parsed,
      voiceProviderFactory,
    );

    return okResponse({
      audioBase64: result.audioBase64,
      mimeType: result.mimeType,
      voiceName: result.voiceName,
      language: result.language,
      provider: result.provider,
    });
  });
}
