// La mano que se cierra sobre lo que lleva (Clasp.ts), en Node y sin navegador: cuánto aire queda entre cada dedo y el objeto, si alguno lo atraviesa y si la mano o el objeto dan un salto entre fotogramas.
// Uso: node tools/grip_check.mjs → JSON { fit: [{prop, air:[3], in:[3], fits}], jump: {on, off, what} }   (metros)
import { build } from "esbuild";
import path from "node:path"; import { mkdtempSync } from "node:fs"; import os from "node:os"; import { pathToFileURL, fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url)), ctx = new Proxy({}, { get: (_, k) => (k === "measureText" ? () => ({ width: 10 }) : k === "createLinearGradient" || k === "createRadialGradient" ? () => ({ addColorStop() {} }) : k === "getImageData" ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => {}), set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };
const out = path.join(mkdtempSync(path.join(os.tmpdir(), "grip-")), "s.mjs");
await build({ stdin: { contents: 'export {__rigTest, uprightProps, COMMON_PROPS} from "./Toon3D"; export {cartoonPass} from "./Cartoon"; export {HANDS} from "./Limbs"; export {setUpgrades, UPGRADES} from "./upgrades"; export * as THREE from "three";', resolveDir: path.join(here, "../src") }, bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error" });
const { __rigTest: R, uprightProps, COMMON_PROPS, cartoonPass, HANDS, setUpgrades, UPGRADES, THREE } = await import(pathToFileURL(out).href); setUpgrades(UPGRADES); const k = new R.Kit(), V = () => new THREE.Vector3(), rig = () => [0, 0, 0, 0, 0, 0];
const draw = (e, p, t) => { e.pose(p, t, 0, 0, 0); uprightProps(e.root, t); cartoonPass(e.root, p, t, rig); e.root.updateMatrixWorld(true); }, thing = (e, prop) => { let o = null; e.root.traverse((q) => { if (q.userData.propName === prop && q.visible && q.parent) o = q; }); return o; };
const SKIP = ["blob", "steam", "crumb", "splash", "grain"], ray = new THREE.Raycaster();
const res = { fit: [], jump: {} }, e = R.buildEarl3D(k); e.root.visible = true; setUpgrades(UPGRADES);
for (const prop of ["lollipop", "tiny_knife", "spatula", "plunger", "coffee", "mug", "apple", "wine", "soda", "cup", "cookie", "candy_cane", "ice_cream", "hand_fan"]) {
  draw(e, { pose: "talk", prop, bt: 1.4, fx: 0.5, mood: "happy" }, 10); const o = thing(e, prop), h = o?.parent.children.find((c) => HANDS.has(c)); if (!h) continue; const F = h.userData.fit; if (!F) { res.fit.push({ prop, fits: false }); continue; }
  // de la piel de cada dedo al objeto: rayos desde el centro de cada anillo hacia todos lados
  const G = h.geometry.attributes.position, at = [0, 1, 2].map((i) => 9 * 23 + i * 169), M = []; o.traverse((m) => { if (m.isMesh && m.visible && !SKIP.some((s) => m.userData[s] !== undefined) && m.material.side !== THREE.BackSide) { m.material.side = THREE.DoubleSide; M.push(m); } });
  const air = at.map((s) => { let best = 9; for (let r = 3; r <= 9; r++) { const c = V(), ps = []; for (let j = 0; j < 12; j++) { const q = V().fromBufferAttribute(G, s + r * 13 + j).applyMatrix4(h.matrixWorld); c.add(q); ps.push(q); } c.divideScalar(12); for (const q of ps) { const d = q.clone().sub(c), R0 = d.length(); ray.set(c, d.normalize()); ray.far = 0.3; const hit = ray.intersectObjects(M, false)[0]; if (hit) best = Math.min(best, hit.distance - R0); } } return +best.toFixed(3); });
  res.fit.push({ prop, fits: true, air });
}
for (const on of [true, false]) { setUpgrades(on ? UPGRADES : UPGRADES.filter((u) => u !== "grip_fit")); let worst = 0, what = "";
  for (const who of ["earl", "rocco", "mom"]) { const b = who === "earl" ? R.buildEarl3D(k) : who === "rocco" ? R.buildRocco3D(k) : R.buildFamily3D(k, who); b.root.visible = true;
    for (const prop of ["coffee", "lollipop", "apple"]) for (const pose of ["talk", "drink", "eat", "cheer", "shrug", "panic", "dance", "point", "think", "wave", "recoil"]) { let prev;
      for (let i = 0; i < 50; i++) { draw(b, { pose, prop, bt: i / 30, fx: 0.5, mood: "happy", from: "stand", fromBt: 1 + i / 30 }, 20 + i / 30); const o = thing(b, prop), h = o?.parent.children.find((c) => HANDS.has(c)); if (!h) continue; const cur = [o.getWorldPosition(V()), h.localToWorld(V().set(0, -0.06, 0))]; if (prev) cur.forEach((c, j) => { const d = c.distanceTo(prev[j]); if (d > worst) { worst = d; what = `${who} ${prop} ${pose} ${i} ${j ? "mano" : "objeto"}`; } }); prev = cur; } } }
  res.jump[on ? "on" : "off"] = +worst.toFixed(3); res.jump[on ? "whatOn" : "whatOff"] = what; }
console.log(JSON.stringify(res));
