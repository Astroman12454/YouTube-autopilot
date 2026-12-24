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
await build({ stdin: { contents: 'export {__rigTest, uprightProps} from "./Toon3D"; export {setUpgrades, UPGRADES} from "./upgrades"; export * as THREE from "three";', resolveDir: path.join(here, "../src") }, bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error", loader: { ".json": "json" }, banner: { js: 'import {createRequire} from "node:module"; const require = createRequire(import.meta.url);' } });
const { __rigTest: R, uprightProps, setUpgrades, UPGRADES, THREE } = await import(pathToFileURL(out).href);
setUpgrades(UPGRADES);
const who = process.argv[2] ?? "earl", k = new R.Kit();
const e = who === "earl" ? R.buildEarl3D(k) : who === "rocco" ? R.buildRocco3D(k) : who === "gary" ? R.buildGary3D(k) : R.buildFamily3D(k, who);
const collect = () => { e.root.updateMatrixWorld(true); const v = []; e.root.traverse((o) => { if (o.visible && (o.isGroup || o.userData.handRig || o.userData.propName)) v.push(o.getWorldPosition(new THREE.Vector3())); }); return v; };
const put = (p, t) => { e.root.traverse((o) => { if (o.userData.propName) o.userData.mouthK = o.userData.earK = 0; }); e.pose({ fx: 0.5, mood: "neutral", ...p }, t, 0, 0, 0); uprightProps(e.root, t); };
const BEFORE = [{ pose: "eat", prop: "burger", bt: 1.1 }, { pose: "phone", bt: 1.2 }, { pose: "drink", prop: "coffee", bt: 0.9 }, { pose: "cheer", bt: 0.4 }, { pose: "kneel", bt: 1 }, { pose: "walk", bt: 0.7 }];
let bad = 0, n = 0, worst = 0;
for (const pose of R.POSES) for (const prop of [undefined, "burger"]) { const p = { pose, prop, bt: 0.9 };
  put({ pose: "stand", bt: 2 }, 5); put(p, 21); put(p, 21); const a = collect();
  for (const b of BEFORE) { put(b, 33); put(p, 21); const c = collect(); n++;
    let d = 0; if (c.length === a.length) c.forEach((x, i) => { d = Math.max(d, x.distanceTo(a[i])); }); else d = 9;
    worst = Math.max(worst, d); if (d > 0.005) { bad++; if (bad <= 12) console.log(`  ${pose}${prop ? "+" + prop : ""} después de ${b.pose}: ${d.toFixed(3)} m`); } } }
console.log(`${who}: ${bad} de ${n} instantes dependen del fotograma anterior (peor ${worst.toFixed(3)} m)`); process.exitCode = bad ? 1 : 0;
