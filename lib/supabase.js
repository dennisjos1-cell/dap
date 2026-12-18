import { createClient } from "@supabase/supabase-js";

let cachedClient = null;
let cachedKey = "";

export function getSupabaseAdmin() {
  const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();

  if (!url || !serviceKey) {
    throw new Error(
      "Database environment variables are missing. Please set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Vercel (or .env.local)."
    );
  }

  const fingerprint = `${url}|${serviceKey.slice(0, 12)}`;
  if (!cachedClient || cachedKey !== fingerprint) {
    cachedClient = createClient(url, serviceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
    cachedKey = fingerprint;
  }
  return cachedClient;
}

export async function getSetting(key, fallback) {
  const db = getSupabaseAdmin();
  const { data, error } = await db
    .from("portal_settings")
    .select("value")
    .eq("id", key)
    .maybeSingle();

  if (error || !data || data.value === null || data.value === undefined) {
    return fallback;
  }
  return data.value;
}
