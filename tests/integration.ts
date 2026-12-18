import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";
import { Pool } from "pg";
import { openMeteo, simulated } from "../src/modules/weather";
const base = process.env.TEST_BASE_URL ?? "http://127.0.0.1:3000";
const status = JSON.parse(
  execFileSync(
    process.execPath,
    ["node_modules/supabase/dist/supabase.js", "status", "-o", "json"],
    { encoding: "utf8" },
  ),
);
const adminDb = new Pool({ connectionString: status.DB_URL });
const worker = new Pool({ connectionString: process.env.WORKER_DATABASE_URL });
const sessions: Record<string, { token: string; id: string }> = {};
const zone = "10000000-0000-4000-8000-000000000001",
  type = "20000000-0000-4000-8000-000000000001";
let checks = 0;
function ok(label: string) {
  checks++;
  console.log(`PASS ${checks} ${label}`);
}
async function req(
  name: string,
  path: string,
  method = "GET",
  body?: unknown,
  expected = 200,
) {
  const headers: Record<string, string> = { Origin: new URL(base).origin };
  if (sessions[name]) headers.Authorization = `Bearer ${sessions[name].token}`;
  if (body) headers["Content-Type"] = "application/json";
  if (path === "reports" && body)
    headers["Idempotency-Key"] = (
      body as { client_report_id: string }
    ).client_report_id;
  const r = await fetch(`${base}/v1/${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await r.json();
  assert.equal(
    r.status,
    expected,
    `${name} ${method} ${path}: ${JSON.stringify(data)}`,
  );
  return data.data;
}
async function drain() {
  for (let i = 0; i < 5; i++) {
    const { rows } = await worker.query("select * from app.claim_events()");
    if (!rows.length) break;
    for (const e of rows)
      await worker.query("select app.deliver_event($1,$2)", [
        e.id,
        e.lease_token,
      ]);
  }
}
try {
  for (const name of [
    "ana",
    "beto",
    "revisor",
    "publicador",
    "admin",
    "revisor-b",
  ]) {
    const client = createClient(status.API_URL, status.ANON_KEY, {
      auth: { persistSession: false },
    });
    const { data, error } = await client.auth.signInWithPassword({
      email: `${name}@demo.guanay.test`,
      password: "Guanay-Demo-2026!",
    });
    assert.ifError(error);
    sessions[name] = { token: data.session!.access_token, id: data.user!.id };
  }
  ok("seis sesiones Auth reales e independientes");
  const body = {
    client_report_id: crypto.randomUUID(),
    territory_id: zone,
    incident_type_id: type,
    description:
      "Demostración privada: nombre y domicilio ficticios NO PUBLICAR",
    location_reference: "Referencia privada sintética",
    longitude: -67.88332,
    latitude: -15.49756,
  };
  const a = await req("ana", "reports", "POST", body, 201);
  assert.equal(a.status, "received");
  const again = await req("ana", "reports", "POST", body, 201);
  assert.equal(a.id, again.id);
  await req(
    "ana",
    "reports",
    "POST",
    {
      ...body,
      description: "Contenido distinto para conflicto de idempotencia",
    },
    409,
  );
  assert.equal(
    (
      await adminDb.query(
        "select count(*)::int as n from app.reports where author_id=$1 and client_report_id=$2",
        [sessions.ana.id, body.client_report_id],
      )
    ).rows[0].n,
    1,
  );
  ok("idempotencia y conflicto sin duplicados en PostgreSQL");
  const spatial = (
    await adminDb.query(
      "select extensions.st_srid(location) srid,extensions.st_x(location) longitude,extensions.st_y(location) latitude from app.reports where id=$1",
      [a.id],
    )
  ).rows[0];
  assert.equal(spatial.srid, 4326);
  assert.equal(spatial.longitude, body.longitude);
  assert.equal(spatial.latitude, body.latitude);
  ok("PostGIS real conserva SRID y orden longitud/latitud privados");
  await req("beto", `me/reports/${a.id}`, "GET", undefined, 404);
  assert(
    !(await req("beto", "community-reports")).some(
      (p: { id: string }) => p.id === a.id,
    ),
  );
  assert.equal(
    (
      await adminDb.query(
        "select count(*)::int n from app.outbox where entity_id=$1",
        [a.id],
      )
    ).rows[0].n,
    0,
  );
  ok("pendiente privado, inaccesible a B y sin outbox público");
  const decision = {
    decision: "approve",
    reason: "Revisión sintética sin datos privados",
    expected_version: 1,
    public_content: "Demostración: acumulación de agua reportada y revisada",
    public_location_reference: "Zona A sintética, referencia general",
  };
  await req("", `admin/reports/${a.id}/review`, "POST", decision, 401);
  for (const actor of ["ana", "beto", "revisor-b", "admin"])
    await req(actor, `admin/reports/${a.id}/review`, "POST", decision, 403);
  ok("anon, ciudadanos, administrador y revisor fuera de zona no aprueban");
  await req("admin", `admin/users/${sessions.ana.id}/role-assignments`, "PUT", {
    territory_id: zone,
    roles: ["citizen", "reviewer"],
  });
  await req("ana", `admin/reports/${a.id}/review`, "POST", decision, 403);
  await req("admin", `admin/users/${sessions.ana.id}/role-assignments`, "PUT", {
    territory_id: zone,
    roles: ["citizen"],
  });
  ok("autoaprobación bloqueada incluso teniendo rol revisor");
  // Realtime private subscription, actual separate Auth session.
  const rt = createClient(status.API_URL, status.ANON_KEY, {
    auth: { persistSession: false },
  });
  await rt.auth.setSession({
    access_token: sessions.beto.token,
    refresh_token: (
      await rt.auth.signInWithPassword({
        email: "beto@demo.guanay.test",
        password: "Guanay-Demo-2026!",
      })
    ).data.session!.refresh_token,
  });
  let received: unknown = null;
  const channel = rt
    .channel(`territory:${zone}`, { config: { private: true } })
    .on("broadcast", { event: "update" }, (payload) => {
      received = payload;
    });
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error("Realtime subscription timed out")),
      20000,
    );
    channel.subscribe((s) => {
      if (s === "SUBSCRIBED") {
        clearTimeout(timer);
        resolve();
      }
      if (s === "CHANNEL_ERROR") {
        clearTimeout(timer);
        reject(new Error("Realtime channel error"));
      }
    });
  });
  const concurrent = await Promise.all([
    fetch(`${base}/v1/admin/reports/${a.id}/review`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${sessions.revisor.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(decision),
    }),
    fetch(`${base}/v1/admin/reports/${a.id}/review`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${sessions.revisor.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(decision),
    }),
  ]);
  assert.deepEqual(concurrent.map((r) => r.status).sort(), [201, 409]);
  const won = concurrent.find((r) => r.status === 201)!;
  const published = (await won.json()).data;
  ok("revisión concurrente: una publicación, un conflicto 409");
  await drain();
  for (let i = 0; i < 30 && !received; i++)
    await new Promise((r) => setTimeout(r, 200));
  assert(received, "B debe recibir Broadcast privado real");
  assert(!JSON.stringify(received).includes("domicilio"));
  await rt.removeAllChannels();
  ok(
    "B recibe actualización Realtime real con identificador y sin contenido privado",
  );
  const community = await req(
    "beto",
    `community-reports/${published.publication_id}`,
  );
  assert.equal(community.public_content, decision.public_content);
  assert(!JSON.stringify(community).includes("author_id"));
  assert(!JSON.stringify(community).includes("domicilio"));
  assert(!JSON.stringify(community).includes("Referencia privada"));
  ok("proyección pública independiente y saneada");
  assert.equal(
    (
      await adminDb.query(
        "select count(*)::int n from app.alerts where publication_id=$1",
        [community.id],
      )
    ).rows[0].n,
    0,
  );
  ok("aprobar reporte no crea alerta");
  const publicClient = createClient(status.API_URL, status.ANON_KEY, {
    auth: { persistSession: false },
  });
  await publicClient.auth.signInWithPassword({
    email: "ana@demo.guanay.test",
    password: "Guanay-Demo-2026!",
  });
  const direct = await publicClient
    .schema("public")
    .rpc("execute", { op: "reports.review", b: {} });
  assert(direct.error);
  const privateRead = await fetch(`${status.API_URL}/rest/v1/reports`, {
    headers: {
      apikey: status.ANON_KEY,
      Authorization: `Bearer ${sessions.beto.token}`,
    },
  });
  assert(!privateRead.ok);
  for (const role of ["anon", "authenticated"]) {
    const c = await adminDb.connect();
    try {
      await c.query("begin");
      await c.query(`set local role ${role}`);
      await assert.rejects(
        c.query("select app.execute('reports.review','{}')"),
      );
      await c.query("rollback");
    } finally {
      c.release();
    }
  }
  const storage = await publicClient.storage
    .from("evidence")
    .upload(`${sessions.ana.id}/test.png`, new Uint8Array([1, 2, 3]), {
      contentType: "image/png",
    });
  assert(storage.error);
  ok("Data API, función SQL directa y Storage privado bloqueados");
  await req(
    "ana",
    `admin/users/${sessions.ana.id}/role-assignments`,
    "PUT",
    { territory_id: zone, roles: ["publisher"] },
    403,
  );
  await req(
    "admin",
    `admin/users/${sessions.admin.id}/role-assignments`,
    "PUT",
    { territory_id: zone, roles: ["administrator", "publisher"] },
    403,
  );
  await req(
    "admin",
    `admin/users/${sessions.revisor.id}/role-assignments`,
    "PUT",
    { territory_id: zone, roles: ["reviewer", "publisher"] },
  );
  const combined = await req("revisor", "me");
  assert(combined.capabilities.includes("alert.publish"));
  await req(
    "admin",
    `admin/users/${sessions.revisor.id}/role-assignments`,
    "PUT",
    { territory_id: zone, roles: [] },
  );
  const b2 = await req(
    "ana",
    "reports",
    "POST",
    { ...body, client_report_id: crypto.randomUUID() },
    201,
  );
  await req("revisor", `admin/reports/${b2.id}/review`, "POST", decision, 403);
  await req(
    "admin",
    `admin/users/${sessions.revisor.id}/role-assignments`,
    "PUT",
    { territory_id: zone, roles: ["reviewer"] },
  );
  ok(
    "roles múltiples, autoescalamiento bloqueado y revocación con token previo",
  );
  await req(
    "ana",
    `community-reports/${community.id}/corroborations`,
    "POST",
    {
      description: "Demostración: intento de corroborar mi propio reporte",
      observed_at: new Date().toISOString(),
    },
    403,
  );
  await req(
    "beto",
    `community-reports/${community.id}/corroborations`,
    "POST",
    {
      description: "Demostración: observación adicional pendiente",
      observed_at: new Date().toISOString(),
    },
    201,
  );
  await req(
    "beto",
    `community-reports/${community.id}/corroborations`,
    "POST",
    {
      description: "Demostración: observación adicional pendiente",
      observed_at: new Date().toISOString(),
    },
    409,
  );
  await req("ana", `me/reports/${a.id}`, "PATCH", {
    description: "Demostración: corrección privada aún no aprobada",
    expected_version: 2,
  });
  assert.equal(
    (await req("beto", `community-reports/${community.id}`)).public_content,
    decision.public_content,
  );
  ok(
    "corroboración pendiente, auto corroboración y edición sin difusión automática",
  );
  const alertBody = {
    territory_id: zone,
    publication_id: community.id,
    title: "Demostración: aviso comunitario",
    instructions:
      "Demostración: consulte la información y su vigencia; no es una emergencia real.",
    severity: "information",
    valid_until: new Date(Date.now() + 3600000).toISOString(),
  };
  for (const who of ["ana", "admin", "revisor"])
    await req(who, "admin/alerts", "POST", alertBody, 403);
  const alert = await req("publicador", "admin/alerts", "POST", alertBody, 201);
  await req("beto", `alerts/${alert.id}`, "GET", undefined, 404);
  await req(
    "publicador",
    `admin/alerts/${alert.id}/publish`,
    "POST",
    { expected_version: 1, reason: "Demostración de publicación autorizada" },
    201,
  );
  await req(
    "publicador",
    `admin/alerts/${alert.id}/publish`,
    "POST",
    { expected_version: 1, reason: "Segundo intento desactualizado" },
    409,
  );
  await req(
    "publicador",
    `admin/alerts/${alert.id}/update`,
    "POST",
    {
      expected_version: 2,
      reason: "Corrección de demostración",
      instructions:
        "Demostración: actualización revisada con instrucciones de prueba.",
    },
    201,
  );
  await req(
    "publicador",
    `admin/alerts/${alert.id}/cancel`,
    "POST",
    { expected_version: 3, reason: "Fin del ejercicio de demostración" },
    201,
  );
  const ah = await req("ana", `alerts/${alert.id}`);
  assert.equal(ah.history.length, 3);
  assert.equal(ah.state, "cancelled");
  ok("solo publicador emite, actualiza y cancela; versiones persistidas");
  await req(
    "revisor",
    `admin/community-reports/${community.id}/withdraw`,
    "POST",
    { expected_version: 1, reason: "Retiro al finalizar prueba sintética" },
    201,
  );
  await req("beto", `community-reports/${community.id}`, "GET", undefined, 404);
  await drain();
  await drain();
  for (const who of ["ana", "beto"]) {
    const box = await req(who, "me/inbox");
    assert(box.some((i: { entity_id: string }) => i.entity_id === alert.id));
    assert(
      box.some(
        (i: { kind: string; entity_id: string }) =>
          i.entity_id === community.id && i.kind === "community.withdrawn",
      ),
    );
    const seq = Math.max(...box.map((i: { sequence: number }) => i.sequence));
    assert.equal((await req(who, `me/inbox?after=${seq}`)).length, 0);
  }
  assert.equal(
    (
      await adminDb.query(
        "select count(*)::int n from (select user_id,event_id,count(*) from app.inbox group by user_id,event_id having count(*)>1)x",
      )
    ).rows[0].n,
    0,
  );
  ok("retiro, recuperación persistente por cursor y trabajador sin duplicados");
  const leases = await worker.query("select * from app.claim_events()");
  assert.equal(leases.rows.length, 0);
  await adminDb.query(
    "insert into app.outbox(territory_id,kind,entity_id,version) values($1,'community.test',$2,1)",
    [zone, crypto.randomUUID()],
  );
  const lease = (await worker.query("select * from app.claim_events()"))
    .rows[0];
  assert(lease);
  assert.equal(
    (await worker.query("select * from app.claim_events()")).rows.length,
    0,
  );
  await worker.query("select app.deliver_event($1,$2,$3)", [
    lease.id,
    lease.lease_token,
    "simulated transient test error",
  ]);
  const retry = (
    await adminDb.query("select * from app.outbox where id=$1", [lease.id])
  ).rows[0];
  assert.equal(retry.state, "pending");
  assert.equal(retry.attempts, 1);
  assert(retry.last_error);
  await adminDb.query(
    "update app.outbox set available_at=now()-interval '1 second' where id=$1",
    [lease.id],
  );
  await drain();
  ok("leasing exclusivo y reintento durable con backoff");
  const realFetch = globalThis.fetch;
  try {
    globalThis.fetch = async () => new Response("{}", { status: 503 });
    await assert.rejects(openMeteo.fetch(), /provider_http_503/);
  } finally {
    globalThis.fetch = realFetch;
  }
  const fixture = await simulated.fetch();
  await worker.query("select app.save_weather($1,$2,$3,$4)", [
    "Demostración de prueba",
    true,
    new Date(),
    fixture,
  ]);
  const before = (
    await adminDb.query("select count(*)::int n from app.weather_snapshots")
  ).rows[0].n;
  await worker.query("select app.save_weather($1,$2,$3,$4,$5)", [
    "Open-Meteo",
    false,
    new Date(),
    {},
    "provider_http_503 injected",
  ]);
  assert.equal(
    (await adminDb.query("select count(*)::int n from app.weather_snapshots"))
      .rows[0].n,
    before,
  );
  const timestamps = (
    await adminDb.query("select id,fetched_at from app.weather_snapshots")
  ).rows;
  try {
    await adminDb.query(
      "update app.weather_snapshots set fetched_at=fetched_at-interval '2 days'",
    );
    const w = await req("", "weather");
    assert.equal(w.status, "Sin información actualizada");
    assert(w.stale);
    assert(w.age_seconds > 7200);
    assert(w.payload.source.includes("Demostración"));
  } finally {
    for (const row of timestamps)
      await adminDb.query(
        "update app.weather_snapshots set fetched_at=$2 where id=$1",
        [row.id, row.fetched_at],
      );
  }
  ok(
    "caída meteorológica inyectada conserva último dato y expone antigüedad sin inventar riesgo bajo",
  );
  const cross = await fetch(`${base}/v1/reports`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${sessions.ana.token}`,
      "Content-Type": "application/json",
      Origin: "https://untrusted.example",
    },
    body: JSON.stringify(body),
  });
  assert.equal(cross.status, 403);
  await req("ana", "reports", "POST", { ...body, description: "corta" }, 422);
  ok("origen y validación de entradas");
  assert(
    (
      await adminDb.query(
        "select count(*)::int n from app.audit_log where entity_id=$1",
        [a.id],
      )
    ).rows[0].n >= 3,
  );
  ok("decisiones, edición y creación auditadas");
  console.log(
    `\n${checks} comprobaciones de integración pasaron contra Auth, API, PostgreSQL/PostGIS, Realtime y Storage reales.`,
  );
} finally {
  await adminDb.end();
  await worker.end();
}
