import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { verifyMagicBytes } from "@/lib/security/magic-bytes";
import { EVENT_CONFIG } from "@/config/event";

/** Safe ceiling inside Vercel Serverless Function 4.5 MB request body limit. */
export const MAX_RELAY_UPLOAD_BYTES = 4 * 1024 * 1024;

const relayFieldsSchema = z.object({
  submissionId: z.string().uuid(),
  fileId: z.string().uuid(),
  idempotencyKey: z.string().min(8).max(120),
});

/**
 * Fallback server-side upload relay used when mobile/carrier networks cannot
 * complete direct XHR PUT requests to Supabase signed upload URLs.
 */
export async function POST(req: NextRequest) {
  const admin = getSupabaseAdmin({ optional: true });
  if (!admin) {
    return NextResponse.json(
      { error: "BACKEND_NOT_CONFIGURED" },
      { status: 503 }
    );
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json(
      { error: "INVALID_FORM", message: "Expected multipart form data." },
      { status: 400 }
    );
  }

  const parsed = relayFieldsSchema.safeParse({
    submissionId: form.get("submissionId"),
    fileId: form.get("fileId"),
    idempotencyKey: form.get("idempotencyKey"),
  });
  const uploaded = form.get("file");

  if (!parsed.success || !(uploaded instanceof File)) {
    return NextResponse.json(
      { error: "INVALID_RELAY_REQUEST", message: "Missing upload metadata or file." },
      { status: 400 }
    );
  }

  const { submissionId, fileId, idempotencyKey } = parsed.data;
  if (uploaded.size <= 0 || uploaded.size > MAX_RELAY_UPLOAD_BYTES) {
    return NextResponse.json(
      {
        error: "RELAY_SIZE_EXCEEDED",
        message: "Relay upload supports files up to 4 MB.",
      },
      { status: 413 }
    );
  }

  const { data: submission } = await admin
    .from("submissions")
    .select("id, idempotency_key, upload_completed")
    .eq("id", submissionId)
    .maybeSingle();

  if (
    !submission ||
    submission.upload_completed ||
    submission.idempotency_key !== idempotencyKey
  ) {
    return NextResponse.json(
      { error: "DRAFT_NOT_AUTHORIZED", message: "Active submission draft not found." },
      { status: 403 }
    );
  }

  const { data: fileRow } = await admin
    .from("submission_files")
    .select("id, submission_id, original_filename, storage_path, file_type, mime_type, file_size")
    .eq("id", fileId)
    .eq("submission_id", submissionId)
    .maybeSingle();

  if (!fileRow) {
    return NextResponse.json(
      { error: "FILE_ROW_MISSING", message: "Registered file record not found." },
      { status: 404 }
    );
  }

  const maxForKind =
    fileRow.file_type === "image"
      ? EVENT_CONFIG.limits.imageMaxBytes
      : fileRow.file_type === "pdf"
      ? EVENT_CONFIG.limits.pdfMaxBytes
      : EVENT_CONFIG.limits.pptMaxBytes;

  if (uploaded.size > maxForKind || uploaded.size !== fileRow.file_size) {
    return NextResponse.json(
      { error: "FILE_SIZE_MISMATCH", message: "Uploaded file size mismatch." },
      { status: 400 }
    );
  }

  const bytes = new Uint8Array(await uploaded.arrayBuffer());
  const magic = verifyMagicBytes(
    bytes,
    fileRow.file_type,
    fileRow.mime_type,
    fileRow.original_filename
  );
  if (!magic.valid) {
    return NextResponse.json(
      {
        error: "MAGIC_BYTE_REJECTED",
        message: `File "${fileRow.original_filename}" rejected: ${magic.reason}`,
      },
      { status: 400 }
    );
  }

  const { error: uploadErr } = await admin.storage
    .from("submission-files")
    .upload(fileRow.storage_path, bytes, {
      contentType: fileRow.mime_type,
      upsert: true,
    });

  if (uploadErr) {
    return NextResponse.json(
      {
        error: "RELAY_STORAGE_FAILED",
        message: uploadErr.message || "Storage relay upload failed.",
      },
      { status: 502 }
    );
  }

  await admin
    .from("submission_files")
    .update({ upload_status: "complete" })
    .eq("id", fileId);

  return NextResponse.json({ ok: true });
}
