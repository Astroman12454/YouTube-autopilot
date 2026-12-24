import * as THREE from "three";
import { cloudShape, puffScale } from "./FxShapes";
import { JOINTS } from "./Limbs";

/** EFECTOS CON EL ACABADO DE SERIE (24-12-2026). Los de antes eran transparencias: sobre color plano y con línea se veían rotos (el alma era un montón
 *  de trozos sueltos, el tizne una careta en mitad de la cara, el rayo unos pelos negros, el vapor pelotas de golf). En los dibujos no hay
 *  transparencias: cambia el color del personaje entero y lo demás son formas cerradas con su línea. Aquí:
 *    tintActor   el personaje cambia de color: tizne, hielo, rojo de rabia (solo la cara) o silueta negra para el calambrazo.
 *    skeleton    el esqueleto que se ve en el calambrazo.
 *    bolts       rayos amarillos en zigzag, cerrados y con línea.
 *    spirit      el alma: él mismo en pálido, derecho, con cola de fantasma, aureola y alitas.
 *    iceBlock    bloque de hielo con sus cantos, carámbanos y destellos. */

const rnd = (n: number, s = 0) => { const x = Math.sin(n * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
const flat = (c: number, glow = 0.3) => new THREE.MeshToonMaterial({ color: c, emissive: c, emissiveIntensity: glow });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, p: THREE.Object3D, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; };
const ease = (u: number) => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v); };

// ------------------------------------------------------------------ cambio de color
export type Tint = "soot" | "ice" | "rage" | "dark";
type Paint = { m: THREE.Mesh; base: THREE.Material; skin: boolean; v: Partial<Record<Tint, THREE.MeshToonMaterial>> };
const PAINTS = new WeakMap<THREE.Object3D, { list: Paint[]; now: Tint | null }>();
const INTO: Record<Tint, [number, number, number]> = { soot: [0x1a1512, 0.86, 0x2c2521], ice: [0xa9dcf6, 0.7, 0xc4e6f8], rage: [0xe0281c, 0.62, 0xe0281c], dark: [0x07070d, 1, 0x07070d] };   // [color, cuánto, para telas estampadas]
/** Pone (o quita, con `kind` nulo) un color a todo el personaje. Es función del fotograma: se llama en cada uno con lo que toca. `k`: 0–1, cuánto. */
export function tintActor(root: THREE.Object3D, kind: Tint | null, k = 1) {
  let P = PAINTS.get(root); if (!P && !kind) return;
  if (!P) { const list: Paint[] = []; let skull: THREE.Color | null = null;
    root.traverse((o) => { if (!skull && o.userData.head) { const s = o.children.find((c) => (c as THREE.Mesh).isMesh) as THREE.Mesh | undefined; skull = ((s?.material as THREE.MeshToonMaterial | undefined)?.color ?? null) as THREE.Color | null; } });
    const inHead = (o: THREE.Object3D) => { for (let q: THREE.Object3D | null = o; q; q = q.parent) if (q.userData.head) return true; return false; };
    root.traverse((o) => { const m = o as THREE.Mesh, mt = m.material as THREE.MeshToonMaterial & { isMeshBasicMaterial?: boolean }; if (!m.isMesh || Array.isArray(mt) || !mt?.color || mt.isMeshBasicMaterial || mt.side === THREE.BackSide) return;
      list.push({ m, base: mt, skin: !!skull && !mt.map && mt.color.equals(skull) && inHead(m), v: {} }); });
    P = { list, now: null }; PAINTS.set(root, P); }
  if (!kind) { if (P.now) { P.list.forEach((p) => { p.m.material = p.base; }); P.now = null; } return; }
  const [to, amount, cloth] = INTO[kind], c = new THREE.Color(to);
  P.list.forEach((p) => { if (kind === "rage" && !p.skin) { p.m.material = p.base; return; }
    let v = p.v[kind]; const b = p.base as THREE.MeshToonMaterial; if (!v) { v = p.v[kind] = b.clone(); v.onBeforeCompile = b.onBeforeCompile; v.defines = { ...(b.defines ?? {}) }; if (kind === "dark" || (kind === "ice" && b.map)) v.map = null; }
    v.color.copy(b.map ? (kind === "soot" ? b.color.clone().lerp(new THREE.Color(0x3a302a), amount) : new THREE.Color(cloth)) : b.color.clone().lerp(c, amount * k)); p.m.material = v; });
  P.now = kind;
}

