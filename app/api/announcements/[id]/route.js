import { NextResponse } from "next/server";
import { requireAuth } from "../../../../lib/session";
import { getSupabaseAdmin } from "../../../../lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(request, { params }) {
  const { errorResponse } = await requireAuth(request, ["coordinator"]);
  if (errorResponse) return errorResponse;

  try {
    const db = getSupabaseAdmin();
    const { error } = await db.from("announcements").delete().eq("id", params?.id);
    if (error) throw error;
    return NextResponse.json({ message: "Notice deleted." });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Unable to delete notice." }, { status: 500 });
  }
}
