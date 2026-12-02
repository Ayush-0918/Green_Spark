import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getStaffSession } from "@/lib/supabase/server";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ fileId: string }> }
) {
  const { fileId } = await context.params;
  const admin = getSupabaseAdmin({ optional: true });
  if (!admin) {
    return NextResponse.json({ error: "BACKEND_NOT_CONFIGURED" }, { status: 503 });
  }

  const { data: fileRow } = await admin
    .from("submission_files")
    .select("id, submission_id, storage_path, is_public, upload_status")
    .eq("id", fileId)
    .maybeSingle();

  if (!fileRow || fileRow.upload_status !== "complete") {
    return NextResponse.json({ error: "File not found." }, { status: 404 });
  }

  const staff = await getStaffSession();
  if (!staff) {
    // Public access only allowed if file is_public AND parent submission is in public showcase
    if (!fileRow.is_public) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const { data: pubRow } = await admin
      .from("public_showcase_submissions")
      .select("id")
      .eq("id", fileRow.submission_id)
      .maybeSingle();
    if (!pubRow) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  const { data: signed, error } = await admin.storage
    .from("submission-files")
    .createSignedUrl(fileRow.storage_path, 120);

  if (error || !signed) {
    return NextResponse.json(
      { error: "Could not issue signed URL." },
      { status: 500 }
    );
  }

  return NextResponse.json({ url: signed.signedUrl, expiresInSeconds: 120 });
}
