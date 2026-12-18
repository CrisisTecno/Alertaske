"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import dynamic from "next/dynamic";
import Home, { Icon } from "./Home";
import ReportFlow from "./ReportFlow";
import MyReports from "./MyReports";
import {
  api,
  purgePrivate,
  readLocal,
  removeLocal,
  saveLocal,
  supabase,
} from "../shared/browser";
import type {
  Alert,
  InboxItem,
  IncidentType,
  Me,
  Publication,
  Report,
  Territory,
  Weather,
} from "../shared/types";
const RiskMap = dynamic(() => import("./Map"), {
  ssr: false,
  loading: () => <p>Cargando mapa…</p>,
});
const date = (v?: string) =>
  v
    ? new Date(v).toLocaleString("es-BO", {
        timeZone: "America/La_Paz",
        dateStyle: "short",
        timeStyle: "short",
      })
    : "Sin información actualizada";
const statusLabel: Record<string, string> = {
  received: "Recibido · privado",
  approved: "Aprobado",
  rejected: "Rechazado",
  needs_info: "Requiere información",
  under_review: "En revisión",
  closed: "Cerrado",
};
const roleLabel: Record<string, string> = {
  citizen: "Ciudadano",
  reviewer: "Revisor",
  publisher: "Publicador",
  administrator: "Administrador",
};
const severityLabel: Record<string, string> = {
  information: "Información",
  warning: "Advertencia",
  danger: "Peligro",
};
const eventLabel: Record<string, string> = {
  "community.published": "Reporte comunitario revisado",
  "community.withdrawn": "Publicación retirada",
  "alerts.publish": "Alerta publicada",
  "alerts.update": "Alerta actualizada",
  "alerts.cancel": "Alerta cancelada",
};
const msg = (e: unknown) =>
  e instanceof Error ? e.message : "No se pudo completar la operación";
