import { z } from "zod";
export interface Forecast {
  requested_point: { latitude: number; longitude: number };
  grid_point: { latitude: number; longitude: number };
  units: Record<string, string>;
  hourly: Record<string, unknown[]>;
  daily: Record<string, unknown[]>;
  issued_at: null;
  source: string;
  kind: "modeled_forecast";
}
const point = { latitude: -15.49756, longitude: -67.88332 };
export interface WeatherProvider {
  name: string;
  demonstration: boolean;
  fetch(): Promise<Forecast>;
}
const series = z.record(
  z.string(),
  z.array(z.union([z.string(), z.number(), z.null()])),
);
const forecast = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  hourly_units: z.record(z.string(), z.string()),
  daily_units: z.record(z.string(), z.string()),
  hourly: series,
  daily: series,
});
export const openMeteo: WeatherProvider = {
  name: "Open-Meteo",
  demonstration: false,
  async fetch() {
    const params = new URLSearchParams({
      ...Object.fromEntries(
        Object.entries(point).map(([k, v]) => [k, String(v)]),
      ),
      hourly:
        "temperature_2m,relative_humidity_2m,precipitation,precipitation_probability,wind_speed_10m",
      daily: "precipitation_sum,temperature_2m_max,temperature_2m_min",
      timezone: "UTC",
      forecast_days: "7",
    });
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, {
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) throw new Error(`provider_http_${r.status}`);
    const d = forecast.parse(await r.json());
    if (
      Math.abs(d.latitude - point.latitude) > 0.25 ||
      Math.abs(d.longitude - point.longitude) > 0.25
    )
      throw new Error("grid_outside_query_tolerance");
    const hourly = d.hourly;
    for (const key of [
      "time",
      "temperature_2m",
      "relative_humidity_2m",
      "precipitation",
      "precipitation_probability",
      "wind_speed_10m",
    ])
      if (
        !hourly[key]?.length ||
        hourly[key].length !== hourly.time.length ||
        hourly[key].some((x) => x === null)
      )
        throw new Error("incomplete_forecast");
    for (const key of [
      "time",
      "precipitation_sum",
      "temperature_2m_max",
      "temperature_2m_min",
    ])
      if (d.daily[key]?.length !== 7 || d.daily[key].some((x) => x === null))
        throw new Error("incomplete_daily_forecast");
    return {
      requested_point: point,
      grid_point: { latitude: d.latitude, longitude: d.longitude },
      units: { ...d.hourly_units, ...d.daily_units },
      hourly,
      daily: d.daily,
      issued_at: null,
      source:
        "Open-Meteo Forecast · grilla próxima; cobertura municipal no validada",
      kind: "modeled_forecast",
    };
  },
};
export const simulated: WeatherProvider = {
  name: "Proveedor simulado",
  demonstration: true,
  async fetch() {
    const now = Date.now();
    return {
      requested_point: point,
      grid_point: point,
      units: {
        temperature_2m: "°C",
        precipitation: "mm",
        precipitation_probability: "%",
        relative_humidity_2m: "%",
        wind_speed_10m: "km/h",
        precipitation_sum: "mm",
        temperature_2m_max: "°C",
        temperature_2m_min: "°C",
      },
      hourly: {
        time: Array.from({ length: 24 }, (_, i) =>
          new Date(now + i * 3600000).toISOString(),
        ),
        temperature_2m: Array.from({ length: 24 }, (_, i) => 24 + (i % 5)),
        relative_humidity_2m: Array(24).fill(82),
        wind_speed_10m: Array(24).fill(6),
        precipitation: Array.from({ length: 24 }, (_, i) => i % 4),
        precipitation_probability: Array(24).fill(45),
      },
      daily: {
        time: Array.from({ length: 7 }, (_, i) =>
          new Date(now + i * 86400000).toISOString(),
        ),
        precipitation_sum: [5, 7, 2, 4, 6, 3, 1],
        temperature_2m_max: [29, 30, 28, 29, 31, 30, 28],
        temperature_2m_min: [21, 22, 20, 21, 22, 21, 20],
      },
      issued_at: null,
      source: "Demostración · valores sintéticos, sin valor operativo",
      kind: "modeled_forecast",
    };
  },
};
// Future interfaces only: SENAMHI OGC observations and GloFAS daily simulated discharge require local coverage validation.
