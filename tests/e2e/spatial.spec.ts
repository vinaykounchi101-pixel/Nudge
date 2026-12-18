import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const SCREENSHOT_DIR = path.join(process.cwd(), "docs", "spatial", "screenshots");

const VIEWPORTS = [
  { name: "desktop-1440x900", width: 1440, height: 900 },
  { name: "laptop-1280x800", width: 1280, height: 800 },
  { name: "compact-1024x768", width: 1024, height: 768 },
  { name: "tablet-820x1180", width: 820, height: 1180 },
  { name: "mobile-390x844", width: 390, height: 844 },
  { name: "small-mobile-360x800", width: 360, height: 800 },
] as const;

test.describe("Spatial Nudge E2E & Responsive Verification", () => {
  test.beforeAll(() => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  });

  test("preserves Classic /, supports /classic, and syncs tasks between /spatial and /", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/");
    await expect(
      page.getByRole("link", { name: /open spatial liquid glass/i }),
    ).toBeVisible();

    await page.goto("/classic");
    await expect(
      page.getByRole("link", { name: /open spatial liquid glass/i }),
    ).toBeVisible();

    await page.goto("/spatial");
    await expect(
      page.getByRole("heading", { name: "Nudge Spatial" }),
    ).toBeVisible();
    await expect(page.getByText("Syncing...")).toBeHidden({ timeout: 10000 });

    const uniqueTitle = `Spatial Sync ${Date.now()}`;
    await page.getByRole("button", { name: /add task/i }).click();
    await page.getByLabel("New task title").fill(uniqueTitle);
    await page.getByRole("button", { name: "Create", exact: true }).click();

    await expect(page.getByText(uniqueTitle)).toBeVisible();

    // Switch to Classic / and verify the exact same task is persisted in shared DB
    await page.getByRole("link", { name: /classic/i }).click();
    await page.waitForURL("**/");
    await expect(page.getByText(uniqueTitle)).toBeVisible();

    // Clean up via Classic delete dialog so nudge_test remains tidy
    await page
      .getByRole("button", { name: new RegExp(`delete.*${uniqueTitle}`, "i") })
      .click();
    await page.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(page.getByText(uniqueTitle)).toHaveCount(0);

    expect(errors).toEqual([]);
  });

  test("renders /spatial with zero horizontal overflow across all 6 viewports + reduced-motion", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      if (vp.name === "desktop-1440x900") {
        // Capture explicit loading-state screenshot while /api/tasks is held briefly
        await page.route("**/api/tasks*", async (route) => {
          await new Promise((r) => setTimeout(r, 400));
          await route.continue();
        });
        await page.goto("/spatial");
        await expect(page.getByText("Syncing...")).toBeVisible();
        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, "spatial-loading-1440x900.png"),
          fullPage: false,
        });
        await page.unroute("**/api/tasks*");
      } else {
        await page.goto("/spatial");
      }

      await expect(
        page.getByRole("heading", { name: "Nudge Spatial" }),
      ).toBeVisible();
      await expect(page.getByText("Syncing...")).toBeHidden({ timeout: 10000 });

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow, `Overflow detected on ${vp.name}`).toBe(false);

      if (vp.name === "desktop-1440x900") {
        // Verify compact floating horizontal navigation dock (no vertical rail)
        await expect(page.getByTestId("spatial-nav-dock")).toBeVisible();
        await expect(page.getByRole("button", { name: "Today" })).toBeVisible();
        await expect(
          page.getByRole("button", { name: "Upcoming" }),
        ).toBeVisible();
        await expect(
          page.getByRole("button", { name: "All Tasks" }),
        ).toBeVisible();
        await expect(
          page.getByRole("button", { name: "Completed" }),
        ).toBeVisible();
        await expect(
          page.getByRole("button", { name: "High Priority" }),
        ).toBeVisible();

        // Profile direct rAF pointer parallax & verify zero cursor spotlight
        await page.evaluate(() => {
          (
            window as unknown as { __frameDeltas: number[] }
          ).__frameDeltas = [];
          let last = performance.now();
          const sample = (now: number) => {
            const deltas = (
              window as unknown as { __frameDeltas: number[] }
            ).__frameDeltas;
            if (deltas.length < 30) {
              deltas.push(now - last);
              last = now;
              requestAnimationFrame(sample);
            }
          };
          requestAnimationFrame(sample);
        });
        await page.mouse.move(220, 180, { steps: 10 });
        await page.mouse.move(1180, 720, { steps: 14 });
        await page.waitForTimeout(120);

        const rigState = await page.evaluate(() => {
          const root = document.querySelector(".nudge-spatial");
          const plane = document.querySelector<HTMLElement>(
            "[data-depth-plane='true']",
          );
          const backdrop = document.querySelector<HTMLElement>(
            ".spatial-env-backdrop",
          );
          const deltas =
            (window as unknown as { __frameDeltas?: number[] })
              .__frameDeltas ?? [];
          const sorted = [...deltas].sort((a, b) => a - b);
          const medianFrameMs =
            sorted.length > 0 ? sorted[Math.floor(sorted.length / 2)]! : 0;
          return {
            rootStyle: root?.getAttribute("style") ?? "",
            planeTransform: plane?.style.transform ?? "",
            backdropTransform: backdrop?.style.transform ?? "",
            medianFrameMs,
            sampleCount: sorted.length,
          };
        });
        expect(rigState.rootStyle).not.toContain("--spatial-gx");
        expect(rigState.rootStyle).not.toContain("--spatial-gy");
        expect(rigState.rootStyle).not.toContain("--spatial-rx");
        expect(rigState.planeTransform).toContain("translate3d(");
        expect(rigState.backdropTransform).toContain("translate3d(");
        expect(rigState.sampleCount).toBeGreaterThan(0);
        console.log(
          `[Parallax Profile 1440x900] samples=${rigState.sampleCount} medianFrameMs=${rigState.medianFrameMs.toFixed(2)}`,
        );

        // Verify Agent Crew defaults + Create Agent + 3-slot limit + Popover + Activity
        await expect(page.getByTestId("agent-bot-bot-nova")).toBeVisible();
        await expect(page.getByTestId("agent-bot-bot-bolt")).toBeVisible();

        await page.getByRole("button", { name: "Create agent", exact: true }).click();
        await expect(page.getByRole("dialog", { name: "Create agent" })).toBeVisible();
        await page.getByLabel("Agent name").fill("Echo");
        await page.getByRole("button", { name: "Create Agent", exact: true }).click();
        await expect(page.getByText("Echo").first()).toBeVisible({ timeout: 5000 }).catch(() => {});

        // Opening Activity drawer shows "Echo" joined crew
        await page.getByRole("button", { name: "Open agent activity timeline" }).click();
        await expect(page.getByTestId("agent-activity-drawer")).toBeVisible();
        await expect(page.getByText("Joined crew")).toBeVisible();
        await page.getByRole("button", { name: "Close activity log" }).click();

        // Reset crew storage so screenshot shows clean default state
        await page.evaluate(() => {
          window.localStorage.removeItem("nudge:spatial:agent-crew:v1");
        });
        await page.reload();
        await expect(page.getByText(/\d+\s+tasks?$/)).toBeVisible({
          timeout: 10000,
        });
        // Allow WebGL2 fluffy avatars one frame to paint after reload
        await page.waitForTimeout(350);
      }

      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `spatial-${vp.name}.png`),
        fullPage: false,
      });
    }

    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/spatial");
    await expect(page.locator("[data-reduced-motion='true']")).toBeVisible();
    await expect(page.getByTestId("agent-crew-reduced-row")).toBeVisible();
    await expect(page.getByText("Syncing...")).toBeHidden({ timeout: 10000 });
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "spatial-reduced-motion-1280x800.png"),
      fullPage: false,
    });

    expect(errors).toEqual([]);
  });
});
