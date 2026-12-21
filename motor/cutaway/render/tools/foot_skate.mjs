// Mide cuánto resbala el pie APOYADO al andar y correr (Earl en Node, sin navegador). Uso: node tools/foot_skate.mjs
// Salida: por paso y rumbo, metros por segundo que se desliza el tobillo mientras toca el suelo (0 = pisa de verdad) y hundimiento máximo.
import { build } from "esbuild";
import path from "node:path";
import { mkdtempSync } from "node:fs";
import os from "node:os";
import { pathToFileURL, fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const ctx = new Proxy({}, { get: (_, k) => (k === "measureText" ? () => ({ width: 10 }) : () => {}), set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };
const out = path.join(mkdtempSync(path.join(os.tmpdir(), "skate-")), "s.mjs");
await build({ stdin: { contents: 'export {__rigTest} from "./Toon3D"; export {setUpgrades} from "./upgrades"; export * as THREE from "three";', resolveDir: path.join(here, "../src") }, bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error", loader: { ".json": "json" } });
const { __rigTest, setUpgrades, THREE } = await import(pathToFileURL(out).href);
setUpgrades(["clay_depth", "tight_frame"]);
const res = {};
for (const pose of ["walk", "run"]) for (const heading of [0.0, 0.8, Math.PI / 2, -2.2]) {
  const k = new __rigTest.Kit(), e = __rigTest.buildEarl3D(k), speed = pose === "run" ? 3.4 : 1.3, body = e.root.children[0];
  const legs = body.children.filter((c) => !c.isMesh && c.children.some((g) => !g.isMesh && g.position.y < -0.2) && c.position.y > 0.5 && c.position.y < 0.8);
  const S = 0.36;
  let prev = [null, null], slide = 0, n = 0, sink = 0;
  for (let f = 30; f < 150; f++) {
    const t = f / 30, dist = speed * (t - 1), X = Math.sin(heading) * dist, Z = Math.cos(heading) * dist;
    e.pose({ pose, heading, dist, bt: t, fx: 0.5, from: pose }, t, 0, X, Z); e.root.updateMatrixWorld(true);
    legs.forEach((h, i) => {
      const kn = h.children.find((c) => !c.isMesh && c.position.y < -0.2), a = kn.localToWorld(new THREE.Vector3(0, -S, 0));
      sink = Math.min(sink, a.y);
      const down = a.y < 0.004;
      if (down && prev[i]) { slide += Math.hypot(a.x - prev[i].x, a.z - prev[i].z); n++; }
      prev[i] = down ? a : null;
    });
  }
  res[`${pose} rumbo ${heading.toFixed(2)}`] = `${((slide / Math.max(1, n)) * 30).toFixed(2)} m/s resbala (avanza ${speed}), hunde ${(-sink * 100).toFixed(1)} cm, ${n} fotogramas apoyado`;
}
console.log(JSON.stringify(res, null, 1));
