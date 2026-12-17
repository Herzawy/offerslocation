/* =========================================================
   Storage layer for visit records.

   - If DATABASE_URL is set  -> store in Postgres (durable; survives
     restarts/redeploys). Works with any free Postgres such as Neon.
   - If it is NOT set        -> append to data/visits.jsonl (local dev).

   Both backends expose the same async API:
     append(record)   -> Promise<void>
     list(limit)      -> Promise<Array>   newest first
     stats()          -> Promise<{ totalVisits, uniqueVisitors, byCity, byNearestStore }>
   ========================================================= */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "visits.jsonl");

/* ---------------- Postgres backend ---------------- */
async function createPgBackend(connectionString) {
  const pg = (await import("pg")).default;
  const pool = new pg.Pool({
    connectionString,
    // Hosted Postgres (Neon, Supabase, Render) requires SSL.
    ssl: { rejectUnauthorized: false },
    max: 3
  });

  await pool.query(`
    CREATE TABLE IF NOT EXISTS visits (
      id               BIGSERIAL PRIMARY KEY,
      received_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
      visitor_id       TEXT,
      ip               TEXT,
      city             TEXT,
      nearest_store_id TEXT,
      data             JSONB NOT NULL
    );
  `);

  return {
    kind: "postgres",

    async append(record) {
      await pool.query(
        `INSERT INTO visits (received_at, visitor_id, ip, city, nearest_store_id, data)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          record.receivedAt || new Date().toISOString(),
          record.visitorId || null,
          record.ip || null,
          record.ipGeo?.city || null,
          record.precise?.nearestStoreId || null,
          record
        ]
      );
    },

    async list(limit) {
      const { rows } = await pool.query(
        `SELECT data FROM visits ORDER BY id DESC LIMIT $1`,
        [limit]
      );
      return rows.map((r) => r.data);
    },

    async stats() {
      const [tot, uniq, cities, stores] = await Promise.all([
        pool.query(`SELECT count(*)::int AS n FROM visits`),
        pool.query(`SELECT count(DISTINCT visitor_id)::int AS n FROM visits WHERE visitor_id IS NOT NULL`),
        pool.query(`SELECT COALESCE(city, 'unknown') AS k, count(*)::int AS n FROM visits GROUP BY 1 ORDER BY n DESC`),
        pool.query(`SELECT COALESCE(nearest_store_id, '—') AS k, count(*)::int AS n FROM visits GROUP BY 1 ORDER BY n DESC`)
      ]);
      const toObj = (res) => Object.fromEntries(res.rows.map((r) => [r.k, r.n]));
      return {
        totalVisits: tot.rows[0].n,
        uniqueVisitors: uniq.rows[0].n,
        byCity: toObj(cities),
        byNearestStore: toObj(stores)
      };
    }
  };
}

/* ---------------- File backend (local fallback) ---------------- */
function createFileBackend() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, "");

  function readRecords() {
    const raw = fs.readFileSync(DATA_FILE, "utf8").trim();
    if (!raw) return [];
    return raw.split("\n").map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
  }

  return {
    kind: "file",

    append(record) {
      return new Promise((resolve, reject) => {
        fs.appendFile(DATA_FILE, JSON.stringify(record) + "\n", (err) =>
          err ? reject(err) : resolve()
        );
      });
    },

    async list(limit) {
      return readRecords().reverse().slice(0, limit);
    },

    async stats() {
      const recs = readRecords();
      const byCity = {}, byStore = {}, visitors = new Set();
      for (const r of recs) {
        if (r.visitorId) visitors.add(r.visitorId);
        const city = r.ipGeo?.city || "unknown";
        byCity[city] = (byCity[city] || 0) + 1;
        const store = r.precise?.nearestStoreId || "—";
        byStore[store] = (byStore[store] || 0) + 1;
      }
      return { totalVisits: recs.length, uniqueVisitors: visitors.size, byCity, byNearestStore: byStore };
    }
  };
}

/* ---------------- Pick a backend once ---------------- */
let storagePromise;
export function getStorage() {
  if (!storagePromise) {
    storagePromise = process.env.DATABASE_URL
      ? createPgBackend(process.env.DATABASE_URL)
      : Promise.resolve(createFileBackend());
  }
  return storagePromise;
}
