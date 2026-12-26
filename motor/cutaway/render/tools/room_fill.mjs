// room_fill.mjs [nombre,nombre…] — PLANO CON FONDO (25-12-2026): por cada interior del kit, qué parte del ancho libre a los lados de él tiene algo detrás en los planos 0–3,
// tal como toca y con `fullShot` (Toon3D). Sale ordenado de más vacío a más lleno; con nombres, solo esos.
import { build } from "esbuild"; import path from "node:path"; import { mkdtempSync, readFileSync } from "node:fs"; import os from "node:os"; import { pathToFileURL } from "node:url";
const ctx = new Proxy({}, { get: (_, k) => (k === "measureText" ? () => ({ width: 10 }) : k === "createLinearGradient" || k === "createRadialGradient" ? () => ({ addColorStop() {} }) : k === "getImageData" ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => {}), set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };
const out = path.join(mkdtempSync(path.join(os.tmpdir(), "fill-")), "s.mjs");
await build({ stdin: { contents: 'export {__rigTest as R} from "./Toon3D"; export {setUpgrades} from "./upgrades"; export * as THREE from "three";', resolveDir: "src" }, bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error",
  loader: { ".wasm": "binary", ".woff2": "dataurl", ".ttf": "dataurl", ".png": "dataurl", ".jpg": "dataurl" }, banner: { js: 'import {createRequire as __cr} from "node:module"; const require=__cr(import.meta.url);' } });
const { R, setUpgrades, THREE } = await import(pathToFileURL(out).href); setUpgrades(["clay_depth", "tight_frame", "cast_v2", "body_v2", "hero_body", "hd_3d", "cel_look", "clean_frame"]);
const only = process.argv[2] && process.argv[2] !== "all" ? process.argv[2].split(",") : null, P = JSON.parse(readFileSync("src/kit_places.json", "utf8")).places, rows = [];
for (const p of P) { if (only ? !only.includes(p.name) : p.indoor === false) continue; const n = "toon_" + p.name; let b; try { b = R.SETS[n](); } catch (e) { console.log("FALLA", p.name, String(e.message).slice(0, 90)); continue; }
  const a = [0, 1, 2, 3].map((k) => R.backdrop(b.s, n, k, [0.5], undefined, true)), z = [0, 1, 2, 3].map((k) => R.fullShot(b.s, n, k, [0.5], undefined)), c = z.map((k) => R.backdrop(b.s, n, k, [0.5], undefined, true)); rows.push([Math.min(...c), p.name, a, z, c]); }
rows.sort((q, r) => q[0] - r[0]); const f = (l) => l.map((v) => String(Math.round(v * 100)).padStart(4)).join(""); for (const [, n, a, z, c] of rows) console.log(`${n.padEnd(16)} tocaba ${f(a)}   queda ${f(c)}   planos ${z.join(" ")}`);
const all = rows.flatMap((r) => r[2]), now = rows.flatMap((r) => r[4]), low = (l) => l.filter((v) => v < 0.25).length; console.log(`planos con la pared pelada (< 25 %): ${low(all)} de ${all.length} → ${low(now)}`);
