"use client";
import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
export default function RiskMap({ onPick, point }: { onPick?: (longitude: number, latitude: number) => void; point?: [number, number] }) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const onPickRef = useRef(onPick);
  useEffect(() => { onPickRef.current = onPick; }, [onPick]);
  const [error, setError] = useState("");
  const marker = useRef<maplibregl.Marker | null>(null);
  useEffect(() => {
    if (!ref.current) return;
    let map: maplibregl.Map;
    try {
      maplibregl.setWorkerUrl(new URL("/maplibre-worker.mjs", window.location.href).href);
      map = new maplibregl.Map({
        container: ref.current,
        style:
          process.env.NEXT_PUBLIC_MAP_STYLE ??
          "https://demotiles.maplibre.org/style.json",
        center: [-67.88332, -15.49756],
        zoom: 12,
      });
      mapRef.current = map;
      map.addControl(new maplibregl.NavigationControl());
      map.on("click", (event) => onPickRef.current?.(event.lngLat.lng, event.lngLat.lat));
      map.on("error", () =>
        setError(
          "Cartografía no disponible. Consulta las publicaciones en la lista.",
        ),
      );
    } catch {
      setError("Este dispositivo no pudo abrir el mapa. Consulta la lista.");
    }
    return () => { marker.current?.remove(); marker.current = null; mapRef.current = null; map?.remove(); };
  }, []);
  useEffect(() => {
    if (!mapRef.current || !point) return;
    marker.current?.remove();
    marker.current = new maplibregl.Marker({ color: "#b14f48" }).setLngLat(point).addTo(mapRef.current);
    mapRef.current.easeTo({ center: point, zoom: Math.max(mapRef.current.getZoom(), 13) });
  }, [point]);
  return (
    <>
      <div ref={ref} className="map" aria-label={onPick ? "Mapa para elegir ubicación del reporte" : "Mapa base de Guanay"} />
      {error && <p role="status">{error}</p>}
      <p className="muted">
        {onPick
          ? "Mapa base de demostración, sin límites oficiales ni capas de amenaza. Toca el mapa para marcar un punto aproximado privado."
          : "Punto de referencia de consulta, sin límites oficiales ni capas de amenaza. Las publicaciones usan referencias textuales revisadas: no se colocan puntos privados en el mapa. Sin sistema remoto integrado."}
      </p>
    </>
  );
}
