// Mide los TIRONES al cambiar de gesto: cuánto saltan de un fotograma al siguiente (30 fps) las manos, la cabeza, el tronco y los pies
// en todos los pares de poses, en Node y sin navegador. Uso: node tools/pose_pops.mjs [earl|rocco|gary|<familia>] [--all]
// Un gesto rápido de dibujos mueve la mano ~0,25 m por fotograma; por encima de POP es un salto, no un movimiento.
import { build } from "esbuild";
import path from "node:path";
import { mkdtempSync } from "node:fs";
import os from "node:os";
import { pathToFileURL, fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const ctx = new Proxy({}, { get: (_, k) => (k === "measureText" ? () => ({ width: 10 }) : k === "createLinearGradient" || k === "createRadialGradient" ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };
const out = path.join(mkdtempSync(path.join(os.tmpdir(), "pops-")), "s.mjs");
await build({ stdin: { contents: 'export {__rigTest} from "./Toon3D"; export {clearArms} from "./Clear"; export {setUpgrades, UPGRADES} from "./upgrades"; export * as THREE from "three";', resolveDir: path.join(here, "../src") }, bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error", loader: { ".json": "json" }, banner: { js: 'import {createRequire} from "node:module"; const require = createRequire(import.meta.url);' } });
const { clearArms, __rigTest: R, setUpgrades, UPGRADES, THREE } = await import(pathToFileURL(out).href);
setUpgrades(UPGRADES);
const who = process.argv[2] ?? "earl", k = new R.Kit();
const e = who === "earl" ? R.buildEarl3D(k) : who === "rocco" ? R.buildRocco3D(k) : who === "gary" ? R.buildGary3D(k) : R.buildFamily3D(k, who);
const pts = []; e.root.traverse((o) => { if (o.userData.handRig) pts.push(["mano", o]); if (o.userData.head) pts.push(["cabeza", o]); if (o.userData.foot) pts.push(["pie", o.userData.foot === true ? o : o]); });
const V = new THREE.Vector3(), HEAD = new THREE.Vector3(0, 0.35, 0);
const RAW = process.argv.includes("--raw");   // --raw: sin sacar los brazos del cuerpo (Clear.ts)
const snap = () => { if (!RAW) clearArms(e.root); e.root.updateMatrixWorld(true); return pts.map(([n, o]) => (n === "cabeza" ? o.localToWorld(HEAD.clone()) : o.getWorldPosition(new THREE.Vector3()))); };
const POSES = R.POSES.filter((p) => !["walk", "run"].includes(p));
const POP = 0.3, T0 = 20, rows = [];
for (const from of POSES) for (const to of POSES) { if (from === to) continue;
  const p0 = { pose: from, fx: 0.5, mood: "neutral", from: "stand" }, p1 = { pose: to, fx: 0.5, mood: "neutral", from };
  e.pose({ ...p0, bt: 1.5, from: undefined }, T0, 0, 0, 0); let prev = snap(), worst = 0, at = 0, what = "";
  for (let f = 0; f < 14; f++) { e.pose({ ...p1, bt: f / 30, fromBt: 1.5 + (f + 1) / 30 }, T0 + (f + 1) / 30, 0, 0, 0); const cur = snap();
    cur.forEach((c, i) => { const d = c.distanceTo(prev[i]); if (d > worst) { worst = d; at = f; what = pts[i][0]; } }); prev = cur; }
  rows.push({ from, to, d: worst, f: at, what });
}
rows.sort((a, b) => b.d - a.d);
const pops = rows.filter((r) => r.d > POP);
console.log(`${who}: ${pops.length} de ${rows.length} cambios de gesto con un salto de más de ${POP} m en un fotograma; mediana ${rows[rows.length >> 1].d.toFixed(2)} m; en el fotograma 0: ${pops.filter((r) => r.f === 0).length}`);
for (const r of rows.slice(0, process.argv.includes("--all") ? 1e9 : 12)) console.log(`  ${r.from} → ${r.to}: ${r.d.toFixed(2)} m (${r.what}, fotograma ${r.f})`);
