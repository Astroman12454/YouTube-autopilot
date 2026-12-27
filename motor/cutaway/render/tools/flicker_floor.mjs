// Suelos que parpadean (FloorCheck.ts): monta los sitios sin dibujarlos y dice dónde hay dos suelos de distinto color a la misma altura.
// Uso: node tools/flicker_floor.mjs [toon_a,toon_b | --part 0/2]  → sale con 1 si encuentra alguno. Las pruebas ya lo miran en todos los sitios (checkAllSets).
import { build } from "esbuild";
import path from "node:path";
import { mkdtempSync } from "node:fs";
import os from "node:os";
import { pathToFileURL, fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const ctx = new Proxy({}, { get: (_, k) => (k === "measureText" ? () => ({ width: 10 }) : k === "createLinearGradient" || k === "createRadialGradient" ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };
const out = path.join(mkdtempSync(path.join(os.tmpdir(), "suelo-")), "s.mjs");
await build({ stdin: { contents: 'export {__rigTest, initPhysics} from "./Toon3D"; export {sameHeight} from "./FloorCheck"; export {setUpgrades} from "./upgrades";', resolveDir: path.join(here, "../src") }, bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error", define: { "process.env.NODE_ENV": '"production"' },
  loader: { ".wasm": "binary", ".woff2": "dataurl", ".ttf": "dataurl", ".png": "dataurl", ".jpg": "dataurl" }, banner: { js: 'import {createRequire as __cr} from "node:module"; const require=__cr(import.meta.url);' } });
const { __rigTest: R, initPhysics, sameHeight, setUpgrades } = await import(pathToFileURL(out).href);
await initPhysics(); setUpgrades(["clay_depth", "tight_frame", "cast_v2", "body_v2", "hero_body", "hd_3d", "cel_look", "clean_frame"]);
const args = process.argv.slice(2), pi = args.indexOf("--part"), part = pi >= 0 ? args[pi + 1].split("/").map(Number) : null, rest = args.filter((_, i) => pi < 0 || (i !== pi && i !== pi + 1)), all = Object.keys(R.SETS), names = rest[0] ? rest[0].split(",") : part ? all.filter((_, i) => i % part[1] === part[0]) : all;
let bad = 0;
for (const n of names) { const P = sameHeight(R.SETS[n]().s).filter(([a]) => a > 0.03); if (P.length) { bad++; console.log("PARPADEA", n, P.slice(0, 3).map(([a, k]) => `${a.toFixed(2)} m²: ${k}`).join(" · ")); } }
console.log(`${names.length} sitios, ${bad} con dos suelos a la misma altura`); process.exit(bad ? 1 : 0);
