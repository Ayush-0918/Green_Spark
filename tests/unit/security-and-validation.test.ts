import { describe, expect, it, beforeEach } from "vitest";
import {
  countWords,
  evaluationSchema,
  fullSubmissionSchema,
  isSafeHttpsUrl,
} from "../../src/lib/validation";
import { verifyMagicBytes, hasSuspiciousExtension } from "../../src/lib/security/magic-bytes";
import { escapeCsvCell, buildCsv } from "../../src/lib/security/csv";
import { checkRateLimit, resetMemoryRateLimits } from "../../src/lib/security/rate-limit";
import {
  computeDuplicateHash,
  detectDuplicateIdea,
  isSubmissionWindowOpen,
  normalizeFileMimeType,
} from "../../src/lib/submission-helpers";
import { verifyBotProtection } from "../../src/lib/security/turnstile";
import { computeLeaderboard } from "../../src/lib/leaderboard";
import { EVENT_CONFIG } from "../../src/config/event";

describe("Validation & Word Limit", () => {
  it("enforces 100-word limit on description", () => {
    const words100 = Array.from({ length: 100 }, (_, i) => `w${i}`).join(" ");
    const words101 = Array.from({ length: 101 }, (_, i) => `w${i}`).join(" ");
    expect(countWords(words100)).toBe(100);
    expect(countWords(words101)).toBe(101);

    const base = {
      participantName: "Aarav Sharma",
      email: "aarav@example.com",
      institution: "CT Group of Institutions",
      department: "CSE",
      course: "B.Tech",
      academicYear: "3rd Year",
      rollNumber: "",
      phone: "",
      ideaTitle: "Solar Biofilter Unit",
      category: "Water Pollution" as const,
      description: words101,
      problemStatement: "Greywater is wasted across campus hostels daily.",
      proposedSolution: "Gravity-fed biochar and sand biofiltration unit.",
      environmentalImpact: "Reduces freshwater irrigation demand significantly.",
      prototypeStatus: "Working Prototype" as const,
      projectUrl: "https://example.org/project",
      originalityDeclaration: true,
      institutionalEvaluationConsent: true,
      publicShowcaseConsent: false,
    };

    expect(fullSubmissionSchema.safeParse(base).success).toBe(false);
    expect(
      fullSubmissionSchema.safeParse({ ...base, description: words100 }).success
    ).toBe(true);
  });

  it("blocks javascript:, data:, http:, and private/SSRF URLs", () => {
    expect(isSafeHttpsUrl("https://github.com/org/repo")).toBe(true);
    expect(isSafeHttpsUrl("")).toBe(true);
    expect(isSafeHttpsUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeHttpsUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
    expect(isSafeHttpsUrl("http://example.com")).toBe(false);
    expect(isSafeHttpsUrl("https://localhost:3000")).toBe(false);
    expect(isSafeHttpsUrl("https://127.0.0.1/secret")).toBe(false);
    expect(isSafeHttpsUrl("https://169.254.169.254/latest/meta-data")).toBe(false);
    expect(isSafeHttpsUrl("https://10.0.0.5/internal")).toBe(false);
  });
});

describe("File Upload Magic-Byte & Extension Security", () => {
  it("accepts valid JPEG, PNG, WebP, PDF, and PPTX signatures", () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(verifyMagicBytes(jpeg, "image", "image/jpeg", "proto.jpg").valid).toBe(true);

    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    expect(verifyMagicBytes(png, "image", "image/png", "proto.png").valid).toBe(true);

    const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);
    expect(verifyMagicBytes(webp, "image", "image/webp", "proto.webp").valid).toBe(true);

    const pdf = new TextEncoder().encode("%PDF-1.7 sample document");
    expect(verifyMagicBytes(pdf, "pdf", "application/pdf", "brief.pdf").valid).toBe(true);

    const pptx = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(
      verifyMagicBytes(
        pptx,
        "ppt",
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        "deck.pptx"
      ).valid
    ).toBe(true);
  });

  it("rejects spoofed MIME, executables (MZ/ELF), SVG scripts, and double extensions", () => {
    const exe = new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(verifyMagicBytes(exe, "image", "image/jpeg", "fake.jpg").valid).toBe(false);

    const svgScript = new TextEncoder().encode("<svg><script>alert(1)</script></svg>");
    expect(verifyMagicBytes(svgScript, "image", "image/png", "xss.png").valid).toBe(false);

    expect(hasSuspiciousExtension("report.pdf.exe")).toBe(true);
    expect(hasSuspiciousExtension("shell.sh")).toBe(true);
    expect(hasSuspiciousExtension("vector.svg")).toBe(true);
  });

  it("normalizes empty or legacy mobile MIME strings for supported documents and images", () => {
    expect(normalizeFileMimeType("Idea 3 - SmartSeg (Waste Management)_copy.pdf", "")).toBe(
      "application/pdf"
    );
    expect(normalizeFileMimeType("brief.pdf", "application/x-pdf")).toBe("application/pdf");
    expect(normalizeFileMimeType("deck.pptx", "application/octet-stream")).toBe(
      "application/vnd.openxmlformats-officedocument.presentationml.presentation"
    );
    expect(normalizeFileMimeType("deck.ppt", "")).toBe("application/vnd.ms-powerpoint");
    expect(normalizeFileMimeType("photo.jpg", "image/jpg")).toBe("image/jpeg");
    expect(normalizeFileMimeType("diagram.png", "")).toBe("image/png");
  });
});

