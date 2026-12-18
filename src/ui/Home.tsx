import Link from "next/link";
import Image from "next/image";
import { useId } from "react";
import titleInfoStyles from "./WeatherTitleInfo.module.css";
import type { Weather } from "../shared/types";

export function Icon({ name, className = "" }: { name: string; className?: string }) {
  const paths: Record<string, React.ReactNode> = {
    menu: <path d="M4 6h16M4 12h16M4 18h16" />,
    refresh: <><path d="M20 10a8 8 0 1 0-1 8M20 3v7h-7" /></>,
    bell: <><path d="M5 17h14l-2-3V9a5 5 0 0 0-10 0v5l-2 3Z" /><path d="M10 21h4M12 2v2" /></>,
    weather: <><path d="M8 16H6a4 4 0 1 1 1-8 5 5 0 0 1 9 3 3 3 0 1 1 1 6h-6M8 20l-1 2m6-2-1 2" /><path d="M16 2v2m5 3-2 1M6 3l1 2" /></>,
    megaphone: <><path d="m4 10 12-6v14L4 14v-4Zm3 5 2 6h3l-2-5M20 8v6M2 10v4" /></>,
    map: <><path d="m3 7 6-3 6 3 6-3v16l-6 3-6-3-6 3V7Zm6-3v16m6-13v16" /></>,
    report: <><path d="M9 21h6l-1-11h-4L9 21Zm3-16V2M5 5l2 2m12-2-2 2M4 12H1m22 0h-3M7 17H4m16 0h-3" /><circle cx="12" cy="8" r="1" /></>,
    home: <><path d="m2 11 10-9 10 9M5 9v12h5v-7h4v7h5V9" /></>,
    reports: <><path d="M5 3h14v18H5zM9 8h6m-6 4h6m-6 4h4" /></>,
    user: <><circle cx="12" cy="7" r="4" /><path d="M4 22v-3a8 8 0 0 1 16 0v3" /></>,
    book: <><path d="M12 6C9 3 5 3 2 4v15c4-1 7-1 10 2 3-3 6-3 10-2V4c-3-1-7-1-10 2Zm0 0v15" /></>,
  };
  return <svg className={`ui-icon ${className}`} width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] ?? paths.report}</svg>;
}

function SectionLabel({ icon, children, href }: { icon: string; children: React.ReactNode; href: string }) {
  return <Link className="home-section-label" href={href}><span className="section-medallion"><Icon name={icon} /></span><h2>{children}</h2><span className="section-info" aria-hidden="true">i</span></Link>;
}

function WeatherTitleInfo() {
  const tooltipId = useId();
  return <div className={titleInfoStyles.row}>
    <Image className={titleInfoStyles.image} src="/icons/hidrometeorologico.png" alt="" aria-hidden="true" width={42} height={42} />
    <h2 className={titleInfoStyles.title}>Pronóstico meteorológico</h2>
    <span className={titleInfoStyles.infoGroup}>
      <button className={titleInfoStyles.infoButton} type="button" aria-label="Información sobre Pronóstico meteorológico" aria-describedby={tooltipId}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M9.6 9a2.5 2.5 0 1 1 4.3 1.8c-1.1 1-1.9 1.3-1.9 3" /><path d="M12 17h.01" /></svg>
      </button>
      <span className={titleInfoStyles.tooltip} id={tooltipId} role="tooltip">Consulta el pronóstico disponible para Guanay. Puede mostrar datos modelados y no hay sensores locales integrados. Si no hay datos vigentes, verás “Sin información actualizada”.</span>
    </span>
  </div>;
}

function BellArt() {
  return <svg viewBox="0 0 180 160" className="feature-art" aria-hidden="true"><path d="M35 126c19-6 13-27 17-49 3-23 15-38 36-39 23-2 40 14 43 39 3 22-2 41 15 49" fill="#efba4c" /><path d="M74 43c-11 13-13 32-12 54 1 17-2 25-13 29" fill="none" stroke="#e9a343" strokeWidth="15" strokeLinecap="round" /><circle cx="89" cy="135" r="14" fill="#efba4c" /><path d="M31 128h117" stroke="#efba4c" strokeWidth="17" strokeLinecap="round" /><circle cx="88" cy="37" r="8" fill="#f2c65b" /><circle cx="124" cy="53" r="31" fill="#e96d73" /><path d="M124 35v22" stroke="white" strokeWidth="9" strokeLinecap="round" /><circle cx="124" cy="69" r="4.5" fill="white" /></svg>;
}

