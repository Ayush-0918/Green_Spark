import { NextResponse } from "next/server";
import { getStaffSession } from "@/lib/supabase/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { buildCsv } from "@/lib/security/csv";

export async function GET() {
  const staff = await getStaffSession();
  if (!staff || staff.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ error: "BACKEND_NOT_CONFIGURED" }, { status: 503 });
  }

  const { data: rows, error } = await admin
    .from("submissions")
    .select("*")
    .eq("upload_completed", true)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: "Export failed" }, { status: 500 });
  }

  await admin.from("audit_log").insert({
    actor_id: staff.userId,
    actor_role: staff.role,
    action: "submissions.export_csv",
    target_type: "submissions",
    target_id: "all",
    metadata: { count: (rows ?? []).length },
  });

  const headers = [
    "Submission Code",
    "Participant Name",
    "Email",
    "Phone",
    "Institution",
    "Department",
    "Course",
    "Academic Year",
    "Roll Number",
    "Title",
    "Category",
    "Prototype Status",
    "Public Consent",
    "Status",
    "Featured",
    "Created At",
  ];

  const csvRows = (rows ?? []).map((r) => [
    r.submission_code,
    r.participant_name,
    r.email,
    r.phone,
    r.institution,
    r.department,
    r.course,
    r.academic_year,
    r.roll_number,
    r.idea_title,
    r.category,
    r.prototype_status,
    r.public_showcase_consent ? "Yes" : "No",
    r.status,
    r.featured ? "Yes" : "No",
    r.created_at,
  ]);

  const csv = buildCsv(headers, csvRows);

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="green-spark-2026-submissions.csv"',
      "Cache-Control": "no-store",
    },
  });
}
