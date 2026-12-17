/* Postgres (Neon) access for the serverless API. The Pool is cached on the
   module scope so warm invocations reuse one connection. Requires DATABASE_URL. */
import pg from "pg";

let pool;
let tableReady;

function getPool() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not set");
  }
  if (!pool) {
    pool = new pg.Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
      max: 1 // serverless: keep connections tiny; use Neon's pooled host
    });
  }
  return pool;
}

function ensureTable() {
  if (!tableReady) {
    tableReady = getPool().query(`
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
  }
  return tableReady;
}

export async function append(record) {
  await ensureTable();
  await getPool().query(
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
}

export async function list(limit) {
  await ensureTable();
  const { rows } = await getPool().query(
    `SELECT data FROM visits ORDER BY id DESC LIMIT $1`,
    [limit]
  );
  return rows.map((r) => r.data);
}

export async function stats() {
  await ensureTable();
  const p = getPool();
  const [tot, uniq, cities, stores] = await Promise.all([
    p.query(`SELECT count(*)::int AS n FROM visits`),
    p.query(`SELECT count(DISTINCT visitor_id)::int AS n FROM visits WHERE visitor_id IS NOT NULL`),
    p.query(`SELECT COALESCE(city, 'unknown') AS k, count(*)::int AS n FROM visits GROUP BY 1 ORDER BY n DESC`),
    p.query(`SELECT COALESCE(nearest_store_id, '—') AS k, count(*)::int AS n FROM visits GROUP BY 1 ORDER BY n DESC`)
  ]);
  const toObj = (res) => Object.fromEntries(res.rows.map((r) => [r.k, r.n]));
  return {
    totalVisits: tot.rows[0].n,
    uniqueVisitors: uniq.rows[0].n,
    byCity: toObj(cities),
    byNearestStore: toObj(stores)
  };
}
