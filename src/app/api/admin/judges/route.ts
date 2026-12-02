import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getStaffSession } from "@/lib/supabase/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

const createJudgeSchema = z.object({
  email: z.string().email(),
  fullName: z.string().trim().min(2).max(120),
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

  const parsed = createJudgeSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid judge input" }, { status: 400 });
  }

  const { data: invited, error: inviteErr } = await admin.auth.admin.inviteUserByEmail(
    parsed.data.email
  );

  if (inviteErr || !invited.user) {
    return NextResponse.json(
      { error: inviteErr?.message ?? "Failed to invite judge" },
      { status: 400 }
    );
  }

  const { error: profErr } = await admin.from("profiles").upsert({
    id: invited.user.id,
    full_name: parsed.data.fullName,
    role: "judge",
  });

  if (profErr) {
    return NextResponse.json({ error: "Failed to assign judge profile" }, { status: 500 });
  }

  await admin.from("audit_log").insert({
    actor_id: staff.userId,
    actor_role: staff.role,
    action: "judge.invite",
    target_type: "profile",
    target_id: invited.user.id,
    metadata: { email: parsed.data.email },
  });

  return NextResponse.json({ ok: true, judgeId: invited.user.id });
}
