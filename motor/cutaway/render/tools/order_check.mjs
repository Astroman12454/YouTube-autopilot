// Los fotogramas se pintan sueltos y desordenados (varios navegadores a la vez): el MISMO instante tiene que salir igual venga de donde venga.
// Coloca cada gesto en limpio y después de otro cualquiera (con comida o móvil en la mano) y mide la diferencia. Uso: node tools/order_check.mjs [earl|rocco|gary|<familia>]
import { build } from "esbuild";
import path from "node:path";
import { mkdtempSync } from "node:fs";
import os from "node:os";
import { pathToFileURL, fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const ctx = new Proxy({}, { get: (_, k) => (k === "measureText" ? () => ({ width: 10 }) : k === "createLinearGradient" || k === "createRadialGradient" ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };
const out = path.join(mkdtempSync(path.join(os.tmpdir(), "pops-")), "s.mjs");
await build({ stdin: { contents: 'export {__rigTest, uprightProps} from "./Toon3D"; export {LIE} from "./Gestures"; export {setUpgrades, UPGRADES} from "./upgrades"; export * as THREE from "three";', resolveDir: path.join(here, "../src") }, bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error", loader: { ".json": "json" }, banner: { js: 'import {createRequire} from "node:module"; const require = createRequire(import.meta.url);' } });
const { __rigTest: R, LIE, uprightProps, setUpgrades, UPGRADES, THREE } = await import(pathToFileURL(out).href);
setUpgrades(UPGRADES);
const who = process.argv[2] ?? "earl", k = new R.Kit();
const e = who === "earl" ? R.buildEarl3D(k) : who === "rocco" ? R.buildRocco3D(k) : who === "gary" ? R.buildGary3D(k) : R.buildFamily3D(k, who);
const collect = () => { e.root.updateMatrixWorld(true); const v = [], walk = (o) => { if (!o.visible && o !== e.root) return; if (o.isGroup || o.userData.handRig || o.userData.propName) v.push(o.getWorldPosition(new THREE.Vector3())); o.children.forEach(walk); }; walk(e.root); return v; };   // solo lo que se ve de verdad (también por sus padres)
const put = ({ across, bed, ...p }, t) => { LIE.across = !!across; LIE.bed = bed ?? 0; e.root.traverse((o) => { if (o.userData.propName) o.userData.mouthK = o.userData.earK = 0; }); e.pose({ fx: 0.5, mood: "neutral", ...p }, t, 0, 0, 0); uprightProps(e.root, t); LIE.across = false; LIE.bed = 0; };
const BEFORE = [{ pose: "eat", prop: "burger", bt: 1.1 }, { pose: "eat", prop: "cereal", bt: 1.3 }, { pose: "phone", bt: 1.2 }, { pose: "drink", prop: "coffee", bt: 0.9 }, { pose: "cheer", bt: 0.4 }, { pose: "kneel", bt: 1 }, { pose: "walk", bt: 0.7 }, { pose: "lie", across: true, mood: "cry", bt: 1.3 }, { pose: "lie", across: true, mood: "sad", bt: 1.6 }, { pose: "lie", bed: 0.7, mood: "angry", bt: 1.5 }];   // también después de una rabieta o un ovillo en el suelo (25-12-2026): doblan rodillas y tronco como ningún otro gesto
let bad = 0, n = 0, worst = 0; const FLOOR = ["happy", "bored", "cry", "sad", "scared", "stoned", "confused"].flatMap((mood) => [{ pose: "lie", across: true, mood, bt: 1.4 }, { pose: "lie", bed: 0.7, mood, bt: 1.4 }]);
for (const p of [...R.POSES.flatMap((pose) => [undefined, "burger", "cereal"].map((prop) => ({ pose, prop, bt: 0.9 }))), ...FLOOR]) { const { pose, prop } = p;
  put({ pose: "stand", bt: 2 }, 5); put(p, 21); put(p, 21); const a = collect();
  for (const b of BEFORE) { put(b, 33); put(p, 21); const c = collect(); n++;
    let d = 0; if (c.length === a.length) c.forEach((x, i) => { d = Math.max(d, x.distanceTo(a[i])); }); else d = 9;
    worst = Math.max(worst, d); if (d > 0.005) { bad++; if (bad <= 12) console.log(`  ${pose}${prop ? "+" + prop : ""}${p.across ? " (suelo, " + p.mood + ")" : p.bed ? " (cama, " + p.mood + ")" : ""} después de ${b.pose}${b.across ? " (suelo, " + b.mood + ")" : ""}: ${d.toFixed(3)} m`); } } }
console.log(`${who}: ${bad} de ${n} instantes dependen del fotograma anterior (peor ${worst.toFixed(3)} m)`); process.exitCode = bad ? 1 : 0;
