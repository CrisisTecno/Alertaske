"use client";
import { useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import type { IncidentType, Territory } from "../shared/types";

const Map = dynamic(() => import("./Map"), { ssr: false, loading: () => <p>Cargando mapa…</p> });
export type ReportDraft = { client_report_id: string; territory_id: string; incident_type_id: string; description: string; location_reference: string; longitude?: number; latitude?: number };
const guidance: Record<string, [string, string, string]> = {
  flood: ["Inundación", "🌊", "Agua que anega viviendas, calles o terrenos. Indica el lugar y lo que observas."],
  river: ["Desborde de río", "🏞️", "El río aumenta o sale de su cauce. Describe el tramo y una referencia cercana."],
  rain: ["Lluvia intensa", "🌧️", "Lluvia fuerte observada en tu zona. Describe cuándo comenzó y qué ocurre."],
  storm: ["Tormenta eléctrica", "⛈️", "Rayos o truenos observados cerca de tu ubicación."],
  hail: ["Granizo", "🌨️", "Caída de granizo observada en tu zona."],
  surge: ["Ondas pulsantes", "🌊", "Onda o crecida repentina observada en un río. Mantente lejos del cauce."],
  landslide: ["Deslizamiento", "⛰️", "Movimiento de tierra, rocas o sedimentos en una ladera."],
  rockfall: ["Caída de rocas", "🪨", "Rocas desprendidas de una ladera o talud."],
  debris: ["Flujo de detritos", "🏔️", "Movimiento rápido de lodo, rocas y otros materiales."],
  other: ["Otro incidente", "⚑", "Describe el hecho para que pueda clasificarse durante la revisión."],
};
const geodynamic = new Set(["landslide", "rockfall", "debris"]);
const order = ["rain", "storm", "hail", "river", "surge", "flood", "rockfall", "landslide", "debris", "other"];
export default function ReportFlow({ draft, types, territories, userId, busy, changeDraft, onQueue }: {
  draft: ReportDraft; types: IncidentType[]; territories: Territory[]; userId: string | null; busy: boolean;
  changeDraft: (patch: Partial<ReportDraft>) => void; onQueue: () => void;
}) {
  const [family, setFamily] = useState<"hydro" | "geo" | "other">("hydro");
  const [step, setStep] = useState<"types" | "location" | "details" | "files" | "review">("types");
  const [geoError, setGeoError] = useState("");
  const [stageError, setStageError] = useState("");
  const selected = types.find(t => t.id === draft.incident_type_id);
  const info = selected && (guidance[selected.code] ?? [selected.name, "⚑", "Describe el hecho observado y una referencia del lugar."]);
  const listed = types.filter(t => family === "geo" ? geodynamic.has(t.code) : family === "other" ? t.code === "other" || (!guidance[t.code] && !geodynamic.has(t.code)) : !geodynamic.has(t.code) && t.code !== "other").sort((a,b) => (order.indexOf(a.code) < 0 ? 99 : order.indexOf(a.code)) - (order.indexOf(b.code) < 0 ? 99 : order.indexOf(b.code)));
  function choose(t: IncidentType) { changeDraft({ incident_type_id: t.id }); setStageError(""); setStep("location"); }
  function nextDetails() { if (!draft.territory_id || draft.location_reference.trim().length < 3) { setStageError("Escribe una referencia de al menos 3 caracteres para ubicar el reporte."); document.getElementById("location_reference")?.focus(); return; } setStageError(""); setStep("details"); }
  function nextFiles() { if (draft.description.trim().length < 10) { setStageError("Describe lo observado en al menos 10 caracteres."); document.getElementById("description")?.focus(); return; } setStageError(""); setStep("files"); }
  return <section className="report-flow" aria-label="Enviar reporte ciudadano">
    {step === "types" ? <>
      <h2 className="report-types-title">Tipos de alerta</h2>
      <div className="report-families" role="group" aria-label="Familias de riesgos">
        <button type="button" className={family === "hydro" ? "active" : ""} onClick={() => setFamily("hydro")}>🌧️ Hidrometeorológico</button>
        <button type="button" className={family === "geo" ? "active" : ""} onClick={() => setFamily("geo")}>⛰️ Geodinámico</button>
        <button type="button" className={family === "other" ? "active" : ""} onClick={() => setFamily("other")}>Otros</button>
      </div>
      <p className="report-context">Elige lo que observaste. Tu reporte será privado hasta su revisión; no publica una alerta.</p>
      <div className="risk-list">{listed.map(t => { const [name, icon, description] = guidance[t.code] ?? [t.name, "⚑", "Describe el hecho observado y una referencia del lugar."]; return <button className="risk-card" type="button" key={t.id} onClick={() => choose(t)}><span className="risk-icon" aria-hidden="true">{icon}</span><span className="risk-copy"><strong>{name}</strong><small>{description}</small></span><span className="risk-info" aria-hidden="true">i</span></button>; })}</div>
    </> : <>
      <div className="report-risk-banner"><span aria-hidden="true">{info?.[1]}</span><strong>{info?.[0] ?? "Reporte"}</strong><button type="button" onClick={() => setStep("types")}>Cambiar</button></div>
      <div className="report-steps" aria-label="Etapas del reporte"><button type="button" className={step === "location" ? "active" : ""} onClick={() => setStep("location")}>Ubicación</button><button type="button" className={step === "details" ? "active" : ""} onClick={nextDetails}>Datos generales</button><button type="button" className={step === "files" ? "active" : ""} onClick={nextFiles}>Archivos</button></div>
      {stageError && <p role="alert" className="report-stage-error">{stageError}</p>}
      {step === "location" && <div className="report-stage"><h2>1. Ubicación geográfica del reporte</h2><p>Selecciona una zona y escribe una referencia. Puedes marcar un punto aproximado en el mapa.</p><label htmlFor="territory_id">Zona de demostración *</label><select id="territory_id" value={draft.territory_id} onChange={e => changeDraft({ territory_id: e.target.value })}>{territories.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select><label htmlFor="location_reference">Referencia del incidente * (sin datos personales)</label><input id="location_reference" minLength={3} maxLength={300} value={draft.location_reference} onChange={e => changeDraft({ location_reference: e.target.value })} placeholder="Comunidad, sector o punto de referencia" /><div className="report-map-tools"><span>◉ Normal</span><span title="Cartografía satelital no configurada">○ Satélite · no disponible</span><button type="button" onClick={() => { if (!navigator.geolocation) { setGeoError("Este dispositivo no ofrece ubicación."); return; } navigator.geolocation.getCurrentPosition(p => { changeDraft({ longitude: p.coords.longitude, latitude: p.coords.latitude }); setGeoError(""); }, () => setGeoError("No se obtuvo la ubicación. Marca un punto en el mapa o usa la referencia escrita."), { enableHighAccuracy: false, timeout: 10000 }); }}>Usar mi ubicación</button></div>{geoError && <p role="status">{geoError}</p>}<div className="report-map"><Map onPick={(longitude, latitude) => changeDraft({ longitude, latitude })} point={draft.longitude !== undefined && draft.latitude !== undefined ? [draft.longitude, draft.latitude] : undefined} /></div><p className="report-map-note">{draft.longitude !== undefined ? `Punto aproximado: ${draft.latitude?.toFixed(5)}, ${draft.longitude.toFixed(5)}. ` : "Sin punto seleccionado. "}La referencia escrita permite continuar sin GPS.</p><button type="button" className="report-primary" onClick={nextDetails}>Continuar</button></div>}
      {step === "details" && <div className="report-stage"><h2>2. Datos generales</h2><div className="report-fields"><label htmlFor="description">¿Qué observaste? * (10–3000 caracteres)</label><textarea id="description" rows={6} minLength={10} maxLength={3000} value={draft.description} onChange={e => changeDraft({ description: e.target.value })} placeholder="Ingresa detalles del hecho observado" /><p>Los datos de contacto no se solicitan en esta demostración. El seguimiento se realiza desde Mis reportes con tu cuenta.</p></div><div className="report-controls"><button type="button" onClick={() => setStep("location")}>Anterior</button><button type="button" onClick={nextFiles}>Siguiente</button></div></div>}
      {step === "files" && <div className="report-stage"><h2>3. Archivos</h2><div className="report-fields"><p>La carga de fotografías aún no está habilitada. Puedes enviar el reporte sin archivo. No te expongas para obtener evidencia.</p></div><div className="report-controls"><button type="button" onClick={() => setStep("details")}>Anterior</button><button type="button" onClick={() => setStep("review")}>Revisar antes de enviar</button></div></div>}
      {step === "review" && <div className="report-stage review-box"><h2 id="review-heading" tabIndex={-1}>Revisa tu reporte privado</h2><p><strong>Riesgo:</strong> {info?.[0]}</p><p><strong>Zona:</strong> {territories.find(t => t.id === draft.territory_id)?.name}</p><p><strong>Referencia:</strong> {draft.location_reference}</p><p><strong>Detalles:</strong> {draft.description}</p><p>El equipo revisor podrá leerlo. Solo una persona autorizada puede publicar una alerta por separado.</p><div className="report-controls"><button type="button" onClick={() => setStep("details")}>Anterior</button>{userId ? <button type="button" disabled={busy} onClick={onQueue}>Confirmar y enviar</button> : <Link href="/perfil" className="button">Ingresar conservando borrador</Link>}</div></div>}
    </>}
  </section>;
}
