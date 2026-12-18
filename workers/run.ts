import { Pool } from "pg";
import { openMeteo, simulated } from "../src/modules/weather";
const db = new Pool({
  connectionString: process.env.WORKER_DATABASE_URL,
  max: 2,
});
const once = process.argv.includes("--once");
let stop = false;
process.on("SIGINT", () => {
  stop = true;
});
process.on("SIGTERM", () => {
  stop = true;
});
let nextWeather = 0;
do {
  try {
    const { rows } = await db.query("select * from app.claim_events()");
    for (const e of rows) {
      try {
        await db.query("select app.deliver_event($1,$2)", [
          e.id,
          e.lease_token,
        ]);
      } catch (error) {
        await db.query("select app.deliver_event($1,$2,$3)", [
          e.id,
          e.lease_token,
          (error as Error).message,
        ]);
      }
    }
    if (Date.now() > nextWeather) {
      const p =
        process.env.WEATHER_PROVIDER === "open-meteo" ? openMeteo : simulated;
      const ttl = Number(process.env.WEATHER_TTL_SECONDS ?? 1800);
      const due = (
        await db.query("select app.weather_due($1,$2) due", [p.name, ttl])
      ).rows[0].due;
      if (due) {
        try {
          const f = await p.fetch();
          const firstValidTime = String(f.hourly.time[0]);
          await db.query("select app.save_weather($1,$2,$3,$4)", [
            p.name,
            p.demonstration,
            new Date(
              firstValidTime.endsWith("Z")
                ? firstValidTime
                : `${firstValidTime}Z`,
            ),
            f,
          ]);
        } catch (e) {
          await db.query("select app.save_weather($1,$2,$3,$4,$5)", [
            p.name,
            p.demonstration,
            new Date(),
            {},
            (e as Error).message,
          ]);
        }
      }
      nextWeather =
        Date.now() + Number(process.env.WEATHER_TTL_SECONDS ?? 1800) * 1000;
    }
    if (once)
      console.log(
        `Trabajador: ${rows.length} eventos procesados; push simulado, no enviado.`,
      );
  } catch (e) {
    console.error("Worker:", (e as Error).message);
    if (once) {
      process.exitCode = 1;
      break;
    }
  }
  if (!once && !stop) await new Promise((r) => setTimeout(r, 1500));
} while (!once && !stop);
await db.end();
