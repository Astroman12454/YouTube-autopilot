// Comprueba que los pies NO se mueven mientras el cuerpo actúa (Body.plant) y cuánto se mueven cadera, pecho y cabeza en 4 s de cada gesto.
// Uso: node tools/stand_feet.mjs [earl|rocco|gary]
import { build } from "esbuild";
import path from "node:path"; import { mkdtempSync } from "node:fs"; import os from "node:os"; import { pathToFileURL, fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const ctx = new Proxy({}, { get: (_, k) => (k === "measureText" ? () => ({ width: 10 }) : String(k).startsWith("create") ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };
const out = path.join(mkdtempSync(path.join(os.tmpdir(), "feet-")), "s.mjs");
await build({ stdin: { contents: 'export {__rigTest} from "./Toon3D"; export {setUpgrades, UPGRADES} from "./upgrades"; export * as THREE from "three";', resolveDir: path.join(here, "../src") }, bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error", loader: { ".json": "json" }, banner: { js: 'import {createRequire} from "node:module"; const require = createRequire(import.meta.url);' } });
const { __rigTest: R, setUpgrades, UPGRADES, THREE } = await import(pathToFileURL(out).href); setUpgrades(UPGRADES);
const who = process.argv[2] ?? "earl", k = new R.Kit(), e = who === "earl" ? R.buildEarl3D(k) : who === "rocco" ? R.buildRocco3D(k) : R.buildGary3D(k);
const body = e.root.children[0], legs = body.children.filter((c) => !c.isMesh && c.children.some((g) => !g.isMesh && g.position.y < -0.2) && c.position.y > 0.4 && c.position.y < 0.9);
let head; e.root.traverse((o) => { if (o.userData.head) head = o; }); const chest = head.parent, S = legs[0].position.y + legs[0].children.find((c) => !c.isMesh).position.y;
const range = (a) => { const b = new THREE.Box3().setFromPoints(a).getSize(new THREE.Vector3()); return b; };
for (const pose of ["talk", "stand", "point", "think", "look", "cheer", "recoil", "cross_arms", "eat"]) for (const mood of pose === "talk" ? ["neutral", "happy", "stoned", "sad", "angry"] : ["neutral"]) {
  const F = [[], []], H = [], C = [], P = []; let low = 9;
  for (let f = 18; f < 138; f++) { const t = 20 + f / 30; e.pose({ pose, mood, bt: f / 30, fx: 0.5, from: "stand" }, t, 0.4, 0, 0); e.root.updateMatrixWorld(true);
    legs.forEach((h, i) => { const kn = h.children.find((c) => !c.isMesh && c.position.y < -0.2), a = kn.localToWorld(new THREE.Vector3(0, -S, 0)); F[i].push(a); low = Math.min(low, a.y); });
    P.push(body.getWorldPosition(new THREE.Vector3())); C.push(chest.localToWorld(new THREE.Vector3(0, 0.5, 0))); H.push(head.localToWorld(new THREE.Vector3(0, 0.3, 0))); }
  const cm = (v) => `${(v.x * 100).toFixed(0)}×${(v.y * 100).toFixed(0)}`;
  console.log(`${pose}/${mood}: pies ${F.map((a) => cm(range(a))).join(" y ")} cm · cadera ${cm(range(P))} · pecho ${cm(range(C))} · cabeza ${cm(range(H))} · suelo ${(low * 100).toFixed(1)} cm`);
}