describe("Deadline, Duplicate Hash, Rate Limit, Bot & CSV Security", () => {
  beforeEach(() => {
    resetMemoryRateLimits();
  });

  it("enforces Asia/Kolkata deadline and closed state server-side", () => {
    const dec3NightStillOpen = new Date("2026-12-03T23:59:59+05:30").getTime();
    const before = new Date("2026-12-04T23:59:58+05:30").getTime();
    const after = new Date("2026-12-05T00:00:01+05:30").getTime();

    expect(
      isSubmissionWindowOpen({
        submissionOpen: true,
        deadlineISO: "2026-12-04T23:59:59+05:30",
        nowMs: dec3NightStillOpen,
      }).open
    ).toBe(true);

    expect(
      isSubmissionWindowOpen({
        submissionOpen: true,
        deadlineISO: "2026-12-04T23:59:59+05:30",
        nowMs: before,
      }).open
    ).toBe(true);

    expect(
      isSubmissionWindowOpen({
        submissionOpen: true,
        deadlineISO: "2026-12-04T23:59:59+05:30",
        nowMs: after,
      }).open
    ).toBe(false);

    expect(
      isSubmissionWindowOpen({
        submissionOpen: false,
        deadlineISO: "2026-12-04T23:59:59+05:30",
        nowMs: before,
      }).open
    ).toBe(false);
  });

  it("normalizes duplicate hash across case and whitespace", () => {
    const h1 = computeDuplicateHash("User@Example.COM", "My   Green   Idea");
    const h2 = computeDuplicateHash("user@example.com", "my green idea");
    expect(h1).toBe(h2);
  });

  it("triggers rate limit after exceeding threshold without breaking reset window", async () => {
    const key = "test:ip:1.2.3.4";
    const r1 = await checkRateLimit(key, 2, 60);
    expect(r1.allowed).toBe(true);
    expect(r1.remaining).toBe(1);

    const r2 = await checkRateLimit(key, 2, 60);
    expect(r2.allowed).toBe(true);
    expect(r2.remaining).toBe(0);

    const r3 = await checkRateLimit(key, 2, 60);
    expect(r3.allowed).toBe(false);
    expect(r3.remaining).toBe(0);

    // Repeated blocked attempts must remain denied with a higher limit check still clean
    const r4 = await checkRateLimit(key, 2, 60);
    expect(r4.allowed).toBe(false);
    expect(r4.resetAt).toBe(r3.resetAt);

    // Configuring a raised limit (e.g., 10 -> 100) recovers cleanly when blocked requests stopped inflating
    const rRaised = await checkRateLimit(key, 3, 60);
    expect(rRaised.allowed).toBe(true);
  });

  it("blocks duplicate submission of the same idea while allowing different ideas from the same email, phone, and IP", () => {
    const existing = {
      email: "innovator@ctit.edu.in",
      phone: "+91 98765-43210",
      ideaTitle: "SmartSeg Waste Management",
      description:
        "Optical sensor sorting bin that separates wet and dry plastic waste automatically at campus hostels.",
      proposedSolution:
        "Camera plus microcontroller servo flap splits wet biodegradable waste from dry recyclables cleanly.",
    };

    // Same email, same phone, DIFFERENT idea -> ALLOWED
    expect(
      detectDuplicateIdea(
        {
          email: "innovator@ctit.edu.in",
          phone: "9876543210",
          ideaTitle: "Solar Greywater Filter",
          description:
            "Solar-powered multi-stage biochar and gravel filter for hostel greywater reuse in gardens.",
          proposedSolution:
            "Gravity sand and activated biochar layers filter soapy water for safe campus landscaping irrigation.",
        },
        existing
      ).duplicate
    ).toBe(false);

    // Same email + same title -> REJECTED
    expect(
      detectDuplicateIdea(
        {
          ...existing,
          phone: "9000000001",
        },
        existing
      ).duplicate
    ).toBe(true);

    // Different email + same phone number (country code normalized) + same title -> REJECTED
    expect(
      detectDuplicateIdea(
        {
          ...existing,
          email: "other@ctit.edu.in",
          phone: "9876543210",
        },
        existing
      ).duplicate
    ).toBe(true);

    // Different email + different phone + identical idea summary & solution -> REJECTED
    expect(
      detectDuplicateIdea(
        {
          ...existing,
          email: "third@example.com",
          phone: "9111122222",
          ideaTitle: "SmartSeg Bin v2",
        },
        existing
      ).duplicate
    ).toBe(true);
  });

  it("allows campus/shared-IP multi-submission bursts under configured event limits", async () => {
    expect(EVENT_CONFIG.limits.ipRateLimitPerHour).toBeGreaterThanOrEqual(1000);
    expect(EVENT_CONFIG.limits.emailRateLimitPerHour).toBeGreaterThanOrEqual(500);
    expect(EVENT_CONFIG.limits.maxSubmissionsPerEmail).toBeNull();

    const sharedIpKey = `sub:ip:${EVENT_CONFIG.limits.rateLimitKeyVersion}:shared-campus`;
    for (let i = 0; i < 25; i++) {
      const res = await checkRateLimit(
        sharedIpKey,
        EVENT_CONFIG.limits.ipRateLimitPerHour,
        EVENT_CONFIG.limits.rateLimitWindowSeconds
      );
      expect(res.allowed).toBe(true);
    }
  });

  it("rejects honeypot and too-fast bot submissions", async () => {
    expect(
      (await verifyBotProtection({ honeypot: "http://spam.invalid", startedAt: Date.now() - 10000 })).ok
    ).toBe(false);
    expect(
      (await verifyBotProtection({ honeypot: "", startedAt: Date.now() - 200 })).ok
    ).toBe(false);
    expect(
      (await verifyBotProtection({ honeypot: "", startedAt: Date.now() - 5000 })).ok
    ).toBe(true);
  });

  it("escapes CSV formula injection characters", () => {
    expect(escapeCsvCell("=CMD('calc')")).toBe('"\'=CMD(\'calc\')"');
    expect(escapeCsvCell("+1+1")).toBe('"\'+1+1"');
    expect(escapeCsvCell("-2+3")).toBe('"\'-2+3"');
    expect(escapeCsvCell("@SUM(A1:A2)")).toBe('"\'@SUM(A1:A2)"');
    const csv = buildCsv(["Title", "Formula"], [["Safe", "=1+1"]]);
    expect(csv).toContain('"\'=1+1"');
  });

  it("rejects out-of-range evaluation scores", () => {
    const valid = evaluationSchema.safeParse({
      submissionId: "00000000-0000-4000-8000-000000000101",
      practicalityScore: 28,
      environmentalImpactScore: 29,
      creativityScore: 22,
      presentationScore: 14,
      remarks: "Strong prototype.",
    });
    expect(valid.success).toBe(true);

    const outOfRange = evaluationSchema.safeParse({
      submissionId: "00000000-0000-4000-8000-000000000101",
      practicalityScore: 31, // max 30
      environmentalImpactScore: 30,
      creativityScore: 25,
      presentationScore: 15,
    });
    expect(outOfRange.success).toBe(false);
  });

  it("computes hand-verified judge averages and deterministic tie-breaks", () => {
    const subs = [
      {
        id: "s1",
        submissionCode: "GS26-0001",
        ideaTitle: "Alpha",
        category: "Water Pollution",
        createdAt: "2026-12-02T10:00:00+05:30",
      },
      {
        id: "s2",
        submissionCode: "GS26-0002",
        ideaTitle: "Beta",
        category: "Air Pollution",
        createdAt: "2026-12-02T11:00:00+05:30",
      },
    ];
    // Hand calculation:
    // s1: Judge A = 25+25+20+10 = 80 (env 25); Judge B = 27+27+22+12 = 88 (env 27) -> avg = 84.0, avgEnv = 26.0
    // s2: Judge A = 24+28+20+12 = 84 (env 28) -> avg = 84.0, avgEnv = 28.0
    // Tie-break: same avg 84.0, s2 has higher avgEnv (28 > 26), so s2 ranks #1!
    const evals = [
      {
        submissionId: "s1",
        judgeId: "j1",
        practicalityScore: 25,
        environmentalImpactScore: 25,
        creativityScore: 20,
        presentationScore: 10,
        totalScore: 80,
      },
      {
        submissionId: "s1",
        judgeId: "j2",
        practicalityScore: 27,
        environmentalImpactScore: 27,
        creativityScore: 22,
        presentationScore: 12,
        totalScore: 88,
      },
      {
        submissionId: "s2",
        judgeId: "j1",
        practicalityScore: 24,
        environmentalImpactScore: 28,
        creativityScore: 20,
        presentationScore: 12,
        totalScore: 84,
      },
    ];

    const board = computeLeaderboard(subs, evals);
    expect(board[0].id).toBe("s2");
    expect(board[0].rank).toBe(1);
    expect(board[0].averageTotal).toBe(84);
    expect(board[1].id).toBe("s1");
    expect(board[1].rank).toBe(2);
    expect(board[1].averageTotal).toBe(84);
    expect(board[1].averageEnvironmentalImpact).toBe(26);
  });
});
