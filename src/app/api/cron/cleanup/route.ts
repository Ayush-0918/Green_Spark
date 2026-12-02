import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export async function POST(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");
  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = getSupabaseAdmin({ optional: true });
  if (!admin) {
    return NextResponse.json({ error: "BACKEND_NOT_CONFIGURED" }, { status: 503 });
  }

  const cutoff = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();

  const { data: stale } = await admin
    .from("submissions")
    .select("id")
    .eq("upload_completed", false)
    .lt("created_at", cutoff);

  let removedSubmissions = 0;
  let removedFiles = 0;

  for (const row of stale ?? []) {
    const { data: files } = await admin
      .from("submission_files")
      .select("storage_path")
      .eq("submission_id", row.id);

    const paths = (files ?? []).map((f) => f.storage_path);
    if (paths.length > 0) {
      await admin.storage.from("submission-files").remove(paths);
      removedFiles += paths.length;
    }

    await admin.from("submissions").delete().eq("id", row.id);
    removedSubmissions += 1;
  }

  return NextResponse.json({ ok: true, removedSubmissions, removedFiles });
}

export async function GET(req: NextRequest) {
  return POST(req);
}
