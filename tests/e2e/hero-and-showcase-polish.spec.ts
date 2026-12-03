import fs from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";

const SCREENSHOT_DIR =
  "/Users/aayu/.gemini/antigravity/brain/84f2024b-8888-4606-96ac-0646dd3cead0/screenshots";

function ensureScreenshotDir() {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

const FIXTURE_ITEMS = [
  {
    id: "mock-1",
    slug: "microgrid-load-balancer",
    submissionCode: "GS-2026-0001",
    ideaTitle: "Solar Microgrid Load Balancer",
    category: "Renewable Energy",
    description: "Adaptive DC load shedding for rural village solar microgrids.",
    problemStatement: "Peak evening loads destabilize small rural inverters.",
    proposedSolution: "Priority-weighted ESP32 relay controller with local telemetry.",
    environmentalImpact: "Extends lead-acid battery bank lifespan and cuts diesel backup use.",
    prototypeStatus: "Working Prototype",
    projectUrl: null,
    participantName: "Test Participant",
    institution: "CT Group of Institutions",
    featured: true,
    status: "approved",
    createdAt: "2026-12-01T10:00:00.000Z",
    thumbnailUrl: null,
    files: [],
  },
  {
    id: "mock-2",
    slug: "greywater-sand-biofilter",
    submissionCode: "GS-2026-0002",
    ideaTitle: "Layered Biochar Greywater Unit",
    category: "Water Pollution",
    description: "Gravity-fed hostel washwater filter using agricultural biochar.",
    problemStatement: "Hostel laundry greywater contaminates local storm drains.",
    proposedSolution: "Modular grease trap paired with rice-husk biochar cartridges.",
    environmentalImpact: "Enables safe non-potable landscaping irrigation on campus.",
    prototypeStatus: "Concept & Cad",
    projectUrl: null,
    participantName: "Test Creator",
    institution: "CT Group of Institutions",
    featured: false,
    status: "approved",
    createdAt: "2026-12-01T11:00:00.000Z",
    thumbnailUrl: null,
    files: [],
  },
];

function collectRuntimeErrors(page: Page, allowHttp500Console = false) {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];

  page.on("pageerror", (err) => pageErrors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      const text = msg.text();
      if (allowHttp500Console && /status of 500/i.test(text)) {
        return;
      }
      consoleErrors.push(text);
    }
  });

  return { pageErrors, consoleErrors };
}

