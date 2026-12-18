import { NextResponse } from "next/server";
import { isStaff, requireAuth } from "../../../lib/session";
import { getSupabaseAdmin } from "../../../lib/supabase";
import { safeText } from "../../../lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BRAND_SAFETY_SYSTEM = `
You are the official content brainstorming assistant for the Digital Assistantship Program (DAP) at IBS Hyderabad (IFHE University).
STRICT BRAND SAFETY RULES:
- Everything must be positive, aspirational, witty or engaging, and respectful of the college, students, faculty, alumni, and guest speakers.
- NEVER suggest negativity, gossip, roasting faculty/administration, vulgarity, profanity, indecent themes, or explicit content.
- NEVER touch polarizing politics, religion, caste, or content that could offend any belief system.
- Keep context grounded in MBA campus life, placements, conferences, MDPs, guest speakers, canteen/campus moments, alumni stories, and IBSAT entrance exam promotion (Oct–Dec).
`.trim();

export async function GET(request) {
  const { session, errorResponse } = await requireAuth(request);
  if (errorResponse) return errorResponse;

  try {
    const db = getSupabaseAdmin();
    let query = db
      .from("ai_idea_logs")
      .select("id, member_id, author_label, tool_type, prompt_summary, output_text, created_at")
      .order("created_at", { ascending: false })
      .limit(20);

    if (!isStaff(session)) {
      query = query.eq("member_id", session.memberId);
    }

    const { data, error } = await query;
    if (error) throw error;

    return NextResponse.json({
      gemini_configured: Boolean((process.env.GEMINI_API_KEY || "").trim()),
      model: (process.env.GEMINI_MODEL || "gemini-2.5-flash").trim(),
      history: data || [],
    });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Unable to load AI history." }, { status: 500 });
  }
}

export async function POST(request) {
  const { session, errorResponse } = await requireAuth(request);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const toolType = ["video_ideas", "captions", "safety_check", "hq_summary"].includes(body.tool_type)
      ? body.tool_type
      : "video_ideas";

    if (toolType === "hq_summary" && !isStaff(session)) {
      return NextResponse.json(
        { error: "Only DAP Heads and Coordinator can draft HQ updates." },
        { status: 403 }
      );
    }

    const topic = safeText(body.topic, 1500);
    const category = safeText(body.category, 80) || "Campus Life";
    const platform = safeText(body.platform, 80) || "Instagram Reel";

    if (!topic) {
      return NextResponse.json({ error: "Please enter a brief topic, script, or summary." }, { status: 400 });
    }

    const apiKey = (process.env.GEMINI_API_KEY || "").trim();
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "GEMINI_API_KEY is not configured on Vercel yet. You can still use the 'Copy Prompt & Open Gemini' button right below, or add your free Google AI Studio key in Vercel Environment Variables.",
        },
        { status: 503 }
      );
    }

    const db = getSupabaseAdmin();
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    let rateQuery = db
      .from("ai_idea_logs")
      .select("id", { count: "exact", head: true })
      .gte("created_at", oneHourAgo);
    if (session.memberId) {
      rateQuery = rateQuery.eq("member_id", session.memberId);
    } else {
      rateQuery = rateQuery.is("member_id", null);
    }
    const { count: recentCalls } = await rateQuery;
    if ((recentCalls || 0) >= 25) {
      return NextResponse.json(
        { error: "Hourly Idea Studio limit reached (25 requests/hour). Try again shortly or use 'Open in Gemini'." },
        { status: 429 }
      );
    }

    let userPrompt = "";
    if (toolType === "video_ideas") {
      userPrompt = `Generate 5 fresh, brand-safe short-form video ideas for IBS Hyderabad.\nCategory: ${category}\nPrimary Platform: ${platform}\nBrief/Context: ${topic}\n\nFor each idea provide:\n1. Scroll-stopping Hook (first 2 seconds)\n2. Quick 30–45 sec Shot List (smartphone/iPhone friendly)\n3. Suggested Audio/Vibe\n4. Call-to-Action (CTA)`;
    } else if (toolType === "captions") {
      userPrompt = `Write tailored, ready-to-paste captions and relevant hashtags for this IBS Hyderabad post:\nContext: ${topic}\nCategory: ${category}\n\nProvide separate polished versions for:\n- Instagram\n- YouTube Shorts\n- LinkedIn\n- X (Twitter)\n- Threads\n- Reddit (helpful, non-salesy community tone)`;
    } else if (toolType === "safety_check") {
      userPrompt = `Review the following draft script/caption for IBS Hyderabad official social media channels.\nContent to check:\n---\n${topic}\n---\n\nEvaluate against:\n1. Positive college reputation\n2. Zero vulgarity/profanity/indecency\n3. Respectful of all belief systems/religions/cultures\n4. Professionalism & factual safety\n\nOutput:\n- Overall Verdict: SAFE / NEEDS TWEAKS / DO NOT POST\n- Flagged Risks (if any)\n- Safer Polished Rewrite`;
    } else {
      userPrompt = `Turn these raw monthly DAP updates/metrics into:\n1. A crisp WhatsApp status message for the HQ / VP of Marketing group (bullet points, executive tone, zero internal complaints)\n2. A 6-slide PPT outline with clear titles & talking points for the student presentation.\n\nUpdates:\n${topic}`;
    }

    const model = (process.env.GEMINI_MODEL || "gemini-2.5-flash").trim();
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const aiRes = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: BRAND_SAFETY_SYSTEM }] },
        contents: [{ role: "user", parts: [{ text: userPrompt }] }],
        generationConfig: { temperature: 0.75, maxOutputTokens: 1600 },
      }),
    });

    const aiJson = await aiRes.json().catch(() => ({}));
    if (!aiRes.ok) {
      const apiMsg = aiJson?.error?.message || `Gemini API returned status ${aiRes.status}`;
      return NextResponse.json({ error: `Gemini error: ${apiMsg}` }, { status: 502 });
    }

    const outputText =
      aiJson?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || "")
        .join("\n")
        .trim() || "";

    if (!outputText) {
      return NextResponse.json(
        { error: "Gemini did not return text for this prompt. Please rephrase and try again." },
        { status: 502 }
      );
    }

    await db.from("ai_idea_logs").insert({
      member_id: session.memberId || null,
      author_label: session.fullName,
      tool_type: toolType,
      prompt_summary: topic.slice(0, 180),
      output_text: outputText,
    });

    return NextResponse.json({ output: outputText, model });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Unable to generate AI output." }, { status: 500 });
  }
}
