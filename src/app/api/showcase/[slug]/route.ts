import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type { PublicFileItem } from "@/services/types";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const admin = getSupabaseAdmin({ optional: true });
  if (!admin) {
    return NextResponse.json({ error: "BACKEND_NOT_CONFIGURED" }, { status: 503 });
  }

  const { data: row } = await admin
    .from("public_showcase_submissions")
    .select("*")
    .eq("slug", slug.toLowerCase())
    .maybeSingle();

  if (!row) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const { data: files } = await admin
    .from("submission_files")
    .select("id, original_filename, file_type, mime_type, file_size, storage_path")
    .eq("submission_id", row.id)
    .eq("is_public", true)
    .eq("upload_status", "complete");

  const publicFiles: PublicFileItem[] = [];
  for (const f of files ?? []) {
    const { data: signed } = await admin.storage
      .from("submission-files")
      .createSignedUrl(f.storage_path, 180);
    if (signed?.signedUrl) {
      publicFiles.push({
        id: f.id,
        originalFilename: f.original_filename,
        fileType: f.file_type,
        mimeType: f.mime_type,
        fileSize: f.file_size,
        url: signed.signedUrl,
      });
    }
  }

  return NextResponse.json({
    id: row.id,
    slug: row.slug,
    submissionCode: row.submission_code,
    ideaTitle: row.idea_title,
    category: row.category,
    description: row.description,
    problemStatement: row.problem_statement,
    proposedSolution: row.proposed_solution,
    environmentalImpact: row.environmental_impact,
    prototypeStatus: row.prototype_status,
    projectUrl: row.project_url,
    participantName: row.participant_name,
    institution: row.institution,
    featured: row.featured,
    status: row.status,
    createdAt: row.created_at,
    thumbnailUrl: publicFiles.find((f) => f.fileType === "image")?.url ?? null,
    files: publicFiles,
  });
}
