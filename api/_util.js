/* Shared helpers for the serverless API (not a route — leading underscore). */

export function clientIp(req) {
  const xf = (req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  let ip = xf || req.socket?.remoteAddress || "";
  if (ip.startsWith("::ffff:")) ip = ip.slice(7); // IPv4-mapped IPv6
  if (ip === "::1") ip = "127.0.0.1";
  return ip;
}

const isPrivateIp = (ip) =>
  !ip ||
  ip === "127.0.0.1" ||
  ip.startsWith("10.") ||
  ip.startsWith("192.168.") ||
  /^172\.(1[6-9]|2\d|3[01])\./.test(ip) ||
  ip === "::1";

/* Coarse, server-side IP geolocation — NO browser prompt. Free ipapi.co. */
export async function geolocateIp(ip) {
  if (isPrivateIp(ip)) return { source: "ip", note: "local/private ip — no lookup" };
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 4000);
    const r = await fetch(`https://ipapi.co/${encodeURIComponent(ip)}/json/`, {
      signal: ctrl.signal,
      headers: { "User-Agent": "offers-page/1.0" }
    });
    clearTimeout(t);
    if (!r.ok) return { source: "ip", note: "lookup failed " + r.status };
    const d = await r.json();
    return {
      source: "ip",
      country: d.country_name || null,
      countryCode: d.country_code || null,
      region: d.region || null,
      city: d.city || null,
      postal: d.postal || null,
      lat: typeof d.latitude === "number" ? d.latitude : null,
      lng: typeof d.longitude === "number" ? d.longitude : null,
      org: d.org || null
    };
  } catch (err) {
    return { source: "ip", note: "lookup error: " + err.message };
  }
}

export function checkToken(req, res) {
  const token = req.query?.token || req.headers["x-admin-token"];
  if (token !== (process.env.ADMIN_TOKEN || "change-me")) {
    res.status(401).json({ ok: false, error: "bad or missing token" });
    return false;
  }
  return true;
}
