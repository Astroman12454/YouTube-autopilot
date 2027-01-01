/** TUMBADO DE CARA AL PÚBLICO TAMBIÉN EN LOS PLANOS PUESTOS A MANO (1-1-2027, vistos en movimiento los vídeos de enero). En los planos normales quien se tumba queda atravesado en la pantalla, con su manera según el ánimo
 *  (Gestures.WHOLE.lie); en los puestos a mano caía de espaldas hacia el fondo y se veían dos suelas, una nariz y la visera. Y quien se caía y se quedaba en el suelo se ponía de pie otra vez para volver a caer, tieso.
 *  Aquí se decide, una vez y con el sitio ya montado, hacia qué lado y dónde queda: la cara dentro del cuadro, sin meterse en un mueble ni en los pies de otro, y lo más cerca posible de donde lo puso el guion. El mismo cuidado
 *  para las caídas: si donde va a dar hay una mesa y al otro lado no, cae al otro lado. */
import * as THREE from "three";
import { actorIn } from "./Footing";
import { handTo, type Arm } from "./Gestures";
import { HANDS, pinHand } from "./Limbs";
import { seenBox } from "./SitFit";
import { asSpill, spillFit, spillKind, spillRest, spillSpan, type SpillWho } from "./Spills";
import { seen, VIEW } from "./View";

type O3 = THREE.Object3D;
/** Un momento en el suelo: dónde, girado cómo y con qué gesto (KitSets.actor los apunta en `userData.tumba`). */
export type Down = { x: number; z: number; ry: number; pose: string; spill?: string; pair?: number; side?: number; fx?: number };
/** `side`: de qué lado quedan los pies en la pantalla; `dx`: a cuántos metros de donde estaba quedan, hacia ese lado; `dz`: cuánto se adelanta hacia la cámara; `yaw`: cuánto acerca la cabeza; `cam`: hacia dónde mira el público. */
export type Lay = { side: number; dx: number; dz: number; yaw: number; cam: number; fall?: { side: number; dz: number }; /** antes de quedarse tumbado se ha caído así: sigue donde cayó */ after?: Down; /** otro le tira de los pies */ haul?: boolean };
const LONG = 1.85 /* de las suelas a la coronilla */, MID = 0.9, LYING = new Set(["lie", "sleep", "dead"]);
type Low = { b: THREE.Box3; who: boolean };

/** Lo que estorba a ras de suelo: muebles y cosas con cuerpo entre el tobillo y la rodilla. De lo grande (una calle, una habitación), sus partes. */
export function lowThings(scene: O3, skip: O3): Low[] {
  const out: Low[] = [], box = (o: O3, deep: number) => { const b = seenBox(o).clone(); if (b.isEmpty() || b.min.y > 0.5 || b.max.y < 0.16) return; const w = b.max.x - b.min.x, d = b.max.z - b.min.z;
    if (w > 2.6 && d > 2.6) { if (deep < 4 && o.children.length) o.children.forEach((c) => { if (c.visible) box(c, deep + 1); }); return; } out.push({ b, who: false }); };
  for (const g of scene.children) { if (g === skip || !g.visible || g.userData.pieza === "plano" || (g as THREE.Light).isLight || g.userData.addon) continue; const a = actorIn(g); if (a) { const p = a.getWorldPosition(new THREE.Vector3()); if (p.y < 0.4) out.push({ b: new THREE.Box3(new THREE.Vector3(p.x - 0.2, 0, p.z - 0.2), new THREE.Vector3(p.x + 0.2, 1.7, p.z + 0.2)), who: true }); continue; } box(g, 0); }
  return out;
}
/** La caída de ese momento; si no lo es, sin clase (`spillKind` no la reconoce). */
const spec = (d: Down): SpillWho => asSpill({ pose: d.pose, spill: d.spill, pair: d.pair, side: d.side, fx: d.fx, bt: 9 } as SpillWho), falls = (d: Down) => spillKind(spec(d)) !== undefined;
const gap = (b: THREE.Box3, x: number, z: number) => Math.hypot(Math.max(b.min.x - x, 0, x - b.max.x), Math.max(b.min.z - z, 0, z - b.max.z));

