import { expect, test } from "@playwright/test";

const VIEWPORTS = [
  { name: "Small mobile", w: 320, h: 720 },
  { name: "Mobile", w: 360, h: 800 },
  { name: "Standard mobile", w: 390, h: 844 },
  { name: "Large mobile", w: 430, h: 932 },
  { name: "Small tablet", w: 768, h: 1024 },
  { name: "Tablet", w: 820, h: 1180 },
  { name: "Laptop 1024", w: 1024, h: 768 },
  { name: "Laptop 1366", w: 1366, h: 768 },
  { name: "Desktop", w: 1440, h: 900 },
  { name: "Large desktop", w: 1920, h: 1080 },
];

test.describe("Responsive E2E Matrix (10 Viewports × Classic/Agentic × Light/Dark)", () => {
  for (const vp of VIEWPORTS) {
    test(`${vp.name} (${vp.w}x${vp.h}) renders with zero horizontal overflow and proper navigation`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.w, height: vp.h });
      await page.goto("/");

      for (const mode of ["classic", "agentic"] as const) {
        if (vp.w < 1024) {
          const mobileNav = page.locator("nav[aria-label='Mobile navigation']");
          await expect(mobileNav).toBeVisible();
          await mobileNav
            .getByRole("button", {
              name: mode === "classic" ? "Today" : "Assistant",
            })
            .click();
        } else {
          await expect(
            page.locator("aside[aria-label='Primary navigation']"),
          ).toBeVisible();
          await page
            .getByRole("button", {
              name: mode === "classic" ? "Classic" : "Agentic",
            })
            .first()
            .click();
        }

        for (const theme of ["light", "dark"] as const) {
          await page.evaluate(
            (t) => document.documentElement.setAttribute("data-theme", t),
            theme,
          );
          const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth > window.innerWidth,
          );
          expect(overflow, `Overflow at ${vp.w}x${vp.h} ${mode} ${theme}`).toBe(
            false,
          );
        }
      }
    });
  }
});
