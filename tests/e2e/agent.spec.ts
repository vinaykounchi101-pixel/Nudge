import { expect, test } from "@playwright/test";

test.describe("Nudge Phase 2 Hybrid Classic + Agentic Workspace", () => {
  test("persists agent enable/disable toggle across reloads while keeping Classic tasks functional", async ({
    page,
  }) => {
    const uniqueTitle = `E2E Agent Toggle Task ${Date.now()}`;

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    // Open SettingsModal where Toggle AI Agent lives in the current UI
    await page.getByRole("button", { name: "Open settings" }).first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    const toggle = dialog.getByRole("switch", { name: "Toggle AI Agent" });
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
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();

    await expect(page.getByText(/AI Agent is disabled/i)).toBeVisible();
    await expect(
      page.getByRole("textbox", { name: "Agent message input" }),
    ).toBeDisabled();

    // Reload page and verify disabled state persisted server-side
    await page.reload();
    await expect(
      page.getByRole("textbox", { name: "Agent message input" }),
    ).toBeDisabled();

    await page.getByRole("button", { name: "Open settings" }).first().click();
    const toggleAfterReload = page
      .getByRole("dialog")
      .getByRole("switch", { name: "Toggle AI Agent" });
    await expect(toggleAfterReload).toBeEnabled();
    await expect(toggleAfterReload).toHaveAttribute("aria-checked", "false");
    await page.keyboard.press("Escape");

    // Classic task creation still works while agent is disabled
    await page.getByRole("button", { name: "New task" }).click();
    await page.getByRole("dialog").getByLabel(/Title/i).fill(uniqueTitle);
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Create task" })
      .click();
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
    await page.getByRole("button", { name: "Open settings" }).first().click();
    const restoreToggle = page
      .getByRole("dialog")
      .getByRole("switch", { name: "Toggle AI Agent" });
    await restoreToggle.click();
    await expect(restoreToggle).toHaveAttribute("aria-checked", "true");
    await page.keyboard.press("Escape");
    await expect(
      page.getByRole("textbox", { name: "Agent message input" }),
    ).toBeEnabled();
  });
});
