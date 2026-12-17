import { expect, test } from "@playwright/test";
import { attachConsoleMonitor, cleanupTasksByPrefix } from "./helpers";

test.describe("Classic Mode Full Lifecycle (nudge_test)", () => {
  const prefix = `E2E_Classic_${Date.now()}`;

  test.afterEach(async ({ page }) => {
    await cleanupTasksByPrefix(page, prefix);
  });

  test("creates, persists across reload, edits, completes, filters, searches, and deletes tasks", async ({
    page,
  }) => {
    const monitor = attachConsoleMonitor(page);
    const taskTitle = `${prefix}_Primary`;
    const editedTitle = `${prefix}_Edited`;

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    await page.getByRole("button", { name: "Classic" }).first().click();

    // 1. Create via Modal + verify persistence after reload
    await page
      .getByRole("button", { name: /New task|Add task/i })
      .first()
      .click();
    await page.getByRole("dialog").getByLabel(/Title/i).fill(taskTitle);
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /Create task/i })
      .click();
    await expect(page.getByText(taskTitle)).toBeVisible();

    await page.reload();
    await page.getByRole("button", { name: "Classic" }).first().click();
    await expect(page.getByText(taskTitle)).toBeVisible();

    // 2. Edit task + verify persistence after reload
    await page.getByRole("button", { name: `Edit "${taskTitle}"` }).click();
    await page.getByRole("dialog").getByLabel(/Title/i).fill(editedTitle);
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /Save changes/i })
      .click();
    await expect(page.getByText(editedTitle)).toBeVisible();

    await page.reload();
    await page.getByRole("button", { name: "Classic" }).first().click();
    await expect(page.getByText(editedTitle)).toBeVisible();

    // 3. Complete task & verify in Completed view
    await page
      .getByRole("checkbox", { name: `Complete "${editedTitle}"` })
      .click();
    await page
      .locator("aside")
      .getByRole("button", { name: "Completed" })
      .click();
    await expect(page.getByText(editedTitle)).toBeVisible();

    // 4. Search & Filters + DateStrip navigation
    await page
      .locator("aside")
      .getByRole("button", { name: "All Tasks" })
      .click();
    const search = page.getByLabel("Search tasks");
    await search.fill(editedTitle);
    await expect(page.getByText(editedTitle)).toBeVisible();
    await search.fill("");

    await page.locator("aside").getByRole("button", { name: "Today" }).click();
    await page.getByRole("button", { name: "Next week" }).click();
    await page.getByRole("button", { name: "Previous week" }).click();

    // 5. Delete task through UI
    await page
      .locator("aside")
      .getByRole("button", { name: "All Tasks" })
      .click();
    await page.getByRole("button", { name: `Delete "${editedTitle}"` }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Delete", exact: true })
      .click();
    await expect(page.getByText(editedTitle)).toHaveCount(0);

    monitor.assertClean();
  });
});
