import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { verifyMagicBytes } from "@/lib/security/magic-bytes";
import { EVENT_CONFIG } from "@/config/event";

const finalizeSchema = z.object({
  submissionId: z.string().uuid(),
});

export async function POST(req: NextRequest) {
  const admin = getSupabaseAdmin({ optional: true });
  if (!admin) {
    return NextResponse.json(
      { error: "BACKEND_NOT_CONFIGURED" },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = finalizeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid submissionId." }, { status: 400 });
  }

  const { submissionId } = parsed.data;

  const { data: submission } = await admin
    .from("submissions")
    .select("id, submission_code, upload_completed")
    .eq("id", submissionId)
    .maybeSingle();

  if (!submission) {
    return NextResponse.json({ error: "Submission draft not found." }, { status: 404 });
  }

  if (submission.upload_completed) {
    return NextResponse.json({
      ok: true,
      submissionCode: submission.submission_code,
    });
  }

  const { data: files } = await admin
    .from("submission_files")
    .select("*")
    .eq("submission_id", submissionId);

  if (!files || files.length === 0) {
    return NextResponse.json(
      { error: "NO_FILES", message: "No files registered for this submission." },
      { status: 400 }
    );
  }

  let validImages = 0;
  let totalBytes = 0;

  for (const fileRow of files) {
    const { data: blob, error: dlErr } = await admin.storage
      .from("submission-files")
      .download(fileRow.storage_path);

    if (dlErr || !blob) {
      return NextResponse.json(
        {
          error: "UPLOAD_MISSING",
          message: `Uploaded file "${fileRow.original_filename}" was not found in storage.`,
        },
        { status: 400 }
      );
    }

    const arrayBuffer = await blob.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);

    // Check actual size against declared & configured limits
    const maxForKind =
      fileRow.file_type === "image"
        ? EVENT_CONFIG.limits.imageMaxBytes
        : fileRow.file_type === "pdf"
        ? EVENT_CONFIG.limits.pdfMaxBytes
        : EVENT_CONFIG.limits.pptMaxBytes;

    if (bytes.length === 0 || bytes.length > maxForKind) {
      await admin.storage.from("submission-files").remove([fileRow.storage_path]);
      return NextResponse.json(
        {
          error: "INVALID_FILE_SIZE",
          message: `File "${fileRow.original_filename}" failed server size verification.`,
        },
        { status: 400 }
      );
    }

    totalBytes += bytes.length;

    // Magic-byte signature check
    const magic = verifyMagicBytes(
      bytes,
      fileRow.file_type,
      fileRow.mime_type,
      fileRow.original_filename
    );

    if (!magic.valid) {
      await admin.storage.from("submission-files").remove([fileRow.storage_path]);
      return NextResponse.json(
        {
          error: "MAGIC_BYTE_REJECTED",
          message: `File "${fileRow.original_filename}" rejected: ${magic.reason}`,
        },
        { status: 400 }
      );
    }

    if (fileRow.file_type === "image") {
      validImages += 1;
    }

    await admin
      .from("submission_files")
      .update({ upload_status: "complete", file_size: bytes.length })
      .eq("id", fileRow.id);
  }

  if (
    validImages < EVENT_CONFIG.limits.minImages ||
    totalBytes > EVENT_CONFIG.limits.totalMaxBytes
  ) {
    return NextResponse.json(
      { error: "REQUIREMENTS_NOT_MET", message: "Required prototype image missing or total cap exceeded." },
      { status: 400 }
    );
  }

  const { error: finalErr } = await admin
    .from("submissions")
    .update({ upload_completed: true })
    .eq("id", submissionId);

  if (finalErr) {
    return NextResponse.json(
      { error: "FINALIZE_FAILED", message: "Could not finalize submission." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    submissionCode: submission.submission_code,
  });
}
