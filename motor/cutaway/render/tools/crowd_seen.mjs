// ¿Se ve a la gente? (25-12-2026: en la clase, de ocho alumnos no se veía a ninguno, y los sentados junto a una mesa flotaban sobre un cojín.) Monta cada sitio fuera del
// navegador, coloca al grupo con la cámara del plano y cuenta a cuántos se les ve entre los que caben, y si el que está sentado tiene asiento debajo.
// Uso: node tools/crowd_seen.mjs [toon_a,toon_b] [acto1,acto2]   (sin sitios: una muestra; sin actos: cheer, sit_around)
import { build } from "esbuild"; import path from "node:path"; import { mkdtempSync } from "node:fs"; import os from "node:os"; import { pathToFileURL, fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const ctx = new Proxy({}, { get: (_, k) => (k === "measureText" ? () => ({ width: 10 }) : k === "createLinearGradient" || k === "createRadialGradient" ? () => ({ addColorStop() {} }) : k === "getImageData" ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => {}), set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };
const out = path.join(mkdtempSync(path.join(os.tmpdir(), "crowd-")), "s.mjs");
await build({ stdin: { contents: 'export {__rigTest as R, initPhysics} from "./Toon3D"; export {setUpgrades} from "./upgrades"; export * as THREE from "three";', resolveDir: path.join(here, "../src") }, bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error",
  loader: { ".wasm": "binary", ".woff2": "dataurl", ".ttf": "dataurl", ".png": "dataurl", ".jpg": "dataurl" }, banner: { js: 'import {createRequire as __cr} from "node:module"; const require=__cr(import.meta.url);' } });
const { R, initPhysics, setUpgrades, THREE } = await import(pathToFileURL(out).href);
await initPhysics(); setUpgrades(["clay_depth", "tight_frame", "cast_v2", "body_v2", "hero_body", "hd_3d", "cel_look", "clean_frame"]);
const sets = (process.argv[2] || "toon_classroom,toon_lecturehall,toon_boardroom,toon_office,toon_officeparty,toon_xmasden,toon_bar,toon_stadium,toon_church,toon_gym,toon_street,toon_dining").split(","), acts = (process.argv[3] || "cheer,sit_around").split(","), bad = [], V = new THREE.Vector3();
for (const name of sets) { const b = (() => { try { return R.SETS[name]?.(); } catch { return null; } })(); if (!b) { console.log(`${name}: no monta`); continue; }
  for (const act of acts) for (const fx of [0.5, 0.3]) { const w = R.personWorld(name, fx, 0.33, 0, 0), view = R.crowdView(name, 0.33, 0, 1, [w]), kind = R.crowdKind(name, act), c = R.buildCrowd(b.s, `${act}:6`, [], R.crowdMaker(b.s, kind, act, undefined, R.crowdFolk(name, kind, 24)));
    c.update(true, w.X, w.Z, 0, 1.2, 1.2, [], -1, view); b.s.updateMatrixWorld(true); const hu = view.u(w.X, 1.3, w.Z), hh = Math.abs(view.u(w.X + 0.42, 1.3, w.Z) - hu); let seen = 0, on = 0, float = 0; const dbg = [];
    for (const m of c.members) { if (!m?.root.visible) continue; on++; m.root.getWorldPosition(V); const u = view.u(V.x, 1.3, V.z), h = Math.abs(view.u(V.x + 0.34, 1.3, V.z) - u); dbg.push(`${u.toFixed(2)}±${h.toFixed(2)}@${(V.z - w.Z).toFixed(1)}`); if (Math.abs(u) + 0.5 * h < 1 && Math.abs(u - hu) > 0.55 * (h + hh)) seen++;
      if (act === "sit_around") { let hip = null; m.root.traverse((o) => { if (!hip && o.userData.sitHip) hip = o; }); if (hip) { hip.getWorldPosition(V); const ray = new THREE.Raycaster(V.clone(), new THREE.Vector3(0, -1, 0), 0, 0.4), inBody = (o) => { for (let q = o; q; q = q.parent) if (q === m.root) return true; return false; }; ray.layers.enableAll(); if (!ray.intersectObject(b.s, true).some((q) => !inBody(q.object))) float++; } } }
    const line = `${name} ${act} fx ${fx}: se ven ${seen} de ${on}${act === "sit_around" ? `, sin asiento ${float}` : ""}`; console.log(line + (process.env.DBG ? ` · él ${hu.toFixed(2)}±${hh.toFixed(2)} · ${dbg.join(" ")}` : "")); if (seen < 2 || float) bad.push(line);
    c.group.removeFromParent(); c.members.forEach((m) => m?.root.removeFromParent()); } }
console.log(bad.length ? `MAL ${bad.length}` : "BIEN");
