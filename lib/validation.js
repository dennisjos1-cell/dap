export function normalizeEnrollment(value) {
  return String(value || "").trim().toUpperCase();
}

export function isValidPin(pin) {
  return /^\d{4,6}$/.test(String(pin || "").trim());
}

export function isValidOtp(code) {
  return /^\d{6}$/.test(String(code || "").trim());
}

export function isValidMonth(month) {
  if (!/^\d{4}-\d{2}$/.test(String(month || ""))) return false;
  const m = Number(String(month).slice(5, 7));
  return m >= 1 && m <= 12;
}

export function currentMonthKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export function formatMonthLabel(monthKey) {
  if (!isValidMonth(monthKey)) return String(monthKey || "");
  const [y, m] = monthKey.split("-").map(Number);
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}

export function formatDateShort(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export function formatDateTime(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function safeText(value, maxLen = 500) {
  if (value === null || value === undefined) return "";
  return String(value).trim().slice(0, maxLen);
}

export function safeInt(value, fallback = 0, min = 0, max = 100000000) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim());
}

export function safeStringArray(val, allowed = null, maxItems = 20) {
  if (!Array.isArray(val)) return [];
  const cleaned = val
    .map((x) => String(x || "").trim())
    .filter(Boolean)
    .filter((x) => (allowed ? allowed.includes(x) : true));
  return Array.from(new Set(cleaned)).slice(0, maxItems);
}

export function previousMonthKey(monthKey) {
  if (!isValidMonth(monthKey)) return currentMonthKey();
  const [y, m] = monthKey.split("-").map(Number);
  const d = new Date(y, m - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
