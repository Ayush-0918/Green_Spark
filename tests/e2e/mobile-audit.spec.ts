import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import fs from "node:fs";
import path from "node:path";

const SCREENSHOT_DIR =
  "/Users/aayu/.gemini/antigravity/brain/84f2024b-8888-4606-96ac-0646dd3cead0/screenshots";

// Minimal valid 1x1 PNG binary
const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64"
);

const MOBILE_AND_TABLET_VIEWPORTS = [
  { name: "320-iphone-se", width: 320, height: 568 },
  { name: "360-galaxy-s", width: 360, height: 800 },
  { name: "390-iphone-15", width: 390, height: 844 },
  { name: "412-pixel-7", width: 412, height: 915 },
  { name: "480-mobile-max", width: 480, height: 854 },
  { name: "568x320-landscape", width: 568, height: 320 },
  { name: "768-ipad", width: 768, height: 1024 },
  { name: "1024-ipad-landscape", width: 1024, height: 768 },
  { name: "1440-desktop", width: 1440, height: 900 },
] as const;

const ROUTES = [
  { name: "home", path: "/" },
  { name: "submit", path: "/submit" },
  { name: "showcase", path: "/showcase" },
  { name: "guidelines", path: "/guidelines" },
  { name: "admin", path: "/admin" },
  { name: "judge", path: "/judge" },
  { name: "login", path: "/login" },
] as const;

test.beforeAll(() => {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
});

async function assertNoHorizontalOverflow(
  page: import("@playwright/test").Page,
  label: string
) {
  const result = await page.evaluate(() => {
    const innerWidth = window.innerWidth;
    const scrollWidth = document.documentElement.scrollWidth;
    const offenders: { tag: string; text: string; right: number; left: number }[] = [];

    function isClippedByAncestor(el: Element): boolean {
      let cur: Element | null = el.parentElement;
      while (cur && cur !== document.documentElement) {
        const cs = window.getComputedStyle(cur);
        if (
          cs.overflowX === "hidden" ||
          cs.overflowX === "clip" ||
          cs.overflowX === "auto" ||
          cs.overflowX === "scroll" ||
          cs.overflow === "hidden" ||
          cs.overflow === "clip"
        ) {
          return true;
        }
        cur = cur.parentElement;
      }
      return false;
    }

    for (const el of document.querySelectorAll("body *")) {
      const style = window.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") continue;
      if (el.getAttribute("aria-hidden") === "true") continue;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;
      if (isClippedByAncestor(el)) continue;

      if (rect.right > innerWidth + 1.5 || rect.left < -1.5) {
        offenders.push({
          tag: `${el.tagName.toLowerCase()}.${String(el.className || "").slice(0, 40)}`,
          text: (el.textContent || "").trim().slice(0, 35),
          right: Math.round(rect.right),
          left: Math.round(rect.left),
        });
      }
    }

    return {
      innerWidth,
      scrollWidth,
      offenders: offenders.slice(0, 8),
    };
  });

  expect(
    result.scrollWidth,
    `documentElement.scrollWidth exceeded viewport on ${label}`
  ).toBeLessThanOrEqual(result.innerWidth);
  expect(
    result.offenders,
    `Unclipped overflowing elements on ${label}: ${JSON.stringify(result.offenders)}`
  ).toEqual([]);
}

async function assertInputsAtLeast16px(
  page: import("@playwright/test").Page,
  label: string
) {
  const smallInputs = await page.evaluate(() => {
    const violations: { id: string; tag: string; fontSize: number }[] = [];
    for (const el of document.querySelectorAll("input, select, textarea")) {
      const htmlEl = el as HTMLElement;
      const style = window.getComputedStyle(htmlEl);
      if (
        style.display === "none" ||
        style.visibility === "hidden" ||
        htmlEl.getBoundingClientRect().width === 0 ||
        (htmlEl as HTMLInputElement).type === "file" ||
        (htmlEl as HTMLInputElement).type === "range" ||
        (htmlEl as HTMLInputElement).type === "checkbox" ||
        htmlEl.getAttribute("aria-hidden") === "true" ||
        htmlEl.tabIndex === -1
      ) {
        continue;
      }
      const fsPx = parseFloat(style.fontSize);
      if (fsPx < 16) {
        violations.push({
          id: htmlEl.id || htmlEl.getAttribute("name") || "(anon)",
          tag: htmlEl.tagName.toLowerCase(),
          fontSize: fsPx,
        });
      }
    }
    return violations;
  });

  expect(
    smallInputs,
    `Inputs < 16px (triggers iOS auto-zoom) on ${label}: ${JSON.stringify(smallInputs)}`
  ).toEqual([]);
}

