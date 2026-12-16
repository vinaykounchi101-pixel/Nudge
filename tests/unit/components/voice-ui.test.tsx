// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ChatPanel } from "@/features/agent/components/ChatPanel";
import { VoiceControls } from "@/features/agent/components/VoiceControls";
import { findSuitableDeviceVoice } from "@/features/agent/utils/voice-browser";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>,
  );
}

describe("Voice UI Controls & Browser Fallback", () => {
  it("renders language selector, speak switch, and replay/mute controls", () => {
    const onUpdateSettings = vi.fn();
    render(
      <VoiceControls
        agentEnabled
        voiceLanguage="auto"
        voiceAutoSend={false}
        voiceTtsEnabled={false}
        voiceStyle="indian-neutral"
        isPlaying={false}
        isMuted={false}
        hasReplayableText
        voiceStatusMessage={null}
        onUpdateSettings={onUpdateSettings}
        onReplay={vi.fn()}
        onStopAudio={vi.fn()}
        onToggleMute={vi.fn()}
      />,
    );

    const langSelect = screen.getByLabelText("Voice language");
    fireEvent.change(langSelect, { target: { value: "mr-IN" } });
    expect(onUpdateSettings).toHaveBeenCalledWith({ voiceLanguage: "mr-IN" });

    fireEvent.click(screen.getByLabelText("Read replies aloud"));
    expect(onUpdateSettings).toHaveBeenCalledWith({ voiceTtsEnabled: true });

    fireEvent.click(screen.getByLabelText("Voice preferences"));
    const autoSendCheckbox = screen.getByLabelText(
      "Auto-send voice transcript",
    ) as HTMLInputElement;
    expect(autoSendCheckbox.checked).toBe(false);
  });

  it("disables mic button gracefully when speech APIs are unavailable while keeping typed input active", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(JSON.stringify({ conversations: [] }), { status: 200 }),
      ),
    );

    renderWithQuery(<ChatPanel agentEnabled />);

    const micButton = screen.getByLabelText(
      "Voice input unavailable in this browser",
    ) as HTMLButtonElement;
    expect(micButton.disabled).toBe(true);

    const textInput = screen.getByLabelText(
      "Agent message input",
    ) as HTMLInputElement;
    expect(textInput.disabled).toBe(false);
  });

  it("populates transcript in input for review without auto-sending when autoSend is false", async () => {
    let triggerResult:
      | ((event: {
          results: {
            length: number;
            0: {
              isFinal: boolean;
              length: number;
              0: { transcript: string; confidence: number };
            };
          };
        }) => void)
      | null = null;

    class MockSpeechRecognition {
      lang = "en-IN";
      interimResults = false;
      maxAlternatives = 1;
      continuous = false;
      onresult: typeof triggerResult = null;
      onerror: ((event: { error?: string }) => void) | null = null;
      onend: (() => void) | null = null;
      start() {
        triggerResult = this.onresult;
      }
      stop() {}
      abort() {}
    }

    vi.stubGlobal("SpeechRecognition", MockSpeechRecognition);
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(JSON.stringify({ conversations: [] }), { status: 200 }),
      ),
    );

    renderWithQuery(<ChatPanel agentEnabled />);

    const micButton = screen.getByLabelText(
      "Start voice input",
    ) as HTMLButtonElement;
    expect(micButton.disabled).toBe(false);
    fireEvent.click(micButton);

    await act(async () => {
      triggerResult?.({
        results: {
          length: 1,
          0: {
            isFinal: true,
            length: 1,
            0: {
              transcript: "Add task buy groceries tomorrow",
              confidence: 0.95,
            },
          },
        },
      });
    });

    const input = screen.getByLabelText(
      "Agent message input",
    ) as HTMLInputElement;
    expect(input.value).toBe("Add task buy groceries tomorrow");
  });

  it("findSuitableDeviceVoice returns matching voice or null when none exists", () => {
    const voices = [
      { lang: "en-US", name: "US" },
      { lang: "hi-IN", name: "Hindi" },
    ] as SpeechSynthesisVoice[];

    expect(findSuitableDeviceVoice(voices, "hi-IN")?.name).toBe("Hindi");
    expect(findSuitableDeviceVoice(voices, "mr-IN")).toBeNull();
  });

  it("exposes Mute/Unmute button even before any replayable assistant reply (AUD-VOICE-02)", () => {
    const onToggleMute = vi.fn();
    render(
      <VoiceControls
        agentEnabled={true}
        voiceLanguage="auto"
        voiceAutoSend={false}
        voiceTtsEnabled={true}
        voiceStyle="indian-neutral"
        isPlaying={false}
        isMuted={false}
        hasReplayableText={false}
        voiceStatusMessage={null}
        onUpdateSettings={vi.fn()}
        onReplay={vi.fn()}
        onStopAudio={vi.fn()}
        onToggleMute={onToggleMute}
      />,
    );

    const muteBtn = screen.getByRole("button", { name: "Mute voice output" });
    fireEvent.click(muteBtn);
    expect(onToggleMute).toHaveBeenCalledTimes(1);
  });
});
