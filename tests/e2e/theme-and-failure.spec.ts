import { expect, test } from "@playwright/test";

test.describe("Theme, Settings & Failure Recovery E2E (nudge_test)", () => {
  test("switches between Light and Graphite Dark themes without navy-blue backgrounds and persists across reload", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    await page
      .locator("aside")
      .getByRole("button", { name: "Settings" })
      .click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /Dark/i })
      .click();
    await page.keyboard.press("Escape");

    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect
      .poll(() =>
        page.evaluate(
          () => window.getComputedStyle(document.body).backgroundColor,
        ),
      )
      .toBe("rgb(16, 17, 20)");

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    // Restore light theme
    await page
      .locator("aside")
      .getByRole("button", { name: "Settings" })
      .click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /Light/i })
      .click();
    await page.keyboard.press("Escape");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  });

  for (const status of [400, 401, 403, 404, 429, 500]) {
    test(`handles HTTP ${status} on /api/tasks gracefully without crashing`, async ({
      page,
    }) => {
      const pageErrors: string[] = [];
      page.on("pageerror", (e) => pageErrors.push(e.message));

      await page.route("**/api/tasks*", async (route) => {
        await route.fulfill({
          status,
          contentType: "application/json",
          body: JSON.stringify({
            error: { code: `ERR_${status}`, message: `Simulated ${status}` },
          }),
        });
      });

      await page.goto("/");
      await expect(
        page.getByText(/Simulated|Could not|error|Retry/i).first(),
      ).toBeVisible();
      expect(pageErrors).toEqual([]);
    });
  }

  test("handles network disconnection and preserves input on failed task creation", async ({
    page,
  }) => {
    await page.goto("/");
    await page.route("**/api/tasks", async (route) => {
      if (route.request().method() === "POST") {
        await route.abort("failed");
        return;
      }
      await route.continue();
    });

    const quick = page.getByLabel("Quick add task");
    await quick.fill("Offline Resilient Task");
    await quick.press("Enter");

    await expect(quick).toHaveValue("Offline Resilient Task");
    await expect(
      page.getByText(/failed|could not|error/i).first(),
    ).toBeVisible();
  });
});
