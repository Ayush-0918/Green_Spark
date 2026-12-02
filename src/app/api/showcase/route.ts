import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type { PublicFileItem, ShowcaseProject } from "@/services/types";

export async function GET(req: NextRequest) {
  const admin = getSupabaseAdmin({ optional: true });
  if (!admin) {
    return NextResponse.json({
      items: [],
      total: 0,
      page: 1,
      pageSize: 12,
      showcaseEnabled: false,
      backendConfigured: false,
    });
  }

  const { searchParams } = new URL(req.url);
  const search = (searchParams.get("search") ?? "").trim();
  const category = searchParams.get("category") ?? "All";
  const sort = searchParams.get("sort") === "featured" ? "featured" : "latest";
  const page = Math.max(1, Number(searchParams.get("page") ?? 1) || 1);
  const pageSize = Math.min(24, Math.max(1, Number(searchParams.get("pageSize") ?? 12) || 12));

  let query = admin
    .from("public_showcase_submissions")
    .select("*", { count: "exact" });

  if (category !== "All") {
    query = query.eq("category", category);
  }
  if (search) {
    query = query.or(
      `idea_title.ilike.%${search}%,description.ilike.%${search}%,category.ilike.%${search}%`
    );
  }
  if (sort === "featured") {
    query = query.order("featured", { ascending: false }).order("created_at", {
      ascending: false,
    });
  } else {
    query = query.order("created_at", { ascending: false });
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  const { data: rows, count, error } = await query.range(from, to);

  if (error) {
    return NextResponse.json(
      { error: "Failed to query showcase." },
      { status: 500 }
    );
  }

  const items: ShowcaseProject[] = [];
  for (const row of rows ?? []) {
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

    const thumb = publicFiles.find((f) => f.fileType === "image")?.url ?? null;

    items.push({
      id: row.id,
      slug: row.slug,
      submissionCode: row.submission_code,
      ideaTitle: row.idea_title,
      category: row.category as ShowcaseProject["category"],
      description: row.description,
      problemStatement: row.problem_statement,
      proposedSolution: row.proposed_solution,
      environmentalImpact: row.environmental_impact,
      prototypeStatus: row.prototype_status as ShowcaseProject["prototypeStatus"],
      projectUrl: row.project_url,
      participantName: row.participant_name,
      institution: row.institution,
      featured: row.featured,
      status: row.status,
      createdAt: row.created_at,
      thumbnailUrl: thumb,
      files: publicFiles,
    });
  }

  return NextResponse.json({
    items,
    total: count ?? items.length,
    page,
    pageSize,
    showcaseEnabled: true,
    backendConfigured: true,
  });
}
