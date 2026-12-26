// El mismo sitio tiene que salir IGUAL lo construya quien lo construya: la producción dibuja el vídeo con varias pestañas a la vez y cada una
// monta los sitios en un orden distinto. Si algo depende del orden (un contador, un azar compartido), los muebles saltan entre fotogramas.
// Uso: node tools/set_order.mjs [toon_a,toon_b,…]  → construye los sitios en orden y al revés y compara todas sus piezas. Sale con 1 si difieren.
import { build } from "esbuild";
import path from "node:path";
import { mkdtempSync } from "node:fs";
import os from "node:os";
import { pathToFileURL, fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const ctx = new Proxy({}, { get: (_, k) => (k === "measureText" ? () => ({ width: 10 }) : k === "createLinearGradient" || k === "createRadialGradient" ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };
const out = path.join(mkdtempSync(path.join(os.tmpdir(), "orden-")), "s.mjs");
await build({ stdin: { contents: 'export {__rigTest, initPhysics} from "./Toon3D"; export {setUpgrades} from "./upgrades";', resolveDir: path.join(here, "../src") }, bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error", jsx: "automatic",
  loader: { ".wasm": "binary", ".woff2": "dataurl", ".ttf": "dataurl", ".png": "dataurl", ".jpg": "dataurl" }, banner: { js: 'import {createRequire as __cr} from "node:module"; const require=__cr(import.meta.url);' } });
const { __rigTest: R, initPhysics, setUpgrades } = await import(pathToFileURL(out).href);
await initPhysics(); setUpgrades(["clay_depth", "tight_frame", "cast_v2", "body_v2", "hero_body", "hd_3d", "cel_look", "clean_frame"]);
const names = process.argv[2] ? process.argv[2].split(",") : Object.keys(R.SETS);
const print = (n) => { const b = R.SETS[n](); b.s.updateMatrixWorld(true); let h = 0, c = 0; const list = [];
  b.s.traverse((o) => { if (!o.isMesh) return; c++; const e = o.matrixWorld.elements, col = o.material?.color?.getHex?.() ?? 0; const k = [e[12], e[13], e[14], e[0], e[5], e[10]].map((v) => v.toFixed(3)).join() + "," + col; list.push(k); for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) | 0; });
  return { h, c, list }; };
const a = new Map(names.map((n) => [n, print(n)])), bad = [];
for (const n of [...names].reverse()) { const p = print(n), q = a.get(n); if (p.h !== q.h) { const i = p.list.findIndex((v, k) => v !== q.list[k]); bad.push(`${n}: ${q.c} piezas y luego ${p.c}; la primera distinta, la ${i}: ${q.list[i]} → ${p.list[i]}`); } }
console.log(`${names.length} sitios, ${bad.length} distintos según el orden`); bad.slice(0, 40).forEach((b) => console.log("DISTINTO", b)); process.exit(bad.length ? 1 : 0);
