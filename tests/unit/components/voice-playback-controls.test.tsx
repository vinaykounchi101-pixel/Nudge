// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { VoiceControls } from "@/features/agent/components/VoiceControls";

describe("VoiceControls Playback & Accent Capabilities", () => {
  it("renders Minglish, Gemini voices, honest accent support, volume, pause, resume, and stop", () => {
    const onPauseAudio = vi.fn();
    const onResumeAudio = vi.fn();
    const onStopAudio = vi.fn();
    const onVolumeChange = vi.fn();
    const onUpdateSettings = vi.fn();

    const { rerender } = render(
      <VoiceControls
        agentEnabled={true}
        voiceLanguage="auto"
        voiceAutoSend={false}
        voiceTtsEnabled={true}
        voiceStyle="indian-neutral"
        voiceAccent="en-IN"
        isPlaying={true}
        isPaused={false}
        isMuted={false}
        volume={0.5}
        hasReplayableText={true}
        voiceStatusMessage={null}
        onUpdateSettings={onUpdateSettings}
        onReplay={vi.fn()}
        onPauseAudio={onPauseAudio}
        onResumeAudio={onResumeAudio}
        onStopAudio={onStopAudio}
        onVolumeChange={onVolumeChange}
        onAccentChange={vi.fn()}
        onToggleMute={vi.fn()}
      />,
    );

    // Language select includes Minglish
    const langSelect = screen.getByLabelText("Voice language");
    fireEvent.change(langSelect, { target: { value: "minglish" } });
    expect(onUpdateSettings).toHaveBeenCalledWith({ voiceLanguage: "minglish" });

    // Pause & Stop visible while playing
    fireEvent.click(screen.getByLabelText("Pause audio playback"));
    expect(onPauseAudio).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByLabelText("Stop audio playback"));
    expect(onStopAudio).toHaveBeenCalledTimes(1);

    // Volume slider updates 0..100 -> 0..1
    const volumeSlider = screen.getByLabelText("Voice volume");
    fireEvent.change(volumeSlider, { target: { value: "80" } });
    expect(onVolumeChange).toHaveBeenCalledWith(0.8);

    // Expand preferences and check Accent options
    fireEvent.click(screen.getByLabelText("Voice preferences"));
    const accentSelect = screen.getByLabelText("Voice accent") as HTMLSelectElement;
    const usOption = Array.from(accentSelect.options).find((o) => o.value === "en-US");
    expect(usOption?.disabled).toBe(true);

    // Rerender in paused state -> Resume visible
    rerender(
      <VoiceControls
        agentEnabled={true}
        voiceLanguage="minglish"
        voiceAutoSend={false}
        voiceTtsEnabled={true}
        voiceStyle="warm"
        voiceAccent="en-IN"
        isPlaying={false}
        isPaused={true}
        isMuted={false}
        volume={0.8}
        hasReplayableText={true}
        voiceStatusMessage={null}
        onUpdateSettings={onUpdateSettings}
        onReplay={vi.fn()}
        onPauseAudio={onPauseAudio}
        onResumeAudio={onResumeAudio}
        onStopAudio={onStopAudio}
        onVolumeChange={onVolumeChange}
        onAccentChange={vi.fn()}
        onToggleMute={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByLabelText("Resume audio playback"));
    expect(onResumeAudio).toHaveBeenCalledTimes(1);
  });
});