test.describe("Responsive matrix — overflow, console, input font-size", () => {
  for (const vp of MOBILE_AND_TABLET_VIEWPORTS) {
    test(`Matrix ${vp.name} (${vp.width}x${vp.height}) across all routes`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const errors: string[] = [];
      page.on("pageerror", (err) => errors.push(err.message));
      page.on("console", (msg) => {
        if (msg.type() === "error") errors.push(msg.text());
      });

      for (const route of ROUTES) {
        await page.goto(route.path, { waitUntil: "networkidle" });
        await page.waitForTimeout(200);

        await assertNoHorizontalOverflow(page, `${route.path} @ ${vp.name}`);

        if (vp.width <= 480) {
          await assertInputsAtLeast16px(page, `${route.path} @ ${vp.name}`);
        }

        if (
          (vp.width === 320 && (route.name === "home" || route.name === "submit")) ||
          (vp.width === 390 &&
            (route.name === "showcase" ||
              route.name === "admin" ||
              route.name === "judge"))
        ) {
          await page.screenshot({
            path: path.join(SCREENSHOT_DIR, `mobile-${route.name}-${vp.width}.png`),
            fullPage: false,
          });
        }
      }

      expect(errors, `Runtime/console errors at ${vp.name}`).toEqual([]);
    });
  }
});

test.describe("Mobile Accessibility, Navigation Drawer & Quick Bar", () => {
  test("Axe WCAG 2.1 AA on 320px and 390px + Menu sheet Escape & Tab trap + Quick Bar", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 568 });

    for (const routePath of ["/", "/submit", "/showcase", "/guidelines"]) {
      await page.goto(routePath, { waitUntil: "networkidle" });
      const axe = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      const severe = axe.violations.filter(
        (v) => v.impact === "critical" || v.impact === "serious"
      );
      expect(
        severe,
        `Axe severe violations on ${routePath} @ 320px: ${JSON.stringify(
          severe.map((v) => v.id)
        )}`
      ).toEqual([]);
    }

    // Mobile Quick Bar visible on "/", hidden on "/submit"
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "networkidle" });
    const quickNav = page.getByRole("navigation", { name: "Quick mobile actions" });
    await expect(quickNav).toBeVisible();

    await page.goto("/submit", { waitUntil: "networkidle" });
    await expect(quickNav).toHaveCount(0);

    // Open mobile menu sheet, verify focus & Esc close
    const menuBtn = page.getByRole("button", { name: /Open navigation menu/i });
    await expect(menuBtn).toBeVisible();
    const box = await menuBtn.boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(48);

    await menuBtn.click();
    const menuDialog = page.getByRole("dialog", { name: /Navigation menu/i });
    await expect(menuDialog).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "mobile-menu-open-390.png"),
    });

    // Tab trap cycles within dialog cleanly and Escape closes it
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    const activeInsideDialog = await page.evaluate(() => {
      const dlg = document.querySelector('#mobile-nav-sheet[role="dialog"]');
      return Boolean(dlg && document.activeElement && dlg.contains(document.activeElement));
    });
    expect(activeInsideDialog).toBe(true);

    await page.keyboard.press("Escape");
    await expect(menuDialog).toHaveCount(0);
  });

  test("Showcase Mobile Filters Bottom Sheet & Snap Chips @ 390px", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/showcase", { waitUntil: "networkidle" });

    const filtersBtn = page.getByRole("button", {
      name: /Open filters and sort options/i,
    });
    await expect(filtersBtn).toBeVisible();
    const filterBox = await filtersBtn.boundingBox();
    expect(filterBox?.height ?? 0).toBeGreaterThanOrEqual(48);

    await filtersBtn.click();
    const sheet = page.getByRole("dialog", { name: /Filter and sort showcase/i });
    await expect(sheet).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(sheet).toHaveCount(0);
  });
});

