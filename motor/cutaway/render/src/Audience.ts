/** EL PÚBLICO, DE DIBUJO (25-12-2026). Las gradas, las colas y los conciertos eran cajas: un cubo por cuerpo, dos listones por brazos y una bola sin cara. Ahora cada
 *  uno tiene cuerpo redondo, cabeza grande con sus ojos y su boca, peinado o gorra, mangas, manos y zapatos. Sigue costando lo mismo: cada parte del cuerpo es UNA sola
 *  malla repetida (InstancedMesh) y se mueve cambiando sus matrices; función pura del tiempo. */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { slab, softShape } from "./Cars";
import { CUTS, hairGeo } from "./Hair";

/* eslint-disable @typescript-eslint/no-explicit-any */
type O = Record<string, any>;
export type Fan = { x: number; y: number; z: number; ry: number; ph: number; sit: boolean; c: number; skin: number; hair: number; legs: number };
type Him = { on: boolean; x: number; z: number; since: number; strong: boolean; stink: boolean; act: string };
const rnd = (i: number) => { const v = Math.sin(i * 91.17 + 211.3) * 43758.5453; return v - Math.floor(v); };
const plain = (g: THREE.BufferGeometry) => { const q = g.index ? g.toNonIndexed() : g.clone(); for (const a of Object.keys(q.attributes)) if (!["position", "normal", "uv"].includes(a)) q.deleteAttribute(a); if (!q.attributes.uv) q.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2)); return q; };
const join = (...gs: THREE.BufferGeometry[]) => mergeGeometries(gs.map(plain), false)!;
const at = (g: THREE.BufferGeometry, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => g.clone().scale(sx, sy, sz).translate(x, y, z);
const lathe = (pts: [number, number][], seg = 16) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(0.0005, r), y)), seg);
const ball = (r: number, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h);
const HEAD = 0.262, HEAD_Y = 0.79, ARM = 0.47;   // radio de la cabeza y su altura sobre la cadera; largo del brazo
/** Brazo con su curva: `sd` hacia qué lado se abre el codo. Manga corta y, aparte, antebrazo con mano (cada uno de su color). */
function armGeo(sd: number, from: number, to: number, r0: number, r1: number, cap: boolean, low = false): THREE.BufferGeometry {
  const P = (u: number) => new THREE.Vector3(sd * 0.055 * Math.sin(Math.PI * u), -ARM * u, 0.02 * Math.sin(Math.PI * u)), seg = low ? 2 : 6, ringN = low ? 6 : 10, pos: number[] = [], idx: number[] = [];
  for (let j = 0; j <= seg; j++) { const u = from + (to - from) * (j / seg), c = P(u), d = P(u + 0.02).sub(P(u - 0.02)).normalize(), n = new THREE.Vector3(1, 0, 0).addScaledVector(d, -d.x).normalize(), b = d.clone().cross(n), r = r0 + (r1 - r0) * (j / seg); for (let i = 0; i < ringN; i++) { const a = (i / ringN) * Math.PI * 2; pos.push(...c.clone().addScaledVector(n, Math.cos(a) * r).addScaledVector(b, Math.sin(a) * r).toArray()); } }
  for (let j = 0; j < seg; j++) for (let i = 0; i < ringN; i++) { const a = j * ringN + i, b = j * ringN + ((i + 1) % ringN), c = a + ringN, d = b + ringN; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  if (low) return cap ? join(g, at(ball(1, 7, 5), 0, -ARM - 0.01, 0, 0.066, 0.075, 0.052)) : join(g, at(ball(r0 * 1.02, 7, 4), 0, 0, 0));
  return cap ? join(g, at(ball(1, 12, 10), 0, -ARM - 0.01, 0.0, 0.066, 0.075, 0.052), at(ball(1, 8, 6), -sd * 0.055, -ARM + 0.018, 0.022, 0.026, 0.044, 0.026)) : join(g, at(ball(r0 * 1.02, 12, 8), 0, 0, 0));
}
let FACES: THREE.Material[] | null = null;
/** Tres caras de grada: contenta, a gritos y de susto. Sin color de piel: se pinta encima. */
function faceMats(): THREE.Material[] | null {
  if (FACES) return FACES; if (typeof document === "undefined") return null; const ink = "#1a1620";
  const out = [0, 1, 2].map((m) => { const cv = document.createElement("canvas"); cv.width = cv.height = 128; const c = cv.getContext("2d"); if (!c) return null; c.lineCap = "round"; c.lineJoin = "round";
    [43, 85].forEach((x, i) => { const s = i ? -1 : 1; c.fillStyle = "#fffdf6"; c.strokeStyle = ink; c.lineWidth = 4.5; c.beginPath(); c.ellipse(x, 52, 15, m === 2 ? 19 : 17, 0, 0, Math.PI * 2); c.fill(); c.stroke(); c.fillStyle = ink; c.beginPath(); c.arc(x + 3 * s, 54, m === 2 ? 4.5 : 7, 0, Math.PI * 2); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(x + 3 * s - 2, 51, 2.4, 0, Math.PI * 2); c.fill();
      c.lineWidth = 6; c.beginPath(); const y = m === 2 ? 23 : 28; c.moveTo(x - 12, y + (m === 2 ? 3 * s : 0)); c.quadraticCurveTo(x, y - 6, x + 12, y - (m === 2 ? 3 * s : 0)); c.stroke(); });
    if (m === 0) { c.lineWidth = 5; c.beginPath(); c.moveTo(44, 90); c.quadraticCurveTo(64, 108, 84, 90); c.stroke(); } else { c.fillStyle = "#5a1a22"; c.lineWidth = 4.5; c.beginPath(); if (m === 1) { c.moveTo(42, 87); c.quadraticCurveTo(64, 92, 86, 87); c.quadraticCurveTo(84, 118, 64, 118); c.quadraticCurveTo(44, 118, 42, 87); } else c.ellipse(64, 100, 11, 15, 0, 0, Math.PI * 2); c.fill(); c.stroke(); if (m === 1) { c.fillStyle = "#e8737a"; c.beginPath(); c.ellipse(64, 111, 12, 5, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = "#fff"; c.fillRect(50, 90, 28, 6); } }
    c.fillStyle = "rgba(240,90,90,.3)"; [22, 106].forEach((x) => { c.beginPath(); c.ellipse(x, 78, 10, 6.5, 0, 0, Math.PI * 2); c.fill(); });
    const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.04 }); });
  if (out.some((m) => !m)) return null; FACES = out as THREE.Material[]; return FACES;
}
let G: Record<string, THREE.BufferGeometry> | null = null, LOW: Record<string, THREE.BufferGeometry> | null = null;
/** Para las gradas con cientos (se ven a veinte metros): las mismas formas con la quinta parte de triángulos. */
const lows = () => (LOW ??= { ...geos(), torso: at(lathe([[0.001, 0], [0.16, 0], [0.18, 0.2], [0.165, 0.41], [0.001, 0.49]], 9), 0, 0, 0, 1, 1, 0.78), legs: join(...[-1, 1].map((s) => at(new THREE.CylinderGeometry(0.078, 0.06, 0.52, 6), s * 0.082, 0.3, 0))), shoes: join(...[-1, 1].map((s) => at(ball(1, 6, 4), s * 0.088, 0.045, 0.04, 0.066, 0.048, 0.115))),
  head: join(at(ball(HEAD, 11, 8), 0, 0, 0, 1, 1.04, 0.96), at(ball(0.036, 5, 4), 0, -0.02, HEAD * 0.98)), face: plain(new THREE.SphereGeometry(HEAD * 1.03, 6, 5, Math.PI * 0.24, Math.PI * 0.52, Math.PI * 0.2, Math.PI * 0.56)).scale(1, 1.04, 0.96),
  short: mop(0.48, 0.68), long: mop(0.48, 0.98), puff: at(mop(0.47, 0.72), 0, 0.02, -0.01, 1.17, 1.17, 1.17), cap: join(at(new THREE.SphereGeometry(HEAD * 1.1, 10, 5, 0, Math.PI * 2, 0, Math.PI * 0.46), 0, 0.03, 0), at(new THREE.BoxGeometry(0.3, 0.02, 0.17), 0, 0.09, 0.28)),
  sleeveL: armGeo(-1, 0, 0.44, 0.062, 0.068, false, true), sleeveR: armGeo(1, 0, 0.44, 0.062, 0.068, false, true), handL: armGeo(-1, 0.4, 0.98, 0.046, 0.04, true, true), handR: armGeo(1, 0.4, 0.98, 0.046, 0.04, true, true) });
