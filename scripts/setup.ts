import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { Pool } from "pg";
const status = JSON.parse(
  execFileSync(
    process.execPath,
    ["node_modules/supabase/dist/supabase.js", "status", "-o", "json"],
    { encoding: "utf8" },
  ),
);
const auth = createClient(status.API_URL, status.SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});
const db = new Pool({ connectionString: status.DB_URL });
const zone = "10000000-0000-4000-8000-000000000001",
  other = "10000000-0000-4000-8000-000000000002";
const fixtures = [
  ["ana", "Ciudadana A", ["citizen"], zone],
  ["beto", "Ciudadano B", ["citizen"], zone],
  ["revisor", "Revisor A", ["reviewer"], zone],
  ["publicador", "Publicador A", ["publisher"], zone],
  ["admin", "Administrador", ["administrator"], zone],
  ["revisor-b", "Revisor otra zona", ["reviewer"], other],
] as const;
const users = await auth.auth.admin.listUsers();
if (users.error) throw users.error;
for (const [name, label, roles, t] of fixtures) {
  let u = users.data.users.find((u) => u.email === `${name}@demo.guanay.test`);
  if (!u) {
    const r = await auth.auth.admin.createUser({
      email: `${name}@demo.guanay.test`,
      password: "Guanay-Demo-2026!",
      email_confirm: true,
    });
    if (r.error) throw r.error;
    u = r.data.user;
  }
  await db.query(
    "insert into app.profiles(id,display_name) values($1,$2) on conflict(id) do update set display_name=excluded.display_name",
    [u.id, `${label} · Demostración`],
  );
  for (const role of roles)
    await db.query(
      "insert into app.user_role_assignments(user_id,role_id,territory_id) values($1,$2,$3) on conflict do nothing",
      [u.id, role, t],
    );
  if (name === "ana" || name === "beto")
    await db.query(
      "insert into app.subscriptions(user_id,territory_id) values($1,$2) on conflict do nothing",
      [u.id, zone],
    );
}
writeFileSync(
  ".env.local",
  `NEXT_PUBLIC_SUPABASE_URL=${status.API_URL}\nNEXT_PUBLIC_SUPABASE_ANON_KEY=${status.ANON_KEY}\nDATABASE_URL=postgresql://guanay_api:local-demo-api-change-me@127.0.0.1:54322/postgres\nWORKER_DATABASE_URL=postgresql://guanay_worker:local-demo-worker-change-me@127.0.0.1:54322/postgres\nWEATHER_PROVIDER=simulated\nWEATHER_TTL_SECONDS=1800\nWEATHER_MAX_AGE_SECONDS=7200\nNEXT_PUBLIC_MAP_STYLE=https://demotiles.maplibre.org/style.json\nPUSH_MODE=simulated\n`,
);
await db.end();
console.log(
  "Seis cuentas de demostración y .env.local preparados. No se imprimen claves.",
);
