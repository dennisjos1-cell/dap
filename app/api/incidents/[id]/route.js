import { NextResponse } from "next/server";
import { requireAuth } from "../../../../lib/session";
import { getSupabaseAdmin } from "../../../../lib/supabase";
import { safeText } from "../../../../lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request, { params }) {
  const { errorResponse } = await requireAuth(request, ["coordinator", "head"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const patch = {};
    if (body.status && ["open", "resolved"].includes(body.status)) {
      patch.status = body.status;
      patch.resolved_at = body.status === "resolved" ? new Date().toISOString() : null;
    }
    if (body.resolution !== undefined) patch.resolution = safeText(body.resolution, 1200) || null;

    const db = getSupabaseAdmin();
    const { error } = await db.from("incidents").update(patch).eq("id", params?.id);
    if (error) throw error;
    return NextResponse.json({ message: "Incident updated." });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Unable to update incident." }, { status: 500 });
  }
}