/** Pelo sencillo: casquete que baja más por detrás (`back`) que por la frente (`front`), en fracciones de media vuelta. */
function mop(front: number, back: number): THREE.BufferGeometry {
  const NU = 12, NV = 5, R0 = HEAD * 1.07, pos: number[] = [], idx: number[] = []; for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const f = (i / NU) * Math.PI * 2, k = 0.5 - 0.5 * Math.cos(f), th = Math.PI * (front * 0.74 + (back - front * 0.74) * Math.pow(k, 0.7)) * (j / NV), r = R0 * (1 + 0.05 * Math.sin(Math.PI * (j / NV))); pos.push(Math.sin(f) * Math.sin(th) * r, Math.cos(th) * r * 1.04, Math.cos(f) * Math.sin(th) * r * 0.97); }
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + NU + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const geos = () => (G ??= {
  torso: at(lathe([[0.001, 0], [0.15, 0], [0.168, 0.03], [0.178, 0.16], [0.182, 0.32], [0.165, 0.41], [0.1, 0.47], [0.001, 0.49]], 18), 0, 0, 0, 1, 1, 0.78),
  legs: join(...[-1, 1].map((s) => at(lathe([[0.058, 0.04], [0.066, 0.2], [0.08, 0.42], [0.075, 0.54], [0.001, 0.56]], 12), s * 0.082, 0, 0))),
  shoes: join(...[-1, 1].map((s) => at(ball(1, 12, 8), s * 0.088, 0.045, 0.04, 0.066, 0.048, 0.115))),
  head: join(at(ball(HEAD, 20, 14), 0, 0, 0, 1, 1.04, 0.96), ...[-1, 1].map((s) => at(ball(1, 10, 8), s * HEAD * 0.98, -0.01, 0, 0.045, 0.06, 0.04)), at(ball(0.036, 10, 8), 0, -0.02, HEAD * 0.98)),
  face: plain(new THREE.SphereGeometry(HEAD * 1.022, 14, 12, Math.PI * 0.24, Math.PI * 0.52, Math.PI * 0.2, Math.PI * 0.56)).scale(1, 1.04, 0.96),
  short: at(hairGeo({ ...CUTS.short, lite: true }), 0, 0, 0, HEAD, HEAD * 1.04, HEAD * 0.96), long: at(hairGeo({ ...CUTS.long, nape: -1.1, lite: true }), 0, 0, 0, HEAD, HEAD * 1.04, HEAD * 0.96), puff: at(hairGeo({ ...CUTS.puff, lite: true }), 0, 0, 0, HEAD, HEAD * 1.04, HEAD * 0.96),
  cap: join(at(new THREE.SphereGeometry(HEAD * 1.1, 18, 8, 0, Math.PI * 2, 0, Math.PI * 0.46), 0, 0.03, 0), at(slab(softShape([[-0.17, 0, 0.05], [0.17, 0, 0.05], [0.13, 0.17, 0.09], [-0.13, 0.17, 0.09]]), 0.022, 0.008).rotateX(Math.PI / 2), 0, 0.085, 0.2)),
  sleeveL: armGeo(-1, 0, 0.44, 0.062, 0.068, false), sleeveR: armGeo(1, 0, 0.44, 0.062, 0.068, false), handL: armGeo(-1, 0.4, 0.98, 0.046, 0.04, true), handR: armGeo(1, 0.4, 0.98, 0.046, 0.04, true),
  foam: at(slab(softShape([[-0.12, 0, 0.04], [0.12, 0, 0.04], [0.13, 0.2, 0.05], [0.06, 0.24, 0.03], [0.055, 0.46, 0.04], [-0.035, 0.46, 0.04], [-0.03, 0.24, 0.02], [-0.1, 0.24, 0.04], [-0.17, 0.16, 0.04], [-0.12, 0.08, 0.03]]), 0.08, 0.03), 0, -0.04, 0),
  cup: lathe([[0.001, 0], [0.043, 0], [0.056, 0.14], [0.05, 0.14], [0.001, 0.12]], 12), pop: lathe([[0.001, 0], [0.07, 0], [0.095, 0.19], [0.001, 0.19]], 12), corn: join(...Array.from({ length: 9 }, (_, i) => at(ball(0.036, 8, 6), 0.055 * Math.cos(i * 2.4) * (i ? 1 : 0), 0.2 + 0.018 * (i % 3), 0.055 * Math.sin(i * 2.4) * (i ? 1 : 0)))),
  phone: new THREE.BoxGeometry(0.085, 0.15, 0.018),
});
export function cartoonCrowd(T: (c: number, e?: number) => THREE.Material, ups: ((t: number) => void)[], parent: THREE.Object3D, fans: Fan[], anim0: string, phones: boolean, gear: boolean, him: Him) {
  const n = fans.length; if (!n) return; const g = n > 90 ? lows() : geos(), all: THREE.InstancedMesh[] = [], cc = new THREE.Color();
  const mk = (geo: THREE.BufferGeometry, col: ((f: Fan, i: number) => number) | null, mat: THREE.Material = T(0xffffff)) => { const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false; if (col) fans.forEach((f, i) => m.setColorAt(i, cc.setHex(col(f, i)))); parent.add(m); all.push(m); return m; };
  const style = fans.map((_, i) => { const v = rnd(i * 3 + 1); return v < 0.26 ? "cap" : v < 0.56 ? "short" : v < 0.82 ? "long" : "puff"; }), faces = faceMats();
  const torso = mk(g.torso, (f) => f.c), legs = mk(g.legs, (f) => f.legs), shoes = mk(g.shoes, (_, i) => [0x2a2a30, 0xf4f4f2, 0x5a3a24, 0xd6262e][Math.floor(rnd(i + 40) * 4)]), head = mk(g.head, (f) => f.skin), hairs = (["cap", "short", "long", "puff"] as const).map((s) => [s, mk(g[s], (f, i) => (s === "cap" ? fans[(i * 5 + 2) % n].c : f.hair))] as const);
  const face = faces ? faces.map((m) => mk(g.face, null, m)) : [], sL = mk(g.sleeveL, (f) => f.c), sR = mk(g.sleeveR, (f) => f.c), hL = mk(g.handL, (f) => f.skin), hR = mk(g.handR, (f) => f.skin), phone = phones ? mk(g.phone, () => 0xdff4ff, T(0xffffff, 0.9)) : null;
  // con qué va cada uno: mano de espuma, vaso o cubo de palomitas, en la mano derecha
  const kind = (i: number) => (!gear ? 0 : i % 4 === 1 ? 1 : i % 5 === 2 ? 2 : i % 7 === 3 ? 3 : 0), foam = gear ? mk(g.foam, (f) => f.c) : null, cup = gear ? mk(g.cup, () => 0xd6262e) : null, pop = gear ? mk(g.pop, () => 0xf6f0e6) : null, corn = gear ? mk(g.corn, () => 0xffe08a) : null;
  const M = new THREE.Matrix4(), P = new THREE.Matrix4(), Q = new THREE.Matrix4(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), ONE = new THREE.Vector3(1, 1, 1), R = new THREE.Quaternion(), HL = new THREE.Vector3(), AWAY = new THREE.Matrix4().makeTranslation(0, -50, 0);
  const put = (m: THREE.InstancedMesh | null, i: number, x: number, y: number, z: number, rx = 0, rz = 0, ry = 0) => { if (!m) return; Q.compose(V.set(x, y, z), R.setFromEuler(E.set(rx, ry, rz)), ONE); M.multiplyMatrices(P, Q); m.setMatrixAt(i, M); }, off = (m: THREE.InstancedMesh | null, i: number) => m?.setMatrixAt(i, AWAY);
  const pose = (t: number) => {
    const look = him.on; if (look) { HL.set(him.x, 0, him.z); parent.updateWorldMatrix(true, false); parent.worldToLocal(HL); }
    for (let i = 0; i < n; i++) {
      const f = fans[i], ph = f.ph, big = 0.94 + 0.12 * rnd(i + 9); let lift = 0, a = 0.14, fx = 0, sh = 0, ry = f.ry, lean = 0, nod = 0.05 * Math.sin(t * 1.3 + ph), cara = 0;
      const ac = look ? him.act : "", anim = ["dance", "cheer", "chant", "panic", "lift", "follow"].includes(ac) ? "cheer" : ac === "clap" ? "clap" : ac === "laugh" || ac === "point" ? "boo" : anim0;
      if (anim === "cheer") { const b = Math.max(0, Math.sin(t * 6.5 + ph)); lift = 0.13 * b; a = 2.45 + 0.4 * Math.sin(t * 9 + ph); cara = (i + Math.floor(t * 0.7 + ph)) % 3 ? 1 : 0; sh = 0.05 * Math.sin(t * 3.2 + ph); }
      else if (anim === "wave") { const v = Math.pow(Math.max(0, Math.sin(t * 2.4 - f.x * 0.32)), 4); lift = v * (f.sit ? 0.42 : 0.25); a = 0.15 + v * 2.6; cara = v > 0.3 ? 1 : 0; }
      else if (anim === "boo") { fx = -1.25 - 0.15 * Math.sin(t * 5 + ph); sh = 0.08 * Math.sin(t * 7 + ph); cara = 1; }
      else if (anim === "clap") { fx = -1.15; a = -0.32 + 0.28 * Math.abs(Math.sin(t * 9 + ph)); cara = i % 2; }
      else if (anim === "phones") lift = 0.02 * Math.sin(t * 2 + ph); else { lift = 0.015 * Math.sin(t * 1.6 + ph); sh = 0.035 * Math.sin(t * 1.1 + ph); }
      if (f.sit && anim !== "wave") lift *= 0.4;
      if (look) { const dx = HL.x - f.x, dz = HL.z - f.z, d = Math.hypot(dx, dz), lag = 0.15 + (ph % 1) * 0.3 + Math.min(d, 20) * 0.02, e0 = Math.min(1, Math.max(0, (t - him.since - lag) / 0.3)), e = e0 * e0 * (3 - 2 * e0); let w = Math.atan2(dx, dz) - f.ry; w = Math.atan2(Math.sin(w), Math.cos(w)); w = Math.max(-1.1, Math.min(1.1, w)); ry = f.ry + w * e;
        if (him.strong) { a += (2.72 + 0.08 * Math.sin(t * 7 + ph) - a) * e; fx *= 1 - e; lift *= 1 - e; lean = -0.12 * e; if (e > 0.4) cara = 2; }
        if (him.stink && d < 10) { ry = f.ry + (w - Math.sign(w || 1) * 1.6) * e; lift *= 1 - e; fx = -2.2 * e; a = 0.3 * e + a * (1 - e); } }
      S.setScalar(big); P.compose(V.set(f.x, f.y + lift, f.z), R.setFromEuler(E.set(lean, ry, sh)), S);
      const hip = f.sit ? 0.08 : 0.5, sy = hip + 0.41, hy = hip + HEAD_Y; if (f.sit) { off(legs, i); off(shoes, i); } else { put(legs, i, 0, 0, 0); put(shoes, i, 0, 0, 0); }
      put(torso, i, 0, hip, 0); put(head, i, 0, hy, 0, nod, -sh * 0.7); hairs.forEach(([s, m]) => (style[i] === s ? put(m, i, 0, hy, 0, nod, -sh * 0.7) : off(m, i))); face.forEach((m, q) => (q === cara ? put(m, i, 0, hy, 0, nod, -sh * 0.7) : off(m, i)));
      const X = 0.175, ra = anim === "phones" ? Math.PI - 0.3 : a; if (anim === "phones") { put(sL, i, -X, sy, 0, 0, -0.14); put(hL, i, -X, sy, 0, 0, -0.14); } else { put(sL, i, -X, sy, 0, fx, -a); put(hL, i, -X, sy, 0, fx, -a); } put(sR, i, X, sy, 0, anim === "phones" ? 0 : fx, ra); put(hR, i, X, sy, 0, anim === "phones" ? 0 : fx, ra);
      const px = X + (ARM + 0.03) * Math.sin(ra), py = sy - (ARM + 0.03) * Math.cos(ra); if (phone) { if (anim === "phones") put(phone, i, px, py + 0.07, 0.04); else off(phone, i); }
      if (gear) { const q = kind(i), up = Math.cos(ra) < 0; if (q === 1) put(foam, i, px, py, 0.03, 0, up ? ra - Math.PI : 0); else off(foam, i); if (q === 2) put(cup, i, px, py - 0.04, 0.05); else off(cup, i); [pop, corn].forEach((m) => (q === 3 ? put(m, i, px, py - 0.05, 0.07) : off(m, i))); }
    }
    for (const m of all) { m.instanceMatrix.needsUpdate = true; m.computeBoundingBox(); m.computeBoundingSphere(); }
  };
  (pose as { crowd?: boolean }).crowd = true; pose(0); ups.push(pose);
}