function MapArt() {
  return <svg viewBox="0 0 180 160" className="feature-art" aria-hidden="true"><path d="m20 139 119-40-49-35 59-23" fill="none" stroke="#c9c9c6" strokeWidth="17" strokeLinecap="round" strokeLinejoin="round" /><path d="m90 65 59-24" stroke="#dfdfdb" strokeWidth="10" />{[[54,113,18],[136,84,18],[98,43,14],[150,22,10]].map(([x,y,r])=><g key={x} transform={`translate(${x} ${y})`}><path d={`M0 ${r+17} -${r*.82} ${r*.55} H${r*.82}Z`} fill="#b59a42" /><circle r={r} fill="#b59a42" /><circle r={r-4} fill="#f8f7e9" /></g>)}</svg>;
}

export default function Home({ weather, alertCount, now }: { weather: Weather | null; alertCount: number | null; now: number }) {
  const times = weather?.payload?.hourly.time ?? [];
  const currentHour = times.findIndex((time) => Date.parse(String(time).endsWith("Z") ? String(time) : `${time}-04:00`) >= now - 3600000);
  const temperature = currentHour >= 0 ? weather?.payload?.hourly.temperature_2m?.[currentHour] : undefined;
  const hasWeather = now > 0 && !weather?.stale && weather?.status !== "Sin información actualizada" && typeof temperature === "number";
  return <div className="reference-home">
    <section>
      <SectionLabel icon="weather" href="/clima">Pronóstico meteorológico</SectionLabel>
      <WeatherTitleInfo />
      <Link href="/clima" className="home-weather">
        <div className="weather-summary"><strong>Para el día de hoy:</strong><p>{hasWeather ? "Consulta el pronóstico para Guanay" : "Sin información actualizada"}</p><span>ESTADO DE MONITOREO</span><b className="monitoring-state">SIN DATOS LOCALES</b></div>
        <div className="weather-current"><strong>Ahora:</strong><span>{hasWeather ? "Pronóstico modelado" : "Sin observación local"}</span><svg viewBox="0 0 100 76" className="weather-art" aria-hidden="true"><circle cx="39" cy="31" r="19" fill="#efbd50" /><path d="M39 3v5m0 46v5M11 31h5m46 0h5M19 11l4 4m32 32 4 4M19 51l4-4m32-32 4-4" stroke="#f4cf6b" strokeWidth="5" strokeLinecap="round" /><path d="M45 64a13 13 0 1 1 2-26 17 17 0 0 1 32 8 9 9 0 0 1-1 18Z" fill="#ccd4d5" /></svg><b className="weather-temperature">{hasWeather ? `${Math.round(temperature)}° C` : "—° C"}</b></div>
        <small>{weather?.demonstration ? "Datos de demostración · " : ""}{weather?.provider ? `${weather.provider} · ` : ""}{weather?.fetched_at ? `Consulta: ${new Date(weather.fetched_at).toLocaleString("es-BO", { timeZone: "America/La_Paz" })}` : "Fuente meteorológica pendiente"}. Sin sensores integrados.</small>
      </Link>
    </section>
    <section>
      <SectionLabel icon="megaphone" href="/alertas">Alertas recientes</SectionLabel>
      <Link href="/alertas" className="home-feature"><BellArt /><div><h3>Recibe alertas<br />oportunas</h3><p>{alertCount === null ? "Consulta las alertas publicadas" : `${alertCount} alertas vigentes · demostración`}</p></div></Link>
    </section>
    <section>
      <SectionLabel icon="report" href="/mapa">Mapa de riesgos</SectionLabel>
      <Link href="/mapa" className="home-feature"><MapArt /><div><h3>Monitoreo<br />de riesgos</h3><p>Sin sistema remoto integrado</p></div></Link>
    </section>
    <section>
        <SectionLabel icon="report" href="/reportar">Enviar alertas</SectionLabel>
      <div className="home-report-card"><h3>Selecciona un tipo de incidente</h3><div className="home-report-types">{[["weather", "Lluvia intensa"], ["map", "Inundación"], ["report", "Otro incidente"]].map(([icon,label])=><Link href="/reportar" key={label}><Icon name={icon} /><span>{label}</span></Link>)}</div><p>Tu reporte es privado y requiere revisión antes de publicarse.</p></div>
    </section>
    <Link href="/educacion" className="home-education"><Icon name="book" /><span>Aprende con nosotros<small>Preparación y cuidado de la comunidad</small></span><span aria-hidden="true">→</span></Link>
    <p className="home-risk-note">La ausencia de datos o alertas publicadas no implica ausencia de riesgo.</p>
  </div>;
}
