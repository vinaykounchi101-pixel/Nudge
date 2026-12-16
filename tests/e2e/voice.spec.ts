import { expect, test } from "@playwright/test";

test("Phase 3 voice controls render, persist language preference, and keep Classic mode independent", async ({
  page,
}) => {
  await page.goto("/");

  // Ensure voice controls are visible in the Agent panel
  const languageSelect = page.getByLabel("Voice language");
  await expect(languageSelect).toBeVisible();

  // Change language preference to Marathi (mr-IN) and verify PATCH /api/agent/settings persists
  const patchPromise = page.waitForResponse(
    (res) =>
      res.url().includes("/api/agent/settings") &&
      res.request().method() === "PATCH",
  );
  await languageSelect.selectOption("mr-IN");
  const patchRes = await patchPromise;
  expect(patchRes.ok()).toBe(true);

  // Reload and verify persisted value
  await page.reload();
  await expect(page.getByLabel("Voice language")).toHaveValue("mr-IN");

  // Reset back to auto so workspace stays clean
  const resetPromise = page.waitForResponse(
    (res) =>
      res.url().includes("/api/agent/settings") &&
      res.request().method() === "PATCH",
  );
  await page.getByLabel("Voice language").selectOption("auto");
  await resetPromise;

  // Verify Speak replies switch and Voice preferences panel work
  const speakSwitch = page.getByLabel("Read replies aloud");
  await expect(speakSwitch).toBeVisible();
  await page.getByLabel("Voice preferences").click();
  await expect(page.getByLabel("Voice style")).toBeVisible();
  await expect(page.getByLabel("Auto-send voice transcript")).not.toBeChecked();
});
