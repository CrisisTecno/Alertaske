import { copyFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const source = require.resolve("maplibre-gl/dist/maplibre-gl-worker.mjs");
copyFileSync(source, new URL("../public/maplibre-worker.mjs", import.meta.url));
