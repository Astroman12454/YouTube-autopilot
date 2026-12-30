// Qué lleva detrás cada sitio puesto a mano (Stage.ts, 30-12-2026): lo monta fuera del navegador y dice qué piezas ha puesto, cuáles no y por qué, y las normas que incumpla.
// Uso: node tools/stage_fill.mjs [toon_a,toon_b | --todos | --cada 9]   → una línea por sitio y, al final, el resumen por tipo de sitio. Sale con 1 si alguno no monta.
import { build } from "esbuild"; import path from "node:path"; import { mkdtempSync, readFileSync } from "node:fs"; import os from "node:os"; import { pathToFileURL, fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url)), src = path.join(here, "../src");
const ctx = new Proxy({}, { get: (_, k) => (k === "measureText" ? () => ({ width: 10 }) : k === "createLinearGradient" || k === "createRadialGradient" ? () => ({ addColorStop() {} }) : k === "getImageData" ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => {}), set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };
const out = path.join(mkdtempSync(path.join(os.tmpdir(), "stage-")), "s.mjs");
await build({ stdin: { contents: 'export {checkAllSets, initPhysics} from "./Toon3D"; export {setUpgrades} from "./upgrades"; export {STAGED} from "./Stage";', resolveDir: src }, bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error",
  loader: { ".wasm": "binary", ".woff2": "dataurl", ".ttf": "dataurl", ".png": "dataurl", ".jpg": "dataurl" }, banner: { js: 'import {createRequire as __cr} from "node:module"; const require=__cr(import.meta.url);' } });
const { checkAllSets, initPhysics, setUpgrades, STAGED } = await import(pathToFileURL(out).href);
await initPhysics(); setUpgrades(["clay_depth", "tight_frame", "cast_v2", "body_v2", "hero_body", "hd_3d", "cel_look", "clean_frame"]);
const P = JSON.parse(readFileSync(path.join(src, "kit_places.json"), "utf8")).places.filter((p) => (p.props ?? []).some((q) => q[0] === "plano"));
const a = process.argv.slice(2), every = a[0] === "--cada" ? Number(a[1]) : 1, names = a.length && !a[0].startsWith("--") ? a[0].split(",") : P.filter((_, i) => i % every === 0).map((p) => `toon_${p.name}`);
const T = {}; let bad = 0, turned = 0;
for (const n of names) { STAGED.theme = ""; STAGED.put = []; STAGED.no = []; STAGED.turn = 0; const [r] = checkAllSets([n]); if (STAGED.turn) turned++; const t = (T[STAGED.theme || "·"] ??= { sites: 0, empty: 0, put: 0, no: {} }); t.sites++; t.put += STAGED.put.length; if (!STAGED.put.length) t.empty++; STAGED.no.forEach((q) => { const w = q.split(": ")[1]; t.no[w] = (t.no[w] ?? 0) + 1; });
  if (r?.error) { bad++; console.log(`FALLA ${n} — ${r.error}`); } else if (names.length < 60 || process.env.DBG) console.log(`${n} [${STAGED.theme}]${STAGED.turn ? ` ↷${Math.round(STAGED.turn * 57.3)}°` : ""} ${STAGED.put.join(" ") || "nada"}${STAGED.no.length ? "  ✗ " + STAGED.no.join(" · ") : ""}${process.env.REJILLA ? "\n" + STAGED.grid : ""}`); }
console.log(Object.entries(T).sort((x, y) => y[1].sites - x[1].sites).map(([k, t]) => `${k}: ${t.sites} sitios, ${(t.put / t.sites).toFixed(1)} piezas de media, ${t.empty} sin nada · ${Object.entries(t.no).sort((x, y) => y[1] - x[1]).map(([w, c]) => `${w} ${c}`).join(", ")}`).join("\n"));
console.log(`cámara de tres cuartos: ${turned} de ${names.length}`);
process.exit(bad ? 1 : 0);
