// Comprueba la física 3D (rapier3d.ts) sin navegador: 12 cajas caen desde 3–6 m, se simulan 6 s dos veces y
// (1) las dos pasadas dan exactamente lo mismo (determinista: igual en local y en Actions),
// (2) al final todas están apoyadas (ninguna por debajo del suelo ni flotando), (3) antes de `start` no se mueven.
// Uso: node tools/check_rapier.mjs → código 1 y el motivo si falla.
import { build } from "esbuild";
import path from "node:path";
import { mkdtempSync } from "node:fs";
import os from "node:os";
import { pathToFileURL, fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = mkdtempSync(path.join(os.tmpdir(), "rapier-"));
const entry = path.join(dir, "entry.ts"), out = path.join(dir, "rapier.mjs");
await import("node:fs").then((fs) => fs.writeFileSync(entry, `export * from ${JSON.stringify(path.join(here, "../src/rapier3d.ts"))}; export * as THREE from "three";`));
await build({ entryPoints: [entry], bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error", nodePaths: [path.join(here, "../node_modules")] });
const { initPhysics, physicsDrop, THREE } = await import(pathToFileURL(out).href);
await initPhysics();

function run() {
  const s = new THREE.Scene(), boxes = [];
  for (let i = 0; i < 12; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.4 + (i % 3) * 0.2, 0.3, 0.5));
    m.position.set((i % 4) * 0.5 - 0.75, 3 + i * 0.25, Math.floor(i / 4) * 0.5); m.rotation.set(i * 0.3, i * 0.7, 0); s.add(m); boxes.push(m);
  }
  const up = physicsDrop(boxes, { seconds: 6, start: 1, spin: 2, push: [0.5, 0, 0] });
  up(0.5); const early = boxes.map((b) => b.position.y);
  up(7); s.updateMatrixWorld(true);
  return { early, end: boxes.map((b) => [b.position.x, b.position.y, b.position.z, b.quaternion.w]), boxes: boxes.map((b) => new THREE.Box3().setFromObject(b)) };
}
const a = run(), b = run();
const fail = (m) => { console.log("FALLA " + m); process.exit(1); };
if (JSON.stringify(a.end) !== JSON.stringify(b.end)) fail("dos simulaciones iguales dan resultados distintos (no determinista)");
a.early.forEach((y, i) => { if (Math.abs(y - (3 + i * 0.25)) > 1e-4) fail(`la caja ${i} se mueve antes de start`); });
a.boxes.forEach((bx, i) => { if (bx.min.y < -0.03) fail(`la caja ${i} atraviesa el suelo (${bx.min.y.toFixed(3)} m)`); if (bx.min.y > 1.2) fail(`la caja ${i} sigue en el aire a ${bx.min.y.toFixed(2)} m`); });
console.log("ok física 3D: determinista, quieta antes de start y todas apoyadas al final");
