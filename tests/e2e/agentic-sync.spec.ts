import { expect, test } from "@playwright/test";
import {
  attachConsoleMonitor,
  buildSseStream,
  cleanupConversationsByPrefix,
  cleanupTasksByPrefix,
} from "./helpers";

test.describe("Agentic Mode, Confirmation Safety & Classic Synchronization (nudge_test)", () => {
  const prefix = `E2E_Sync_${Date.now()}`;

  test.afterEach(async ({ page }) => {
    await cleanupTasksByPrefix(page, prefix);
    await cleanupTasksByPrefix(page, "Buy groceries");
    await cleanupConversationsByPrefix(page, prefix);
  });

  test("synchronizes Classic and Agentic modes against nudge_test and enforces confirmation/cancellation", async ({
    page,
  }) => {
    const monitor = attachConsoleMonitor(page);
    const classicTitle = `${prefix}_ClassicTask`;
    const groceryTitle = `${prefix}_Buy groceries`;

    let confirmCount = 0;
    let cancelCount = 0;

    // Seed a Classic task via UI first
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    await page
      .getByRole("button", { name: /New task|Add task/i })
      .first()
      .click();
    await page.getByRole("dialog").getByLabel(/Title/i).fill(classicTitle);
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /Create task/i })
      .click();
    await expect(page.getByText(classicTitle)).toBeVisible();

    // Deterministic /api/chat route that mutates real nudge_test via /api/tasks
    await page.route("**/api/chat", async (route) => {
      const body = route.request().postDataJSON() as {
        messages?: { parts?: { type?: string; text?: string }[] }[];
      };
      const last = body.messages?.[body.messages.length - 1];
      const text = last?.parts?.find((p) => p.type === "text")?.text ?? "";
      const lower = text.toLowerCase();

      const toolCallId = `tc-${Date.now()}`;
      const msgId = `msg-${Date.now()}`;
      const textId = `txt-${Date.now()}`;

      if (lower.includes("buy groceries")) {
        const res = await page.request.post("/api/tasks", {
          data: { title: groceryTitle, priority: "MEDIUM" },
        });
        const created = (await res.json()) as {
          task: { id: string; title: string };
        };
        const output = { ok: true, data: { task: created.task } };
        return route.fulfill({
          status: 200,
          headers: {
            "Content-Type": "text/event-stream; charset=utf-8",
            "x-vercel-ai-ui-message-stream": "v1",
          },
          body: buildSseStream([
            { type: "start", messageId: msgId },
            { type: "tool-input-start", toolCallId, toolName: "createTask" },
            {
              type: "tool-input-available",
              toolCallId,
              toolName: "createTask",
              input: { title: groceryTitle },
            },
            { type: "tool-output-available", toolCallId, output },
            { type: "text-start", id: textId },
            {
              type: "text-delta",
              id: textId,
              delta: `Created "${groceryTitle}".`,
            },
            { type: "text-end", id: textId },
            { type: "finish", finishReason: "stop" },
          ]),
        });
      }

      if (lower.includes("high priority")) {
        const listRes = await page.request.get(
          `/api/tasks?q=${encodeURIComponent(groceryTitle)}`,
        );
        const list = (await listRes.json()) as { tasks: { id: string }[] };
        const targetId = list.tasks[0]?.id;
        await page.request.patch(`/api/tasks/${targetId}`, {
          data: { priority: "HIGH" },
        });
        const output = {
          ok: true,
          data: { taskId: targetId, priority: "HIGH" },
        };
        return route.fulfill({
          status: 200,
          headers: {
            "Content-Type": "text/event-stream; charset=utf-8",
            "x-vercel-ai-ui-message-stream": "v1",
          },
          body: buildSseStream([
            { type: "start", messageId: msgId },
            { type: "tool-input-start", toolCallId, toolName: "updateTask" },
            {
              type: "tool-input-available",
              toolCallId,
              toolName: "updateTask",
              input: { id: targetId, priority: "HIGH" },
            },
            { type: "tool-output-available", toolCallId, output },
            { type: "text-start", id: textId },
            {
              type: "text-delta",
              id: textId,
              delta: `Updated "${groceryTitle}" to HIGH priority.`,
            },
            { type: "text-end", id: textId },
            { type: "finish", finishReason: "stop" },
          ]),
        });
      }

      if (lower.includes("completed")) {
        const listRes = await page.request.get(
          `/api/tasks?q=${encodeURIComponent(groceryTitle)}`,
        );
        const list = (await listRes.json()) as { tasks: { id: string }[] };
        const targetId = list.tasks[0]?.id;
        await page.request.patch(`/api/tasks/${targetId}/complete`);
        const output = {
          ok: true,
          data: { taskId: targetId, completed: true },
        };
        return route.fulfill({
          status: 200,
          headers: {
            "Content-Type": "text/event-stream; charset=utf-8",
            "x-vercel-ai-ui-message-stream": "v1",
          },
          body: buildSseStream([
            { type: "start", messageId: msgId },
            { type: "tool-input-start", toolCallId, toolName: "completeTask" },
            {
              type: "tool-input-available",
              toolCallId,
              toolName: "completeTask",
              input: { id: targetId },
            },
            { type: "tool-output-available", toolCallId, output },
            { type: "text-start", id: textId },
            {
              type: "text-delta",
              id: textId,
              delta: `Marked "${groceryTitle}" as completed.`,
            },
            { type: "text-end", id: textId },
            { type: "finish", finishReason: "stop" },
          ]),
        });
      }

      // Confirmation-required deleteTask
      const targetTitle = lower.includes("classic")
        ? classicTitle
        : groceryTitle;
      const confId = lower.includes("classic")
        ? "conf-cancel-e2e"
        : "conf-confirm-e2e";
      const output = {
        ok: true,
        data: {
          status: "confirmation_required",
          confirmationId: confId,
          title: targetTitle,
          summary: `Delete task "${targetTitle}"?`,
        },
      };
      return route.fulfill({
        status: 200,
        headers: {
          "Content-Type": "text/event-stream; charset=utf-8",
          "x-vercel-ai-ui-message-stream": "v1",
        },
        body: buildSseStream([
          { type: "start", messageId: msgId },
          { type: "tool-input-start", toolCallId, toolName: "deleteTask" },
          {
            type: "tool-input-available",
            toolCallId,
            toolName: "deleteTask",
            input: { title: targetTitle },
          },
          { type: "tool-output-available", toolCallId, output },
          { type: "text-start", id: textId },
          {
            type: "text-delta",
            id: textId,
            delta: `Please confirm deleting "${targetTitle}".`,
          },
          { type: "text-end", id: textId },
          { type: "finish", finishReason: "stop" },
        ]),
      });
    });

    await page.route("**/api/confirmations/*/confirm", async (route) => {
      confirmCount += 1;
      const listRes = await page.request.get(
        `/api/tasks?q=${encodeURIComponent(groceryTitle)}`,
      );
      const list = (await listRes.json()) as { tasks: { id: string }[] };
      if (list.tasks[0]?.id) {
        await page.request.delete(`/api/tasks/${list.tasks[0].id}`);
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          confirmation: { id: "conf-confirm-e2e", status: "CONFIRMED" },
        }),
      });
    });

    await page.route("**/api/confirmations/*/cancel", async (route) => {
      cancelCount += 1;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          confirmation: { id: "conf-cancel-e2e", status: "CANCELLED" },
        }),
      });
    });

    // Switch to Agentic mode & run NL flows
    await page.getByRole("button", { name: "Agentic" }).first().click();
    const chatInput = page.getByRole("textbox", {
      name: "Agent message input",
    });

    await chatInput.fill("Create a task to buy groceries tomorrow.");
    await chatInput.press("Enter");
    await expect(page.getByText(groceryTitle).first()).toBeVisible();

    await chatInput.fill("Change my grocery task to high priority.");
    await chatInput.press("Enter");
    await expect(page.getByText(/HIGH priority/i)).toBeVisible();

    await chatInput.fill("Mark my grocery task as completed.");
    await chatInput.press("Enter");
    await expect(page.getByText(/Marked .* as completed/i)).toBeVisible();

    // Confirm deletion of groceryTitle
    await chatInput.fill("Delete grocery task");
    await chatInput.press("Enter");
    await page
      .getByRole("region", { name: "Destructive action confirmation" })
      .getByRole("button", { name: /Confirm/i })
      .click();
    await expect.poll(() => confirmCount).toBe(1);

    // Cancel deletion of classicTitle
    await chatInput.fill("Delete classic task");
    await chatInput.press("Enter");
    await page
      .getByRole("region", { name: "Destructive action confirmation" })
      .last()
      .getByRole("button", { name: /Cancel/i })
      .click();
    await expect.poll(() => cancelCount).toBe(1);
    expect(confirmCount).toBe(1);

    // Switch back to Classic & reload -> classicTitle still present, groceryTitle deleted
    await page.getByRole("button", { name: "Classic" }).first().click();
    await page.reload();
    await expect(page.getByText(classicTitle)).toBeVisible();
    await expect(page.getByText(groceryTitle)).toHaveCount(0);

    monitor.assertClean();
  });
});
