import { expect, test } from "@playwright/test";

test.describe("Nudge Phase 2 Hybrid Classic + Agentic Workspace", () => {
  test("persists agent enable/disable toggle across reloads while keeping Classic tasks functional", async ({
    page,
  }) => {
    const uniqueTitle = `E2E Agent Toggle Task ${Date.now()}`;

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    // Ensure toggle is visible, loaded, and starts enabled
    const toggle = page.getByRole("switch", { name: "Toggle AI Agent" });
    await expect(toggle).toBeVisible();
    await expect(toggle).toBeEnabled();

    if ((await toggle.getAttribute("aria-checked")) === "false") {
      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-checked", "true");
      await expect(toggle).toBeEnabled();
    }

    // Disable agent
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-checked", "false");
    await expect(toggle).toBeEnabled();
    await expect(page.getByText("Agent Disabled")).toBeVisible();
    await expect(
      page.getByRole("textbox", { name: "Agent message input" }),
    ).toBeDisabled();

    // Reload page and verify disabled state persisted server-side
    await page.reload();
    const toggleAfterReload = page.getByRole("switch", {
      name: "Toggle AI Agent",
    });
    await expect(toggleAfterReload).toBeEnabled();
    await expect(toggleAfterReload).toHaveAttribute("aria-checked", "false");
    await expect(
      page.getByRole("textbox", { name: "Agent message input" }),
    ).toBeDisabled();

    // Classic task creation still works while agent is disabled
    await page.getByRole("button", { name: "New task" }).click();
    await page.getByLabel("Title").fill(uniqueTitle);
    await page.getByRole("button", { name: "Create task" }).click();
    await expect(page.getByText(uniqueTitle)).toBeVisible();

    // Clean up created task via Classic delete
    await page.getByRole("button", { name: `Delete "${uniqueTitle}"` }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Delete", exact: true })
      .click();
    await expect(page.getByText(uniqueTitle)).toHaveCount(0);

    // Re-enable agent so environment is left clean
    await toggleAfterReload.click();
    await expect(toggleAfterReload).toHaveAttribute("aria-checked", "true");
    await expect(
      page.getByRole("textbox", { name: "Agent message input" }),
    ).toBeEnabled();
  });
});
