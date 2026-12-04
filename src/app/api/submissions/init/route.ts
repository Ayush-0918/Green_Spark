import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import crypto from "node:crypto";
import { EVENT_CONFIG } from "@/config/event";
import { fullSubmissionSchema } from "@/lib/validation";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { verifyBotProtection } from "@/lib/security/turnstile";
import { checkRateLimit } from "@/lib/security/rate-limit";
import {
  hasSuspiciousExtension,
  sanitizeFilename,
} from "@/lib/security/magic-bytes";
import {
  computeDuplicateHash,
  detectDuplicateIdea,
  generateSubmissionCode,
  isSubmissionWindowOpen,
} from "@/lib/submission-helpers";

const fileMetadataSchema = z.object({
  clientId: z.string().min(1).max(80),
  originalFilename: z.string().min(1).max(200),
  fileType: z.enum(["image", "pdf", "ppt"]),
  mimeType: z.string().min(3).max(150),
  fileSize: z.number().int().positive(),
});

const initRequestSchema = z.object({
  submission: fullSubmissionSchema,
  files: z.array(fileMetadataSchema).min(1).max(7),
  idempotencyKey: z.string().min(8).max(120),
  turnstileToken: z.string().optional(),
  honeypot: z.string().optional(),
  startedAt: z.number().optional(),
});

const ALLOWED_MIMES: Record<"image" | "pdf" | "ppt", Set<string>> = {
  image: new Set(["image/jpeg", "image/png", "image/webp"]),
  pdf: new Set(["application/pdf"]),
  ppt: new Set([
    "application/vnd.ms-powerpoint",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ]),
};

/** Resolve the best available client IP header on Vercel / reverse proxies. */
function extractClientIp(req: NextRequest): string {
  const candidates = [
    req.headers.get("x-vercel-forwarded-for"),
    req.headers.get("cf-connecting-ip"),
    req.headers.get("true-client-ip"),
    req.headers.get("x-client-ip"),
    req.headers.get("x-forwarded-for"),
    req.headers.get("x-real-ip"),
  ];
  for (const raw of candidates) {
    const first = raw?.split(",")[0]?.trim().replace(/^::ffff:/i, "");
    if (first && first.toLowerCase() !== "unknown") {
      return first;
    }
  }
  return "unknown";
}

function buildRateLimitResponse(subjectLabel: string, resetAt: number) {
  const retryAfterSec = Math.max(1, Math.ceil((resetAt - Date.now()) / 1000));
  const retryMinutes = Math.max(1, Math.ceil(retryAfterSec / 60));
  return NextResponse.json(
    {
      error: "RATE_LIMITED",
      message: `Too many submission attempts ${subjectLabel}. Please wait about ${retryMinutes} minute${retryMinutes === 1 ? "" : "s"} and try again.`,
    },
    {
      status: 429,
      headers: { "Retry-After": String(retryAfterSec) },
    }
  );
}

