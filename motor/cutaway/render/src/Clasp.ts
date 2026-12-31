/** LA MANO SE CIERRA SOBRE LO QUE LLEVA (29-12-2026, Luis: «mete todas»; ya había dicho «las manos no acaban de contactar»). Mirado de cerca: el palo del chupachups, el cuchillo, la espátula o el
 *  martillo pasaban POR DELANTE del puño, y el café, la manzana o la taza tapaban la mano entera, porque el objeto se colgaba en el centro de la mano y los dedos se cerraban siempre igual. Aquí:
 *   1. se mide una vez el grosor del objeto por donde se coge (su altura cero), en todas las direcciones;
 *   2. ese trozo se lleva a la palma, y es el brazo el que se aparta: el objeto no se mueve de donde estaba, ni de la boca si está bebiendo;
 *   3. cada dedo se cierra hasta tocarlo y el pulgar lo abraza por el otro lado.
 *  La idea de cerrar cada dedo hasta el contacto es de Emp021/cabron-shorts (`char/hold.ts`, MIT). Función pura del tiempo. Solo lo que se lleva derecho y en un puño. */
import * as THREE from "three";
import { FINGERS, HANDS, type V3 } from "./Limbs";

const BINS = 24, SLAB = 0.03, V = () => new THREE.Vector3(), sm = (u: number) => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v); };
type Cut = { /** radio en cada dirección (rad = atan2(z, x)), medido desde el centro */ r: number[]; cx: number; cz: number; max: number };
const CUTS = new WeakMap<THREE.Object3D, Cut | null>(), SKIP = ["blob", "steam", "crumb", "splash", "grain", "load", "beam", "air"];
/** El corte del objeto por donde se coge, en sus medidas. `null`: no se coge en un puño. */
export function cutOf(o: THREE.Object3D, shell: (m: THREE.Material) => boolean): Cut | null {
  const hit = CUTS.get(o); if (hit !== undefined) return hit; o.updateWorldMatrix(true, true); const inv = o.matrixWorld.clone().invert(), M = new THREE.Matrix4(), P: [number, number][] = [], a = V(), b = V(), c = V(), p = V();
  const walk = (q: THREE.Object3D) => { if (!q.visible || SKIP.some((k) => q.userData[k] !== undefined && q.userData[k] !== false)) return; const m = q as THREE.Mesh;
    if (m.isMesh && !shell(m.material as THREE.Material) && (m.material as THREE.Material).side !== THREE.BackSide) { const g = m.geometry as THREE.BufferGeometry, A = g.attributes.position, I = g.index; M.multiplyMatrices(inv, m.matrixWorld);
      for (let i = 0, n = I ? I.count : A.count; i < n; i += 3) { const id = (j: number) => (I ? I.getX(i + j) : i + j); a.fromBufferAttribute(A, id(0)).applyMatrix4(M); b.fromBufferAttribute(A, id(1)).applyMatrix4(M); c.fromBufferAttribute(A, id(2)).applyMatrix4(M);
        if (Math.min(a.y, b.y, c.y) > SLAB || Math.max(a.y, b.y, c.y) < -SLAB) continue;
        for (const [x, y] of [[a, b], [b, c], [c, a]] as const) for (let k = 0; k <= 8; k++) { p.lerpVectors(x, y, k / 8); if (Math.abs(p.y) <= SLAB) P.push([p.x, p.z]); } } }
    q.children.forEach(walk); };
  o.children.forEach(walk); let out: Cut | null = null;
  if (P.length > 5) { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const [x, z] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }   // sin `...`: con una pieza de muchos triángulos desbordaba la pila (la oca, 31-12)
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, r = new Array(BINS).fill(0) as number[];
    // hacia cada lado, hasta dónde llega (el ancho visto desde ahí): con asas y picos, los dedos rodean el conjunto
    for (let i = 0; i < BINS; i++) { const t = (i / BINS) * Math.PI * 2, x = Math.cos(t), z = Math.sin(t); for (const [px, pz] of P) { const u = px - cx, w = pz - cz, l = Math.hypot(u, w); if (l < 1e-6 || (u * x + w * z) / l > 0.93) r[i] = Math.max(r[i], u * x + w * z); } }
    for (let i = 0; i < BINS; i++) if (!r[i]) r[i] = Math.max(r[(i + 1) % BINS], r[(i + BINS - 1) % BINS], 0.004);
    out = { r, cx, cz, max: Math.max(...r) }; }
  CUTS.set(o, out); return out;
}
const radius = (c: Cut, t: number) => { const x = ((t / (Math.PI * 2)) % 1 + 1) % 1 * BINS, i = Math.floor(x), f = x - i; return c.r[i % BINS] * (1 - f) + c.r[(i + 1) % BINS] * f; };

