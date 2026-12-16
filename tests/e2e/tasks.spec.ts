import { expect, test } from "@playwright/test";

test.describe("Nudge Classic TODO UI (Phase 1B)", () => {
  test("creates, edits, filters, completes, reopens, and deletes a task with responsive 360px support", async ({
    page,
  }) => {
    const uniqueTitle = `E2E Task ${Date.now()}`;
    const updatedTitle = `${uniqueTitle} Updated`;

    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto("/");

    await expect(
      page.getByRole("heading", { name: "Nudge Tasks" }),
    ).toBeVisible();

    // Create task
    await page.getByRole("button", { name: "New task" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel(/Title/i).fill(uniqueTitle);
    await dialog.getByLabel("Priority", { exact: true }).selectOption("HIGH");
    await dialog.getByRole("button", { name: "Create task" }).click();

    await expect(page.getByText(uniqueTitle)).toBeVisible();

    // Edit task
    await page.getByRole("button", { name: `Edit "${uniqueTitle}"` }).click();
    await page.getByLabel(/Title/i).fill(updatedTitle);
    await page.getByRole("button", { name: "Save changes" }).click();

    await expect(page.getByText(updatedTitle)).toBeVisible();

    // Complete task
    await page
      .getByRole("checkbox", { name: `Complete "${updatedTitle}"` })
      .click();
    await expect(
      page.getByRole("checkbox", { name: `Reopen "${updatedTitle}"` }),
    ).toHaveAttribute("aria-checked", "true");

    // Filter by completed + search
    await page.getByRole("button", { name: "Completed" }).click();
    await page.getByLabel("Search tasks").fill(updatedTitle);
    await expect(page.getByText(updatedTitle)).toBeVisible();

    // Reopen task
    await page
      .getByRole("checkbox", { name: `Reopen "${updatedTitle}"` })
      .click();
    await page.getByRole("button", { name: "All" }).click();
    await expect(
      page.getByRole("checkbox", { name: `Complete "${updatedTitle}"` }),
    ).toHaveAttribute("aria-checked", "false");

    // Delete with confirmation dialog (FR-UI-005)
    await page
      .getByRole("button", { name: `Delete "${updatedTitle}"` })
      .click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("button", { name: "Delete", exact: true }).click();

    await expect(page.getByText(updatedTitle)).toHaveCount(0);
  });
});
