import { NextResponse } from "next/server";
import { requireAuth } from "../../../lib/session";
import { getSupabaseAdmin } from "../../../lib/supabase";
import { PLATFORMS } from "../../../lib/constants";
import { isSafeHttpUrl } from "../../../lib/drive";
import { currentMonthKey, isValidMonth, safeInt, safeText } from "../../../lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const { errorResponse } = await requireAuth(request, ["coordinator", "head"]);
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const monthParam = searchParams.get("month");
    const db = getSupabaseAdmin();

    let query = db.from("social_metrics").select("*").order("metric_month", { ascending: false });
    if (monthParam && isValidMonth(monthParam)) {
      query = query.eq("metric_month", monthParam);
    }

    const { data, error } = await query.limit(200);
    if (error) throw error;
    return NextResponse.json({ metrics: data || [] });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Unable to fetch social metrics." }, { status: 500 });
  }
}

export async function POST(request) {
  const { session, errorResponse } = await requireAuth(request, ["coordinator", "head"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const metricMonth = isValidMonth(body.metric_month) ? body.metric_month : currentMonthKey();
    const platform = body.platform;

    if (!PLATFORMS.includes(platform)) {
      return NextResponse.json({ error: "Please choose a valid platform." }, { status: 400 });
    }
    const topUrl = safeText(body.top_post_url, 500);
    if (topUrl && !isSafeHttpUrl(topUrl)) {
      return NextResponse.json({ error: "Top post URL must start with https://." }, { status: 400 });
    }

    const db = getSupabaseAdmin();
    const { data, error } = await db
      .from("social_metrics")
      .upsert(
        {
          metric_month: metricMonth,
          platform,
          followers: safeInt(body.followers, 0),
          net_new_followers: safeInt(body.net_new_followers, 0, -1000000, 100000000),
          posts_count: safeInt(body.posts_count, 0),
          total_views: safeInt(body.total_views, 0),
          total_engagements: safeInt(body.total_engagements, 0),
          top_post_title: safeText(body.top_post_title, 200) || null,
          top_post_url: topUrl || null,
          recorded_by: session.fullName,
        },
        { onConflict: "metric_month,platform" }
      )
      .select("*")
      .single();

    if (error) throw error;
    return NextResponse.json({ metric: data, message: `${platform} metrics saved for ${metricMonth}.` });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Unable to save metrics." }, { status: 500 });
  }
}
