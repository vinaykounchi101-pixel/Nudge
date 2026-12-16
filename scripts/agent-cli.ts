import { runAgent } from "@/agent/run-agent";
import { getCurrentUserId } from "@/lib/constants";

function readPromptArg(argv: string[]): string {
  const args = argv.slice(2).filter((arg) => arg !== "--");
  return args.join(" ").trim();
}

async function main() {
  const prompt = readPromptArg(process.argv);
  if (!prompt) {
    console.error('Usage: npm run agent:cli -- "<your prompt>"');
    process.exitCode = 1;
    return;
  }

  const userId = getCurrentUserId();
  console.log(`\n[Nudge CLI] Prompt: ${prompt}`);

  const result = await runAgent({
    userId,
    message: prompt,
  });

  console.log(
    `[Nudge CLI] Provider: ${result.provider}:${result.modelId} | Conversation: ${result.conversationId}`,
  );

  // Drain the stream so waitForCompletion resolves with full step & tool trace
  const streamResponse = result.toUIMessageStreamResponse();
  if (streamResponse.body) {
    const reader = streamResponse.body.getReader();
    while (true) {
      const { done } = await reader.read();
      if (done) break;
    }
  }

  const completion = await result.waitForCompletion();
  console.log(`[Nudge CLI] Steps executed: ${completion.stepCount}`);

  if (completion.traces.length > 0) {
    console.log("\n[Nudge CLI] Tool Trace:");
    completion.traces.forEach((trace, idx) => {
      console.log(
        `  - Call ${idx + 1}: ${trace.toolName} [${trace.status}] (${trace.durationMs}ms)`,
      );
      console.log(`    Args: ${JSON.stringify(trace.arguments)}`);
      console.log(`    Result: ${JSON.stringify(trace.result)}`);
    });
  } else {
    console.log("\n[Nudge CLI] Tool Trace: (none)");
  }

  console.log(`\n[Nudge CLI] Final Answer:\n${completion.text}\n`);
}

main().catch((error) => {
  console.error(
    "[Nudge CLI] Error:",
    error instanceof Error ? error.message : String(error),
  );
  process.exitCode = 1;
});
