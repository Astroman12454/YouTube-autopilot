// Construye todos los escenarios 3D de dibujos fuera del navegador y aplica las normas comunes de Toon3D.camera():
// nada flota, escala real, nada delante del personaje, nada (salvo vehículos) sobre la calzada y nada atraviesa nada en 40 s.
// Uso: node tools/check_sets.mjs  → sale con código 1 y el motivo si algún escenario incumple una norma.
import { build } from "esbuild";
import path from "node:path";
import { mkdtempSync, writeFileSync } from "node:fs";
import os from "node:os";
import { pathToFileURL, fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const ctx = new Proxy({}, { get: (_, k) => (k === "measureText" ? () => ({ width: 10 }) : () => {}), set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };
const out = path.join(mkdtempSync(path.join(os.tmpdir(), "sets-")), "sets.mjs");
await build({ entryPoints: [path.join(here, "../src/Toon3D.tsx")], bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error", jsx: "automatic" });
const { checkAllSets, initPhysics } = await import(pathToFileURL(out).href);
await initPhysics();   // Rapier (rapier3d.ts): los escenarios con escombros lo necesitan
const res = checkAllSets();
const bad = res.filter((r) => r.error);
for (const r of res) console.log(`${r.error ? "FALLA" : "ok   "} ${r.name}${r.error ? " — " + r.error : ""}`);
process.exit(bad.length ? 1 : 0);