// ------------------------------------------------------------------ calambrazo
let BOLTS: THREE.BufferGeometry[] | null = null;
/** Rayo de 1 m tumbado hacia +x: zigzag cerrado con grosor, afilado en la punta. */
const boltGeo = (seed: number) => { const n = 5, up: [number, number][] = [], lo: [number, number][] = [];
  for (let i = 0; i <= n; i++) { const u = i / n, y = i === 0 || i === n ? 0 : (i % 2 ? 1 : -1) * (0.09 + 0.07 * rnd(seed, i)), w = 0.06 * (1 - u) + 0.004; up.push([u + (i % 2 ? 0.03 : -0.02), y + w]); lo.push([u - (i % 2 ? 0.03 : -0.02), y - w]); }
  const s = new THREE.Shape(); s.moveTo(...up[0]); up.slice(1).forEach((p) => s.lineTo(...p)); lo.reverse().forEach((p) => s.lineTo(...p)); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }); };
export function bolts(scene: THREE.Scene, n = 7) {
  const G = (BOLTS ??= [1, 2, 3, 4].map(boltGeo)), g = new THREE.Group(); g.visible = false; g.userData.air = true; g.userData.celExtra = true; scene.add(g);
  const mats = [new THREE.MeshBasicMaterial({ color: 0xffe52e, toneMapped: false }), new THREE.MeshBasicMaterial({ color: 0xfffbe0, toneMapped: false })], list = [...Array(n)].map((_, i) => mesh(G[i % 4], mats[i % 3 === 2 ? 1 : 0], g));
  return { update(on: boolean, X: number, Z: number, t: number, h = 1.8) { g.visible = on; if (!on) return; g.position.set(X, 0, Z); const f = Math.floor(t * 9);
    list.forEach((m, i) => { const a = (i / n) * Math.PI * 2 + 0.7 * (rnd(i, f) - 0.5), r = 0.44 + 0.1 * rnd(i, f + 2); m.geometry = G[Math.floor(rnd(i, f + 5) * 4)];
      m.position.set(Math.cos(a) * r, 0.52 * h + Math.sin(a) * 0.52 * h, 0.34); m.rotation.z = a + 0.5 * (rnd(i, f + 9) - 0.5); m.scale.setScalar(0.42 + 0.3 * rnd(i, f + 7)); m.visible = rnd(i, f + 11) > 0.18; }); } };
}
/** Se le ven los huesos: calavera, columna, costillas, cadera y los huesos de brazos y piernas siguiendo sus articulaciones. Se pinta encima de la silueta negra. */
export function skeleton(scene: THREE.Scene, root: THREE.Object3D) {
  const g = new THREE.Group(); g.visible = false; g.userData.air = true; scene.add(g);
  const M = new THREE.MeshBasicMaterial({ color: 0xfdfbf0, toneMapped: false, depthTest: false }), K = new THREE.MeshBasicMaterial({ color: 0x0a0a12, toneMapped: false, depthTest: false }); M.defines = { CEL_PAINT: "" }; K.defines = { CEL_PAINT: "" };   // como lo pintado en la cara: la línea de la manga no cruza el hueso
  const put = (geo: THREE.BufferGeometry, m: THREE.Material, p: THREE.Object3D, x: number, y: number, z: number, order: number) => { const o = mesh(geo, m, p, x, y, z); o.renderOrder = order; return o; };
  // hueso de 1 m a lo largo de −y: caña y dos pares de bolas
  const bone = () => { const b = new THREE.Group(); g.add(b); put(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 10), M, b, 0, -0.5, 0, 60); return b; };
  const knobs = [...Array(16)].map(() => put(new THREE.SphereGeometry(0.042, 12, 9), M, g, 0, 0, 0, 61));
  const limbs: { from: THREE.Object3D; mid: THREE.Object3D; end: THREE.Object3D | null; L: number }[] = []; root.traverse((o) => { const j = JOINTS.get(o); if (j && !limbs.some((q) => q.from === j.from)) limbs.push({ from: j.from, mid: j.mid, end: j.end, L: j.L2 }); });
  const bones = limbs.slice(0, 4).map(() => [bone(), bone()]);
  const skull = new THREE.Group(); g.add(skull); const cr = put(new THREE.SphereGeometry(0.27, 22, 16), M, skull, 0, 0.05, 0, 62); cr.scale.set(1, 0.92, 0.5); put(new THREE.BoxGeometry(0.27, 0.16, 0.1), M, skull, 0, -0.22, 0, 62);
  [-1, 1].forEach((s) => { const e = put(new THREE.SphereGeometry(0.075, 14, 10), K, skull, s * 0.1, 0.03, 0, 64); e.scale.set(1, 1.15, 0.3); }); { const no = put(new THREE.ConeGeometry(0.034, 0.06, 3), K, skull, 0, -0.085, 0, 64); no.scale.z = 0.3; } for (let i = -2; i <= 2; i++) put(new THREE.BoxGeometry(0.012, 0.1, 0.02), K, skull, i * 0.05, -0.23, 0, 64);
  const chest = new THREE.Group(); g.add(chest); put(new THREE.CapsuleGeometry(0.028, 0.5, 4, 10), M, chest, 0, 0.3, 0, 60);
  [0.49, 0.385, 0.28, 0.185].forEach((y, i) => [-1, 1].forEach((s) => { const a = 1.05, r = put(new THREE.TorusGeometry(1, 0.13, 8, 20, 2 * a + 0.35), M, chest, 0, y, 0, 60); r.geometry.rotateZ(s > 0 ? -a : Math.PI - a - 0.35); r.scale.set(0.205 - 0.018 * i, 0.075, 0.03); }));
  { const p = put(new THREE.TorusGeometry(0.11, 0.035, 8, 20), M, chest, 0, 0.0, 0, 60); p.scale.set(1.25, 0.6, 0.4); }
  let head: THREE.Object3D | null = null; root.traverse((o) => { if (!head && o.userData.head) head = o; });
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3(), down = new THREE.Vector3(0, -1, 0);
  const lay = (o: THREE.Object3D, p: THREE.Vector3, q: THREE.Vector3) => { d.subVectors(q, p); const l = d.length(); o.position.copy(p); o.quaternion.setFromUnitVectors(down, d.divideScalar(l || 1)); o.scale.set(1, l, 1); };
  return { update(on: boolean) { g.visible = on; if (!on) return; root.updateWorldMatrix(true, true);
    limbs.slice(0, 4).forEach((l, i) => { l.from.getWorldPosition(a); l.mid.getWorldPosition(b); if (l.end) l.end.getWorldPosition(c); else c.set(0, -l.L, 0).applyMatrix4(l.mid.matrixWorld); lay(bones[i][0], a, b); lay(bones[i][1], b, c); [a, b, b, c].forEach((p, j) => { knobs[i * 4 + j].position.copy(p); knobs[i * 4 + j].position.x += j === 1 ? -0.018 : j === 2 ? 0.018 : 0; }); });
    const h = head as THREE.Object3D | null; if (h) { h.updateWorldMatrix(true, true); const s = h.getWorldScale(new THREE.Vector3()).x / 1.38; a.set(0, 0.3, 0).applyMatrix4(h.matrixWorld); skull.position.copy(a); h.getWorldQuaternion(skull.quaternion); skull.scale.setScalar(s * 1.12);
      const T = h.parent!; T.updateWorldMatrix(true, false); T.getWorldPosition(chest.position); T.getWorldQuaternion(chest.quaternion); chest.scale.setScalar(T.getWorldScale(new THREE.Vector3()).x); } } };
}

