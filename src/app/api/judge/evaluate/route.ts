import { NextRequest, NextResponse } from "next/server";
import { getStaffSession } from "@/lib/supabase/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { evaluationSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const staff = await getStaffSession();
  if (!staff || (staff.role !== "judge" && staff.role !== "admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ error: "BACKEND_NOT_CONFIGURED" }, { status: 503 });
  }

  const parsed = evaluationSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { data: settings } = await admin
    .from("event_settings")
    .select("evaluations_locked")
    .eq("id", true)
    .maybeSingle();

  if (settings?.evaluations_locked) {
    return NextResponse.json(
      { error: "EVALUATIONS_LOCKED", message: "Evaluations are locked by admin." },
      { status: 403 }
    );
  }

  const { submissionId, practicalityScore, environmentalImpactScore, creativityScore, presentationScore, remarks } =
    parsed.data;

  const { error } = await admin.from("evaluations").upsert(
    {
      submission_id: submissionId,
      judge_id: staff.userId,
      practicality_score: practicalityScore,
      environmental_impact_score: environmentalImpactScore,
      creativity_score: creativityScore,
      presentation_score: presentationScore,
      remarks: remarks ?? "",
      evaluated_at: new Date().toISOString(),
    },
    { onConflict: "submission_id,judge_id" }
  );

  if (error) {
    return NextResponse.json({ error: "Failed to save evaluation" }, { status: 500 });
  }

  await admin.from("audit_log").insert({
    actor_id: staff.userId,
    actor_role: staff.role,
    action: "evaluation.upsert",
    target_type: "submission",
    target_id: submissionId,
    metadata: {
      total:
        practicalityScore +
        environmentalImpactScore +
        creativityScore +
        presentationScore,
    },
  });

  return NextResponse.json({ ok: true });
}
