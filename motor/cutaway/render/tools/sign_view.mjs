// Letreros que no se leen (24-12-2026, Luis: «mira entero el motor»): en el aeropuerto, el carrito de maletas tapaba «ONE» del panel de salidas; en
// la DMV, un cartel colgante se comía medio nombre. Monta cada sitio fuera del navegador, pone la cámara de verdad y lanza rayos a cada texto.
// Uso: node tools/sign_view.mjs [--only toon_a,toon_b] [--part 0/2] [--min 0.08] [--shots 0,2] [--json salida.json]
import { build } from "esbuild";
import path from "node:path";
import { mkdtempSync, writeFileSync } from "node:fs";
import os from "node:os";
import { pathToFileURL, fileURLToPath } from "node:url";
const arg = (n, d) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : d; };
const here = path.dirname(fileURLToPath(import.meta.url)), only = arg("--only")?.split(","), part = arg("--part")?.split("/").map(Number), MIN = +arg("--min", 0.08), SHOTS = arg("--shots", "0").split(",").map(Number);
const ctx = new Proxy({}, { get: (_, k) => (k === "measureText" ? () => ({ width: 10 }) : () => {}), set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };
const out = path.join(mkdtempSync(path.join(os.tmpdir(), "signs-")), "s.mjs");
await build({ stdin: { contents: 'export {__rigTest as R, initPhysics, TOON_SETS} from "./Toon3D"; export {setUpgrades} from "./upgrades"; export * as THREE from "three";', resolveDir: path.join(here, "../src") }, bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error",
  loader: { ".wasm": "binary", ".woff2": "dataurl", ".ttf": "dataurl", ".png": "dataurl", ".jpg": "dataurl" }, banner: { js: 'import {createRequire as __cr} from "node:module"; const require=__cr(import.meta.url);' } });
const { R, initPhysics, setUpgrades, TOON_SETS, THREE } = await import(pathToFileURL(out).href);
await initPhysics(); setUpgrades(["clay_depth", "tight_frame", "cast_v2", "body_v2", "hero_body", "hd_3d"]);
const names = (only ?? TOON_SETS).filter((_, i) => !part || i % part[1] === part[0]), res = [];
const NX = 17, NY = 5, top = (o, s) => { let q = o; while (q.parent && q.parent !== s) q = q.parent; return q; };
for (const name of names) {
  let b; try { b = R.SETS[name](); } catch (e) { console.log(`FALLA ${name} ${e.message}`); continue; }
  const s = b.s, signs = [], meshes = []; for (const u of b.ups ?? b.k?.ups ?? []) try { u(1.3); } catch { /* piezas que piden lienzo de verdad */ }
  s.updateMatrixWorld(true);
  s.traverse((o) => { if (!o.isMesh) return; let v = true; for (let q = o; q; q = q.parent) v &&= q.visible; if (!v) return; if (typeof o.userData.texto === "string" && o.userData.texto.trim() && !o.userData.noInk) signs.push(o); const m = o.material; if (o.layers.test(new THREE.Layers()) && !(m.transparent && (m.opacity ?? 1) < 0.5) && m.side !== THREE.BackSide && !o.userData.plane && !R.OUTSET.has(m)) meshes.push(o); });
  if (!signs.length) continue;
  const d = R.camDef(name), f = R.fitPerson(name, 0.33), ray = new THREE.Raycaster();
  for (const shot of SHOTS) {
    const cam = new THREE.PerspectiveCamera(30, 9 / 16, 0.1, 900), w = R.personWorld(name, 0.5, 0.33, 1.3, shot); R.poseCamera(cam, d, 1.3, f.dy, shot, undefined); R.frameCast(cam, [w], 1.98); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    for (const g of signs) {
      const p = g.geometry.parameters ?? {}, W = p.width ?? 1, H = p.height ?? 0.5, n = new THREE.Vector3(0, 0, 1).transformDirection(g.matrixWorld), c = new THREE.Vector3().setFromMatrixPosition(g.matrixWorld); if (n.dot(cam.position.clone().sub(c)) <= 0) continue;
      let inside = 0, hidden = 0, all = 0; const by = {};
      for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) { all++;
        const q = new THREE.Vector3(((i + 0.5) / NX - 0.5) * W * 0.9, ((j + 0.5) / NY - 0.5) * H * 0.7, 0.002).applyMatrix4(g.matrixWorld), v = q.clone().project(cam); if (Math.abs(v.x) > 0.98 || Math.abs(v.y) > 0.98) continue; inside++;
        const dir = q.clone().sub(cam.position), L = dir.length(); ray.set(cam.position, dir.normalize()); ray.far = L - 0.03; const h = ray.intersectObjects(meshes, false).find((x) => x.object !== g); if (h) { hidden++; const t = top(h.object, s), k = t.userData.pieza ?? t.userData.kind ?? t.name ?? t.type; by[k || "suelto"] = (by[k || "suelto"] ?? 0) + 1; } }
      const cov = inside ? hidden / inside : 0; if (cov >= MIN && inside >= all * 0.35) res.push({ name, shot, text: g.userData.texto, cov: +cov.toFixed(2), dentro: +(inside / all).toFixed(2), por: by, x: +c.x.toFixed(2), y: +c.y.toFixed(2), z: +c.z.toFixed(2) });
    }
  }
  s.clear();
}
for (const r of res) console.log(`${r.name}:${r.shot} «${r.text}» tapado ${Math.round(r.cov * 100)} % (en cuadro ${Math.round(r.dentro * 100)} %) por ${JSON.stringify(r.por)}`);
if (arg("--json")) writeFileSync(arg("--json"), JSON.stringify(res));
console.log(`${names.length} sitios, ${res.length} letreros tapados`);
