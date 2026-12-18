import { NextResponse } from "next/server";
import { requireAuth } from "../../../lib/session";
import { getSupabaseAdmin } from "../../../lib/supabase";
import { fetchMembersMap, pickMemberSummary } from "../../../lib/members-map";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const { errorResponse } = await requireAuth(request, ["coordinator"]);
  if (errorResponse) return errorResponse;

  try {
    const db = getSupabaseAdmin();
    const [resetsRes, membersMap] = await Promise.all([
      db
        .from("pin_reset_requests")
        .select("id, member_id, enrollment_no, status, student_note, code_expires_at, verify_attempts, requested_at, approved_at, used_at")
        .order("requested_at", { ascending: false })
        .limit(60),
      fetchMembersMap(db),
    ]);

    if (resetsRes.error) throw resetsRes.error;

    const now = Date.now();
    const rows = (resetsRes.data || []).map((r) => {
      const expired =
        r.status === "code_issued" &&
        r.code_expires_at &&
        new Date(r.code_expires_at).getTime() < now;
      return {
        ...r,
        status: expired ? "expired" : r.status,
        member: pickMemberSummary(membersMap, r.member_id),
      };
    });

    return NextResponse.json({ requests: rows });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Unable to load PIN reset requests." },
      { status: 500 }
    );
  }
}