/** Coloca a cada uno de los que acaban en el suelo. Devuelve lo decidido (para las pruebas). */
export function layDown(scene: O3): [string, Lay][] {
  const out: [string, Lay][] = [], L = scene.children.filter((g) => g.visible && Array.isArray(g.userData.tumba) && (g.userData.tumba as Down[]).length); if (!L.length || !VIEW.on || !VIEW.at.length) return out; scene.updateMatrixWorld(true);
  const v0 = VIEW.at[0], R = [Math.cos(v0.ry), -Math.sin(v0.ry)], F = [Math.sin(v0.ry), Math.cos(v0.ry)];   // a la derecha de la pantalla y hacia la cámara, en el suelo
  for (const g of L) {
    const r = actorIn(g); if (!r) continue; const D = g.userData.tumba as Down[], s = g.getWorldScale(new THREE.Vector3()).x * (r.parent && r.parent !== g ? r.parent.scale.x : 1) || 1, low = lowThings(scene, g);
    const at = (d: Down, a: number, b: number): [number, number] => [d.x + R[0] * a * s + F[0] * b * s, d.z + R[1] * a * s + F[1] * b * s];
    /** lo que choca un cuerpo tendido de `p` a `q` (medidas de la pantalla, desde donde estaba) */
    const hits = (d: Down, p: [number, number], q: [number, number]) => { let n = 0; for (const [t, rad, w] of [[0.06, 0.16, 0.7], [0.2, 0.18, 0.7], [0.36, 0.22, 0.9], [0.52, 0.25, 0.9], [0.68, 0.27, 1], [0.84, 0.32, 1.6], [0.95, 0.3, 1.6]]) { const [x, z] = at(d, p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t); let worst = 0; for (const { b, who } of low) { const k = rad * s - gap(b, x, z); if (k > 0.04) worst = Math.max(worst, who ? 0.6 : 1); } n += worst * w; } return n; };
    /** …y lo que se sale del cuadro, en el peor momento de la cámara: la cara no puede; los pies, algo */
    const cut = (d: Down, head: [number, number], feet: [number, number]) => Math.max(...VIEW.at.map((v) => { const [hx, hz] = at(d, head[0], head[1]), [fx, fz] = at(d, feet[0], feet[1]), h = seen(v, hx, 0.32 * s, hz), f = seen(v, fx, 0.2, fz); return 6 * Math.max(0, Math.abs(h.u) - 0.74) + 1.3 * Math.max(0, Math.abs(f.u) - 0.98) + 2.5 * Math.max(0, -0.42 - h.v); }));
    /** quien se queda entre la cara y la cámara */
    const veil = (d: Down, head: [number, number]) => { const [hx, hz] = at(d, head[0], head[1]); return low.some(({ b }) => { const c = b.getCenter(new THREE.Vector3()), dx = (c.x - hx) * R[0] + (c.z - hz) * R[1], dz = (c.x - hx) * F[0] + (c.z - hz) * F[1], w = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2; return dz > 0.25 && dz < 3 && b.max.y > 0.45 && Math.abs(dx) < w + 0.22; }) ? 1.5 : 0; };
    const other = low.filter((q) => q.who).map(({ b }) => b.getCenter(new THREE.Vector3())), fall = D.find(falls), lie = D.find((d, i) => LYING.has(d.pose) && !(i && falls(D[i - 1])));
    let lay: Lay = { side: 1, dx: MID, dz: 0, yaw: 0.26, cam: v0.ry };
    if (lie) { const d = lie, hr = -(Math.sin(d.ry) * R[0] + Math.cos(d.ry) * R[1]) /* hacia dónde caía la cabeza, de un lado a otro de la pantalla */, set = Math.abs(hr) > 0.5, me = seen(v0, d.x, 0.3, d.z).u, near = other.map((c) => [(c.x - d.x) * R[0] + (c.z - d.z) * R[1], (c.x - d.x) * F[0] + (c.z - d.z) * F[1]]).filter(([a, b]) => Math.hypot(a, b) < 1.7).sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]))[0]; let best = 1e9;
      const want = d.side ? -Math.sign(d.side) : set ? Math.sign(hr) : Math.abs(me) > 0.25 ? -Math.sign(me) : near && Math.abs(near[0]) > 0.15 ? -Math.sign(near[0]) : (d.fx ?? 0.5) > 0.62 ? 1 : -1;   // la cabeza: como la puso el guion, hacia el centro del cuadro o lejos del otro
      for (const head of [want, -want]) for (const yaw of [0.26, 0.5, 0.8]) for (const dz of [0, 0.3, 0.6, -0.35]) for (let m = -6; m <= 6; m++) {
        const mid = (set ? head * MID : 0) + m * 0.15, c = Math.cos(yaw), feet: [number, number] = [mid - head * MID * c, dz - MID * Math.sin(yaw) + 0.24], top: [number, number] = [mid + head * (LONG - MID) * c, dz + (LONG - MID) * Math.sin(yaw) + 0.24];
        const cost = hits(d, feet, top) + cut(d, top, feet) + veil(d, top) + (head === want ? 0 : d.side ? 9 : set ? 1.2 : 0.3) + 0.3 * Math.abs(m * 0.15) + 0.35 * Math.abs(dz) + 0.35 * (yaw - 0.26);
        if (cost < best - 1e-6) { best = cost; lay = { side: -head, dx: -head * feet[0], dz: feet[1], yaw, cam: v0.ry }; } } }
    if (fall) { const d = fall, Q = spec(d), half = Math.min(...VIEW.at.map((v) => { const q = seen(v, d.x, 0.4, d.z); return Math.max(0.05, q.far) * Math.tan((VIEW.fov * Math.PI) / 360) * (1080 / 1920); })), x = seen(v0, d.x, 0.4, d.z), u = x.u * Math.max(0.05, x.far) * Math.tan((VIEW.fov * Math.PI) / 360) * (1080 / 1920), lo = (0.05 - half - u) / s, hi = (half - 0.05 - u) / s, own = spillFit(Q, lo, hi).side;
      const bad = (side: number, dz: number) => { const f = spillFit({ ...Q, side }, lo, hi), [a, b] = spillSpan({ ...Q, side } as SpillWho)!, z = dz + (Q.pair !== undefined ? 0.5 : 0), end = spillRest({ ...Q, side, dx: f.dx })!, top = end.hip - end.feet * 1.1;
        // por el aire, el cuerpo pasa a la altura de la cara: que no le cruce por delante a otro (1-1-2027, el amigo borracho tapaba a Earl al irse al suelo)
        const over = other.reduce((n, c) => { const x = ((c.x - d.x) * R[0] + (c.z - d.z) * R[1]) / s, w = ((c.x - d.x) * F[0] + (c.z - d.z) * F[1]) / s; return n + (w < z + 0.15 && w > -2 && x > Math.min(0.25, top) - 0.3 && x < Math.max(-0.25, top) + 0.3 && Math.abs(x) > 0.3 ? 1.1 : 0); }, 0);
        return hits(d, [a + f.dx + 0.25, z], [b + f.dx - 0.25, z]) + Math.min(1.6, over) + 0.25 * Math.abs(f.dx); };
      const free = Q.pair === undefined && Q.side === undefined; let pick = { side: own, dz: 0 }, best = bad(own, 0); if (best > 0.9) for (const [side, dz, cost] of [[own, 0.45, 0.5], [own, 0.75, 0.8], ...(free ? [[-own, 0, 0.6], [-own, 0.45, 1], [-own, 0.75, 1.3]] : [])] as [number, number, number][]) { const n = bad(side, dz) + cost; if (n < best - 0.2) { best = n; pick = { side, dz }; } }
      lay.fall = pick; if (D.findIndex((q) => q === fall) < (D.findIndex((q) => LYING.has(q.pose)) + 99) % 99) lay.after = fall; }
    if (lie && !lay.after) hauled(scene, g, r, lie, lay, s, R, F);
    r.userData.lay = lay; out.push([String(g.userData.quien ?? r.userData.who ?? ""), lay]);
  }
  return out;
}

