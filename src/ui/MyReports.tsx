"use client";
import Link from "next/link";
import type { IncidentType, Report, Territory } from "../shared/types";
import type { ReportDraft } from "./ReportFlow";

const families = [
  { key: "hydro", title: "Hidrometeorológico", icon: "🌧️" },
  { key: "geo", title: "Geodinámico", icon: "⛰️" },
  { key: "other", title: "Otros incidentes", icon: "⚑" },
] as const;
const geoCodes = new Set(["landslide", "rockfall", "debris"]);
const hydroCodes = new Set(["flood", "river", "rain", "storm", "hail", "surge"]);
const familyOf = (code?: string) => geoCodes.has(code ?? "") ? "geo" : hydroCodes.has(code ?? "") ? "hydro" : "other";
const status: Record<string, string> = { received: "Recibido · privado", under_review: "En revisión", needs_info: "Requiere información", approved: "Aprobado", rejected: "Rechazado", closed: "Cerrado" };
const date = (value: string) => new Date(value).toLocaleString("es-BO", { timeZone: "America/La_Paz", dateStyle: "medium", timeStyle: "short" });

export default function MyReports({ userId, reports, pending, types, territories, busy, onRetry, onEdit }: {
  userId: string | null;
  reports: Report[];
  pending: ReportDraft | null;
  types: IncidentType[];
  territories: Territory[];
  busy: boolean;
  onRetry: () => void;
  onEdit: (report: Report, description: string) => void;
}) {
  const typeOf = (id: string) => types.find(t => t.id === id);
  const territoryOf = (id: string) => territories.find(t => t.id === id)?.name ?? "Zona sin información actualizada";
  const groups = families.filter(f => f.key !== "other" || reports.some(r => familyOf(typeOf(r.incident_type_id)?.code) === "other") || (pending && familyOf(typeOf(pending.incident_type_id)?.code) === "other"));
  return <section className="my-alerts" aria-label="Mis alertas enviadas">
    <p className="my-alerts-context">Registro de tus reportes ciudadanos. Solo una revisión autorizada puede hacer visible una publicación comunitaria; una alerta oficial se emite por separado.</p>
    {!userId && <div className="my-alerts-login"><Link href="/perfil">Ingresa para consultar y enviar tus reportes</Link><p>Los borradores locales se conservan al ingresar.</p></div>}
    {groups.map(f => {
      const entries = reports.filter(r => familyOf(typeOf(r.incident_type_id)?.code) === f.key).sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
      const queued = pending && familyOf(typeOf(pending.incident_type_id)?.code) === f.key ? pending : null;
      return <section className="my-alerts-family" key={f.key} aria-labelledby={`family-${f.key}`}>
        <div className="my-alerts-banner"><span className="my-alerts-icon" aria-hidden="true">{f.icon}</span><h2 id={`family-${f.key}`}>{f.title}</h2></div>
        <h3>ALERTAS ENVIADAS</h3>
        {entries.length ? entries.map(r => <article className="my-alerts-entry" key={r.id}>
          <div className="my-alerts-entry-head"><strong>{typeOf(r.incident_type_id)?.name ?? "Tipo de alerta"}</strong><span className="my-alerts-status">{status[r.status] ?? r.status}</span></div>
          <p>{r.description}</p><p className="my-alerts-meta">{territoryOf(r.territory_id)} · {r.location_reference}</p>
          <small>Enviado: {date(r.created_at)} · versión {r.version}</small>
          {r.publication?.state === "visible" ? <div className="my-alerts-public"><strong>Visible en Comunidad</strong><p>Versión revisada {r.publication.reviewed_version} · {date(r.publication.reviewed_at)}</p><p>{r.publication.corroborations_received} aportación(es) recibida(s) de otras personas. Son privadas y aún pueden estar pendientes de revisión; no son votos ni confirmaciones.</p><Link href={`/comunidad/${r.publication.id}`}>Ver publicación comunitaria →</Link></div> : r.publication?.state === "withdrawn" ? <p className="my-alerts-note">La publicación comunitaria fue retirada. Consulta el historial de revisión.</p> : <p className="my-alerts-note">Sin publicación comunitaria visible. El reporte permanece privado.</p>}
          <details><summary>Historial privado</summary>{r.history.map((event, i) => <p key={i}>{date(event.created_at)} · {status[event.status] ?? event.status}{event.reason ? ` · ${event.reason}` : ""}</p>)}</details>
          <details><summary>Corregir descripción (requiere nueva revisión)</summary><form onSubmit={e => { e.preventDefault(); const form = e.currentTarget; const description = (new FormData(form).get("description") as string).trim(); onEdit(r, description); }}><label htmlFor={`description-${r.id}`}>Descripción corregida</label><textarea id={`description-${r.id}`} name="description" defaultValue={r.description} minLength={10} maxLength={3000} required /><button disabled={busy}>Enviar corrección</button></form></details>
        </article>) : <p className="my-alerts-empty">Sin registro de alertas enviadas</p>}
        {queued && <><h3>ALERTAS NO ENVIADAS</h3><div className="my-alerts-queued"><div><strong>Tipo de alerta: {typeOf(queued.incident_type_id)?.name ?? "Sin información actualizada"}</strong><small>Guardada en este dispositivo · pendiente de confirmación del servidor</small></div><button type="button" disabled={busy} onClick={onRetry}>Enviar</button></div></>}
      </section>;
    })}
    {!pending && !reports.length && userId && <p className="my-alerts-footnote">Todavía no tienes reportes registrados. La ausencia de reportes no indica ausencia de riesgo.</p>}
  </section>;
}
