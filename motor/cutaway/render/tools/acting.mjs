// Actuación (Attitudes.ts), en Node y sin navegador: que cada versión de un gesto sea de verdad distinta, que nada dé tirones ni meta la mano en la cabeza y que de pie nadie
// espere con los dos brazos colgando iguales. Uso: node tools/acting.mjs → JSON { variants, bad: [...] }
import { build } from "esbuild";
import path from "node:path";
import { mkdtempSync } from "node:fs";
import os from "node:os";
import { pathToFileURL, fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const ctx = new Proxy({}, { get: (_, k) => (k === "measureText" ? () => ({ width: 10 }) : k === "createLinearGradient" || k === "createRadialGradient" ? () => ({ addColorStop() {} }) : k === "getImageData" ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => {}), set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };
const out = path.join(mkdtempSync(path.join(os.tmpdir(), "acting-")), "s.mjs");
await build({ stdin: { contents: 'export {__rigTest} from "./Toon3D"; export {VARIANTS, MOOD_STANCES, variantOf, STANCE_S} from "./Attitudes"; export {HANDS} from "./Limbs"; export {setUpgrades} from "./upgrades"; export * as THREE from "three";', resolveDir: path.join(here, "../src") }, bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error", loader: { ".json": "json" } });
const M = await import(pathToFileURL(out).href), { __rigTest: R, VARIANTS, MOOD_STANCES, STANCE_S, HANDS, setUpgrades, THREE } = M;
setUpgrades(["clay_depth", "tight_frame", "hero_body", "body_v2", "cast_v2", "cel_look", "clean_frame"]);

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), bad = [], out2 = { variants: {}, stand: {} };
const CAST = [["earl", (k) => R.buildEarl3D(k)], ["rocco", (k) => R.buildRocco3D(k)], ["mom", (k) => R.buildFamily3D(k, "mom")], ["boss", (k) => R.buildFamily3D(k, "boss")]];
const ONFACE = new Set(["facepalm", "panic", "think", "laugh", "recoil", "plead"]);
/** Manos en el tronco del personaje, y a cuánto quedan del centro de la cabeza (en radios). */
const elbowOut = (e) => { const A = e.root.userData.arms, T = A[0].sh.parent; return A.map((a) => { const p = T.worldToLocal(a.el.getWorldPosition(V())); return Math.abs(p.x) - Math.abs(a.sh.position.x); }); };
const read = (e) => { e.root.updateMatrixWorld(true); const arms = e.root.userData.arms, torso = arms[0].sh.parent; let head = null; e.root.traverse((o) => { if (!head && o.userData.head) head = o; });
  return arms.map((A) => { const h = A.el.children.find((c) => HANDS.has(c)), w = h.localToWorld(V(0, -0.05, 0)), t = torso.worldToLocal(w.clone()), hd = head ? head.worldToLocal(w.clone()) : V(9, 9, 9); return { t, w, hd }; }); };
/** El cuerpo, desde sus pies: cabeza y rodillas (dos maneras pueden llevar las manos igual y ser otra cosa: a saltitos, girado, con una pierna fuera). */
const body = (e) => { let head = null; e.root.traverse((o) => { if (!head && o.userData.head) head = o; }); const L = e.root.userData.legs ?? []; return [head, ...L.map((l) => l.knee)].filter(Boolean).flatMap((o) => { const p = e.root.worldToLocal(o.localToWorld(V(0, 0.2, 0.3))); return [p.x, p.y, p.z]; }); };
for (const [who, mk] of CAST) {
  const k = new R.Kit(), e = mk(k), S = e.root.scale.x;
  // 1. las versiones de cada gesto: distintas entre sí, sin tirones y sin meter la mano en la cabeza
  for (const pose of Object.keys(VARIANTS)) { const n = VARIANTS[pose].length + 1, shots = [];
    for (let v = 0; v < n; v++) { let was = null, fast = 0, inside = 0; const path = [];
      for (let f = 0; f < 66; f++) { const bt = f / 30; e.pose({ pose, mood: v ? VARIANTS[pose][v - 1].only?.[0] ?? "happy" : "happy", bt, fx: 0.5, from: "stand", fromBt: 1 + bt, nth: v, vs: 0, fromNth: 0 }, 5 + bt, 0, 0, 0); const H = read(e);
        for (const q of H) { if (![q.w.x, q.w.y, q.w.z].every(Number.isFinite)) bad.push(`${who} ${pose} ${v}: NaN`); const r = Math.hypot(q.hd.x / 0.4, (q.hd.y - 0.26) / 0.4, q.hd.z / 0.4); if (f > 12 && r < 0.86) inside++; }
        if (was) H.forEach((q, i) => { fast = Math.max(fast, q.w.distanceTo(was[i])); }); was = H.map((q) => q.w.clone()); if (f > 8) path.push([...H.flatMap((q) => [q.t.x, q.t.y, q.t.z]), ...body(e)]); }
      if (fast > 0.32 && `${pose}${v}` !== "dance0") bad.push(`${who} ${pose} ${v}: la mano salta ${fast.toFixed(2)} m en un fotograma`); if (inside > 12 && !ONFACE.has(pose)) bad.push(`${who} ${pose} ${v}: la mano dentro de la cabeza (${inside} fotogramas)`); shots.push(path); }
    let min = 9; for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) { let d = 0; shots[a].forEach((p, i) => { d += Math.hypot(...p.map((x, j) => x - shots[b][i][j])); }); min = Math.min(min, d / shots[a].length); } (out2.variants[who] ??= {})[pose] = +min.toFixed(2); if (min < 0.15) bad.push(`${who} ${pose}: dos versiones casi iguales (${min.toFixed(2)})`); }
  // 2. de pie, hablando 7 s con cada ánimo: sin tirones y nunca con los dos brazos colgando iguales
  for (const mood of Object.keys(MOOD_STANCES)) for (const nth of [0, 1, 2]) { let was = null, fast = 0, same = 0, n = 0;
    for (let f = 0; f < 210; f++) { const bt = f / 30; e.pose({ pose: "stand", mood, bt, fx: 0.5, from: "stand", fromBt: 4 + bt, nth, vs: 5, fromNth: nth + 1 }, 9 + nth + bt, 0.3, 0, 0); const H = read(e); if (was) H.forEach((q, i) => { const d = q.w.distanceTo(was[i]); if (d > fast) fast = d; }); was = H.map((q) => q.w.clone());
      if (f > 10) { n++; const [a, b] = H.map((q) => q.t), el = elbowOut(e); if (Math.abs(a.y - b.y) < 0.04 && a.y < 0.04 && el[0] < 0.07 && el[1] < 0.07 && b.x > 0.28) same++; } }
    out2.stand[who] = Math.max(out2.stand[who] ?? 0, +fast.toFixed(2)); if (fast > 0.29) bad.push(`${who} de pie ${mood} ${nth}: la mano salta ${fast.toFixed(2)} m`); if (same / n > 0.5) bad.push(`${who} de pie ${mood} ${nth}: brazos colgando iguales`); }
  void S;
}
console.log(JSON.stringify({ ...out2, bad }, null, 1));
