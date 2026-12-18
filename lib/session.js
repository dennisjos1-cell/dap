import crypto from "crypto";
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "./supabase";

export const SESSION_COOKIE_NAME = "dap_portal_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getSessionSecret() {
  const secret = (process.env.SESSION_SECRET || "").trim();
  if (!secret || secret.length < 16) {
    throw new Error(
      "SESSION_SECRET is missing or too short. Set a random 32+ character SESSION_SECRET in Vercel environment variables."
    );
  }
  return secret;
}

function base64UrlEncode(input) {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function base64UrlDecode(str) {
  let padded = str.replace(/-/g, "+").replace(/_/g, "/");
  while (padded.length % 4) padded += "=";
  return Buffer.from(padded, "base64").toString("utf8");
}

function signPayload(encodedPayload) {
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(encodedPayload)
    .digest("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

export function createSessionToken(payload) {
  const nowSec = Math.floor(Date.now() / 1000);
  const fullPayload = {
    ...payload,
    iat: nowSec,
    exp: nowSec + SESSION_TTL_SECONDS,
  };
  const encoded = base64UrlEncode(JSON.stringify(fullPayload));
  const signature = signPayload(encoded);
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token) {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  try {
    const expectedSig = signPayload(encoded);
    const a = Buffer.from(providedSig, "utf8");
    const b = Buffer.from(expectedSig, "utf8");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }
    const parsed = JSON.parse(base64UrlDecode(encoded));
    const nowSec = Math.floor(Date.now() / 1000);
    if (!parsed || typeof parsed.exp !== "number" || parsed.exp < nowSec) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function parseCookieHeader(request) {
  const header = request.headers.get("cookie") || "";
  const map = {};
  for (const chunk of header.split(";")) {
    const idx = chunk.indexOf("=");
    if (idx === -1) continue;
    const key = chunk.slice(0, idx).trim();
    const val = chunk.slice(idx + 1).trim();
    if (key) {
      try {
        map[key] = decodeURIComponent(val);
      } catch {
        map[key] = val;
      }
    }
  }
  return map;
}

export function setSessionCookie(response, token) {
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearSessionCookie(response) {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getActiveSession(request) {
  const cookies = parseCookieHeader(request);
  const rawToken = cookies[SESSION_COOKIE_NAME];
  if (!rawToken) return null;

  const tokenData = verifySessionToken(rawToken);
  if (!tokenData) return null;

  if (tokenData.role === "coordinator") {
    return {
      role: "coordinator",
      memberId: null,
      enrollmentNo: "COORDINATOR",
      fullName: "DAP Coordinator",
      email: tokenData.email || process.env.COORDINATOR_EMAIL || "coordinator@ibsindia.org",
      year: null,
      headPortfolio: null,
    };
  }

  // Re-check live member status and role in Supabase so resigned/demoted accounts lose access immediately
  const db = getSupabaseAdmin();
  const { data: member, error } = await db
    .from("members")
    .select("id, enrollment_no, full_name, email, phone, year, role, head_portfolio, status")
    .eq("id", tokenData.memberId)
    .maybeSingle();

  if (error || !member || member.status !== "active") {
    return null;
  }

  return {
    role: member.role, // 'student' | 'head'
    memberId: member.id,
    enrollmentNo: member.enrollment_no,
    fullName: member.full_name,
    email: member.email,
    phone: member.phone,
    year: member.year,
    headPortfolio: member.head_portfolio,
  };
}

export async function requireAuth(request, allowedRoles = null) {
  try {
    const session = await getActiveSession(request);
    if (!session) {
      return {
        errorResponse: NextResponse.json(
          { error: "Please sign in to continue." },
          { status: 401 }
        ),
        session: null,
      };
    }
    if (allowedRoles && !allowedRoles.includes(session.role)) {
      return {
        errorResponse: NextResponse.json(
          { error: "You do not have permission to perform this action." },
          { status: 403 }
        ),
        session: null,
      };
    }
    return { session, errorResponse: null };
  } catch (err) {
    return {
      errorResponse: NextResponse.json(
        { error: err.message || "Authentication configuration error." },
        { status: 500 }
      ),
      session: null,
    };
  }
}

export function isStaff(session) {
  return session && (session.role === "coordinator" || session.role === "head");
}

export function isCoordinator(session) {
  return session && session.role === "coordinator";
}
