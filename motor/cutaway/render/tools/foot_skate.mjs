// Mide cuánto resbala el pie APOYADO al andar y correr (Earl en Node, sin navegador). Uso: node tools/foot_skate.mjs [earl,rocco,gary,mom…] [happy,angry,sad…: el paso de cada ánimo, Gait.WALKS]
// Salida: por paso y rumbo, metros por segundo que se desliza el tobillo mientras toca el suelo (0 = pisa de verdad) y hundimiento máximo.
import { build } from "esbuild";
import path from "node:path";
import { mkdtempSync } from "node:fs";
import os from "node:os";
import { pathToFileURL, fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const ctx = new Proxy({}, { get: (_, k) => (k === "measureText" ? () => ({ width: 10 }) : k === "createLinearGradient" || k === "createRadialGradient" ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };
const out = path.join(mkdtempSync(path.join(os.tmpdir(), "skate-")), "s.mjs");
await build({ stdin: { contents: 'export {__rigTest} from "./Toon3D"; export {setUpgrades} from "./upgrades"; export {stepOf} from "./Gait"; export * as THREE from "three";', resolveDir: path.join(here, "../src") }, bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error", loader: { ".json": "json" } });
const { __rigTest, setUpgrades, stepOf, THREE } = await import(pathToFileURL(out).href);
setUpgrades(["clay_depth", "tight_frame", "hero_body", "body_v2", "cel_look", "clean_frame"]);
// 24-12-2026: lo que tiene que estar quieto es el punto de la SUELA que toca el suelo (talón al caer, punta al despegar), no el tobillo.
const res = {}, V = (x, y, z) => new THREE.Vector3(x, y, z);
for (const who of (process.argv[2] ?? "earl").split(",")) for (const pose of ["walk", "run"]) for (const mood of (process.argv[3] ?? "neutral").split(",")) for (const heading of [0.0, 0.8, Math.PI / 2, -2.2]) {
  const k = new __rigTest.Kit(), e = who === "earl" ? __rigTest.buildEarl3D(k) : who === "rocco" ? __rigTest.buildRocco3D(k) : who === "gary" ? __rigTest.buildGary3D(k) : __rigTest.buildFamily3D(k, who), st = stepOf({ pose, mood }), speed = (pose === "run" ? 3.4 : 1.3) * st.v;
  const put = (t) => { const d = speed * (t - 1), X = Math.sin(heading) * d, Z = Math.cos(heading) * d; e.pose({ pose, mood, heading, dist: d * st.k, gaitK: st.k, bt: t, fx: 0.5, from: pose }, t, 0, X, Z); e.root.updateMatrixWorld(true); };
  put(1); const knees = []; e.root.traverse((o) => { if (o.userData.shoe) knees.push(o); }); if (!knees.length) throw new Error("sin zapatos"); const L = knees[0], legs = [L, ...L.parent.parent.children.flatMap((h) => h.children.filter((c) => c !== L && !c.isMesh && c.userData.foot))];
  const corners = legs.map((kn) => { const s = L.userData.shoe, m = kn.userData.foot[kn.userData.foot.length - 1]; return { kn, m, pts: [s.toe, s.heel].map((z) => V(0, -s.b, z)), ay: s.ay }; });
  const prev = legs.map(() => null); let slide = 0, n = 0, sink = 0, low = 9, high = -9;
  for (let f = 30; f < 150; f++) { put(f / 30); const hipY = legs[0].parent.getWorldPosition(V()).y; low = Math.min(low, hipY); high = Math.max(high, hipY);
    corners.forEach((c, i) => { const ang = c.m.o.rotation.x - c.m.rx, w = c.pts.map((q) => { const p = q.clone().applyAxisAngle(V(1, 0, 0), ang); p.y += c.ay; return c.kn.localToWorld(p); });
      const j = w[0].y <= w[1].y ? 0 : 1, a = w[j]; sink = Math.min(sink, a.y); const down = a.y < 0.006;
      if (down && prev[i] && prev[i].j === j) { slide += Math.hypot(a.x - prev[i].a.x, a.z - prev[i].a.z); n++; } prev[i] = down ? { a, j } : null; }); }
  res[`${who === "earl" ? "" : who + " "}${pose}${mood === "neutral" ? "" : " " + mood} rumbo ${heading.toFixed(2)}`] = `${((slide / Math.max(1, n)) * 30).toFixed(2)} m/s resbala (avanza ${speed}), hunde ${(-sink * 100).toFixed(1)} cm, ${n} fotogramas apoyado, cadera ${((high - low) * 100).toFixed(0)} cm`;
}
console.log(JSON.stringify(res, null, 1));
