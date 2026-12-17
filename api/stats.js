/* /api/stats  -> counts by city and by nearest store (requires ?token=ADMIN_TOKEN) */
import { stats } from "./_db.js";
import { checkToken } from "./_util.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ ok: false, error: "method not allowed" });
  }
  if (!checkToken(req, res)) return;
  try {
    return res.status(200).json(await stats());
  } catch (err) {
    console.error("stats failed:", err);
    return res.status(500).json({ ok: false });
  }
}
