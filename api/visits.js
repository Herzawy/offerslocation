/* /api/visits
   POST  -> save a visit (adds server-side IP geolocation, no prompt)
   GET   -> list saved visits, newest first (requires ?token=ADMIN_TOKEN) */
import { append, list } from "./_db.js";
import { clientIp, geolocateIp, checkToken } from "./_util.js";

export default async function handler(req, res) {
  if (req.method === "POST") {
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
      precise: body.precise && typeof body.precise === "object" ? {
        lat: Number(body.precise.lat),
        lng: Number(body.precise.lng),
        accuracyMeters: Number(body.precise.accuracyMeters) || null,
        nearestStoreId: body.precise.nearestStoreId || null,
        nearestStoreDistanceMeters: Number(body.precise.nearestStoreDistanceMeters) || null,
        insideGeofences: Array.isArray(body.precise.insideGeofences) ? body.precise.insideGeofences : []
      } : null
    };

    try {
      await append(record);
      return res.status(200).json({ ok: true, ipGeo });
    } catch (err) {
      console.error("write failed:", err);
      return res.status(500).json({ ok: false });
    }
  }

  if (req.method === "GET") {
    if (!checkToken(req, res)) return;
    const limit = Math.min(Number(req.query.limit) || 200, 2000);
    try {
      return res.status(200).json(await list(limit));
    } catch (err) {
      console.error("read failed:", err);
      return res.status(500).json({ ok: false });
    }
  }

  res.status(405).json({ ok: false, error: "method not allowed" });
}