/** TIRAR DE QUIEN ESTÁ EN EL SUELO (1-1-2027, «he weighs more than a piano»: Earl tiraba del aire a medio metro del amigo borracho). Quien tira (`pull`) al lado de alguien tumbado se pone a sus pies, medio vuelto al público, y lo coge por los
 *  tobillos; el otro lleva las piernas en alto y sigue a lo suyo. `tirones`: quién tira de quién, para llevar las manos en cada fotograma (`haulPass`). */
function hauled(scene: O3, g: O3, r: O3, d: Down, lay: Lay, s: number, R: number[], F: number[]) {
  const head = -lay.side, c = Math.cos(lay.yaw), w = Math.sin(lay.yaw), fx = d.x + (R[0] * lay.side * lay.dx + F[0] * lay.dz) * s, fz = d.z + (R[1] * lay.side * lay.dx + F[1] * lay.dz) * s, h = [R[0] * head * c + F[0] * w, R[1] * head * c + F[1] * w];   // los pies, y hacia dónde va el cuerpo
  const p = scene.children.filter((o) => o !== g && o.visible && o.userData.tira).map((o) => ({ o, a: actorIn(o), D: Math.hypot(o.position.x - fx, o.position.z - fz) })).filter((q) => q.a && q.D < 1.6).sort((a, b) => a.D - b.D)[0]; if (!p) return;
  const X = fx - h[0] * 0.08, Z = fz - h[1] * 0.08, yaw = lay.cam + head * 1.12, q = p.o.children[0]; if (!q) return; let box = p.o.userData.aLosPies as O3 | undefined; if (!box) { box = new THREE.Group(); p.o.userData.aLosPies = box; [...p.o.children].forEach((o) => box!.add(o)); p.o.add(box); }
  p.o.updateMatrixWorld(true); box.position.copy(p.o.worldToLocal(new THREE.Vector3(X, p.o.getWorldPosition(new THREE.Vector3()).y, Z))); box.rotation.y = yaw - p.o.rotation.y; p.o.updateMatrixWorld(true);
  lay.haul = true; ((scene.userData.tirones ??= []) as [O3, O3][]).push([p.a!, r]);
}
/** Las manos de quien tira, en los tobillos del otro. */
export function haulPass(scene: O3) {
  for (const [a, b] of (scene.userData.tirones ?? []) as [O3, O3][]) { const arms = a.userData.arms as Arm[] | undefined, legs = b.userData.legs as { knee: O3 }[] | undefined; if (!arms || !legs) continue; b.updateMatrixWorld(true); a.updateMatrixWorld(true);
    const at = legs.map((l) => l.knee.localToWorld(new THREE.Vector3(0, -0.24, 0.01))), sh = arms.map((A) => (A.sh ?? A.el).getWorldPosition(new THREE.Vector3())), cross = sh[0].distanceTo(at[0]) + sh[1].distanceTo(at[1]) > sh[0].distanceTo(at[1]) + sh[1].distanceTo(at[0]);
    arms.forEach((A, i) => { const T = A.sh?.parent; if (!T) return; handTo(A, T.worldToLocal(at[cross ? 1 - i : i].clone()), i ? 1 : -1, 1, new THREE.Vector3(0.7, -0.6, -0.2), 1, 1.5); A.el.traverse((h: O3) => { if (h.userData.handRig && HANDS.has(h)) pinHand(h, { to: "grip", stay: true }); }); A.el.userData.held = true; }); }
}
