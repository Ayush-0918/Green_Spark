import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getStaffSession } from "@/lib/supabase/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type { Database } from "@/lib/supabase/types";

const moderateSchema = z.object({
  submissionId: z.string().uuid(),
  status: z.enum(["pending", "approved", "rejected", "shortlisted", "winner"]),
  featured: z.boolean().optional(),
  internalNotes: z.string().max(2000).optional(),
});

export async function GET() {
  const staff = await getStaffSession();
  if (!staff || staff.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ error: "BACKEND_NOT_CONFIGURED" }, { status: 503 });
  }

  const { data: submissions, error } = await admin
    .from("submissions")
    .select("*")
    .eq("upload_completed", true)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }

  const { data: evals } = await admin
    .from("evaluations")
    .select("submission_id, total_score");

  const evalMap = new Map<string, number[]>();
  for (const ev of evals ?? []) {
    const list = evalMap.get(ev.submission_id) ?? [];
    list.push(ev.total_score);
    evalMap.set(ev.submission_id, list);
  }

  const enriched = (submissions ?? []).map((s) => {
    const scores = evalMap.get(s.id) ?? [];
    const avg =
      scores.length > 0
        ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10
        : null;
    return {
      ...s,
      averageScore: avg,
      evaluationCount: scores.length,
    };
  });

  return NextResponse.json({ submissions: enriched });
}

export async function PATCH(req: NextRequest) {
  const staff = await getStaffSession();
  if (!staff || staff.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ error: "BACKEND_NOT_CONFIGURED" }, { status: 503 });
  }

  const parsed = moderateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { submissionId, status, featured, internalNotes } = parsed.data;
  const updatePayload: Database["public"]["Tables"]["submissions"]["Update"] = { status };
  if (typeof featured === "boolean") updatePayload.featured = featured;
  if (typeof internalNotes === "string") updatePayload.internal_notes = internalNotes;

  const { error } = await admin
    .from("submissions")
    .update(updatePayload)
    .eq("id", submissionId);

  if (error) {
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }

  await admin.from("audit_log").insert({
    actor_id: staff.userId,
    actor_role: staff.role,
    action: "submission.moderate",
    target_type: "submission",
    target_id: submissionId,
    metadata: { status, featured: featured ?? null },
  });

  return NextResponse.json({ ok: true });
}
