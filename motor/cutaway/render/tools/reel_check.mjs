// Los movimientos grabados (Reels.ts) en cada cuerpo, fotograma a fotograma y sin navegador: cuánto salta lo que más salta, si algo se hunde en el suelo y si los pies vuelan.
// Uso: node tools/reel_check.mjs  → JSON [{who, clip, jump, sink, air}] (metros)
import { build } from "esbuild";
import path from "node:path"; import { mkdtempSync } from "node:fs"; import os from "node:os"; import { pathToFileURL, fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url)), ctx = new Proxy({}, { get: (_, k) => (k === "measureText" ? () => ({ width: 10 }) : k === "createLinearGradient" || k === "createRadialGradient" ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };
const out = path.join(mkdtempSync(path.join(os.tmpdir(), "reel-")), "s.mjs");
await build({ stdin: { contents: 'export {__rigTest} from "./Toon3D"; export {clearArms} from "./Clear"; export {lowest} from "./Spills"; export {reelLen} from "./Reels"; export {VARIANTS} from "./Attitudes"; export {setUpgrades, UPGRADES} from "./upgrades"; export * as THREE from "three";', resolveDir: path.join(here, "../src") }, bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error", loader: { ".png": "dataurl", ".jpg": "dataurl", ".woff2": "dataurl", ".ttf": "dataurl" } });
const { __rigTest: R, clearArms, lowest, reelLen, setUpgrades, UPGRADES, THREE } = await import(pathToFileURL(out).href); setUpgrades(UPGRADES); const k = new R.Kit(), rows = [];
const mk = { earl: () => R.buildEarl3D(k), rocco: () => R.buildRocco3D(k), gary: () => R.buildGary3D(k), mom: () => R.buildFamily3D(k, "mom") };
for (const [who, f] of Object.entries(mk)) for (const [clip, over] of [["rusa", { pose: "dance", dance: "russian" }], ["repollo", { pose: "dance", dance: "cabbage" }], ["pollo", { pose: "dance", dance: "chicken" }], ["charleston", { pose: "dance", dance: "charleston" }], ["risa", { pose: "laugh", nth: 3, vs: 0 }]]) {
  const e = f(), pts = []; e.root.traverse((o) => { if (o.userData.handRig) pts.push(["mano", o]); if (o.userData.head) pts.push(["cabeza", o]); }); let prev, jump = 0, what = "", sink = 0, air = 0; const n = Math.round((reelLen(clip) + 0.8) * 30);
  for (let i = 0; i < n; i++) { e.pose({ fx: 0.5, mood: "happy", bt: 0.6 + i / 30, ...over }, 20 + i / 30, 0, 0, 0); clearArms(e.root); e.root.updateMatrixWorld(true);
    const rig = e.root.userData.rig, low = lowest(rig); sink = Math.min(sink, low); air = Math.max(air, low); const cur = [...pts.map(([a, o]) => [a, o.getWorldPosition(new THREE.Vector3())]), ...[rig.L, rig.R].map((g) => ["pie", g.knee.localToWorld(new THREE.Vector3(0, -(g.hip.position.y + g.knee.position.y) * 2 / 3, 0))])];
    if (prev) cur.forEach(([a, v], j) => { const d = v.distanceTo(prev[j][1]); if (d > jump) { jump = d; what = `${a} ${i}`; } }); prev = cur; }
  rows.push({ who, clip, jump: +jump.toFixed(3), what, sink: +sink.toFixed(3), air: +air.toFixed(3) });
}
console.log(JSON.stringify(rows));