// ------------------------------------------------------------------ alma
/** Cola de fantasma: nace de la cintura, se afina y se riza hacia un lado. */
function tailGeo() { const N = 16, M = 18, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= N; i++) { const u = i / N, r = 0.245 * Math.pow(1 - u, 0.8) + 0.002, x = 0.2 * Math.sin(u * 4.4) * u, y = 0.05 - 0.82 * u; for (let j = 0; j <= M; j++) { const f = (j / M) * Math.PI * 2; pos.push(x + r * Math.cos(f), y, 0.8 * r * Math.sin(f)); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
/** Ala de dibujo: tres plumas redondas en abanico. */
export function wingGeo() { const parts = [[0.0, 0.42, 0.13], [-0.42, 0.36, 0.115], [-0.84, 0.27, 0.1]] as const, pos: number[] = [], nor: number[] = [], idx: number[] = [], v = new THREE.Vector3();
  for (const [a, L, w] of parts) { const g = new THREE.SphereGeometry(1, 14, 10).scale(L / 2, w / 1.25, 0.045).translate(L / 2 - 0.02, 0, 0).rotateZ(a), P = g.attributes.position, N = g.attributes.normal, o = pos.length / 3; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); pos.push(v.x, v.y, v.z + a * 0.02); nor.push(N.getX(i), N.getY(i), N.getZ(i)); } const I = g.index!; for (let i = 0; i < I.count; i++) idx.push(o + I.getX(i)); g.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g; }
/** El alma: copia suya en pálido que se separa del cuerpo, se pone derecha y sube flotando con su aureola. */
export function spirit(scene: THREE.Scene, root: THREE.Object3D) {
  let cl: THREE.Object3D; try { cl = root.clone(true); } catch { return null; }
  const a: THREE.Object3D[] = [], b: THREE.Object3D[] = []; root.traverse((o) => a.push(o)); cl.traverse((o) => b.push(o));
  const pale = new THREE.Color(0xe6f5ff), copies = new Map<THREE.Material, THREE.Material>(), drop = new Set<number>(); let head = -1; const arms: number[] = [];
  a.forEach((o, i) => { const j = JOINTS.get(o); if (j && !j.from.userData.armSide) drop.add(a.indexOf(j.from)); if (o.userData.pelvis) drop.add(i); if (o.userData.head && head < 0) head = i; if (o.userData.armSide) arms.push(i);
    const m = b[i] as THREE.Mesh, src = m.material as THREE.MeshToonMaterial & { isMeshBasicMaterial?: boolean }; if (!m.isMesh || Array.isArray(src) || !src) return; m.castShadow = m.receiveShadow = false; if (src.isMeshBasicMaterial || !src.color || src.side === THREE.BackSide) return;
    let c = copies.get(src) as THREE.MeshToonMaterial | undefined; if (!c) { c = src.clone(); c.onBeforeCompile = src.onBeforeCompile; c.defines = { ...(src.defines ?? {}) }; c.color.copy(src.map ? new THREE.Color(0xf6dfe6) : src.color.clone().lerp(pale, 0.74)); if (src.map && !(m.geometry as THREE.PlaneGeometry).parameters) c.map = null; c.emissive?.copy(c.color); c.emissiveIntensity = 0.28; copies.set(src, c); } m.material = c; });
  const torso = head >= 0 ? b[a.indexOf(a[head].parent!)] : cl, body = torso.parent && torso !== cl ? torso.parent : cl, white = flat(0xeaf6ff), gold = flat(0xffd93a, 0.6);
  const tail = new THREE.Mesh(tailGeo(), white); torso.add(tail); const halo = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 10, 30), gold); halo.rotation.x = Math.PI / 2 - 0.35; (head >= 0 ? b[head] : cl).add(halo); halo.position.set(0, 0.86, 0);
  const wg = wingGeo(), wings = [-1, 1].map((s) => { const w = new THREE.Mesh(wg, flat(0xffffff)); w.position.set(s * 0.12, 0.5, -0.24); w.scale.set(s * 1.15, 1.15, 1); (w.material as THREE.Material).side = THREE.DoubleSide; torso.add(w); return w; });
  cl.visible = false; cl.userData.air = true; cl.userData.celActor = true; scene.add(cl); const Q = new THREE.Quaternion(), zero = new THREE.Vector3();
  return { update(on: boolean, bt: number, t: number) { cl.visible = on; if (!on) return; const u = Math.max(0, bt - 0.2), e = ease(u / 0.55);
    a.forEach((o, i) => { const c = b[i]; c.position.copy(o.position); c.quaternion.copy(o.quaternion); c.scale.copy(o.scale); c.visible = o.visible && !drop.has(i); }); cl.visible = true;
    // se despega y se endereza: el cuerpo puede estar tumbado, el alma acaba siempre de pie y de frente
    cl.quaternion.slerp(Q.identity(), e); if (body !== cl) { body.quaternion.slerp(Q.identity(), e); body.position.lerp(zero, e); } torso.quaternion.slerp(Q.identity(), e); torso.rotation.z += 0.1 * Math.sin(t * 2.1) * e; if (head >= 0) { b[head].quaternion.slerp(Q.identity(), e); b[head].rotation.z += 0.08 * Math.sin(t * 2.1 + 1); }
    arms.forEach((i) => { const s = a[i].userData.armSide as number; b[i].quaternion.slerp(Q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), s * (0.7 + 0.16 * Math.sin(t * 2.6 + s))), e); });
    const from = root.position; cl.position.set(from.x + 0.16 * Math.sin(t * 1.9) * e, from.y + 0.62 * e + Math.min(1.1, 0.42 * Math.max(0, u - 0.3)), from.z - 0.12 * e); cl.scale.multiplyScalar(0.86 * Math.min(1, 0.25 + u / 0.3));
    tail.rotation.z = 0.14 * Math.sin(t * 2.4 + 0.6); wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (0.55 + 0.4 * Math.sin(t * 11)); }); } };
}