test.describe("In-App Browser Banner & Deadline Closed States", () => {
  test("Shows InAppBrowserBanner on WhatsApp user-agent with Copy Link", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      userAgent:
        "Mozilla/5.0 (Linux; Android 13; SM-A145F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36 WhatsApp/2.24.1",
    });
    const page = await context.newPage();
    await page.goto("/submit", { waitUntil: "networkidle" });

    await expect(page.getByText(/You opened this link inside/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /Copy Link/i })).toBeVisible();

    await context.close();
  });

  test("Deadline closed state disables hero Submit CTA cleanly", async ({ page }) => {
    const closedIso = "2026-12-05T00:05:00+05:30";
    await page.route("**/api/time*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          nowMs: new Date(closedIso).getTime(),
          iso: closedIso,
        }),
      });
    });
    await page.clock.install({ time: new Date(closedIso) });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "networkidle" });

    const closedBtn = page.getByRole("button", { name: /Submissions Closed/i });
    await expect(closedBtn).toBeVisible();
    await expect(closedBtn).toHaveAttribute("aria-disabled", "true");
  });
});

test.describe("Slow 4G Mobile Submission Flow, Error Guards, Retry & Double-Tap", () => {
  test("Walks steps 1-4 on 320px, validates bad/oversize/HEIC files, Slow 4G failed PUT + Retry + double-tap + offline/online", async ({
    page,
    context,
  }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto("/submit", { waitUntil: "networkidle" });

    // Verify all 4 step text & fields work at 320px without overflow or small inputs
    await page.fill("#participantName", "Priya Kaur");
    await page.fill("#email", "priya.kaur@ctgroup.test");
    await page.fill("#institution", "CT Group of Institutions, Shahpur");
    await page.fill("#department", "Computer Science & Engineering");
    await page.fill("#course", "B.Tech CSE");
    await page.fill("#academicYear", "3rd Year");
    await page.fill("#rollNumber", "23019481");
    await page.fill("#phone", "9876543210");
    await assertNoHorizontalOverflow(page, "submit-step-1 @ 320px");
    await assertInputsAtLeast16px(page, "submit-step-1 @ 320px");

    await page.getByRole("button", { name: /^Continue$/i }).click();
    await expect(page.locator("#ideaTitle")).toBeVisible();
    await page.fill(
      "#ideaTitle",
      "Solar-Driven Biochar Filter for Textile Wastewater"
    );
    await page.fill(
      "#description",
      "Low-cost solar thermal pyrolysis unit converting rice husk stubble into activated biochar cartridges for dyeing units in Jalandhar to remove heavy dyes before canal discharge."
    );
    await page.fill(
      "#problemStatement",
      "Small textile units discharge untreated reactive dyes into local agricultural drains while stubble burning pollutes winter air."
    );
    await page.fill(
      "#proposedSolution",
      "Modular Fresnel-lens pyrolysis kiln produces local activated biochar packed into exchangeable sand-gravel filter columns."
    );
    await page.fill(
      "#environmentalImpact",
      "Cuts open stubble burning by 1.2 tonnes per kiln annually and lowers effluent COD by 70 percent before reuse."
    );
    await assertNoHorizontalOverflow(page, "submit-step-2 @ 320px");
    await assertInputsAtLeast16px(page, "submit-step-2 @ 320px");

    // Simulated virtual keyboard shrink check
    await page.setViewportSize({ width: 320, height: 320 });
    await page.locator("#environmentalImpact").focus();
    await assertNoHorizontalOverflow(page, "submit-step-2-keyboard-height @ 320px");
    await page.setViewportSize({ width: 320, height: 568 });

    // Advance Step 2 (Innovation Brief) -> Step 3 (Supporting Materials)
    await page.getByRole("button", { name: /^Continue$/i }).click();
    await expect(page.locator("#file-upload-input")).toBeAttached();
    await assertNoHorizontalOverflow(page, "submit-step-3 @ 320px");
    await assertInputsAtLeast16px(page, "submit-step-3 @ 320px");

    // Attach files & verify guards on Step 3 (file dropzone lives on Step 3)
    const fileInput = page.locator("#file-upload-input");
    await fileInput.setInputFiles({
      name: "malware.exe",
      mimeType: "application/x-msdownload",
      buffer: Buffer.from("MZ\x90\x00"),
    });
    await expect(page.getByText(/Unsupported file/i)).toBeVisible();

    await fileInput.setInputFiles({
      name: "iphone-photo.heic",
      mimeType: "image/heic",
      buffer: Buffer.from("ftypheic0000"),
    });
    await expect(
      page.getByText(/Please choose a JPG or PNG, or set iPhone Camera/i)
    ).toBeVisible();

    const bigPdf = Buffer.alloc(10.5 * 1024 * 1024, 0x20);
    Buffer.from("%PDF-1.4\n").copy(bigPdf);
    await fileInput.setInputFiles({
      name: "huge-brief.pdf",
      mimeType: "application/pdf",
      buffer: bigPdf,
    });
    await expect(page.getByText(/exceeds the 10 MB PDF limit/i)).toBeVisible();

    await fileInput.setInputFiles({
      name: "prototype-diagram.png",
      mimeType: "image/png",
      buffer: TINY_PNG,
    });
    await expect(page.getByText("prototype-diagram.png")).toBeVisible();

    await page.getByRole("button", { name: /^Continue$/i }).click();
    await expect(page.getByText(/Originality Declaration/i)).toBeVisible();
    await assertNoHorizontalOverflow(page, "submit-step-4 @ 320px");

    // Verify filled fields are intact and check both required declarations!
    await page.getByLabel(/Originality Declaration/i).check();
    await page.getByLabel(/Evaluation Consent/i).check();

    // Offline -> Online recovery banner check
    await context.setOffline(true);
    await expect(page.getByText(/You are offline/i)).toBeVisible();
    await context.setOffline(false);
    await expect(page.getByText(/You are offline/i)).toHaveCount(0);

    // Emulate Slow 4G via CDP for upload retry & double-tap test
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", {
      offline: false,
      downloadThroughput: (450 * 1024) / 8,
      uploadThroughput: (400 * 1024) / 8,
      latency: 150,
    });

    // Intercept submission endpoints to test interrupted PUT + Retry + Double-tap
    let initCalls = 0;
    let putAttempts = 0;
    const fakeSignedPutUrl = "http://localhost:3000/__mock_storage_put__/file1";

    await page.route("**/api/submissions/init", async (route) => {
      initCalls += 1;
      const body = route.request().postDataJSON() as {
        files?: Array<{ clientId: string }>;
      };
      const reqClientId = body?.files?.[0]?.clientId ?? "MISSING";
      await new Promise((r) => setTimeout(r, 250));
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ok: true,
          submissionId: "11111111-1111-1111-1111-111111111111",
          submissionCode: "GSI-2026-MOCK",
          slug: "solar-biochar-mock",
          uploadTargets: [
            {
              fileId: "22222222-2222-2222-2222-222222222222",
              clientId: reqClientId,
              signedUrl: fakeSignedPutUrl,
              token: "tok",
              storagePath: "111/prototype-diagram.png",
            },
          ],
        }),
      });
    });

    await page.route("**/__mock_storage_put__/**", async (route) => {
      putAttempts += 1;
      // Fail first 3 attempts (initial + 2 auto retries) so UI reaches Retry state!
      if (putAttempts <= 3) {
        await route.fulfill({ status: 500, body: "Simulated 4G drop" });
        return;
      }
      await route.fulfill({ status: 200, body: "" });
    });

    await page.route("**/api/submissions/finalize", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ok: true,
          submissionCode: "GSI-2026-MOCK",
          slug: "solar-biochar-mock",
        }),
      });
    });

    // Double-tap submit button -> must trigger only 1 init call!
    const submitBtn = page.locator('button[type="submit"]');
    await submitBtn.click();
    await submitBtn.click({ force: true });

    // Wait for upload failure Retry button after initial attempt + retries fail
    const retryBtn = page.getByRole("button", { name: /Retry Remaining Upload/i });
    await expect(retryBtn).toBeVisible({ timeout: 25_000 });
    expect(initCalls).toBe(1);
    expect(putAttempts).toBe(3);

    // Confirm Reference ID is NOT shown before finalize succeeds
    await expect(page.getByText(/Submission Confirmed/i)).toHaveCount(0);

    // Tap Retry now that PUT handler returns 200
    await retryBtn.click();
    await expect(page.getByText(/Submission Confirmed/i)).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByText("GSI-2026-MOCK", { exact: true })).toBeVisible();

    await cdp.detach();
  });
});
