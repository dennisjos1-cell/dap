export async function fetchMembersMap(db) {
  const { data, error } = await db
    .from("members")
    .select("id, enrollment_no, full_name, email, phone, year, role, head_portfolio, status, has_iphone, device_model, skills");

  if (error) {
    throw new Error(`Failed to load member directory: ${error.message}`);
  }
  const map = new Map();
  for (const row of data || []) {
    map.set(row.id, row);
  }
  return map;
}

export function pickMemberSummary(map, id) {
  if (!id) return null;
  const m = map.get(id);
  if (!m) return null;
  return {
    id: m.id,
    enrollment_no: m.enrollment_no,
    full_name: m.full_name,
    year: m.year,
    role: m.role,
    head_portfolio: m.head_portfolio,
    status: m.status,
    phone: m.phone || null,
    has_iphone: m.has_iphone,
  };
}
