import { createClient } from "@supabase/supabase-js";
import { openDB } from "idb";
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "missing",
  { auth: { persistSession: true } },
);
export async function api(
  path: string,
  method = "GET",
  body?: unknown,
  expectedUserId?: string,
) {
  const { data } = await supabase.auth.getSession();
  if (expectedUserId && data.session?.user.id !== expectedUserId)
    throw new Error("La cuenta cambió; envío detenido");
  const headers: Record<string, string> = {};
  if (data.session)
    headers.Authorization = `Bearer ${data.session.access_token}`;
  if (body) headers["Content-Type"] = "application/json";
  if (path === "reports" && body)
    headers["Idempotency-Key"] = (
      body as { client_report_id: string }
    ).client_report_id;
  const r = await fetch(`/v1/${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const result = await r.json();
  if (!r.ok)
    throw Object.assign(new Error(result.message), { status: r.status });
  return result.data;
}
const local = () =>
  openDB("guanay-local", 1, {
    upgrade(db) {
      db.createObjectStore("drafts");
      db.createObjectStore("queue");
      db.createObjectStore("public");
    },
  });
export async function saveLocal(
  store: "drafts" | "queue" | "public",
  key: string,
  value: unknown,
) {
  const db = await local();
  await db.put(store, value, key);
}
export async function readLocal(
  store: "drafts" | "queue" | "public",
  key: string,
) {
  return (await local()).get(store, key);
}
export async function removeLocal(store: "drafts" | "queue", key: string) {
  await (await local()).delete(store, key);
}
export async function purgePrivate() {
  const db = await local();
  await db.clear("drafts");
  await db.clear("queue");
}