const ROOT = [0.35, 0.5, 0.62], TIPS = [0.62, 0.75, 0.88, 1];   // la primera falange manda en el nudillo; las otras dos se cierran después
const THUMB_R = 0.029;
/** El giro de la muñeca se calcula al bajar las matrices (`Limbs.onWorld`), y `updateWorldMatrix` se lo salta: la mano quedaba como en el fotograma anterior. */
const fresh = (h: THREE.Object3D) => { h.parent!.updateWorldMatrix(true, false); h.updateMatrixWorld(true); };
const PALM_Z = 0.036, GRIP_Y = -0.052, THICK = 0.112;   // la piel de la palma, a qué altura de la mano queda lo que se coge y lo más gordo que abarca (medidas de la mano)
/** Aire (medidas de la mano) entre un punto de la mano y el objeto. */
type Field = (p: THREE.Vector3) => number;
function field(c: Cut, toObj: THREE.Matrix4, scale: number): Field { const q = V(); return (p) => { q.copy(p).applyMatrix4(toObj); const u = q.x - c.cx, w = q.z - c.cz; return (Math.hypot(u, w) - radius(c, Math.atan2(w, u))) * scale; }; }

/** `reach(o, to)`: dobla el brazo que lleva `o` hasta que el objeto llega a `to`. `k`: cuánto (0 nada). */
export function clasp(o: THREE.Object3D, hand: THREE.Object3D, side: number, shell: (m: THREE.Material) => boolean, reach: (to: THREE.Vector3) => void, k = 1): boolean {
  const H = HANDS.get(hand); if (!H || hand.userData.pin || k <= 0) return false; const c = cutOf(o, shell); if (!c) return false;
  H.free(); o.updateWorldMatrix(true, false); fresh(hand); const hs = hand.getWorldScale(V()).x || 1, os = o.getWorldScale(V()).x || 1, up = V().set(0, 1, 0).transformDirection(o.matrixWorld), hx = V().set(1, 0, 0).transformDirection(hand.matrixWorld);
  const along = Math.abs(up.dot(hx)), fat = c.max * os / hs, w = k * sm((along - 0.5) / 0.35) * (1 - sm((fat - THICK) / 0.03)); if (w < 0.02) return false;   // el puño, de través, o algo que no abarca
  const spot = o.getWorldPosition(V()), q0 = o.getWorldQuaternion(new THREE.Quaternion()), pq = new THREE.Quaternion(), at = V(), to = V();
  // la muñeca se dobla hasta poner el puño a lo largo del palo, el vaso o la taza (como mucho 50°)
  const bend = () => { hand.userData.tilt = undefined; fresh(hand); hx.set(1, 0, 0).transformDirection(hand.matrixWorld); up.set(0, 1, 0).applyQuaternion(q0); if (up.dot(hx) < 0) up.negate(); const E = hand.parent!.getWorldQuaternion(pq).invert(), full = new THREE.Quaternion().setFromUnitVectors(hx.applyQuaternion(E), up.applyQuaternion(E)), a = 2 * Math.acos(Math.min(1, Math.abs(full.w))); hand.userData.tilt = new THREE.Quaternion().slerp(full, w * Math.min(1, 0.87 / Math.max(a, 1e-4))); fresh(hand); };
  // el objeto se queda donde está; la mano se corre hasta que ese trozo cae en la palma
  bend(); for (let i = 0; i < 2; i++) {
    fresh(hand); o.updateWorldMatrix(true, false); at.set(c.cx, 0, c.cz).applyMatrix4(o.matrixWorld); hand.worldToLocal(at);
    const d = V().set(0, 0, 1).transformDirection(hand.matrixWorld).transformDirection(o.matrixWorld.clone().invert()), r = radius(c, Math.atan2(d.z, d.x)) * os / hs;   // cuánto abulta hacia la palma
    to.set(at.x, GRIP_Y + 0.4 * Math.min(0.08, r), -(PALM_Z + r + 0.014 * (1 - sm(r / 0.04)))); to.lerpVectors(at, to, i ? 1 : w); if (i) break;
    hand.localToWorld(at); hand.localToWorld(to); const go = to.sub(at); o.position.copy(o.parent!.worldToLocal(o.getWorldPosition(V()).add(go))); reach(spot);
    o.parent!.updateWorldMatrix(true, false); o.quaternion.copy(o.parent!.getWorldQuaternion(pq).invert().multiply(q0));
    bend(); o.updateWorldMatrix(true, false);   // el brazo ha girado un poco: se vuelve a centrar, ya sin mover el brazo
    at.set(c.cx, 0, c.cz).applyMatrix4(o.matrixWorld); hand.worldToLocal(at); const e = V().set(at.x, GRIP_Y + 0.4 * Math.min(0.08, r), -(PALM_Z + r + 0.014 * (1 - sm(r / 0.04)))); e.lerpVectors(at, e, w); hand.localToWorld(at); hand.localToWorld(e); o.position.copy(o.parent!.worldToLocal(o.getWorldPosition(V()).add(e.sub(at)))); o.updateWorldMatrix(false, true);
  }
  // los dedos
  fresh(hand); const T = o.matrixWorld.clone().invert().multiply(hand.matrixWorld), F = field(c, T, os / hs), P = V(), K: V3 = [0, 0, 0], C: V3 = [0, 0, 0];
  for (let i = 0; i < 3; i++) { const free = (a: number, b: number, us: number[]) => { let m = 9; for (const u of us) m = Math.min(m, F(FINGERS.at(P, -side, i, a, b, u)) - FINGERS.r(u)); return m; };
    let a = 0.02, b = 0.25; while (a < 1.35 && free(a, b, ROOT) > 0.002) a += 0.04; while (b < 2.75 && free(a, b, TIPS) > 0.002) b += 0.06; K[i] = a; C[i] = b; }
  // el pulgar: sale del canto de la palma y rodea el objeto por arriba
  hand.worldToLocal(at.set(c.cx, 0, c.cz).applyMatrix4(o.matrixWorld)); const hugs = (ang: number, x: number): V3 => { const y = Math.sin(ang), z = -Math.cos(ang); let l = 0; for (let j = 0; j < 30; j++) { P.set(at.x, at.y + y * l, at.z + z * l); P.x = -side * x; if (F(P) > THUMB_R) break; l += 0.008; } return [x, at.y + y * l, at.z + z * l]; };
  const small = 1 - sm((fat - 0.018) / 0.03), T1 = hugs(1.25, 0.05), M1 = hugs(1.95, 0.08), mix = (p: V3, q: V3): V3 => p.map((v, i) => v + (q[i] - v) * small) as V3;   // con algo fino, el pulgar cae sobre los dedos
  const tip = mix(T1, [0.074, -0.05, -0.072]), mid = mix(M1, [0.088, 0.004, -0.05]);
  hand.userData.fit = { k: K, c: C, mid, tip, u: w }; if (H.now) H.lay(H.now); return true;   // el gesto da la forma después (Cartoon.cartoonPass) y la mano, si es de agarrar, usa esta
}