test.describe("Green Spark 2026 — Hero, Countdown & Showcase Polish", () => {
  test.beforeAll(() => {
    ensureScreenshotDir();
  });

  test("Hero responsive layout, specimen, zero overflow, and /submit step 1 across viewports", async ({
    browser,
  }) => {
    const viewports = [
      { width: 320, height: 720 },
      { width: 390, height: 844 },
      { width: 768, height: 1024 },
      { width: 1024, height: 768 },
      { width: 1440, height: 900 },
    ];

    for (const vp of viewports) {
      const context = await browser.newContext({ viewport: vp });
      const page = await context.newPage();
      const { pageErrors, consoleErrors } = collectRuntimeErrors(page);

      await page.goto("/", { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(2400);

      await expect(page.getByRole("heading", { level: 1 })).toContainText(
        "Small Ideas."
      );
      await expect(
        page.getByRole("link", { name: /Submit Your Innovation/i }).first()
      ).toBeVisible();
      await expect(page.getByText(/BIOSPHERE SPECIMEN/i)).toBeVisible();

      // Verify all 3 official header logos render cleanly without distortion
      const logoStats = await page.locator("header img").evaluateAll((imgs) =>
        imgs.map((el) => {
          const img = el as HTMLImageElement;
          const rect = img.getBoundingClientRect();
          const natRatio = img.naturalHeight ? img.naturalWidth / img.naturalHeight : 0;
          const renRatio = rect.height ? rect.width / rect.height : 0;
          return {
            alt: img.alt,
            naturalWidth: img.naturalWidth,
            ratioDiff: Math.abs(natRatio - renRatio),
          };
        })
      );
      expect(logoStats.length).toBe(3);
      for (const s of logoStats) {
        expect(s.naturalWidth, `Logo loaded: ${s.alt}`).toBeGreaterThan(0);
        expect(s.ratioDiff, `Undistorted aspect ratio: ${s.alt}`).toBeLessThan(0.08);
      }

      const overflowPx = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth
      );
      expect(overflowPx, `Horizontal overflow on ${vp.width}px`).toBeLessThanOrEqual(0);

      if (vp.width === 320) {
        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, "final-hero-320.png"),
          fullPage: false,
        });
      }

      if (vp.width === 390) {
        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, "final-hero-390.png"),
          fullPage: false,
        });
        const specimen = page
          .locator("figure")
          .filter({ hasText: /BIOSPHERE SPECIMEN/i })
          .first();
        await specimen.scrollIntoViewIfNeeded();
        await page.waitForTimeout(300);
        await specimen.screenshot({
          path: path.join(SCREENSHOT_DIR, "final-specimen-390.png"),
        });

        const ctitSection = page.locator("#ctit-reveal");
        await ctitSection.scrollIntoViewIfNeeded();
        await expect(
          ctitSection.getByText(/CT INSTITUTE OF TECHNOLOGY · SHAHPUR/i)
        ).toBeVisible();
        const pieceCount390 = await ctitSection.locator(".ctit-piece").count();
        expect(pieceCount390).toBeGreaterThan(50);
        await page.waitForTimeout(4400);
        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, "final-ctit-390.png"),
          fullPage: false,
        });

        const posterSection = page.locator("#pollution-day");
        await posterSection.scrollIntoViewIfNeeded();
        await page.waitForTimeout(300);
        await posterSection.screenshot({
          path: path.join(SCREENSHOT_DIR, "final-poster-card-390.png"),
        });
      }

      if (vp.width === 1440) {
        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, "final-hero-1440.png"),
          fullPage: false,
        });

        const ctitSection = page.locator("#ctit-reveal");
        await ctitSection.scrollIntoViewIfNeeded();
        await expect(
          ctitSection.getByText(/CT INSTITUTE OF TECHNOLOGY · SHAHPUR/i)
        ).toBeVisible();
        await expect(
          ctitSection.getByText(/Ideas that ignite change\./i)
        ).toBeVisible();
        const ctitText = await ctitSection.innerText();
        expect(ctitText).not.toMatch(/FIG\.|31°13/);
        const pieceCount1440 = await ctitSection.locator(".ctit-piece").count();
        expect(pieceCount1440).toBeGreaterThan(70);
        // Trigger time-based Replay: verify 3D Shatter/Float state mid-flight and completed Ignite state
        await ctitSection
          .getByRole("button", { name: /Replay CTIT emblem animation/i })
          .click();
        await page.waitForTimeout(1450);
        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, "final-ctit-shatter-1440.png"),
          fullPage: false,
        });
        const shatterOverflow = await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth
        );
        expect(shatterOverflow).toBeLessThanOrEqual(0);

        await page.waitForTimeout(3000);
        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, "final-ctit-assembled-1440.png"),
          fullPage: false,
        });

        // Skip button advances cleanly past pin into #challenge
        await ctitSection.getByRole("button", { name: /Skip/i }).click();
        await page.waitForTimeout(500);

        const posterSection = page.locator("#pollution-day");
        await posterSection.scrollIntoViewIfNeeded();
        await expect(
          posterSection.getByText(/National Pollution Control Day/i).first()
        ).toBeVisible();
        await expect(
          posterSection.getByText(/OFFICIAL CIRCULAR POSTER/i)
        ).toBeVisible();
        await page.waitForTimeout(300);
        await posterSection.screenshot({
          path: path.join(SCREENSHOT_DIR, "final-poster-card-1440.png"),
        });

        // Verify Enlarge Poster modal opens & Escape closes
        await posterSection.getByRole("button", { name: /Enlarge Poster/i }).click();
        const modal = page.getByRole("dialog", {
          name: /Official Green Spark Ideathon Poster/i,
        });
        await expect(modal).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(modal).toHaveCount(0);
      }

      expect(pageErrors).toEqual([]);
      expect(consoleErrors).toEqual([]);
      await context.close();
    }

    // /submit step 1 mobile regression check
    const submitContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
    });
    const submitPage = await submitContext.newPage();
    const { pageErrors: submitPageErrors, consoleErrors: submitConsoleErrors } =
      collectRuntimeErrors(submitPage);

    await submitPage.goto("/submit", { waitUntil: "networkidle" });
    await expect(
      submitPage.getByRole("heading", { level: 1 })
    ).toBeVisible();
    await expect(submitPage.locator("form").first()).toBeVisible();
    const submitOverflow = await submitPage.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth
    );
    expect(submitOverflow).toBeLessThanOrEqual(0);
    expect(submitPageErrors).toEqual([]);
    expect(submitConsoleErrors).toEqual([]);
    await submitContext.close();
  });

  test("Hero respects prefers-reduced-motion immediately with no console errors", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    const { pageErrors, consoleErrors } = collectRuntimeErrors(page);

    await page.goto("/", { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);

    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText(/BIOSPHERE SPECIMEN/i)).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "final-hero-reduced-1440.png"),
      fullPage: false,
    });

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
    await context.close();
  });

  test("Countdown handles all 4 temporal states, /api/time 500 fallback, and wrong device clock override", async ({
    browser,
  }) => {
    const cases = [
      {
        name: "more than 24h left",
        iso: "2026-12-02T12:00:00+05:30",
        expectedBadge: /Open · IST/i,
        expectClosed: false,
      },
      {
        name: "closes tonight (> 1h left on Dec 4 deadline date)",
        iso: "2026-12-04T18:30:00+05:30",
        expectedBadge: /Closes tonight · 11:59 PM IST/i,
        expectClosed: false,
      },
      {
        name: "under 1h left",
        iso: "2026-12-04T23:30:00+05:30",
        expectedBadge: /Under 1h Left · IST/i,
        expectClosed: false,
      },
      {
        name: "after Dec 4 11:59 PM deadline",
        iso: "2026-12-05T00:05:00+05:30",
        expectedBadge: /Submissions Closed/i,
        expectClosed: true,
      },
    ];

    for (const c of cases) {
      const context = await browser.newContext({
        viewport: { width: 1280, height: 800 },
      });
      const page = await context.newPage();
      const { pageErrors, consoleErrors } = collectRuntimeErrors(page);
      const nowMs = new Date(c.iso).getTime();

      await page.route("**/api/time*", async (route) => {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ nowMs, iso: c.iso }),
        });
      });

      await page.goto("/", { waitUntil: "networkidle" });
      await expect(page.getByText(c.expectedBadge).first(), c.name).toBeVisible();

      if (c.expectClosed) {
        const disabledBtn = page.getByRole("button", {
          name: /Submissions Closed/i,
        });
        await expect(disabledBtn).toHaveAttribute("aria-disabled", "true");
        await expect(
          page.getByText(/Submissions closed on/i)
        ).toBeVisible();
      } else {
        await expect(
          page.getByRole("link", { name: /Submit Your Innovation/i }).first()
        ).toHaveAttribute("href", "/submit");
      }

      expect(pageErrors).toEqual([]);
      expect(consoleErrors).toEqual([]);
      await context.close();
    }

    // /api/time returns 500 -> silent fallback to device clock without errors
    {
      const context = await browser.newContext({
        viewport: { width: 1280, height: 800 },
      });
      const page = await context.newPage();
      const { pageErrors, consoleErrors } = collectRuntimeErrors(page, true);

      await page.clock.install({
        time: new Date("2026-12-01T10:00:00+05:30"),
      });
      await page.route("**/api/time*", async (route) => {
        await route.fulfill({ status: 500, body: "Internal Server Error" });
      });

      await page.goto("/", { waitUntil: "networkidle" });
      await expect(page.getByText(/Open · IST/i)).toBeVisible();
      expect(pageErrors).toEqual([]);
      expect(consoleErrors).toEqual([]);
      await context.close();
    }

    // Wrong device clock (year 2020) is corrected by /api/time
    {
      const context = await browser.newContext({
        viewport: { width: 1280, height: 800 },
      });
      const page = await context.newPage();
      const { pageErrors, consoleErrors } = collectRuntimeErrors(page);
      const serverIso = "2026-12-04T23:45:00+05:30";

      await page.clock.install({ time: new Date("2020-01-01T00:00:00Z") });
      await page.route("**/api/time*", async (route) => {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            nowMs: new Date(serverIso).getTime(),
            iso: serverIso,
          }),
        });
      });

      await page.goto("/", { waitUntil: "networkidle" });
      await expect(page.getByText(/Under 1h Left · IST/i)).toBeVisible();
      expect(pageErrors).toEqual([]);
      expect(consoleErrors).toEqual([]);
      await context.close();
    }
  });

  test("Showcase renders clean Empty Archive, No Matches, and Error states at 390px and 1440px", async ({
    browser,
  }) => {
    const viewports = [
      { width: 390, height: 844, tag: "390" },
      { width: 1440, height: 900, tag: "1440" },
    ];

    for (const vp of viewports) {
      // 1. Empty archive state
      {
        const context = await browser.newContext({ viewport: vp });
        const page = await context.newPage();
        const { pageErrors, consoleErrors } = collectRuntimeErrors(page);

        await page.route("**/api/showcase*", async (route) => {
          await route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({
              items: [],
              total: 0,
              page: 1,
              pageSize: 12,
              showcaseEnabled: true,
              backendConfigured: true,
            }),
          });
        });

        await page.goto("/showcase", { waitUntil: "networkidle" });
        await page.evaluate(() => document.fonts.ready);

        await expect(page.getByText(/The archive is/i)).toBeVisible();
        await expect(page.getByText(/AWAITING SPECIMENS/i)).toBeVisible();
        await expect(
          page.getByRole("button", { name: /Reset Filters/i })
        ).toHaveCount(0);
        await expect(page.locator("#showcase-sort")).toHaveCount(0);
        await expect(page.getByLabel("Showcase layout mode")).toHaveCount(0);
        await expect(page.getByText(/No projects published yet/i)).toBeVisible();

        const tablistText = await page.getByRole("tablist").innerText();
        expect(tablistText).not.toMatch(/\(\s*0\s*\)/);

        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, `showcase-empty-${vp.tag}.png`),
          fullPage: true,
        });

        expect(pageErrors).toEqual([]);
        expect(consoleErrors).toEqual([]);
        await context.close();
      }

      // 2. No-matches state with populated catalog (removable filter chips + Clear filters + suggestions)
      {
        const context = await browser.newContext({ viewport: vp });
        const page = await context.newPage();
        const { pageErrors, consoleErrors } = collectRuntimeErrors(page);

        await page.route("**/api/showcase*", async (route) => {
          const url = new URL(route.request().url());
          const cat = url.searchParams.get("category") ?? "All";
          const search = (url.searchParams.get("search") ?? "")
            .trim()
            .toLowerCase();

          let matched = FIXTURE_ITEMS;
          if (cat && cat !== "All") {
            matched = matched.filter((i) => i.category === cat);
          }
          if (search) {
            matched = matched.filter((i) =>
              `${i.ideaTitle} ${i.description}`.toLowerCase().includes(search)
            );
          }

          await route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({
              items: matched,
              total: matched.length,
              page: 1,
              pageSize: 12,
              showcaseEnabled: true,
              backendConfigured: true,
            }),
          });
        });

        await page.goto("/showcase", { waitUntil: "networkidle" });
        await page.evaluate(() => document.fonts.ready);

        // Prime archive with fixture items via category click then All
        await page.getByRole("tab", { name: /Renewable Energy/i }).click();
        await expect(
          page.getByText("Solar Microgrid Load Balancer")
        ).toBeVisible();
        await page.getByRole("tab", { name: /^All/i }).click();
        await expect(
          page.getByText("Layered Biochar Greywater Unit")
        ).toBeVisible();

        // Trigger no-matches state via non-matching search
        const searchInput = page.locator("#showcase-search");
        await searchInput.fill("xyznomatch999");

        await expect(
          page.getByText(/No specimens match your search\./i)
        ).toBeVisible();
        await expect(
          page.getByRole("button", { name: /Query:.*xyznomatch999/i })
        ).toBeVisible();
        await expect(
          page.getByRole("button", { name: /Clear filters/i })
        ).toBeVisible();
        await expect(
          page.getByText(/Tracks with published entries/i)
        ).toBeVisible();

        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, `showcase-no-matches-${vp.tag}.png`),
          fullPage: true,
        });

        // Clear filters recovers items
        await page.getByRole("button", { name: /Clear filters/i }).click();
        await expect(
          page.getByText("Solar Microgrid Load Balancer")
        ).toBeVisible();

        expect(pageErrors).toEqual([]);
        expect(consoleErrors).toEqual([]);
        await context.close();
      }

      // 3. Load error state + Retry recovery
      {
        const context = await browser.newContext({ viewport: vp });
        const page = await context.newPage();
        const { pageErrors, consoleErrors } = collectRuntimeErrors(page, true);
        let shouldFail = true;

        await page.route("**/api/showcase*", async (route) => {
          if (shouldFail) {
            await route.fulfill({
              status: 500,
              contentType: "application/json",
              body: JSON.stringify({ error: "Upstream showcase query timed out." }),
            });
            return;
          }
          await route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({
              items: [],
              total: 0,
              page: 1,
              pageSize: 12,
              showcaseEnabled: true,
              backendConfigured: true,
            }),
          });
        });

        await page.goto("/showcase", { waitUntil: "networkidle" });
        await page.evaluate(() => document.fonts.ready);

        await page.getByRole("tab", { name: /Water Pollution/i }).click();
        const alertBox = page
          .getByRole("alert")
          .filter({ hasText: /Unable to load archive right now\./i });
        await expect(alertBox).toBeVisible();
        await expect(alertBox).toContainText(/Unable to load archive right now\./i);

        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, `showcase-error-${vp.tag}.png`),
          fullPage: true,
        });

        shouldFail = false;
        await page.getByRole("button", { name: /Retry/i }).click();
        await expect(alertBox).toHaveCount(0);

        expect(pageErrors).toEqual([]);
        expect(consoleErrors).toEqual([]);
        await context.close();
      }
    }
  });
});