// ------------------------------------------------------------------ hielo
export function iceBlock() {
  const g = new THREE.Group(), W = 1.12, H = 2.16, D = 0.92, body = new THREE.MeshBasicMaterial({ color: 0x9fdcff, transparent: true, opacity: 0.34, depthWrite: false, toneMapped: false }), rim = flat(0xf2fbff, 0.45), pale = flat(0xcdeeff, 0.35), glint = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false });
  mesh(new THREE.BoxGeometry(W, H, D), body, g, 0, H / 2, 0);
  const bar = (w: number, h: number, d: number, x: number, y: number, z: number) => mesh(new THREE.BoxGeometry(w, h, d), rim, g, x, y, z), k = 0.045;
  [-1, 1].forEach((s) => { bar(k, H, k, (s * W) / 2, H / 2, D / 2); bar(k, H, k, (s * W) / 2, H / 2, -D / 2); [0.02, H].forEach((y) => { bar(k, k, D, (s * W) / 2, y, 0); bar(W, k, k, 0, y, (s * D) / 2); }); });
  // nieve por arriba y carámbanos colgando del borde de delante
  [-0.42, -0.14, 0.16, 0.43].forEach((x, i) => { const c = mesh(new THREE.SphereGeometry(0.2 + 0.03 * (i % 2), 14, 10), flat(0xffffff, 0.35), g, x, H + 0.01, 0.12); c.scale.set(1, 0.5, 1.5); });
  [[-0.46, 0.34], [-0.3, 0.2], [-0.1, 0.42], [0.12, 0.24], [0.3, 0.38], [0.47, 0.22]].forEach(([x, L]) => { const c = mesh(new THREE.ConeGeometry(0.062, L, 10), pale, g, x, H - L / 2, D / 2 + 0.03); c.rotation.x = Math.PI; });
  const st = (x: number, y: number, w: number, h: number) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(w, 0); s.lineTo(w + h * 0.5, h); s.lineTo(h * 0.5, h); s.closePath(); mesh(new THREE.ShapeGeometry(s), glint, g, x, y, D / 2 + 0.012); };
  st(-0.5, 0.28, 0.07, 0.5); st(-0.36, 0.28, 0.03, 0.42); st(0.18, 1.35, 0.08, 0.46);
  return g;
}

