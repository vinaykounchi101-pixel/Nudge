import { expect, type Page } from "@playwright/test";

export function buildSseStream(chunks: Record<string, unknown>[]): string {
  return (
    chunks.map((c) => `data: ${JSON.stringify(c)}\n\n`).join("") +
    "data: [DONE]\n\n"
  );
}

export function attachConsoleMonitor(page: Page) {
  const pageErrors: string[] = [];
  const failedRequests: string[] = [];

  page.on("pageerror", (err) => {
    pageErrors.push(err.message);
  });
  page.on("requestfailed", (req) => {
    failedRequests.push(
      `${req.method()} ${req.url()}: ${req.failure()?.errorText ?? "failed"}`,
    );
  });

  return {
    assertClean() {
      expect(
        pageErrors,
        `Uncaught page errors: ${pageErrors.join("; ")}`,
      ).toEqual([]);
      expect(
        failedRequests,
        `Failed requests: ${failedRequests.join("; ")}`,
      ).toEqual([]);
    },
  };
}

export async function cleanupTasksByPrefix(page: Page, prefix: string) {
  const res = await page.request.get(
    "/api/tasks?status=all&sortBy=createdAt&sortOrder=desc",
  );
  if (!res.ok()) return;
  const body = (await res.json()) as {
    tasks?: { id: string; title: string }[];
  };
  for (const t of body.tasks ?? []) {
    if (t.title.startsWith(prefix)) {
      await page.request.delete(`/api/tasks/${t.id}`);
    }
  }
}

export async function cleanupConversationsByPrefix(page: Page, prefix: string) {
  const res = await page.request.get("/api/conversations");
  if (!res.ok()) return;
  const body = (await res.json()) as {
    conversations?: { id: string; title: string }[];
  };
  for (const c of body.conversations ?? []) {
    if (c.title?.startsWith(prefix)) {
      await page.request.delete(`/api/conversations/${c.id}`);
    }
  }
}