type Draft = {
  client_report_id: string;
  territory_id: string;
  incident_type_id: string;
  description: string;
  location_reference: string;
  longitude?: number;
  latitude?: number;
};
function Field({
  label,
  name,
  children,
}: {
  label: string;
  name: string;
  children: React.ReactNode;
}) {
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      {children}
    </div>
  );
}
function Empty({ children }: { children: React.ReactNode }) {
  return <div className="empty">{children}</div>;
}
export default function Client() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  useEffect(() => setHydrated(true), []);
  const path = pathname.split("/").filter(Boolean);
  const section = path[0] ?? "inicio";
  const [draftAlert, setAlertState] = useState<Alert | null>(null);
  const now = useNow();
  const [userId, setUserId] = useState<string | null>(null),
    [userEmail, setUserEmail] = useState(""),
    [me, setMe] = useState<Me | null>(null),
    [territories, setTerritories] = useState<Territory[]>([]),
    [types, setTypes] = useState<IncidentType[]>([]),
    [publications, setPublications] = useState<Publication[]>([]),
    [alerts, setAlerts] = useState<Alert[]>([]),
    [reports, setReports] = useState<Report[]>([]),
    [inbox, setInbox] = useState<InboxItem[]>([]),
    [weather, setWeather] = useState<Weather | null>(null);
  const [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [offline, setOffline] = useState(false),
    [revision, setRevision] = useState(0),
    [cachedAt, setCachedAt] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null),
    [pendingDraft, setPendingDraft] = useState<Draft | null>(null),
    [busy, setBusy] = useState(false),
    [queued, setQueued] = useState(false);
  const generation = useRef(0),
    sending = useRef(false);
  const refreshing = useRef(false);
  const activeIdentity = useRef<string | null | undefined>(undefined);
  const refresh = useCallback(() => setRevision((x) => x + 1), []);
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthReady(true);
      const nextIdentity = session?.user.id ?? null;
      if (activeIdentity.current === nextIdentity) return;
      activeIdentity.current = nextIdentity;
      generation.current++;
      setUserId(nextIdentity);
      setUserEmail(session?.user.email ?? "");
      setMe(null);
      setReports([]);
      setInbox([]);
      setAlertState(null);
      setDraft(null);
      setQueued(false);
      setPendingDraft(null);
      setNotice("");
      setError("");
      refresh();
    });
    return () => data.subscription.unsubscribe();
  }, [refresh]);
  useEffect(() => {
    if ("serviceWorker" in navigator)
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    const online = () => {
      setOffline(false);
      refresh();
    };
    const off = () => setOffline(true);
    setOffline(!navigator.onLine);
    window.addEventListener("online", online);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", online);
      window.removeEventListener("offline", off);
    };
  }, [refresh]);
  useEffect(() => {
    let alive = true;
    const gen = generation.current;
    setLoading(true);
    refreshing.current = true;
    (async () => {
      try {
        const [t, ty, p, a, w] = await Promise.all([
          api("territories"),
          api("incident-types"),
          api("community-reports"),
          api("alerts"),
          api("weather"),
        ]);
        if (!alive || gen !== generation.current) return;
        setTerritories(t);
        setTypes(ty);
        setPublications(p);
        setAlerts(a);
        setWeather(w);
        setCachedAt("");
        await saveLocal("public", "snapshot", {
          t,
          ty,
          p,
          a,
          w,
          at: new Date().toISOString(),
        });
        if (userId) {
          const m: Me = await api("me");
          if (!alive || gen !== generation.current) return;
          setMe(m);
          const [r, i] = await Promise.all([
            api(section === "admin" ? "admin/reports" : "me/reports"),
            api("me/inbox"),
          ]);
          if (!alive || gen !== generation.current) return;
          setReports(r);
          setInbox(i);
        }
      } catch (e) {
        if (!alive || gen !== generation.current) return;
        setError(msg(e));
        if (!navigator.onLine) {
          const c = await readLocal("public", "snapshot");
          if (c && alive) {
            setTerritories(c.t);
            setTypes(c.ty);
            setPublications(c.p);
            setAlerts(c.a);
            setWeather(c.w);
            setCachedAt(c.at);
          }
        }
      } finally {
        if (alive) {
          setLoading(false);
          refreshing.current = false;
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, [userId, section, revision]);
  const subscribedTerritories =
    me?.subscriptions
      .map((s) => s.territory_id)
      .sort()
      .join(",") ?? "";
  const firstTerritoryId = territories[0]?.id ?? "";
  const firstTypeId = types[0]?.id ?? "";
  useEffect(() => {
    if (!userId || !subscribedTerritories) return;
    const channels = subscribedTerritories.split(",").map((id) =>
      supabase
        .channel(`territory:${id}`, { config: { private: true } })
        .on("broadcast", { event: "update" }, () => refresh())
        .subscribe(),
    );
    return () => {
      channels.forEach((c) => {
        void supabase.removeChannel(c);
      });
    };
  }, [userId, subscribedTerritories, refresh]);
  useEffect(() => {
    let alive = true;
    (async () => {
      const saved = await readLocal("drafts", userId ?? "guest");
      if (!alive) return;
      setDraft(
        saved
          ? {
              ...saved,
              territory_id: saved.territory_id || firstTerritoryId,
              incident_type_id: saved.incident_type_id || firstTypeId,
            }
          : {
              client_report_id: crypto.randomUUID(),
              territory_id: firstTerritoryId,
              incident_type_id: firstTypeId,
              description: "",
              location_reference: "",
            },
      );
      const pending = userId ? await readLocal("queue", userId) : null;
      if (!alive) return;
      setPendingDraft(pending ?? null);
      setQueued(!!pending);
    })();
    return () => {
      alive = false;
    };
  }, [userId, firstTerritoryId, firstTypeId]);
  const sendQueued = useCallback(async () => {
    if (!userId || sending.current || !navigator.onLine) return;
    const item = await readLocal("queue", userId);
    if (!item) return;
    sending.current = true;
    const gen = generation.current;
    try {
      await api("reports", "POST", item, userId);
      await removeLocal("queue", userId);
      await removeLocal("drafts", userId);
      if (gen !== generation.current) return;
      setQueued(false);
      setPendingDraft(null);
      setDraft(null);
      setError("");
      setNotice(
        "Recibido por el servidor. El reporte permanece privado hasta su revisión.",
      );
      refresh();
    } catch (e) {
      if (gen !== generation.current) return;
      setError(
        `Pendiente de envío: ${msg(e)}. Puedes reintentar con el mismo identificador.`,
      );
    } finally {
      sending.current = false;
    }
  }, [userId, refresh]);
  useEffect(() => {
    if (queued && !offline) void sendQueued();
  }, [queued, offline, sendQueued]);
  async function action(fn: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await fn();
      refresh();
    } catch (e) {
      setError(msg(e));
    } finally {
      setBusy(false);
    }
  }
  function changeDraft(patch: Partial<Draft>) {
    if (!draft) return;
    const d = {
      ...draft,
      territory_id: draft.territory_id || firstTerritoryId,
      incident_type_id: draft.incident_type_id || firstTypeId,
      ...patch,
    };
    setDraft(d);
    void saveLocal("drafts", userId ?? "guest", d).catch(() =>
      setError("El dispositivo no permitió guardar el borrador"),
    );
  }
  const can = (p: string) => me?.capabilities.includes(p) ?? false;
  const title: Record<string, string> = {
    inicio: "Inicio",
    reportar: "Enviar alertas",
    "mis-reportes": "Mis alertas",
    perfil: "Perfil",
    comunidad: "Comunidad",
    alertas: "Alertas publicadas",
    mapa: "Mapa de riesgos",
    clima: "Pronóstico del tiempo",
    precipitacion: "Precipitación antecedente",
    educacion: "Aprende con nosotros",
    bandeja: "Tu bandeja",
    admin: "Gestión operativa",
  };
  const guestLoginView = section === "perfil" && authReady && !userId;
  return (
    <div className={["inicio", "reportar", "mis-reportes", "perfil"].includes(section) ? `reference-shell${guestLoginView ? " auth-shell" : ""}` : undefined}>
      <a className="skip" href="#main">
        Saltar al contenido
      </a>
      {guestLoginView ? <header className="auth-header"><Link href="/" className="auth-back" aria-label="Volver al inicio"><span aria-hidden="true">←</span></Link><span>Iniciar sesión</span></header> : ["inicio", "reportar", "mis-reportes", "perfil"].includes(section) ? <header className="reference-header">
        <div className="home-menu"><button type="button" aria-label="Abrir menú" disabled={!hydrated} aria-expanded={menuOpen} aria-controls="home-menu-links" onClick={() => setMenuOpen(!menuOpen)}><Icon name="menu" /></button><nav id="home-menu-links" aria-label="Menú principal" hidden={!menuOpen}>{[["/clima", "Pronóstico"], ["/alertas", "Alertas recientes"], ["/mapa", "Mapa de riesgos"], ["/comunidad", "Comunidad"], ["/educacion", "Aprende con nosotros"], ["/perfil", "Perfil"]].map(([href,label])=><Link href={href} key={href}>{label}</Link>)}</nav></div>
        <Link href="/" className="reference-brand">Alertas Guanay</Link>
        <div className="reference-actions"><Link href="/educacion" className="home-help" aria-label="Información y preparación">i</Link><Link href="/bandeja" aria-label="Bandeja"><Icon name="bell" />{inbox.length > 0 && <span className="count">{inbox.length}</span>}</Link><button onClick={refresh} aria-label="Actualizar información" disabled={loading}><Icon name="refresh" /></button></div>
      </header> : <header>
        <Link href="/" className="brand"><span className="brand-icon">≈</span><span>ALERTAS <strong>GUANAY</strong><small>Información que nos conecta</small></span></Link>
        <div className="header-actions"><Link href="/bandeja" aria-label="Bandeja">◷<span className="count">{inbox.length}</span></Link><button onClick={refresh} aria-label="Actualizar información">↻</button></div>
      </header>}
      <main id="main">
        {!["inicio", "reportar", "mis-reportes", "perfil"].includes(section) && <><div className="eyebrow">GUANAY / LA PAZ, BOLIVIA</div>
        <div className="page-title">
          <h1>{title[section] ?? "Detalle"}</h1>
          {section !== "inicio" && (
            <Link href="/" className="back">
              ← Inicio
            </Link>
          )}
        </div>
        </>}
        {section === "inicio" && <h1 className="visually-hidden">Inicio · Alertas Guanay</h1>}
        {section === "reportar" && <h1 className="visually-hidden">Enviar alertas · Alertas Guanay</h1>}
        {section === "mis-reportes" && <h1 className="visually-hidden">Mis alertas · Alertas Guanay</h1>}
        {section === "perfil" && <h1 className="visually-hidden">Perfil · Alertas Guanay</h1>}
        {offline && (
          <div className="banner">
            Sin conexión ·{" "}
            {cachedAt
              ? `contenido público guardado el ${date(cachedAt)}`
              : "los envíos se guardan en este dispositivo"}
            . Ausencia de datos no implica ausencia de riesgo.
          </div>
        )}
        {error && (
          <div role="alert" className="error">
            {error} <button onClick={refresh}>Reintentar consulta</button>
          </div>
        )}
        {notice && (
          <p role="status" className="success">
            {notice}
          </p>
        )}
        {loading && (
          <p role="status" className="loading">
            Actualizando información…
          </p>
        )}
        {section === "inicio" && <Home weather={weather} now={now} alertCount={loading || error ? null : alerts.filter(a => a.state === "published" && Date.parse(a.valid_until) > now).length} />}
        {section === "perfil" && authReady && <div className={guestLoginView ? "login-page" : "profile-page"}>
          {!userId ? (
            <>
            <Login
              onLogin={async () => {
                const guest = await readLocal("drafts", "guest");
                if (guest) {
                  const { data } = await supabase.auth.getUser();
                  if (data.user) {
                    await saveLocal("drafts", data.user.id, guest);
                    setDraft(guest);
                    await removeLocal("drafts", "guest");
                    refresh();
                  }
                }
              }}
              onError={setError}
            />
            </>
          ) : (
            <>
              <div className="profile-heading"><span className="profile-avatar"><Icon name="user" /></span><div><h2>Perfil</h2><p>Tu cuenta y actividad</p></div></div>
              <div className="profile-summary"><span className="profile-summary-label">Cuenta de demostración</span><strong>{userEmail || "Correo sin información actualizada"}</strong><p>Rol: {me?.assignments.map(x => roleLabel[x.role_id] ?? x.role_id).filter((x, i, all) => all.indexOf(x) === i).join(", ") || "Cargando"}</p></div>
              <div className="profile-options"><a href="#preferencias">Zonas y preferencias <span aria-hidden="true">→</span></a><a href="#contrasena">Actualizar contraseña <span aria-hidden="true">→</span></a><Link href="/bandeja">Mis notificaciones <span aria-hidden="true">→</span></Link></div>
              <div className="profile-signout">
                <button
                  onClick={() =>
                    action(async () => {
                      generation.current++;
                      await purgePrivate();
                      await supabase.auth.signOut();
                      setReports([]);
                      setInbox([]);
                      setNotice(
                        "Sesión cerrada y datos privados locales eliminados.",
                      );
                    })
                  }
                >
                  Cerrar sesión y borrar datos privados locales
                </button>
              </div>
              <section className="profile-reports" aria-labelledby="profile-reports-title"><div className="profile-section-head"><div><span>ACTIVIDAD PERSONAL</span><h2 id="profile-reports-title">Mis alertas enviadas</h2></div><Link href="/mis-reportes">Ver detalles →</Link></div><p>Son reportes ciudadanos privados. Solo una revisión autorizada puede publicarlos en Comunidad; no son alertas oficiales.</p>{loading ? <p role="status">Cargando reportes…</p> : error ? <p>Sin información actualizada. Reintenta la consulta para ver tus reportes.</p> : reports.length ? <div className="profile-report-list">{[...reports].sort((a,b) => Date.parse(b.created_at) - Date.parse(a.created_at)).map(r => <article key={r.id}><div><strong>{types.find(t => t.id === r.incident_type_id)?.name ?? "Incidente"}</strong><span>{statusLabel[r.status] ?? r.status}</span></div><p>{r.description}</p><small>{territories.find(t => t.id === r.territory_id)?.name ?? "Zona sin información actualizada"} · {date(r.created_at)}</small></article>)}</div> : <div className="profile-report-empty"><Icon name="reports" /><p>Aún no has enviado reportes.</p><Link href="/reportar">Crear un reporte →</Link></div>}{pendingDraft && <p className="profile-pending">Tienes un reporte guardado en este dispositivo, pendiente de confirmación del servidor. <Link href="/mis-reportes">Ver estado</Link></p>}</section>
              <Preferences
                me={me}
                territories={territories}
                onSave={(s) =>
                  action(async () => {
                    await api("me/subscriptions", "PUT", { subscriptions: s });
                    setNotice(
                      "Preferencias guardadas. La bandeja funciona sin push.",
                    );
                  })
                }
              />
              <PasswordUpdate onError={setError} onSuccess={setNotice} />
              {(can("report.read_assigned") ||
                can("alert.create") ||
                can("user.manage")) && (
                <Link className="button" href="/admin">
                  Abrir gestión operativa
                </Link>
              )}
            </>
          )}</div>}
        {section === "reportar" && (
          <>
            {queued ? <div className="card"><h2>Guardado en este dispositivo; pendiente de envío</h2><p>No está recibido hasta que lo confirme el servidor.</p><button onClick={() => void sendQueued()}>Reintentar envío</button></div> :
              draft && types.length > 0 && territories.length > 0 ?
              <ReportFlow draft={draft} types={types} territories={territories} userId={userId} busy={busy} changeDraft={changeDraft} onQueue={() => void action(async () => { await saveLocal("queue", userId!, draft); setPendingDraft(draft); setQueued(true); setNotice("Guardado en este dispositivo; pendiente de envío."); })} /> :
              <Empty>Sin borrador. <button onClick={() => setDraft({ client_report_id: crypto.randomUUID(), territory_id: firstTerritoryId, incident_type_id: firstTypeId, description: "", location_reference: "" })}>Crear otro reporte</button></Empty>}
          </>
        )}
        {section === "mis-reportes" && <MyReports userId={userId} reports={reports} pending={pendingDraft} types={types} territories={territories} busy={busy} onRetry={() => void sendQueued()} onEdit={(r, description) => void action(async () => { await api(`me/reports/${r.id}`, "PATCH", { description, expected_version: r.version }); setNotice("Corrección privada recibida; la publicación anterior conserva su versión revisada."); })} />}
        {(section === "comunidad" || section === "mapa") && (
          <>
            {section === "mapa" && <RiskMap />}
            <div className="section-intro">
              <p>
                Reporte comunitario revisado significa que un revisor aprobó
                esta versión para compartirla. No certifica el hecho ni es una
                orden de evacuación.
              </p>
              {section === "mapa" ? (
                <Link href="/comunidad">Ver comunidad →</Link>
              ) : (
                <Link href="/mapa">Abrir mapa →</Link>
              )}
            </div>
            {publications
              .filter((p) => !path[1] || p.id === path[1])
              .map((p) => (
                <article className="card publication" key={p.id}>
                  <span className="pill">
                    Reporte comunitario revisado · Demostración
                  </span>
                  <h2>{p.public_content}</h2>
                  <p>⌖ {p.public_location_reference}</p>
                  <small>
                    Revisión {date(p.reviewed_at)} · versión pública {p.version}
                  </small>
                  <Link href={`/comunidad/${p.id}`}>
                    Enlace a publicación →
                  </Link>
                  {userId && (
                    <Corroboration
                      id={p.id}
                      onSubmit={(body) =>
                        action(async () => {
                          await api(
                            `community-reports/${p.id}/corroborations`,
                            "POST",
                            body,
                          );
                          setNotice(
                            "Aportación privada recibida, pendiente de revisión. No suma confirmaciones públicas.",
                          );
                        })
                      }
                    />
                  )}
                </article>
              ))}
            {!publications.some((p) => !path[1] || p.id === path[1]) && (
              <Empty>
                No hay publicaciones visibles. Esto no significa ausencia de
                riesgo.
              </Empty>
            )}
          </>
        )}
        {section === "alertas" && (
          <>
            <p>
              Emisores ficticios de demostración. Las alertas se publican por
              separado de los reportes comunitarios.
            </p>
            <Link href="/alertas/historico">
              Ver histórico y cancelaciones →
            </Link>
            {alerts
              .filter(
                (a) =>
                  path[1] === "historico" ||
                  (!path[1]
                    ? a.state === "published" && Date.parse(a.valid_until) > now
                    : a.id === path[1]),
              )
              .map((a) => (
                <AlertCard key={a.id} alert={a} />
              ))}
            {!alerts.some(
              (a) =>
                path[1] === "historico" ||
                (!path[1]
                  ? a.state === "published" && Date.parse(a.valid_until) > now
                  : a.id === path[1]),
            ) && (
              <Empty>
                No hay alertas publicadas. No equivale a ausencia de riesgo.
              </Empty>
            )}
          </>
        )}
        {section === "bandeja" &&
          (!userId ? (
            <Empty>
              <Link href="/perfil">Ingresa para consultar tu bandeja</Link>
            </Empty>
          ) : (
            <>
              <p>
                Persistente aunque se deniegue push. Las novedades de tu zona se
                recuperan al volver a conectar.
              </p>
              {inbox.map((i) => (
                <article className="card" key={i.id}>
                  <span className="pill">
                    Demostración ·{" "}
                    {eventLabel[i.kind] ?? "Actualización de tu zona"}
                  </span>
                  <p>
                    Versión {i.version} · {date(i.created_at)}
                  </p>
                  <Link
                    href={`/${i.kind.startsWith("community") ? "comunidad" : "alertas"}/${i.entity_id}`}
                  >
                    Consultar estado actual →
                  </Link>
                  {i.kind === "community.withdrawn" && (
                    <p>
                      La publicación fue retirada y ya no aparece en la
                      comunidad.
                    </p>
                  )}
                </article>
              ))}
              {!inbox.length && (
                <Empty>
                  No tienes novedades distribuidas. Verifica tus zonas seguidas.
                </Empty>
              )}
            </>
          ))}
        {section === "clima" && (
          <>
            <Link href="/precipitacion">Precipitación antecedente →</Link>
            <div className="card">
              <span className="pill">
                {weather?.status ?? "Sin información actualizada"}
              </span>
              <h2>Pronóstico por hora y siete días</h2>
              <p>{weather?.payload?.source}</p>
              <p>
                Consultado: {date(weather?.fetched_at)} · antigüedad{" "}
                {weather?.age_seconds ?? "—"} s{" "}
                {weather?.stale ? "· desactualizado" : ""}
              </p>
              <p>
                Es una estimación modelada; no es una medición local ni predice
                calles inundables. Punto de consulta, sin cobertura municipal
                validada.
              </p>
              {weather?.payload && (
                <>
                  <h3>Por hora</h3>
                  <div className="scroll">
                    <table>
                      <caption>Hora de La Paz · valores del proveedor</caption>
                      <thead>
                        <tr>
                          <th>Hora</th>
                          <th>Temperatura</th>
                          <th>Lluvia</th>
                          <th>Probabilidad</th>
                          <th>Humedad</th>
                          <th>Viento</th>
                        </tr>
                      </thead>
                      <tbody>
                        {weather.payload.hourly.time
                          .slice(0, 24)
                          .map((t, i) => (
                            <tr key={i}>
                              <td>
                                {date(
                                  String(t).endsWith("Z") ? String(t) : `${t}Z`,
                                )}
                              </td>
                              {[
                                "temperature_2m",
                                "precipitation",
                                "precipitation_probability",
                                "relative_humidity_2m",
                                "wind_speed_10m",
                              ].map((k) => (
                                <td key={k}>
                                  {weather.payload!.hourly[k]?.[i] ?? "—"}{" "}
                                  {weather.payload!.units[k]}
                                </td>
                              ))}
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                  <h3>Siete días</h3>
                  <div className="week">
                    {weather.payload.daily.time.map((t, i) => (
                      <article key={i}>
                        <strong>
                          {
                            date(
                              String(t).includes("T")
                                ? String(t)
                                : `${t}T12:00:00Z`,
                            ).split(",")[0]
                          }
                        </strong>
                        <p>
                          {weather.payload!.daily.temperature_2m_min[i]}–
                          {weather.payload!.daily.temperature_2m_max[i]} °C
                        </p>
                        <small>
                          {weather.payload!.daily.precipitation_sum[i]} mm
                          estimados
                        </small>
                      </article>
                    ))}
                  </div>
                </>
              )}
            </div>
          </>
        )}
        {section === "precipitacion" && (
          <Empty>
            Sin información actualizada de precipitación antecedente. No hay
            pluviómetros ni serie histórica integrados.{" "}
            <Link href="/clima">Consultar lluvia pronosticada →</Link>
          </Empty>
        )}
        {section === "educacion" && (
          <>
            <p>
              Contenido educativo de demostración; protocolos y material local
              pendientes de validación.
            </p>
            {[
              [
                "Antes de las lluvias",
                "Prepara con tu familia cómo mantenerse en contacto. Consulta fuentes verificadas y revisa la vigencia de los avisos.",
              ],
              [
                "Reporta sin exponerte",
                "Describe lo que observaste desde un lugar seguro. Evita incluir nombres, teléfonos o domicilios. No te acerques a una crecida para fotografiarla.",
              ],
              [
                "Entiende las fuentes",
                "Un pronóstico es modelado; un reporte ciudadano requiere contraste. Sin información actualizada no significa riesgo bajo.",
              ],
            ].map(([h, p]) => (
              <details className="card" key={h}>
                <summary>{h}</summary>
                <p>{p}</p>
              </details>
            ))}
          </>
        )}
        {section === "admin" &&
          (!userId ? (
            <Empty>
              <Link href="/perfil">
                Ingresa con una cuenta operadora de demostración
              </Link>
            </Empty>
          ) : (
            <>
              <nav className="tabs">
                {can("report.read_assigned") && <a href="#review">Revisión</a>}
                {can("alert.create") && <a href="#publish">Alertas</a>}
                {can("user.manage") && <a href="#roles">Roles</a>}
              </nav>
              {can("report.read_assigned") && (
                <section id="review">
                  <h2>Cola territorial de revisión</h2>
                  <p>
                    Comprueba el contenido y redacta expresamente la proyección
                    pública sin datos personales.
                  </p>
                  {reports.map((r) => (
                    <Review
                      key={`${r.id}-${r.version}`}
                      report={r}
                      busy={busy}
                      onDecision={(b) =>
                        action(async () => {
                          await api(`admin/reports/${r.id}/review`, "POST", b);
                          setNotice(
                            "Decisión registrada. Aprobar no genera una alerta.",
                          );
                        })
                      }
                    />
                  ))}
                  {!reports.length && (
                    <Empty>No hay reportes en tus territorios.</Empty>
                  )}
                  <h2>Publicaciones visibles</h2>
                  {publications.map((p) => (
                    <div className="card" key={p.id}>
                      <p>{p.public_content}</p>
                      <form
                        action={`/v1/admin/community-reports/${p.id}/withdraw`}
                        method="post"
                        onSubmit={(e) => {
                          e.preventDefault();
                          const f = new FormData(e.currentTarget);
                          void action(async () => {
                            await api(
                              `admin/community-reports/${p.id}/withdraw`,
                              "POST",
                              {
                                reason: f.get("reason"),
                                expected_version: p.version,
                              },
                            );
                            setNotice("Retiro registrado.");
                          });
                        }}
                      >
                        <Field
                          label="Motivo de retiro"
                          name={`withdraw-${p.id}`}
                        >
                          <input
                            id={`withdraw-${p.id}`}
                            name="reason"
                            required
                            minLength={3}
                            maxLength={500}
                          />
                        </Field>
                        <button disabled={busy}>Retirar publicación</button>
                      </form>
                    </div>
                  ))}
                </section>
              )}
              {can("alert.create") && (
                <section id="publish">
                  <h2>Redactar alerta de demostración</h2>
                  <AlertForm
                    territories={territories.filter((t) =>
                      me?.assignments.some(
                        (x) =>
                          x.territory_id === t.id && x.role_id === "publisher",
                      ),
                    )}
                    publications={publications}
                    busy={busy}
                    onSave={(b) =>
                      action(async () => {
                        const draft = await api("admin/alerts", "POST", b);
                        setNotice(
                          `Borrador guardado: ${draft.id}. Aún no está publicado.`,
                        );
                        setDraftAlert(draft);
                      })
                    }
                  />
                  {draftAlert && (
                    <div className="card">
                      <h3>Borrador: {draftAlert.title}</h3>
                      <p>{draftAlert.instructions}</p>
                      <button
                        disabled={busy}
                        onClick={() =>
                          action(async () => {
                            await api(
                              `admin/alerts/${draftAlert.id}/publish`,
                              "POST",
                              {
                                expected_version: draftAlert.version,
                                reason: "Publicación explícita de demostración",
                              },
                            );
                            setDraftAlert(null);
                            setNotice("Alerta publicada con autorización.");
                          })
                        }
                      >
                        Publicar alerta con permiso
                      </button>
                    </div>
                  )}
                  <h2>Alertas publicadas</h2>
                  {alerts.map((a) => (
                    <div className="card" key={a.id}>
                      <AlertCard alert={a} />
                      {a.state === "published" && (
                        <form
                          action={`/v1/admin/alerts/${a.id}/update`}
                          method="post"
                          onSubmit={(e) => {
                            e.preventDefault();
                            const f = new FormData(e.currentTarget);
                            void action(async () => {
                              await api(`admin/alerts/${a.id}/update`, "POST", {
                                expected_version: a.version,
                                reason: f.get("reason"),
                                instructions: f.get("instructions"),
                              });
                              setNotice("Nueva versión publicada.");
                            });
                          }}
                        >
                          <Field
                            label="Instrucciones revisadas"
                            name={`instructions-${a.id}`}
                          >
                            <textarea
                              id={`instructions-${a.id}`}
                              name="instructions"
                              required
                              minLength={10}
                              maxLength={2000}
                              defaultValue={a.instructions}
                            />
                          </Field>
                          <Field
                            label="Motivo de cambio o cancelación"
                            name={`reason-${a.id}`}
                          >
                            <input
                              id={`reason-${a.id}`}
                              name="reason"
                              required
                              minLength={3}
                              maxLength={500}
                            />
                          </Field>
                          <button disabled={busy}>
                            Publicar actualización
                          </button>
                          <button
                            type="button"
                            className="secondary"
                            disabled={busy}
                            onClick={(e) => {
                              const form = e.currentTarget.form!;
                              if (!form.reportValidity()) return;
                              const f = new FormData(form);
                              void action(async () => {
                                await api(
                                  `admin/alerts/${a.id}/cancel`,
                                  "POST",
                                  {
                                    expected_version: a.version,
                                    reason: f.get("reason"),
                                  },
                                );
                                setNotice("Cancelación publicada.");
                              });
                            }}
                          >
                            Cancelar alerta
                          </button>
                        </form>
                      )}
                    </div>
                  ))}
                </section>
              )}
              {can("user.manage") && (
                <RoleAdmin
                  territories={territories}
                  onSave={(id, b) =>
                    action(async () => {
                      await api(`admin/users/${id}/role-assignments`, "PUT", b);
                      setNotice(
                        "Asignaciones guardadas y auditadas; aplican en la siguiente operación.",
                      );
                    })
                  }
                />
              )}
              <>
                {!can("report.read_assigned") &&
                  !can("alert.create") &&
                  !can("user.manage") && (
                    <Empty>
                      Tu cuenta no tiene facultades operativas. Los permisos se
                      asignan por territorio.
                    </Empty>
                  )}
              </>
            </>
          ))}
      </main>
      {!guestLoginView && <footer>
        Demostración de Alertas Guanay · Sin atención de emergencias real
        <br />
        <Link href="/educacion">Fuentes y preparación</Link> · Hora de Bolivia
        (UTC−4)
      </footer>}
      {!guestLoginView && <nav className="bottom-nav" aria-label="Navegación principal">
        {[
          ["/", "⌂", "Inicio"],
          ["/reportar", "＋", "Enviar alertas"],
          ["/mis-reportes", "▤", "Mis alertas"],
          ["/perfil", "○", "Perfil"],
        ].map(([href, icon, label]) => (
          <Link
            key={href}
            href={href}
            aria-current={pathname === href ? "page" : undefined}
          >
            <span aria-hidden="true">{["inicio", "reportar", "mis-reportes", "perfil"].includes(section) ? <Icon name={href === "/" ? "home" : href === "/reportar" ? "report" : href === "/mis-reportes" ? "reports" : "user"} /> : icon}</span>
            {label}
          </Link>
        ))}
      </nav>}
    </div>
  );
  // function-scoped hook is declared unconditionally below state declarations in component execution
  function setDraftAlert(value: Alert | null) {
    setAlertState(value);
  }
}

function Login({
  onLogin,
  onError,
}: {
  onLogin: () => Promise<void>;
  onError: (e: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return (
    <form
      className="card form-card"
      action="/perfil"
      method="post"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setBusy(true);
        try {
          const { error } = await supabase.auth.signInWithPassword({
            email: String(f.get("email")),
            password: String(f.get("password")),
          });
          if (error) throw error;
          await onLogin();
        } catch (e) {
          onError(msg(e));
        } finally {
          setBusy(false);
        }
      }}
    >
      <h2>Ingresar a la demostración</h2>
      <p>
        Seis cuentas ficticias. Contraseña local compartida:{" "}
        <code>Guanay-Demo-2026!</code>
      </p>
      <Field label="Cuenta de demostración" name="email">
        <select id="email" name="email" autoComplete="username">
          {["ana", "beto", "revisor", "publicador", "admin", "revisor-b"].map(
            (x) => (
              <option key={x} value={`${x}@demo.guanay.test`}>
                {x}@demo.guanay.test
              </option>
            ),
          )}
        </select>
      </Field>
      <Field label="Contraseña" name="password">
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          defaultValue="Guanay-Demo-2026!"
        />
      </Field>
      <button disabled={busy || !ready}>
        {busy ? "Ingresando…" : "Ingresar"}
      </button>
      <p className="muted">
        No uses datos reales. Registro y recuperación abiertos no están
        habilitados.
      </p>
    </form>
  );
}
function PasswordUpdate({ onError, onSuccess }: { onError: (message: string) => void; onSuccess: (message: string) => void }) {
  const [busy, setBusy] = useState(false);
  return <form id="contrasena" className="card form-card profile-password" onSubmit={async e => {
    e.preventDefault();
    const form = e.currentTarget;
    const password = String(new FormData(form).get("password"));
    setBusy(true);
    onError("");
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      form.reset();
      onSuccess("Contraseña actualizada.");
    } catch (error) { onError(msg(error)); }
    finally { setBusy(false); }
  }}><h2>Actualizar contraseña</h2><Field label="Nueva contraseña" name="new-password"><input id="new-password" name="password" type="password" autoComplete="new-password" minLength={12} required /></Field><button disabled={busy}>{busy ? "Guardando…" : "Guardar contraseña"}</button></form>;
}
function AlertCard({ alert: a }: { alert: Alert }) {
  const now = useNow();
  return (
    <article className="alert-content">
      <span className="pill">
        Demostración · {severityLabel[a.severity]} ·{" "}
        {a.state === "cancelled"
          ? "Cancelada"
          : Date.parse(a.valid_until) < now
            ? "Expirada"
            : "Publicada"}
      </span>
      <h2>
        <Link href={`/alertas/${a.id}`}>{a.title}</Link>
      </h2>
      <p>{a.instructions}</p>
      <p>
        {a.issuer} · Vigencia hasta {date(a.valid_until)} · v{a.version}
      </p>
      <details>
        <summary>Historial de comunicaciones</summary>
        {a.history?.map((v) => (
          <p key={v.version}>
            v{v.version} · {v.reason} · {date(v.created_at)}
          </p>
        ))}
      </details>
    </article>
  );
}
function Review({
  report: r,
  busy,
  onDecision,
}: {
  report: Report;
  busy: boolean;
  onDecision: (body: unknown) => void;
}) {
  return (
    <article className="card">
      <span className="pill">
        Privado · {statusLabel[r.status]} · v{r.version}
      </span>
      <h3>{r.description}</h3>
      <p>{r.location_reference}</p>
      <small>{r.id}</small>
      {["received", "under_review", "needs_info"].includes(r.status) && (
        <form
          action={`/v1/admin/reports/${r.id}/review`}
          method="post"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const decision =
              (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") ??
              "approve";
            onDecision({
              decision,
              reason: f.get("reason"),
              expected_version: r.version,
              ...(decision === "approve"
                ? {
                    public_content: f.get("public_content"),
                    public_location_reference: f.get(
                      "public_location_reference",
                    ),
                  }
                : {}),
            });
          }}
        >
          <Field
            label="Contenido público aprobado (sin datos personales)"
            name={`public-${r.id}`}
          >
            <textarea
              id={`public-${r.id}`}
              name="public_content"
              minLength={10}
              maxLength={2000}
            />
          </Field>
          <Field label="Referencia pública revisada" name={`location-${r.id}`}>
            <input
              id={`location-${r.id}`}
              name="public_location_reference"
              minLength={3}
              maxLength={300}
            />
          </Field>
          <Field label="Motivo de decisión *" name={`review-${r.id}`}>
            <input
              id={`review-${r.id}`}
              name="reason"
              required
              minLength={3}
              maxLength={500}
            />
          </Field>
          <div className="button-row">
            <button name="decision" value="approve" disabled={busy}>
              Aprobar publicación comunitaria
            </button>
            <button
              className="secondary"
              name="decision"
              value="request_info"
              disabled={busy}
            >
              Pedir información
            </button>
            <button
              className="secondary"
              name="decision"
              value="reject"
              disabled={busy}
            >
              Rechazar
            </button>
          </div>
        </form>
      )}
    </article>
  );
}
function AlertForm({
  territories,
  publications,
  busy,
  onSave,
}: {
  territories: Territory[];
  publications: Publication[];
  busy: boolean;
  onSave: (body: unknown) => void;
}) {
  return (
    <form
      className="card form-card"
      action="/v1/admin/alerts"
      method="post"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        onSave({
          territory_id: f.get("territory_id"),
          ...(f.get("publication_id")
            ? { publication_id: f.get("publication_id") }
            : {}),
          title: f.get("title"),
          instructions: f.get("instructions"),
          severity: f.get("severity"),
          valid_until: new Date(String(f.get("valid_until"))).toISOString(),
        });
      }}
    >
      <Field label="Zona autorizada" name="alert-territory">
        <select id="alert-territory" name="territory_id" required>
          {territories.map((t) => (
            <option value={t.id} key={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Publicación relacionada (opcional)" name="publication">
        <select id="publication" name="publication_id">
          <option value="">Sin relación</option>
          {publications.map((p) => (
            <option key={p.id} value={p.id}>
              {p.public_content.slice(0, 80)}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Título de alerta *" name="alert-title">
        <input
          id="alert-title"
          name="title"
          required
          minLength={5}
          maxLength={160}
        />
      </Field>
      <Field label="Instrucciones *" name="alert-instructions">
        <textarea
          id="alert-instructions"
          name="instructions"
          required
          minLength={10}
          maxLength={2000}
        />
      </Field>
      <Field label="Severidad" name="severity">
        <select id="severity" name="severity">
          <option value="information">Información</option>
          <option value="warning">Advertencia</option>
          <option value="danger">Peligro</option>
        </select>
      </Field>
      <Field label="Vigencia hasta * (hora del dispositivo)" name="valid-until">
        <input
          id="valid-until"
          name="valid_until"
          type="datetime-local"
          required
        />
      </Field>
      <button disabled={busy}>Guardar borrador de alerta</button>
    </form>
  );
}
function Corroboration({
  id,
  onSubmit,
}: {
  id: string;
  onSubmit: (body: unknown) => void;
}) {
  return (
    <details>
      <summary>También lo observé</summary>
      <form
        action={`/v1/community-reports/${id}/corroborations`}
        method="post"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          onSubmit({
            description: f.get("description"),
            observed_at: new Date(String(f.get("observed_at"))).toISOString(),
          });
        }}
      >
        <Field
          label="Tu observación (privada, pendiente de revisión)"
          name={`corroboration-${id}`}
        >
          <textarea
            id={`corroboration-${id}`}
            name="description"
            minLength={10}
            maxLength={1000}
            required
          />
        </Field>
        <Field
          label="Fecha y hora observada (hora del dispositivo)"
          name={`observed-${id}`}
        >
          <input
            id={`observed-${id}`}
            name="observed_at"
            type="datetime-local"
            required
          />
        </Field>
        <button>Enviar aportación a revisión</button>
      </form>
    </details>
  );
}
function Preferences({
  me,
  territories,
  onSave,
}: {
  me: Me | null;
  territories: Territory[];
  onSave: (s: Me["subscriptions"]) => void;
}) {
  return (
    <form
      id="preferencias"
      className="card"
      action="/v1/me/subscriptions"
      method="post"
      key={JSON.stringify(me?.subscriptions)}
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        onSave(
          territories
            .filter((t) => f.has(`zone-${t.id}`))
            .map((t) => ({
              territory_id: t.id,
              community: f.has(`community-${t.id}`),
              alerts: f.has(`alerts-${t.id}`),
            })),
        );
      }}
    >
      <h2>Zonas y preferencias</h2>
      {territories.map((t) => {
        const s = me?.subscriptions.find((x) => x.territory_id === t.id);
        return (
          <fieldset key={t.id}>
            <legend>{t.name}</legend>
            {[
              ["zone", "Seguir zona", !!s],
              ["community", "Actividad comunitaria", s?.community ?? true],
              ["alerts", "Alertas publicadas", s?.alerts ?? true],
            ].map(([key, label, checked]) => (
              <label className="check" key={String(key)}>
                <input
                  name={`${key}-${t.id}`}
                  type="checkbox"
                  defaultChecked={Boolean(checked)}
                />
                {label}
              </label>
            ))}
          </fieldset>
        );
      })}
      <button>Guardar preferencias</button>
    </form>
  );
}
function RoleAdmin({
  territories,
  onSave,
}: {
  territories: Territory[];
  onSave: (id: string, b: unknown) => void;
}) {
  const [users, setUsers] = useState<{ id: string; display_name: string }[]>(
    [],
  );
  const [error, setError] = useState("");
  useEffect(() => {
    api("admin/users")
      .then(setUsers)
      .catch((e) => setError(msg(e)));
  }, []);
  return (
    <section id="roles">
      <h2>Asignaciones territoriales</h2>
      {error && <p role="alert">{error}</p>}
      <form
        className="card"
        action="/v1/admin/users"
        method="post"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          onSave(String(f.get("user")), {
            territory_id: f.get("zone"),
            roles: f.getAll("roles"),
          });
        }}
      >
        <p>
          Reemplaza todos los roles de la persona en la zona seleccionada.
          Administración no concede publicación automáticamente. No puedes
          cambiar tus propios privilegios.
        </p>
        <Field label="Persona ficticia" name="role-user">
          <select name="user" id="role-user" required>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.display_name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Territorio" name="role-zone">
          <select name="zone" id="role-zone" required>
            {territories.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </Field>
        <fieldset>
          <legend>Roles a conservar en esta zona</legend>
          {["citizen", "reviewer", "publisher", "administrator"].map((r) => (
            <label className="check" key={r}>
              <input type="checkbox" name="roles" value={r} />
              {roleLabel[r]}
            </label>
          ))}
        </fieldset>
        <button>Guardar asignaciones auditadas</button>
      </form>
    </section>
  );
}
function useNow() {
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 10000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

