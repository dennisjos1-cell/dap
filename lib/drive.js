export function isSafeHttpUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return false;
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function extractDriveFileId(rawUrl) {
  if (!isSafeHttpUrl(rawUrl)) return null;
  const url = rawUrl.trim();
  const patterns = [
    /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i,
    /drive\.google\.com\/open\?[^#]*id=([a-zA-Z0-9_-]+)/i,
    /drive\.google\.com\/uc\?[^#]*id=([a-zA-Z0-9_-]+)/i,
    /docs\.google\.com\/(?:document|presentation|spreadsheets)\/d\/([a-zA-Z0-9_-]+)/i,
  ];
  for (const rx of patterns) {
    const m = url.match(rx);
    if (m && m[1]) return m[1];
  }
  return null;
}

export function extractYouTubeId(rawUrl) {
  if (!isSafeHttpUrl(rawUrl)) return null;
  try {
    const u = new URL(rawUrl.trim());
    const host = u.hostname.replace(/^www\./i, "").toLowerCase();
    if (host === "youtu.be") {
      const id = u.pathname.replace(/^\//, "").split("/")[0];
      return /^[a-zA-Z0-9_-]{6,20}$/.test(id) ? id : null;
    }
    if (host === "youtube.com" || host === "m.youtube.com") {
      if (u.pathname === "/watch") {
        const v = u.searchParams.get("v");
        return v && /^[a-zA-Z0-9_-]{6,20}$/.test(v) ? v : null;
      }
      const shortsMatch = u.pathname.match(/^\/(?:shorts|embed)\/([a-zA-Z0-9_-]{6,20})/i);
      if (shortsMatch) return shortsMatch[1];
    }
    return null;
  } catch {
    return null;
  }
}

export function getEmbedInfo(rawUrl) {
  if (!isSafeHttpUrl(rawUrl)) {
    return { type: "invalid", embedUrl: null, openUrl: null };
  }
  const clean = rawUrl.trim();
  const driveId = extractDriveFileId(clean);
  if (driveId) {
    return {
      type: "drive",
      fileId: driveId,
      embedUrl: `https://drive.google.com/file/d/${driveId}/preview`,
      openUrl: clean,
    };
  }
  const ytId = extractYouTubeId(clean);
  if (ytId) {
    return {
      type: "youtube",
      fileId: ytId,
      embedUrl: `https://www.youtube.com/embed/${ytId}`,
      openUrl: clean,
    };
  }
  return {
    type: "external",
    fileId: null,
    embedUrl: null,
    openUrl: clean,
  };
}
