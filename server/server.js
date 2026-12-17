/* =========================================================
   Offers page — visit/location backend
   - Serves the static site (../ )
   - POST /api/visits   : saves a visit record (from the browser)
   - GET  /api/visits   : lists saved visits (protect this!)
   - GET  /api/stats    : quick summary grouped by store/city
   Data is appended to data/visits.jsonl (one JSON object per line).

   No database needed. For production, put this behind HTTPS
   (a reverse proxy like Nginx/Caddy, or a host that gives you TLS).
   ========================================================= */
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SITE_DIR = path.join(__dirname, "..");
const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "visits.jsonl");

const PORT = process.env.PORT || 3001;
/* Simple admin token for reading data back. Change this!
   Read with:  GET /api/visits?token=change-me               */
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || "change-me";

fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, "");

const app = express();
app.set("trust proxy", true); // so req.ip reflects the real client behind a proxy
app.use(express.json({ limit: "32kb" }));

/* -------- helpers -------- */
function clientIp(req) {
  const xf = (req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  let ip = xf || req.ip || req.socket.remoteAddress || "";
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

/* Coarse, server-side IP geolocation — NO browser prompt.
   Uses the free ipapi.co service. City-level accuracy only.    */
async function geolocateIp(ip) {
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

/* -------- API -------- */

// Save a visit. The browser sends { visitorId, precise?: {...} }.
// IP geolocation is added here on the server, with no prompt.
app.post("/api/visits", async (req, res) => {
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const ip = clientIp(req);
  const ipGeo = await geolocateIp(ip);

  const record = {
    receivedAt: new Date().toISOString(),
    ip,
    ipGeo,
    visitorId: typeof body.visitorId === "string" ? body.visitorId.slice(0, 64) : null,
    page: typeof body.page === "string" ? body.page.slice(0, 200) : null,
    referrer: typeof body.referrer === "string" ? body.referrer.slice(0, 300) : null,
    language: typeof body.language === "string" ? body.language.slice(0, 40) : null,
    userAgent: (req.headers["user-agent"] || "").slice(0, 400),
    // Present only if the visitor opted in to precise location:
    precise: body.precise && typeof body.precise === "object" ? {
      lat: Number(body.precise.lat),
      lng: Number(body.precise.lng),
      accuracyMeters: Number(body.precise.accuracyMeters) || null,
      nearestStoreId: body.precise.nearestStoreId || null,
      nearestStoreDistanceMeters: Number(body.precise.nearestStoreDistanceMeters) || null,
      insideGeofences: Array.isArray(body.precise.insideGeofences) ? body.precise.insideGeofences : []
    } : null
  };

  fs.appendFile(DATA_FILE, JSON.stringify(record) + "\n", (err) => {
    if (err) {
      console.error("write failed:", err);
      return res.status(500).json({ ok: false });
    }
    res.json({ ok: true, ipGeo }); // return coarse geo so the page can greet by city
  });
});

function readRecords() {
  const raw = fs.readFileSync(DATA_FILE, "utf8").trim();
  if (!raw) return [];
  return raw.split("\n").map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
}

function requireToken(req, res) {
  const token = req.query.token || req.headers["x-admin-token"];
  if (token !== ADMIN_TOKEN) {
    res.status(401).json({ ok: false, error: "bad or missing token" });
    return false;
  }
  return true;
}

// List saved visits (newest first). Protect with ?token=...
app.get("/api/visits", (req, res) => {
  if (!requireToken(req, res)) return;
  const limit = Math.min(Number(req.query.limit) || 200, 2000);
  res.json(readRecords().reverse().slice(0, limit));
});

// Quick summary: counts by city and by nearest store.
app.get("/api/stats", (req, res) => {
  if (!requireToken(req, res)) return;
  const recs = readRecords();
  const byCity = {}, byStore = {}, visitors = new Set();
  for (const r of recs) {
    if (r.visitorId) visitors.add(r.visitorId);
    const city = r.ipGeo?.city || "unknown";
    byCity[city] = (byCity[city] || 0) + 1;
    const store = r.precise?.nearestStoreId || "—";
    byStore[store] = (byStore[store] || 0) + 1;
  }
  res.json({ totalVisits: recs.length, uniqueVisitors: visitors.size, byCity, byNearestStore: byStore });
});

/* -------- static site -------- */
app.use(express.static(SITE_DIR));

app.listen(PORT, () => {
  console.log(`\n  Offers site + API running:  http://localhost:${PORT}`);
  console.log(`  Visits data file:           ${DATA_FILE}`);
  console.log(`  Read data:                  http://localhost:${PORT}/api/visits?token=${ADMIN_TOKEN}`);
  console.log(`  Stats:                      http://localhost:${PORT}/api/stats?token=${ADMIN_TOKEN}\n`);
});
