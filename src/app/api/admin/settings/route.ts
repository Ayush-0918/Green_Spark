import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getStaffSession } from "@/lib/supabase/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type { Database } from "@/lib/supabase/types";

const settingsPatchSchema = z.object({
  submissionOpen: z.boolean().optional(),
  submissionDeadline: z.string().datetime({ offset: true }).optional(),
  publicShowcaseEnabled: z.boolean().optional(),
  evaluationsLocked: z.boolean().optional(),
  resultsPublished: z.boolean().optional(),
});

export async function GET() {
  const admin = getSupabaseAdmin({ optional: true });
  if (!admin) {
    return NextResponse.json({ error: "BACKEND_NOT_CONFIGURED" }, { status: 503 });
  }

  const { data } = await admin
    .from("event_settings")
    .select("*")
    .eq("id", true)
    .maybeSingle();

  return NextResponse.json({ settings: data });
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

  const parsed = settingsPatchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid settings payload" }, { status: 400 });
  }

  const patch: Database["public"]["Tables"]["event_settings"]["Update"] = {};
  if (typeof parsed.data.submissionOpen === "boolean")
    patch.submission_open = parsed.data.submissionOpen;
  if (typeof parsed.data.submissionDeadline === "string")
    patch.submission_deadline = parsed.data.submissionDeadline;
  if (typeof parsed.data.publicShowcaseEnabled === "boolean")
    patch.public_showcase_enabled = parsed.data.publicShowcaseEnabled;
  if (typeof parsed.data.evaluationsLocked === "boolean")
    patch.evaluations_locked = parsed.data.evaluationsLocked;
  if (typeof parsed.data.resultsPublished === "boolean")
    patch.results_published = parsed.data.resultsPublished;

  const { error } = await admin
    .from("event_settings")
    .update(patch)
    .eq("id", true);

  if (error) {
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 });
  }

  await admin.from("audit_log").insert({
    actor_id: staff.userId,
    actor_role: staff.role,
    action: "event_settings.update",
    target_type: "event_settings",
    target_id: "singleton",
    metadata: patch as Record<string, boolean | string>,
  });

  return NextResponse.json({ ok: true });
}