// ------------------------------------------------------------------ vapor por las orejas
/** Chorros de vapor de las orejas: nubes que salen disparadas a los lados, se frenan, suben y se deshacen. `R`: medio alto de la cabeza; en el sitio local de la cabeza. */
export function earSteam(parent: THREE.Object3D, n = 14) {
  const m = flat(0xffffff, 0.4), m2 = flat(0xe2e8f4, 0.36), list = [...Array(n)].map((_, i) => mesh(cloudShape(i), i % 3 === 2 ? m2 : m, parent));
  return { list, update(on: boolean, t: number, c: THREE.Vector3, R: number, bt: number) { list.forEach((q, i) => { const s = i % 2 ? 1 : -1, u = (t * 1.5 + Math.floor(i / 2) / (n / 2) + (s > 0 ? 0.07 : 0)) % 1, born = bt - u / 1.5, k = 1 - Math.pow(1 - u, 2.4); q.visible = on && born > 0; if (!q.visible) return;
    q.position.set(c.x + s * R * (0.92 + 1.25 * k), c.y + R * (0.02 + 0.12 * Math.sin(i * 2.1) + 0.75 * u * u), c.z + 0.12 * R - 0.05 * (i % 3) * R); q.rotation.z = s * (0.4 + i); q.scale.setScalar(Math.max(0.01, R * (0.5 + 0.75 * u) * puffScale(0.06 + 0.94 * u))); }); } };
}
