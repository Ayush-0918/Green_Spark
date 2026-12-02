import { test, expect } from "@playwright/test";

test.describe("Part B API Access Control & Auth Boundaries", () => {
  test("anonymous requests to admin, judge, and cron endpoints are denied", async ({
    request,
  }) => {
    const adminSubs = await request.get("/api/admin/submissions");
    expect(adminSubs.status()).toBe(403);

    const adminExport = await request.get("/api/admin/export");
    expect(adminExport.status()).toBe(403);

    const adminSettings = await request.patch("/api/admin/settings", {
      data: { submissionOpen: false },
    });
    expect(adminSettings.status()).toBe(403);

    const adminResults = await request.post("/api/admin/results", {
      data: { confirmed: true },
    });
    expect(adminResults.status()).toBe(403);

    const judgeEval = await request.post("/api/judge/evaluate", {
      data: {},
    });
    expect(judgeEval.status()).toBe(403);

    const cronPost = await request.post("/api/cron/cleanup");
    expect(cronPost.status()).toBe(401);

    const cronGet = await request.get("/api/cron/cleanup");
    expect(cronGet.status()).toBe(401);
  });

  test("staff login page renders without any public sign-up option", async ({
    page,
  }) => {
    await page.goto("/login", { waitUntil: "networkidle" });
    await expect(
      page.getByRole("heading", { name: /Admin & Judge Sign In/i })
    ).toBeVisible();
    await expect(page.getByText(/sign up/i)).toHaveCount(0);
  });
});
