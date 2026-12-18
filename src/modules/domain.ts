import { Pool } from "pg";
const globalDb = globalThis as unknown as { guanayPool?: Pool };
export const db =
  globalDb.guanayPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 10,
    connectionTimeoutMillis: 5000,
    options: "-c statement_timeout=10000",
  });
if (process.env.NODE_ENV !== "production") globalDb.guanayPool = db;
export async function execute(op: string, body: unknown, actor: string | null) {
  const c = await db.connect();
  try {
    await c.query("begin");
    await c.query("select set_config('app.actor',$1,true)", [actor ?? ""]);
    const { rows } = await c.query("select app.execute($1,$2::jsonb) as data", [
      op,
      JSON.stringify(body),
    ]);
    await c.query("commit");
    return rows[0].data;
  } catch (e) {
    await c.query("rollback");
    throw e;
  } finally {
    c.release();
  }
}
