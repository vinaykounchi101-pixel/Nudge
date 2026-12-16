import { describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/voice/transcribe/route";
import { voiceService } from "@/server/services/voice.service";
import { MAX_VOICE_AUDIO_BYTES } from "@/validation/voice.schema";

function createMultipartRequest(
  file: unknown,
  languageHint = "en-IN",
): Request {
  const formData = {
    get: (key: string) => {
      if (key === "audio") return file;
      if (key === "languageHint") return languageHint;
      return null;
    },
  };

  return {
    headers: new Headers({
      "content-type": "multipart/form-data; boundary=test",
    }),
    formData: async () => formData as unknown as FormData,
  } as unknown as Request;
}

describe("POST /api/voice/transcribe (LOW-01 memory safety regression)", () => {
  it("rejects oversized uploaded file BEFORE calling arrayBuffer()", async () => {
    const arrayBufferSpy = vi.fn(async () => new ArrayBuffer(8));
    const fakeFile = new File(["x"], "huge.webm", { type: "audio/webm" });
    Object.defineProperty(fakeFile, "size", {
      value: MAX_VOICE_AUDIO_BYTES + 1,
    });
    Object.defineProperty(fakeFile, "arrayBuffer", {
      value: arrayBufferSpy,
    });

    const transcribeSpy = vi.spyOn(voiceService, "transcribe");

    const response = await POST(createMultipartRequest(fakeFile));
    expect(response.status).toBe(400);
    const json = (await response.json()) as {
      error: { code: string; message: string };
    };
    expect(json.error.code).toBe("VALIDATION_ERROR");
    expect(arrayBufferSpy).not.toHaveBeenCalled();
    expect(transcribeSpy).not.toHaveBeenCalled();

    transcribeSpy.mockRestore();
  });

  it("rejects unsupported MIME types BEFORE calling arrayBuffer()", async () => {
    const arrayBufferSpy = vi.fn(async () => new ArrayBuffer(8));
    const fakeFile = new File(["hello"], "doc.pdf", {
      type: "application/pdf",
    });
    Object.defineProperty(fakeFile, "arrayBuffer", {
      value: arrayBufferSpy,
    });

    const response = await POST(createMultipartRequest(fakeFile));
    expect(response.status).toBe(400);
    const json = (await response.json()) as {
      error: { code: string; message: string };
    };
    expect(json.error.code).toBe("VALIDATION_ERROR");
    expect(arrayBufferSpy).not.toHaveBeenCalled();
  });

  it("rejects missing or malformed file field safely", async () => {
    const response = await POST(createMultipartRequest("not-a-file"));
    expect(response.status).toBe(400);
    const json = (await response.json()) as {
      error: { code: string; message: string };
    };
    expect(json.error.code).toBe("VALIDATION_ERROR");
  });

  it("accepts a valid file at or below the 10 MB boundary", async () => {
    const validFile = new File([new Uint8Array([1, 2, 3, 4])], "clip.webm", {
      type: "audio/webm",
    });

    const transcribeSpy = vi
      .spyOn(voiceService, "transcribe")
      .mockResolvedValue({
        transcript: "Buy milk",
        detectedLanguage: "en-IN",
        confidence: "high",
        provider: "gemini",
        modelId: "gemini-3.5-flash-lite",
      });

    const response = await POST(createMultipartRequest(validFile));
    expect(response.status).toBe(200);
    const json = (await response.json()) as {
      transcript: string;
      detectedLanguage: string;
    };
    expect(json.transcript).toBe("Buy milk");
    expect(json.detectedLanguage).toBe("en-IN");
    expect(transcribeSpy).toHaveBeenCalledTimes(1);

    transcribeSpy.mockRestore();
  });
});