export async function POST(req: NextRequest) {
  const admin = getSupabaseAdmin({ optional: true });
  if (!admin) {
    return NextResponse.json(
      {
        error: "BACKEND_NOT_CONFIGURED",
        message:
          "Supabase environment variables are not configured on this server.",
      },
      { status: 503 }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = initRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "VALIDATION_ERROR",
        issues: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const { submission, files, idempotencyKey, turnstileToken, honeypot, startedAt } =
    parsed.data;

  // 1. Bot protection
  const ip = extractClientIp(req);
  const bot = await verifyBotProtection({
    turnstileToken,
    honeypot,
    startedAt,
    remoteIp: ip,
  });
  if (!bot.ok) {
    return NextResponse.json(
      { error: "BOT_CHECK_FAILED", message: bot.reason },
      { status: 400 }
    );
  }

  // 2. Rate limiting (IP & Email)
  const {
    rateLimitKeyVersion,
    ipRateLimitPerHour,
    emailRateLimitPerHour,
    rateLimitWindowSeconds,
  } = EVENT_CONFIG.limits;
  const ipRate = await checkRateLimit(
    `sub:ip:${rateLimitKeyVersion}:${ip}`,
    ipRateLimitPerHour,
    rateLimitWindowSeconds
  );
  if (!ipRate.allowed) {
    return buildRateLimitResponse("from this IP", ipRate.resetAt);
  }
  const emailRate = await checkRateLimit(
    `sub:email:${rateLimitKeyVersion}:${submission.email.toLowerCase()}`,
    emailRateLimitPerHour,
    rateLimitWindowSeconds
  );
  if (!emailRate.allowed) {
    return buildRateLimitResponse("for this email address", emailRate.resetAt);
  }

  // 3. Server-side deadline & open state check
  const { data: settings } = await admin
    .from("event_settings")
    .select("submission_open, submission_deadline")
    .eq("id", true)
    .maybeSingle();

  const windowCheck = isSubmissionWindowOpen({
    submissionOpen: settings?.submission_open ?? true,
    deadlineISO: settings?.submission_deadline ?? EVENT_CONFIG.dates.deadlineISO,
  });
  if (!windowCheck.open) {
    return NextResponse.json(
      { error: "SUBMISSIONS_CLOSED", message: windowCheck.reason },
      { status: 403 }
    );
  }

  // 4. Validate file counts, sizes, MIME, extensions
  let imageCount = 0;
  let pdfCount = 0;
  let pptCount = 0;
  let totalBytes = 0;

  for (const f of files) {
    if (hasSuspiciousExtension(f.originalFilename)) {
      return NextResponse.json(
        { error: "INVALID_FILE", message: `Disallowed filename: ${f.originalFilename}` },
        { status: 400 }
      );
    }
    if (!ALLOWED_MIMES[f.fileType].has(f.mimeType)) {
      return NextResponse.json(
        { error: "INVALID_FILE", message: `Unsupported MIME type: ${f.mimeType}` },
        { status: 400 }
      );
    }
    if (f.fileType === "image") {
      imageCount += 1;
      if (f.fileSize > EVENT_CONFIG.limits.imageMaxBytes) {
        return NextResponse.json(
          { error: "FILE_TOO_LARGE", message: "Image exceeds 5 MB limit." },
          { status: 400 }
        );
      }
    } else if (f.fileType === "pdf") {
      pdfCount += 1;
      if (f.fileSize > EVENT_CONFIG.limits.pdfMaxBytes) {
        return NextResponse.json(
          { error: "FILE_TOO_LARGE", message: "PDF exceeds 10 MB limit." },
          { status: 400 }
        );
      }
    } else if (f.fileType === "ppt") {
      pptCount += 1;
      if (f.fileSize > EVENT_CONFIG.limits.pptMaxBytes) {
        return NextResponse.json(
          { error: "FILE_TOO_LARGE", message: "PPT/PPTX exceeds 15 MB limit." },
          { status: 400 }
        );
      }
    }
    totalBytes += f.fileSize;
  }

  if (
    imageCount < EVENT_CONFIG.limits.minImages ||
    imageCount > EVENT_CONFIG.limits.maxImages ||
    pdfCount > EVENT_CONFIG.limits.maxPdfs ||
    pptCount > EVENT_CONFIG.limits.maxPpts ||
    totalBytes > EVENT_CONFIG.limits.totalMaxBytes
  ) {
    return NextResponse.json(
      { error: "INVALID_FILE_COUNTS", message: "File counts or total 30 MB limit violated." },
      { status: 400 }
    );
  }

  // 5. Idempotency check
  const { data: existingIdem } = await admin
    .from("submissions")
    .select("id, submission_code, upload_completed")
    .eq("idempotency_key", idempotencyKey)
    .maybeSingle();

  if (existingIdem?.upload_completed) {
    return NextResponse.json({
      alreadyCompleted: true,
      submissionId: existingIdem.id,
      submissionCode: existingIdem.submission_code,
    });
  }

  // 6. Reject only if the SAME idea is submitted again; different ideas from the
  // same phone number, email, or IP are allowed.
  const duplicateHash = computeDuplicateHash(submission.email, submission.ideaTitle);
  const { data: dupRow } = await admin
    .from("submissions")
    .select("id")
    .eq("duplicate_hash", duplicateHash)
    .eq("upload_completed", true)
    .maybeSingle();

  if (dupRow) {
    return NextResponse.json(
      {
        error: "DUPLICATE_SUBMISSION",
        message: "This idea has already been submitted with this email address.",
      },
      { status: 409 }
    );
  }

  const { data: existingIdeas } = await admin
    .from("submissions")
    .select("email, phone, idea_title, description, proposed_solution")
    .eq("upload_completed", true)
    .order("created_at", { ascending: false })
    .limit(1000);

  for (const row of existingIdeas ?? []) {
    const dupCheck = detectDuplicateIdea(
      {
        email: submission.email,
        phone: submission.phone ?? "",
        ideaTitle: submission.ideaTitle,
        description: submission.description,
        proposedSolution: submission.proposedSolution,
      },
      {
        email: row.email,
        phone: row.phone,
        ideaTitle: row.idea_title,
        description: row.description,
        proposedSolution: row.proposed_solution,
      }
    );
    if (dupCheck.duplicate) {
      return NextResponse.json(
        {
          error: "DUPLICATE_SUBMISSION",
          message:
            dupCheck.message ||
            "This same idea has already been submitted. Please submit a different innovation.",
        },
        { status: 409 }
      );
    }
  }

  if (EVENT_CONFIG.limits.maxSubmissionsPerEmail !== null) {
    const { count: emailCount } = await admin
      .from("submissions")
      .select("id", { count: "exact", head: true })
      .eq("upload_completed", true)
      .ilike("email", submission.email.trim());

    if ((emailCount ?? 0) >= EVENT_CONFIG.limits.maxSubmissionsPerEmail) {
      return NextResponse.json(
        {
          error: "EMAIL_CAP_REACHED",
          message: `Maximum ${EVENT_CONFIG.limits.maxSubmissionsPerEmail} submissions per email reached.`,
        },
        { status: 429 }
      );
    }
  }

  // 7. Create or resume draft submission with collision-retried code
  const resumedDraft = Boolean(existingIdem?.id);
  let submissionId = existingIdem?.id;
  let submissionCode = existingIdem?.submission_code;

  if (submissionId) {
    // Keep latest edited form fields synced on an uncompleted draft before retry
    await admin
      .from("submissions")
      .update({
        participant_name: submission.participantName,
        email: submission.email.toLowerCase(),
        phone: submission.phone ?? "",
        institution: submission.institution,
        department: submission.department,
        course: submission.course,
        academic_year: submission.academicYear,
        roll_number: submission.rollNumber ?? "",
        idea_title: submission.ideaTitle,
        category: submission.category,
        description: submission.description,
        problem_statement: submission.problemStatement,
        proposed_solution: submission.proposedSolution,
        environmental_impact: submission.environmentalImpact,
        prototype_status: submission.prototypeStatus,
        project_url: submission.projectUrl || null,
        originality_declaration: submission.originalityDeclaration,
        institutional_evaluation_consent:
          submission.institutionalEvaluationConsent,
        public_showcase_consent: submission.publicShowcaseConsent,
        duplicate_hash: duplicateHash,
      })
      .eq("id", submissionId)
      .eq("upload_completed", false);
  } else {
    for (let attempt = 0; attempt < 5; attempt++) {
      const candidate = generateSubmissionCode();
      const { data: inserted, error: insertErr } = await admin
        .from("submissions")
        .insert({
          submission_code: candidate,
          idempotency_key: idempotencyKey,
          participant_name: submission.participantName,
          email: submission.email.toLowerCase(),
          phone: submission.phone ?? "",
          institution: submission.institution,
          department: submission.department,
          course: submission.course,
          academic_year: submission.academicYear,
          roll_number: submission.rollNumber ?? "",
          idea_title: submission.ideaTitle,
          category: submission.category,
          description: submission.description,
          problem_statement: submission.problemStatement,
          proposed_solution: submission.proposedSolution,
          environmental_impact: submission.environmentalImpact,
          prototype_status: submission.prototypeStatus,
          project_url: submission.projectUrl || null,
          originality_declaration: submission.originalityDeclaration,
          institutional_evaluation_consent:
            submission.institutionalEvaluationConsent,
          public_showcase_consent: submission.publicShowcaseConsent,
          duplicate_hash: duplicateHash,
          upload_completed: false,
        })
        .select("id, submission_code")
        .single();

      if (!insertErr && inserted) {
        submissionId = inserted.id;
        submissionCode = inserted.submission_code;
        break;
      }
    }
  }

  if (!submissionId || !submissionCode) {
    return NextResponse.json(
      { error: "DB_ERROR", message: "Could not initialize submission draft." },
      { status: 500 }
    );
  }

  // 8. Reuse matching draft file rows on retry so skipped uploads never orphan rows on finalize
  const existingFilesRes = resumedDraft
    ? await admin
        .from("submission_files")
        .select("id, original_filename, storage_path, file_type, file_size")
        .eq("submission_id", submissionId)
        .order("created_at", { ascending: true })
    : { data: [] };

  const availableExisting = [...(existingFilesRes.data ?? [])];
  const matchedExistingIds = new Set<string>();

  const uploadTargets: Array<{
    clientId: string;
    fileId: string;
    storagePath: string;
    signedUrl: string;
    token: string;
  }> = [];

  for (const f of files) {
    const cleanName = sanitizeFilename(f.originalFilename);
    const matchIdx = availableExisting.findIndex(
      (row) =>
        !matchedExistingIds.has(row.id) &&
        row.original_filename === cleanName &&
        row.file_type === f.fileType &&
        row.file_size === f.fileSize
    );

    let fileId: string;
    let storagePath: string;

    if (matchIdx >= 0) {
      const reused = availableExisting[matchIdx];
      matchedExistingIds.add(reused.id);
      fileId = reused.id;
      storagePath = reused.storage_path;
      await admin
        .from("submission_files")
        .update({
          mime_type: f.mimeType,
          is_public: submission.publicShowcaseConsent,
        })
        .eq("id", fileId);
    } else {
      const ext = cleanName.split(".").pop()?.toLowerCase() || "bin";
      storagePath = `submissions/${submissionId}/${crypto.randomUUID()}.${ext}`;

      const { data: fileRow, error: fileInsertErr } = await admin
        .from("submission_files")
        .insert({
          submission_id: submissionId,
          original_filename: cleanName,
          storage_path: storagePath,
          file_type: f.fileType,
          mime_type: f.mimeType,
          file_size: f.fileSize,
          is_public: submission.publicShowcaseConsent,
          upload_status: "pending",
        })
        .select("id")
        .single();

      if (fileInsertErr || !fileRow) {
        return NextResponse.json(
          { error: "FILE_INIT_ERROR", message: "Failed to register upload metadata." },
          { status: 500 }
        );
      }
      fileId = fileRow.id;
    }

    const { data: signed, error: signErr } = await admin.storage
      .from("submission-files")
      .createSignedUploadUrl(storagePath, { upsert: true });

    if (signErr || !signed) {
      return NextResponse.json(
        { error: "STORAGE_SIGN_ERROR", message: "Failed to create signed upload URL." },
        { status: 500 }
      );
    }

    uploadTargets.push({
      clientId: f.clientId,
      fileId,
      storagePath,
      signedUrl: signed.signedUrl,
      token: signed.token,
    });
  }

  // Clean up any stale draft file rows that are no longer attached on retry
  if (resumedDraft && availableExisting.length > 0) {
    const staleRows = availableExisting.filter((row) => !matchedExistingIds.has(row.id));
    if (staleRows.length > 0) {
      await admin
        .from("submission_files")
        .delete()
        .in(
          "id",
          staleRows.map((r) => r.id)
        );
      await admin.storage
        .from("submission-files")
        .remove(staleRows.map((r) => r.storage_path))
        .catch(() => {});
    }
  }

  return NextResponse.json({
    submissionId,
    submissionCode,
    resumedDraft,
    uploadTargets,
  });
}
