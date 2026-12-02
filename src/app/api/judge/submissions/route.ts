import { NextResponse } from "next/server";
import { getStaffSession } from "@/lib/supabase/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

/**
 * Returns completed submissions for evaluation, along with ONLY the
 * authenticated judge's own evaluations (never another judge's remarks).
 * Contact PII (email, phone, roll_number) is omitted for judges.
 */
export async function GET() {
  const staff = await getStaffSession();
  if (!staff || (staff.role !== "judge" && staff.role !== "admin")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const admin = getSupabaseAdmin({ optional: true });
  if (!admin) {
    return NextResponse.json({ error: "BACKEND_NOT_CONFIGURED" }, { status: 503 });
  }

  const { data: submissions, error } = await admin
    .from("submissions")
    .select(
      "id, submission_code, participant_name, institution, department, course, academic_year, idea_title, category, description, problem_statement, proposed_solution, environmental_impact, prototype_status, project_url, status, featured, created_at"
    )
    .eq("upload_completed", true)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }

  const { data: myEvals } = await admin
    .from("evaluations")
    .select(
      "id, submission_id, judge_id, practicality_score, environmental_impact_score, creativity_score, presentation_score, total_score, remarks, evaluated_at"
    )
    .eq("judge_id", staff.userId);

  const { data: files } = await admin
    .from("submission_files")
    .select("id, submission_id, original_filename, file_type, mime_type, file_size")
    .eq("upload_status", "complete");

  return NextResponse.json({
    submissions: submissions ?? [],
    myEvaluations: myEvals ?? [],
    files: files ?? [],
  });
}
