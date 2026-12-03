import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import fs from "node:fs";
import path from "node:path";

const SCREENSHOT_DIR =
  "/Users/aayu/.gemini/antigravity/brain/84f2024b-8888-4606-96ac-0646dd3cead0/screenshots";

const ROUTES = [
  { name: "home", path: "/" },
  { name: "submit", path: "/submit" },
  { name: "showcase", path: "/showcase" },
  { name: "guidelines", path: "/guidelines" },
  { name: "privacy", path: "/privacy" },
  { name: "terms", path: "/terms" },
  { name: "admin", path: "/admin" },
  { name: "judge", path: "/judge" },
];

const VIEWPORTS = [
  { name: "390", width: 390, height: 844 },
  { name: "768", width: 768, height: 1024 },
  { name: "1440", width: 1440, height: 900 },
];

test.beforeAll(() => {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
});

for (const vp of VIEWPORTS) {
  test.describe(`Viewport ${vp.name}px`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    for (const route of ROUTES) {
      test(`${route.name} (${route.path}) — layout, console, axe, screenshot`, async ({
        page,
      }) => {
        const errors: string[] = [];
        page.on("pageerror", (err) => errors.push(err.message));
        page.on("console", (msg) => {
          if (msg.type() === "error") errors.push(msg.text());
        });

        await page.goto(route.path, { waitUntil: "networkidle" });
        await page.waitForTimeout(300);

        // No horizontal overflow
        const overflow = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }));
        expect(
          overflow.scrollWidth,
          `Horizontal overflow on ${route.path} at ${vp.name}px`
        ).toBeLessThanOrEqual(overflow.innerWidth);

        // Zero console/page errors
        expect(errors, `Console/page errors on ${route.path}`).toEqual([]);

        // Axe accessibility scan (zero critical or serious violations)
        const axe = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
          .analyze();
        const seriousOrCritical = axe.violations.filter(
          (v) => v.impact === "serious" || v.impact === "critical"
        );
        expect(
          seriousOrCritical,
          `Axe serious/critical violations on ${route.path} at ${vp.name}px: ${JSON.stringify(
            seriousOrCritical.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length }))
          )}`
        ).toEqual([]);

        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, `${route.name}-${vp.name}.png`),
          fullPage: true,
        });
      });
    }
  });
}

test("Interactive flows: FAQ accordion, Submit stepper, Showcase filter", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });

  // Home FAQ toggle
  await page.goto("/", { waitUntil: "networkidle" });
  const faqBtn = page.getByRole("button", { name: /Can we submit as a team/i });
  await faqBtn.click();
  await expect(faqBtn).toHaveAttribute("aria-expanded", "true");

  // Submit stepper step 1 -> step 2 + word counter
  await page.goto("/submit", { waitUntil: "networkidle" });
  await page.fill("#participantName", "Aarav Sharma");
  await page.fill("#email", "aarav@example.com");
  await page.fill("#institution", "CT Group of Institutions");
  await page.fill("#department", "Computer Science");
  await page.fill("#course", "B.Tech");
  await page.fill("#academicYear", "3rd Year");
  await page.getByRole("button", { name: /Continue/i }).click();
  await expect(page.getByText("02 — Innovation Brief")).toBeVisible();
  await page.fill("#description", "One two three four five");
  await expect(page.getByText("5 / 100 words")).toBeVisible();

  // Showcase category chip filter + empty archive -> no matches -> clear filters state
  await page.goto("/showcase", { waitUntil: "networkidle" });
  await expect(page.getByText(/No projects published yet/i)).toBeVisible();
  await expect(page.getByLabel("Showcase layout mode")).toHaveCount(0);
  await page.getByRole("tab", { name: /Water Pollution/i }).click();
  await expect(
    page.getByText(/No specimens match your search\./i)
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /Clear filters/i })).toBeVisible();
  await page.getByRole("button", { name: /Clear filters/i }).click();
  await expect(page.getByText(/The archive is/i)).toBeVisible();
});

test("Reduced motion renders Biosphere Specimen caption immediately and cleanly", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page.getByText("FIG. 01 — BIOSPHERE SPECIMEN")).toBeVisible();
  await expect(
    page.getByText(
      /Open · IST|Closes tonight · 11:59 PM IST|Under 1h Left · IST|Submissions Closed/i
    )
  ).toBeVisible();
});
