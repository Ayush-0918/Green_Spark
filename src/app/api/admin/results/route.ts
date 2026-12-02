import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getStaffSession } from "@/lib/supabase/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

const publishResultsSchema = z.object({
  confirmed: z.literal(true, {
    message: "Explicit admin confirmation is required to publish results.",
  }),
  winnerId: z.string().uuid(),
  firstRunnerUpId: z.string().uuid(),
  secondRunnerUpId: z.string().uuid(),
  publishNow: z.boolean().default(false),
});

export async function POST(req: NextRequest) {
  const staff = await getStaffSession();
  if (!staff || staff.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ error: "BACKEND_NOT_CONFIGURED" }, { status: 503 });
  }

  const parsed = publishResultsSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "CONFIRMATION_REQUIRED", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { winnerId, firstRunnerUpId, secondRunnerUpId, publishNow } = parsed.data;
  if (new Set([winnerId, firstRunnerUpId, secondRunnerUpId]).size !== 3) {
    return NextResponse.json(
      { error: "Each rank must reference a distinct submission." },
      { status: 400 }
    );
  }

  const rows = [
    { rank: "winner" as const, submission_id: winnerId, confirmed_by: staff.userId },
    {
      rank: "first_runner_up" as const,
      submission_id: firstRunnerUpId,
      confirmed_by: staff.userId,
    },
    {
      rank: "second_runner_up" as const,
      submission_id: secondRunnerUpId,
      confirmed_by: staff.userId,
    },
  ];

  const { error } = await admin
    .from("results")
    .upsert(rows, { onConflict: "rank" });

  if (error) {
    return NextResponse.json({ error: "Failed to save results" }, { status: 500 });
  }

  if (publishNow) {
    await admin
      .from("event_settings")
      .update({ results_published: true })
      .eq("id", true);
  }

  await admin.from("audit_log").insert({
    actor_id: staff.userId,
    actor_role: staff.role,
    action: publishNow ? "results.publish" : "results.confirm_draft",
    target_type: "results",
    target_id: "official",
    metadata: { winnerId, firstRunnerUpId, secondRunnerUpId, publishNow },
  });

  return NextResponse.json({ ok: true });
}
