import { NextResponse, connection } from "next/server";

export async function GET() {
  await connection();
  const nowMs = Date.now();
  return NextResponse.json(
    { nowMs, iso: new Date(nowMs).toISOString() },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
      },
    }
  );
}
