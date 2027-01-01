import * as THREE from "three";
import { ENSAYO } from "./EnsayoOn";
import { atRest } from "./Body";
import { has } from "./upgrades";
/** Qué encuadres se han aplicado en este fotograma, en orden (solo en el ensayo, Ensayo.ts): si la lista cambia a mitad de un plano, la cámara da un tirón. */
export const HOW: string[] = [];
export const how = (name: string, k?: number) => { if (ENSAYO) HOW.push(k === undefined ? name : `${name} ${k.toFixed(2)}`); };

type Mark = { X: number; Z: number };

/** PANTALLA LIMPIA (26-12-2026, Luis: «que se vean tan limpias… que parezca hecho por un estudio»). El titular ocupaba la franja 300–600 en TODOS los planos y en 94 de cada 100 repetía lo que ya
 *  dicen los subtítulos (medido en 1.472): por él las cabezas empezaban a media pantalla, los personajes salían pequeños y el decorado de detrás se quitaba. En los planos sin titular ese hueco
 *  es del dibujo: todo lo que iba «por debajo del titular» sube (`under`), los de cuerpo entero crecen sobre sus pies y los de cerca suben la cara (`openFrame`). Lo enciende Toon3D en cada plano. */
let CLEAN = false;
export const setClean = (v: boolean) => { CLEAN = v; };
export const clean = () => CLEAN;
export const CLEAN_TOP = 420, CLEAN_CLOSE = 452, CLEAN_MOST = 1.38, CLEAN_SAFE = 300, CLEAN_UP = 210;   // px de alto (de 1920): coronilla en el plano general y de cerca, y lo más arriba que puede ir (lo que tapan las apps); CLEAN_UP = CLOSE_TOP − CLEAN_CLOSE
export const STAGE_FEET = 1392;
/** Un límite de arriba pensado para que quepa el titular; sin titular, más arriba. */
export const under = (px: number): number => (CLEAN ? px - CLEAN_UP : px);
/** El encuadre de un plano limpio, cuando ya está decidido lo demás: si se ven los pies, crecen todos sobre ellos hasta que la coronilla llega a su sitio, sin que se salga ninguna cara ni lo que se
 *  enseña (`own`, trozos de −1 a 1); si no caben más grandes, el conjunto sube para no dejar el cielo vacío. De cerca (sin pies a la vista), solo sube. `loose`: anda o se mueve, y los lados no mandan (salvo lo que venga en `own`: él y aquello hacia lo que anda; 27-12-2026, Rocco entraba con la oreja fuera del cuadro).
 *  `ground`: a qué altura (px) quedan los pies en las acciones con mucha gente (boda, juicio, noticias; 26-12-2026): salían pequeños en la mitad de arriba, con media pantalla de suelo vacío debajo;
 *  ahora pisan justo encima del subtítulo y lo que se ve de más es el sitio. */
export function openFrame(c: THREE.PerspectiveCamera, roots: THREE.Object3D[], cast: Mark[], own: [number, number][] = [], most = CLEAN_MOST, loose = false, screenH = 1920, ground = 0, tall = 0 /* andando: su altura (m), y no dónde tiene la cabeza en este fotograma: al llegar y pararse, el cuadro daba un salto de un 7 % (27-12-2026) */,
  roof = CLEAN_TOP /* hasta dónde sube la coronilla: con titular, hasta debajo de las letras */, lid: (Mark & { y: number }) | null = null /* lo más alto que se enseña (la canasta), entero */, least = 1): number {
  const F = roots.flatMap((r) => { const h = r.visible ? headAt(c, r, screenH) : null; return h && h.top < Infinity && Math.abs(h.u) < 1.1 ? [h] : []; }); if (!F.length) return 1;
  const P = new THREE.Vector3(), e = c.projectionMatrix.elements, top = tall && cast.length ? Math.min(...cast.map((a) => { P.set(a.X, tall, a.Z).project(c); return P.z > 1 ? 9e3 : ((1 - P.y) / 2) * screenH; })) : Math.min(...F.map((h) => h.top)), feet = cast.length ? Math.max(...cast.map((a) => { P.set(a.X, 0, a.Z).project(c); return P.z > 1 ? 9e3 : ((1 - P.y) / 2) * screenH; })) : 9e3;
  let z = 1, dx = 0, dy = 0;
  if (feet > 1570 && roof === CLEAN_TOP) dy = (2 * Math.max(0, Math.min(CLEAN_UP + 40, top - CLEAN_CLOSE))) / screenH;
  else {
    const all = [...(loose && own.length ? [] : F.map((h) => [h.u - 1.16 * h.r, h.u + 1.16 * h.r] as [number, number])) /* andando, por su sitio y no por la cabeza, que se bambolea */, ...own], free = loose && !own.length, a0 = Math.min(...all.map((q) => q[0])), a1 = Math.max(...all.map((q) => q[1])), lim = 0.955;
    const base = ground || feet, high = lid ? ((1 - P.set(lid.X, lid.y, lid.Z).project(c).y) / 2) * screenH : 0;
    z = Math.max(lid ? 0.55 : least, Math.min(most, (base - roof) / Math.max(80, feet - top), lid ? (base - 140) / Math.max(80, feet - high) : most, free ? most : (2 * lim) / Math.max(0.2, a1 - a0)));
    const up = ground ? feet - ground : Math.max(0, Math.min(150, 0.6 * (feet - z * (feet - top) - CLEAN_TOP))), mid = free ? 0 : (a0 + a1) / 2; dx = (1 - z) * mid; if (!free) dx += Math.min(0, lim - (z * a1 + dx)) + Math.max(0, -lim - (z * a0 + dx)); dy = (1 - z) * (1 - (2 * feet) / screenH) + (2 * up) / screenH;
  }
  e[0] *= z; e[5] *= z; e[8] = z * e[8] - dx; e[9] = z * e[9] - dy; how("openFrame", z); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); return z;
}

/** DESPUÉS DEL GOLPE, MÁS CERCA (28-12-2026): el cuadro se abre para que quepa la caída entera y, una vez en el suelo, él ocupaba un rincón de abajo con media pantalla vacía encima. Cuando se incorpora, el plano se
 *  cierra sobre él —crece el dibujo, sin que cambie la perspectiva— con los pies donde estaban. `box`: lo que ocupa (m, en el mundo), y `k`: cuánto va ya (0–1). */
export function closeOnFallen(c: THREE.PerspectiveCamera, box: { x0: number; x1: number; top: number; Z: number }, k: number, most = 1.5): number {
  if (k <= 0) return 1; c.updateMatrixWorld(); const at = (x: number, y: number) => new THREE.Vector3(x, y, box.Z).project(c), a = at(box.x0, 0), b = at(box.x1, 0), h = at((box.x0 + box.x1) / 2, box.top), K = Math.max(1, Math.min(most, 1.72 / Math.max(0.1, Math.abs(b.x - a.x)), 1.06 / Math.max(0.1, h.y - a.y))), z = 1 + (K - 1) * k, uc = (a.x + b.x) / 2, e = c.projectionMatrix.elements;
  const dx = uc * (1 - k) - z * uc, dy = (1 - z) * a.y; e[0] *= z; e[5] *= z; e[8] = z * e[8] - dx; e[9] = z * e[9] - dy; how("caido", z); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); return z;
}

/** MONTADO Y EN MARCHA (26-12-2026, la moto de agua): el vehículo entero, quieto en el cuadro, con un poco más de sitio por delante (`dir`: hacia dónde va) que por detrás. Salía pegado al borde con la proa
 *  cortada. `hull`: su caja, en su sitio y sin girar (sin el chorro ni el humo). */
export function rideFrame(c: THREE.PerspectiveCamera, hull: THREE.Box3, g: THREE.Object3D, dir: number): void {
  const q = new THREE.Vector3(); let u0 = 9, u1 = -9, v0 = 9; g.updateMatrixWorld(true); for (let i = 0; i < 8; i++) { q.set(i & 1 ? hull.max.x : hull.min.x, i & 2 ? hull.max.y : hull.min.y, i & 4 ? hull.max.z : hull.min.z).applyMatrix4(g.matrixWorld).project(c); if (q.z > 1) return; u0 = Math.min(u0, q.x); u1 = Math.max(u1, q.x); v0 = Math.min(v0, q.y); }
  const e = c.projectionMatrix.elements, k = Math.min(1, 1.76 / Math.max(0.1, u1 - u0)), dx = -0.05 * dir - (k * (u0 + u1)) / 2, dy = (1 - k) * v0; e[0] *= k; e[5] *= k; e[8] = k * e[8] - dx; e[9] = k * e[9] - dy; how("montado", k); c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
}

/** Corrección óptica tras el movimiento de cámara. No desplaza pies ni decorado.
 * Cada plano parte de poseCamera, que restaura la proyección en cada fotograma. */
export function frameCast(c: THREE.PerspectiveCamera, actors: Mark[], heightM: number, big = true) {
  if (!actors.length) return;
  const points = actors.flatMap(({X, Z}) => [0, heightM].map(y => new THREE.Vector3(X, y, Z).project(c)));
  let height = 0;
  for (let i = 0; i < points.length; i += 2) {
    height = Math.max(height, Math.abs(points[i + 1].y - points[i].y) / 2);
  }
  const left = Math.min(...points.map(p => p.x)), right = Math.max(...points.map(p => p.x));
  // Cuando abre los brazos, la mano llega más lejos que la cabeza.
  // Los bordes quedan como mínimo a 324 px del eje de una figura aislada.
  const pad0 = has("clay_depth") ? (actors.length > 1 ? .47 : .40) : (actors.length > 1 ? .6 : .53);
  // con el zoom del plano lleno el margen lateral se reserva antes: tras el zoom queda donde estaba (324 px del eje de una figura sola)
  const pad = big && !WIDE && BIG > 1 && has("tight_frame") ? pad0 / BIG * (actors.length > 1 ? 1.06 : 1) : pad0;   // el margen de los brazos se reserva antes del zoom
  const widen = Math.max(1, height * 3, (right - left) / (2 * pad));
  if (widen > 1) {
    c.fov = Math.atan(Math.tan(c.fov * Math.PI / 360) * widen) * 360 / Math.PI;
    c.updateProjectionMatrix();
  }
  // Corrección de centro de proyección en coordenadas normalizadas (−1…1).
  c.projectionMatrix.elements[8] += Math.max(right / widen - pad, Math.min(0, left / widen + pad));
  // Plano más lleno (NORMA desde el 22-12-2026, aprobado por Luis 19:35 con el antes y después): zoom óptico ×BIG alrededor de los pies.
  // El personaje pasa de ~1/3 a ~0,40 del alto; los pies no se mueven (siguen sobre los subtítulos), la cabeza sube hacia el
  // titular y sobra menos suelo. No mueve a nadie en el mundo ni cambia el escenario: solo recorta los lados un 17 %.
  if (big && !WIDE && BIG > 1 && has("tight_frame")) {
    const e = c.projectionMatrix.elements;
    let fy = 1; for (let i = 0; i < points.length; i += 2) fy = Math.min(fy, points[i].y / widen);
    e[0] *= BIG; e[5] *= BIG; e[8] *= BIG; e[9] = BIG * e[9] - (1 - BIG) * fy;
  }
  how("frameCast", widen); c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
}
export const BIG = 1.2;

/** ENTRAR POR LA PUERTA SE VE DE CERCA (23-12-2026, vista previa de «la casa equivocada»: al entrar, el personaje salía al fondo, a un
 *  cuarto del alto, y medio plano era suelo vacío; el plano duraba 0,6 s y no le daba tiempo a acercarse). Mientras está lejos, la
 *  imagen se acerca a él (zoom óptico alrededor de sus pies, como mucho ×FOLLOW_MAX) hasta que ocupa lo mismo que en un plano normal,
 *  y lo trae a medias hacia el centro. Según avanza hacia la cámara el zoom se deshace solo. No mueve a nadie ni cambia el decorado. */
export const FOLLOW_MAX = 2.0, FOLLOW_FILL = 0.4, FOLLOW_FEET = 1 - 2 * 1400 / 1920;
export function followIn(c: THREE.PerspectiveCamera, a: Mark, heightM: number, fill = FOLLOW_FILL, max = FOLLOW_MAX): number {
  const f = new THREE.Vector3(a.X, 0, a.Z).project(c), h = new THREE.Vector3(a.X, heightM, a.Z).project(c);
  const tall = Math.abs(h.y - f.y) / 2; if (!(tall > 0.01)) return 1;
  const k = Math.min(max, fill / tall); if (k <= 1) return 1;
  // lo que se corre (hacia el centro y pies abajo) se deshace a la vez que el zoom: al llegar a tamaño normal se soltaba de golpe y la imagen daba un salto de 90 px (26-12-2026, medido con el ensayo)
  const s = Math.min(1, (k - 1) / 0.35), w = s * s * (3 - 2 * s), e = c.projectionMatrix.elements, cx = f.x * (1 - 0.5 * w) - k * f.x;   // tras el zoom queda a mitad de camino del centro
  const fy = f.y + w * (Math.min(f.y, FOLLOW_FEET) - f.y);   // y los pies bajan a donde van siempre, justo sobre los subtítulos
  e[0] *= k; e[5] *= k; e[8] = k * e[8] - cx; e[9] = k * e[9] - (fy - k * f.y);
  how("followIn", k); c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  return k;
}

/** PLANO MEDIO DE RELLENO (23-12-2026, revisión de fotogramas de vídeos reales): cuando una frase dura más de 2 s el plan de planos
 *  mete un corte «de relleno», pero la cámara solo se movía de lado con el personaje al mismo tamaño y en pantalla seguía la misma
 *  imagen 3–4 s («The app texts the owner», vídeo del timbre). Ahora ese corte se acerca: zoom óptico ×PUNCH (×PUNCH_TWO con dos
 *  personajes) con la coronilla como punto fijo, así la cabeza no sube hacia el titular y el cuerpo crece hacia abajo (plano medio).
 *  No mueve la cámara ni a nadie. */
export const PUNCH = 1.3, PUNCH_TWO = 1.15;
/** VÍDEO SIN SUBTÍTULOS (23-12-2026, vídeo real de la cita de Rocco): los pies se quedan donde irían los subtítulos y el tercio de
 *  abajo de la pantalla salía vacío en todos los planos. Sin subtítulos el personaje crece ×NOCAP_K hacia abajo (la coronilla no se
 *  mueve) y ocupa ese hueco; los pies quedan en y ≈ 1510, por encima de lo que tapan las apps. Lo activa Episode.tsx. */
export const NOCAP_K = 1.16;
let NO_CAPTIONS = false;
export const setNoCaptions = (v: boolean) => { NO_CAPTIONS = v; };
export const noCaptions = () => NO_CAPTIONS;
export function punchIn(c: THREE.PerspectiveCamera, actors: Mark[], heightM: number, k?: number) {
  if (!actors.length) return;
  const tops = actors.map(({X, Z}) => new THREE.Vector3(X, heightM, Z).project(c));
  const cx = tops.reduce((a, p) => a + p.x, 0) / tops.length, cy = Math.max(...tops.map(p => p.y)), z = k ?? (actors.length > 1 ? PUNCH_TWO : PUNCH);
  const e = c.projectionMatrix.elements;
  // NDC' = z·NDC + (1 − z)·centro; con la división por −w de la perspectiva, el término constante va en la columna 3 con signo contrario
  e[0] *= z; e[5] *= z; e[8] = z * e[8] - (1 - z) * cx; e[9] = z * e[9] - (1 - z) * cy;
  how("punchIn", z); c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
}
/** CORTE DE CERCA QUE SE NOTA (25-12-2026, hojas de los 12 vídeos del día): el corte de relleno acercaba un 30 % (un 15 % con dos en plano) y parecía el mismo plano dando un
 *  tirón; en el tercio de abajo seguía habiendo solo suelo. En una serie se corta a otro tamaño: del plano general, al del personaje de medio cuerpo; y si hay dos, a la cara
 *  del que reacciona. `closeOn` centra a uno, con la coronilla justo debajo del titular. */
export const CLOSE_ONE = 1.68, SINGLE_MIN = 1.75, SINGLE_MAX = 2.6, CLOSE_TOP = 662;
export const headOf = (root: THREE.Object3D): THREE.Object3D | null => { let h: THREE.Object3D | null = null; root.traverse((o) => { if (!h && o.userData.head) h = o; }); return h; };
/** Cabeza en pantalla, en reposo: centro (NDC), media anchura y coronilla (px). */
const RIG = new WeakMap<THREE.Object3D, THREE.Object3D>();
/** El muñeco de dentro (la gente del sitio va metida en un grupo): sin él, la «cabeza en reposo» de un figurante era la de su gesto y el cuadro se movía con ella (26-12-2026). */
const rigIn = (root: THREE.Object3D) => { let g = RIG.get(root); if (!g) { root.traverse((o) => { if (!g && o.userData.steady) g = o; }); if (g) RIG.set(root, g); } return g ?? root; };
/** LA GENTE DEL SITIO, EN SU SITIO DEL PLANO (26-12-2026, medido con el ensayo: en «It's the North Pole» la familia baila y, según se balanceaban, el cuadro metía a tres o a cuatro: tres tirones en
 *  medio segundo). Para decidir el encuadre, cada figurante tiene la cabeza donde estaba en UN momento del plano, siempre el mismo se dibuje el fotograma que se dibuje. */
const HELD = new WeakMap<THREE.Object3D, { p: THREE.Vector3; s: number; top: THREE.Vector3 }>();
export function holdHeads(roots: THREE.Object3D[]): void {
  for (const r of roots) { const h = headOf(r); if (!h) continue; atRest(rigIn(r), () => { h.updateWorldMatrix(true, true); const b = new THREE.Box3().setFromObject(h), p = h.localToWorld(new THREE.Vector3(0, 0.26, 0)); if (!b.isEmpty()) HELD.set(r, { p: p.clone().sub(r.position), s: h.getWorldScale(new THREE.Vector3()).x, top: new THREE.Vector3(p.x, b.max.y, p.z).sub(r.position) }); }); }   // respecto a su sitio: según el plano se les mueve de lado
}
/** Y LOS PROTAGONISTAS (26-12-2026, la barbacoa: al ponerle la mano en el hombro la cabeza se iba 20 px y, en el tercer fotograma, el cuadro se abría de golpe y aparecían dos vecinos). El encuadre se
 *  calcula con la cabeza donde va a estar, no con la de cada fotograma: `at` pone el gesto en ese segundo del beat; de los momentos medidos cuentan el último sitio y la coronilla más alta. */
export function holdMain(root: THREE.Object3D, key: string, at: (bt: number) => void, times: number[]): void {
  if (root.userData.heldMain === key && HELD.has(root)) return; HELD.delete(root); const h = headOf(root); if (!h) return; let was: { p: THREE.Vector3; s: number; top: THREE.Vector3 } | undefined;
  for (const T of times) { at(T); root.updateMatrixWorld(true); HELD.delete(root); holdHeads([root]); const q = HELD.get(root); if (q && was && was.top.y > q.top.y) q.top.y = was.top.y; was = q; } root.userData.heldMain = key;
}
export const freeMain = (root: THREE.Object3D): void => { HELD.delete(root); REACH.delete(root); root.userData.heldMain = undefined; };
/** LAS MANOS Y LO QUE LLEVA, DENTRO DEL CUADRO (26-12-2026, «talks»: con los brazos en alto le faltaba media mano por el borde; «next Christmas»: levantaba un regalo cortado por la mitad). Se
 *  miden una vez, en el mismo instante que la cabeza, y el encuadre los cuenta como parte de él. En un corte de cerca, lo que lleva sale entero o no sale: a medias, no. */
type Reach = { hands?: THREE.Box3; thing?: THREE.Box3 };
const REACH = new WeakMap<THREE.Object3D, Reach>(), HAND_R = 0.13;
export function keepReach(root: THREE.Object3D, held: THREE.Object3D | null, first: boolean): void {
  if (first) { REACH.delete(root); return; } root.updateMatrixWorld(true); const back = root.position.clone().negate(), H = new THREE.Box3(), T = new THREE.Box3(), P = new THREE.Vector3();
  for (const A of (root.userData.arms ?? []) as ({ el?: THREE.Object3D } | undefined)[]) if (A?.el) H.expandByPoint(A.el.localToWorld(P.set(0, -0.36, 0))); if (!H.isEmpty()) H.expandByScalar(HAND_R).translate(back); if (held?.visible) T.setFromObject(held);
  REACH.set(root, { hands: H.isEmpty() ? undefined : H, thing: T.isEmpty() ? undefined : T.translate(back) });
}
export const reachOf = (root: THREE.Object3D | null | undefined): Reach => { const r = root && REACH.get(root); return r ? { hands: r.hands?.clone().translate(root!.position), thing: r.thing?.clone().translate(root!.position) } : {}; };
export function headAt(c: THREE.PerspectiveCamera, root: THREE.Object3D, screenH = 1920): { u: number; r: number; top: number } | null {
  const held = HELD.get(root); if (held) { const at = held.p.clone().add(root.position), u = at.clone().project(c).x, right = new THREE.Vector3(1, 0, 0).applyQuaternion(c.quaternion); return { u, r: Math.abs(at.addScaledVector(right, 0.47 * held.s).project(c).x - u), top: (1 - held.top.clone().add(root.position).project(c).y) / 2 * screenH }; }
  const h = headOf(root); if (!h) return null; return atRest(rigIn(root), () => { h.updateWorldMatrix(true, true); const s = h.getWorldScale(new THREE.Vector3()).x, p = h.localToWorld(new THREE.Vector3(0, 0.26, 0)), u = p.clone().project(c).x, right = new THREE.Vector3(1, 0, 0).applyQuaternion(c.quaternion);
    return { u, r: Math.abs(p.addScaledVector(right, 0.47 * s).project(c).x - u), top: headTopPx(c, h, screenH) }; });
}
/** Cuánto de la cabeza `a` (0…1) tapa la cabeza `b` en pantalla, las dos como círculos. */
export function covered(a: { u: number; r: number; top: number }, b: { u: number; r: number; top: number }): number {
  const A = 540 * a.r * 0.9, B = 540 * b.r * 0.9, d = Math.hypot(540 * (a.u - b.u), a.top + A - b.top - B); if (d >= A + B) return 0; if (d <= Math.abs(A - B)) return Math.min(1, (B * B) / (A * A));
  const x = (d * d + A * A - B * B) / (2 * d), y = (d * d + B * B - A * A) / (2 * d); return (A * A * Math.acos(x / A) - x * Math.sqrt(A * A - x * x) + B * B * Math.acos(y / B) - y * Math.sqrt(B * B - y * y)) / (Math.PI * A * A);
}
/** CARAS ENTERAS TAMBIÉN CON LA CÁMARA PUESTA A MANO (27-12-2026, medido en 19 vídeos: 131 veces alguien, muchas el protagonista, salía con media cara fuera por el borde, porque en esos planos no lo miraba
 *  nadie). El plano es de quien lo compuso y se respeta: se junta un poco a los que están de pie y sueltos, y se corre y se abre el cuadro lo justo; una sola vez, igual de principio a fin, y sin que nadie
 *  que cupiera (ni un letrero) salga peor. Es todo cuenta: `M` son varios momentos del plano, con cada cara en pantalla (−1…1); `free(id)`: cuánto se puede mover a cada uno, en radios de su cabeza. */
export type Face = { id: number; u: number; r: number; v: number; w?: number };
export type Moment = { faces: Face[]; texts: [number, number][] };
export type Reframe = { z: number; dx: number; dy: number; moves: [number, number][] };
export const HAND_MOST = 1.18, HAND_SHIFT = 0.28, HAND_LIM = 0.96, HAND_CUT = 0.88;
/** El encuadre a medio camino entre el de lejos (`a`) y el de cerca (`b`), mientras la cámara se acerca. */
export const between2 = (a: Reframe | null, b: Reframe | null, w: number): Reframe | null => { if (!a && !b) return null; const A = a ?? { z: 1, dx: 0, dy: 0, moves: [] }, B = b ?? { z: 1, dx: 0, dy: 0, moves: [] }, k = Math.min(1, Math.max(0, w)); return { z: A.z + (B.z - A.z) * k, dx: A.dx + (B.dx - A.dx) * k, dy: A.dy + (B.dy - A.dy) * k, moves: [] }; };
export function handFaces(M: Moment[], free: (id: number) => number = () => 0): Reframe | null {
  type A = { id: number; L: Face[]; s: number; a0: number; a1: number; u: number; r: number; v: number; d: number }; const by = new Map<number, Face[]>(); M.forEach((m) => m.faces.forEach((f) => (by.get(f.id) ?? by.set(f.id, []).get(f.id)!).push(f)));
  const mean = (L: number[]) => L.reduce((s, x) => s + x, 0) / L.length, all: A[] = [...by].map(([id, L]) => ({ id, L, s: mean(L.map(seenOf)), a0: Math.min(...L.map((f) => f.u - f.r)), a1: Math.max(...L.map((f) => f.u + f.r)), u: mean(L.map((f) => f.u)), r: mean(L.map((f) => f.r)), v: mean(L.map((f) => f.v)), d: 0 }));
  const cut = all.filter((a) => a.L.length > 0.8 * M.length && a.s > 0.4 && a.s < HAND_CUT && Math.max(...a.L.map((f) => f.u)) - Math.min(...a.L.map((f) => f.u)) < 0.5).sort((a, b) => b.s - a.s); if (!cut.length) return null;
  for (const a of cut) { const room = free(a.id), g = a.u < 0 ? 1 : -1; if (!room) continue; let d = Math.min(Math.max(0, g > 0 ? -HAND_LIM - a.a0 : a.a1 - HAND_LIM), room * a.r);   // hacia dentro, sin echarse encima de nadie
    for (const b of all) { const gap = (b.u + b.d - a.u) * g; if (b !== a && gap > 0) d = Math.min(d, Math.max(0, gap - 0.72 * (a.r + b.r))); } a.d = g * d; }
  const wide = (q: [number, number]): [number, number] => [Math.max(-HAND_LIM, q[0] - 0.04), Math.min(HAND_LIM, q[1] + 0.04)], base: [number, number][] = [...all.filter((a) => !cut.includes(a) && a.s > 0.25).map((a) => [Math.max(-1, a.a0), Math.min(1, a.a1)] as [number, number]), ...M.flatMap((m) => m.texts.map(wide))], after = (a: A, z: number, dx: number) => mean(a.L.map((f) => seenOf({ u: z * (f.u + a.d) + dx, r: f.r * z })));
  let z = 1, dx = 0; for (let n = cut.length; n > 0; n--) { const E = [...base, ...cut.slice(0, n).map((a) => [a.a0 + a.d, a.a1 + a.d] as [number, number])], a0 = Math.min(...E.map((q) => q[0])), a1 = Math.max(...E.map((q) => q[1]));
    const k = Math.min(1, (2 * HAND_LIM) / (a1 - a0), (HAND_LIM + HAND_SHIFT) / Math.max(0.01, -a0), (HAND_LIM + HAND_SHIFT) / Math.max(0.01, a1)), near = (w: number) => Math.max(-HAND_SHIFT, Math.min(HAND_SHIFT, w * a1 > HAND_LIM && w * a0 < -HAND_LIM ? (-w * (a0 + a1)) / 2 : w * a1 > HAND_LIM ? HAND_LIM - w * a1 : w * a0 < -HAND_LIM ? -HAND_LIM - w * a0 : 0));
    if (k >= 1 / HAND_MOST) { z = k; dx = near(k); break; }
    if (n === cut.length) { const w = 1 / HAND_MOST, x = near(w); if (all.every((a) => after(a, w, x) > a.s - 0.04) && M.every((m) => m.texts.map(wide).every((q) => w * q[0] + x > -0.985 && w * q[1] + x < 0.985))) { z = w; dx = x; break; } } }   // si no caben ni abriendo hasta el tope: hasta el tope, si todos salen ganando
  if (all.some((a) => after(a, z, dx) < a.s - 0.05 && after(a, z, dx) < 0.95) || all.reduce((s, a) => s + after(a, z, dx) - a.s, 0) < 0.06 + 0.7 * (1 - z) + 0.35 * Math.abs(dx)) return null;   // y que se note: por enseñar un poco más de una cara no se le quita tamaño al protagonista
  const feet = all.flatMap((a) => a.L.map((f) => f.w ?? -9)), v = Math.min(...feet) > -0.94 ? mean(feet) : mean(all.map((a) => a.v));   // al abrir, los pies se quedan donde estaban (o la cara, si no se les ven): no aparece más suelo vacío
  return { z, dx, dy: (1 - z) * v, moves: cut.filter((a) => Math.abs(a.d) > 0.01).map((a) => [a.id, a.d]) };
}
export function reframe(c: THREE.PerspectiveCamera, q: Reframe | null | undefined): void { if (!q || q.z === 1 && !q.dx && !q.dy) return; const e = c.projectionMatrix.elements; e[0] *= q.z; e[5] *= q.z; e[8] = q.z * e[8] - q.dx; e[9] = q.z * e[9] - q.dy; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); }
/** Lo que se ve en un momento del plano: las caras, con el gesto que tengan entonces, y los letreros enteros. */
export function momentOf(c: THREE.PerspectiveCamera, scene: THREE.Object3D, folk: THREE.Object3D[]): Moment {
  const P = new THREE.Vector3(), faces = folk.flatMap((o) => { const h = headSpot(c, o); return h && Math.abs(h.v) < 0.95 && h.r * 540 > 55 && Math.abs(h.u) - h.r < 1.02 ? [{ id: o.id, u: h.u, r: h.r, v: h.v, w: P.setFromMatrixPosition(o.matrixWorld).project(c).y }] : []; }), texts: [number, number][] = [];
  const walk = (o: THREE.Object3D) => { if (!o.visible) return; const a = o.userData.ancho as [string, number] | undefined; if (a?.[0] && a[1] > 0) { const x = [-0.5, 0.5].map((k) => P.set(k * a[1], 0, 0).applyMatrix4(o.matrixWorld).project(c).x), y = P.setFromMatrixPosition(o.matrixWorld).project(c), lo = Math.min(...x), hi = Math.max(...x); if (y.z < 1 && Math.abs(y.y) < 0.95 && lo >= -1 && hi <= 1 && hi - lo > 0.12) texts.push([lo, hi]); } o.children.forEach(walk); };
  scene.children.forEach(walk); return { faces, texts };
}
/** Cuánto se puede correr de lado a un actor del sitio: nada si está sentado, tirando de algo o tocando a alguien; medio cuerpo tras un mostrador, un poco (KitSets.actor lo apunta en `suelto`). */
export const looseOf = (scene: THREE.Object3D) => (id: number) => Number(scene.children.find((o) => o.id === id)?.userData.suelto ?? 0);
/** Los que se juntan, en metros: con ellos va lo que llevan puesto aparte (unas chanclas, una pegatina en el pecho). `moves` va en pantalla; `c` es la cámara de ese momento, antes de abrir el cuadro. */
export type Slide = { o: THREE.Object3D; x: number; z: number; dx: number; dz: number };
export function slidesOf(scene: THREE.Object3D, c: THREE.PerspectiveCamera, moves: [number, number][]): Slide[] {
  const R = new THREE.Vector3(1, 0, 0).applyQuaternion(c.quaternion).setY(0).normalize(), F = new THREE.Vector3(0, 0, -1).applyQuaternion(c.quaternion), P = new THREE.Vector3(), B = new THREE.Box3(), out: Slide[] = [];
  for (const [id, d] of moves) { const g = scene.children.find((o) => o.id === id), h = g && headOf(g); if (!g || !h) continue; const m = (d * h.getWorldPosition(P).sub(c.position).dot(F)) / c.projectionMatrix.elements[0], put = (o: THREE.Object3D) => out.push({ o, x: o.position.x, z: o.position.z, dx: R.x * m, dz: R.z * m }); put(g);
    for (const o of scene.children) { if (o === g || !o.userData.pieza || o.userData.pieza === "actor" || o.userData.plano || fused(o) || Math.hypot(o.position.x - g.position.x, o.position.z - g.position.z) > 0.3 || out.some((q) => q.o === o)) continue; B.setFromObject(o); if (!B.isEmpty() && B.max.x - B.min.x < 0.9 && B.max.z - B.min.z < 0.9) put(o); } }
  return out;
}
export const slide = (S: Slide[] | undefined, on: boolean) => S?.forEach((q) => { q.o.position.x = q.x + (on ? q.dx : 0); q.o.position.z = q.z + (on ? q.dz : 0); q.o.updateMatrixWorld(true); });
/** DESDE ARRIBA, BARBILLA ARRIBA (31-12-2026, «Some guy is following you»: con la cámara en alto, la visera le tapaba los ojos y se le veía media nariz). Quien mira hacia el público levanta la cara lo que la cámara está por encima de él, y no
 *  más: con la cámara a su altura, el que mira al suelo o al móvil sigue mirándolo. Se fija en cada fotograma (el gesto acaba de poner la cabeza). */
const CHIN = 0.3, UPQ = new THREE.Quaternion(), UPV = new THREE.Vector3(), UPH = new THREE.Vector3();
export function chinUp(root: THREE.Object3D, c: THREE.Camera): number {
  const h = headOf(root); if (!h || !root.visible || root.userData.kind === "animal") return 0; h.updateWorldMatrix(true, false); UPV.copy(c.position).sub(UPH.setFromMatrixPosition(h.matrixWorld)); const above = Math.atan2(UPV.y - 0.27, Math.hypot(UPV.x, UPV.z)); let body: THREE.Object3D = h; while (body.parent && !body.userData.arms) body = body.parent; const E0 = body.matrixWorld.elements, flown = !!body.userData.arms && Math.abs(E0[5]) / (Math.hypot(E0[4], E0[5], E0[6]) || 1) < 0.94;   // volando detrás de la correa, colgado, a cuatro patas por el aire: el cuerpo entero va inclinado y lo que se veía era la copa de la gorra (1-1-2027)
  if (!flown && above < 0.12 || Math.abs(h.matrixWorld.elements[5]) < 0.3) return 0;   // a su altura, o tumbado
  UPV.applyQuaternion(h.getWorldQuaternion(UPQ).invert()); if (UPV.z <= 0 || Math.abs(Math.atan2(UPV.x, UPV.z)) > 1.1) return 0; const over = Math.atan2(UPV.y - 0.27, Math.hypot(UPV.x, UPV.z)) - (flown ? -0.05 : CHIN), up = flown ? Math.min(1.15, over) : Math.min(0.55, above, over); if (up <= 0.01) return 0;
  h.rotation.x -= up; h.updateMatrixWorld(true); (root.userData.regrip as (() => void) | undefined)?.(); return up;
}
/** NINGÚN RÓTULO DELANTE DE UNA BOCA (27-12-2026, «Called in sick»: la barra del informativo le tapaba la boca a la reportera y a él durante tres segundos). Un letrero suelto y plano que quede entre la
 *  cámara y una cara baja hasta la barbilla (la barba puede pisarla; la boca, no); si entonces no cabe encima del subtítulo, encoge. Se decide UNA vez por plano, mirando varios momentos (`times`; la cámara puede acercarse o bajar), y se
 *  queda así todo él. `low`: hasta qué píxel puede llegar; `at(u)`: pone el plano como estará en ese segundo. Lo que tapa a propósito (más de 60 cm de diferencia) no se toca. */
type Flat = { hi: number; lo: number; x0: number; x1: number };
/** ¿Se ha fundido con el resto del sitio? Entonces no se puede mover: se quedaría atrás lo fundido. */
const fused = (o: THREE.Object3D): boolean => { let away = false, own = false; o.traverse((m) => { away ||= !!m.userData.mergedAway; own ||= !!m.userData.merged; }); return away && !own; };
const FLAT = new WeakMap<THREE.Object3D, Flat | null>(), CHIN_GAP = 12;
/** Su caja sin contar las cuerdas de las que cuelga (`userData.cord`): la placa de la ficha policial, con ellas, dejaba de ser un rótulo plano y se quedaba tapándole la boca (31-12-2026). */
export function plainBox(o: THREE.Object3D): THREE.Box3 { const b = new THREE.Box3(), one = new THREE.Box3(); o.updateWorldMatrix(true, true); const go = (q: THREE.Object3D) => { if (q.userData.cord) return; const m = q as THREE.Mesh; if (m.isMesh && m.geometry) { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); b.union(one.copy(m.geometry.boundingBox!).applyMatrix4(m.matrixWorld)); } q.children.forEach(go); }; go(o); return b; }
export function flatSign(o: THREE.Object3D): Flat | null {
  const had = FLAT.get(o); if (had !== undefined) return had; let words = false, out: Flat | null = null; if (o.userData.pieza) o.traverse((q) => { if (q.userData.ancho) words = true; });
  if (words && !headOf(o) && !fused(o)) { const s = o.scale.clone(); o.scale.setScalar(1); o.updateMatrixWorld(true); const b = plainBox(o), d = b.getSize(new THREE.Vector3()); o.scale.copy(s); o.updateMatrixWorld(true); if (!b.isEmpty() && d.z < 0.16 && d.x > 0.3 && d.y < 0.95 && b.min.y > 0.25) out = { hi: b.max.y - o.position.y, lo: b.min.y - o.position.y, x0: b.min.x - o.position.x, x1: b.max.x - o.position.x }; }
  FLAT.set(o, out); return out;
}
/** Cuánto puede bajar antes de meterse en lo que tiene debajo (31-12-2026: la placa «DEFENSE», encima de la mesa del juicio, se hundía nueve centímetros en la madera para no pisarle la barba). `Infinity`: cuelga o está en el aire. */
export function restOf(scene: THREE.Object3D, o: THREE.Object3D): number {
  const b = plainBox(o); if (b.isEmpty()) return Infinity; const x = (b.min.x + b.max.x) / 2, z = (b.min.z + b.max.z) / 2, q = new THREE.Box3(); let room = Infinity;
  for (const w of scene.children) { if (w === o || !w.visible || w.userData.celActor || w.userData.fondo || w.userData.plano || !w.userData.pieza) continue; q.copy(plainBox(w)); if (q.isEmpty() || x < q.min.x || x > q.max.x || z < q.min.z - 0.02 || z > q.max.z + 0.02) continue; const gap = b.min.y - q.max.y; if (gap > -0.05 && gap < 0.06) room = Math.min(room, Math.max(0, gap)); }
  return room;
}
export function chinsFree(scene: THREE.Object3D, c: THREE.PerspectiveCamera, folk: () => THREE.Object3D[], low: number, key: string, times: number[], at: (u: number) => void, back: () => void): void {
  const L = scene.children.filter((o) => o.visible && !!flatSign(o)); if (!L.length) return; let H = scene.userData.rotulos as { k: string; m: Map<THREE.Object3D, [number, number]> } | undefined;
  const base = () => { for (const o of L) { const w = o.userData.bajado as number[] | undefined; if (w && o.position.y === w[1]) o.position.y = w[0]; if (w && o.scale.x === w[3]) o.scale.multiplyScalar(w[2] / w[3]); o.userData.bajado = undefined; } }; base();
  if (H?.k !== key) { H = scene.userData.rotulos = { k: key, m: new Map() }; const P = new THREE.Vector3(), F = new THREE.Vector3(), px = (x: number, y: number, z: number): [number, number, number] => { P.set(x, y, z); const d = P.clone().sub(c.position).dot(F); P.project(c); return [(1 + P.x) * 540, (1 - P.y) * 960, d]; }, seen = new Map<THREE.Object3D, [number, number, number, number][]>();
    for (const u of times) { at(u); F.set(0, 0, -1).applyQuaternion(c.quaternion);
      const faces = folk().flatMap((r) => { const h = headOf(r); if (!h) return []; h.updateWorldMatrix(true, false); const q = { p: h.localToWorld(new THREE.Vector3(0, 0.26, 0)), s: h.getWorldScale(new THREE.Vector3()).x }, nose = px(q.p.x, q.p.y - 0.06 * q.s, q.p.z), chin = px(q.p.x, q.p.y - 0.31 * q.s, q.p.z), m = Math.abs(px(q.p.x, q.p.y + 0.5, q.p.z)[1] - px(q.p.x, q.p.y - 0.5, q.p.z)[1]);
        return nose[2] > 0.2 && nose[0] > 0 && nose[0] < 1080 && chin[1] > 0 && nose[1] < 1920 ? [{ x: nose[0], half: 0.3 * q.s * m, nose: nose[1], chin: chin[1], d: nose[2] }] : []; });
      for (const o of L) { const f = flatSign(o)!, s = o.scale.y, X = o.position.x, Y = o.position.y, Z = o.position.z, a = px(X + f.x0 * s, Y + f.hi * s, Z), b = px(X + f.x1 * s, Y + f.lo * s, Z), m = Math.max(1, (b[1] - a[1]) / Math.max(0.01, (f.hi - f.lo) * s)); let down = 0; if (!(a[2] > 0.1)) continue;
        for (const q of faces) if (q.d > a[2] + 0.08 && Math.min(b[0], q.x + q.half) - Math.max(a[0], q.x - q.half) > 0.5 * q.half && b[1] > q.nose && a[1] < q.chin + CHIN_GAP) down = Math.max(down, (q.chin + CHIN_GAP - a[1]) / m);
        (seen.get(o) ?? seen.set(o, []).get(o)!).push([down, a[1], b[1], m]); } }
    seen.forEach((R, o) => { const down = Math.max(...R.map((q) => q[0])); if (down <= 0 || down > 0.6) return; const k = Math.min(1, ...R.filter((q) => q[0] > 0).map(([, a, b, m]) => (low - a - down * m) / Math.max(1, b - a))), f = flatSign(o)!, room = restOf(scene, o), tall = (f.hi - f.lo) * o.scale.y;
      if (room < down) { const q = Math.max(0.7, Math.min(k, 1 - (down - room) / tall)); H!.m.set(o, [room + tall * (1 - q), q]); return; }   // apoyado en una mesa: se queda encima y, si acaso, encoge
      H!.m.set(o, [down, Math.max(0.7, k)]); }); back(); base(); }
  for (const [o, [down, k]] of H!.m) { const f = flatSign(o)!, Y = o.position.y, s = o.scale.y, s0 = o.scale.x; o.position.y = Y + f.hi * s * (1 - k) - down; o.scale.multiplyScalar(k); o.userData.bajado = [Y, o.position.y, s0, o.scale.x]; o.updateMatrixWorld(true); how("rótulo bajo la barbilla", down); }
}
/** Dónde está la cara AHORA, con su gesto (−1…1, y la media anchura): el centro de las transiciones (HeroSpot.tsx). */
export function headSpot(c: THREE.PerspectiveCamera, root: THREE.Object3D | null | undefined): { u: number; v: number; r: number } | null {
  const h = root?.visible ? headOf(root) : null; if (!h) return null; h.updateWorldMatrix(true, false); const s = h.getWorldScale(new THREE.Vector3()).x, p = h.localToWorld(new THREE.Vector3(0, 0.26, 0)), q = p.clone().project(c); if (!(q.z > -1 && q.z < 1)) return null;
  return { u: q.x, v: q.y, r: Math.abs(p.addScaledVector(new THREE.Vector3(1, 0, 0).applyQuaternion(c.quaternion), 0.47 * s).project(c).x - q.x) };
}
/** QUIEN HABLA EN UN PLANO SUYO, CON LA CARA ARRIBA (26-12-2026): el sitio lo dejaba bajo para que cupiera el titular; en pantalla limpia no lo hay, y el juez hablaba desde media pantalla para abajo
 *  con una pared vacía encima. La cara, a un 39 % de la altura, y nunca con la coronilla cortada. */
export const FACE_V = 0.22;
export function actorUp(c: THREE.PerspectiveCamera, h: { v: number; r: number }): void {
  const most = 0.9 - h.v - 1.35 * h.r * c.aspect, d = most < 0 ? most : h.v < FACE_V - 0.05 ? Math.min(FACE_V - h.v, most) : 0; if (Math.abs(d) < 0.015) return;
  c.projectionMatrix.elements[9] -= d; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); how("cara arriba", d);
}
/** …Y SI SE LES VE ENTEROS CON MEDIO SUELO VACÍO DEBAJO, EL DIBUJO SE AMPLÍA («welcome to Ohio»: el niño y su abuelo, pequeños, con un tercio de césped). Caben ellos y lo que ya salía entero
 *  (`boxes`), entre lo alto del cuadro y el subtítulo. */
export function actorFill(c: THREE.PerspectiveCamera, folk: THREE.Box3[], reads: THREE.Box3[] = [], most = 1.3): void {
  const q = new THREE.Vector3(), edges = (L: THREE.Box3[]) => { const r = [9, -9, 9, -9]; for (const b of L) for (let i = 0; i < 8; i++) { q.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).project(c); r[0] = Math.min(r[0], q.x); r[1] = Math.max(r[1], q.x); r[2] = Math.min(r[2], q.y); r[3] = Math.max(r[3], q.y); } return r; };
  const [, , feet] = edges(folk), [u0, u1, v0, v1] = edges([...folk, ...reads]); if (!folk.length || feet < -0.44 || v1 > 0.97 || v0 < -1) return; const cut = u0 < -0.99 || u1 > 0.99, e = c.projectionMatrix.elements;
  // 26-12-2026 (la cola que llega a Ohio): con el cartel rozando el borde se quedaba todo como estaba, los pies a media pantalla y debajo, césped vacío. Si lo que falta es poco, se abre hasta que cabe; y si no, al menos los pies bajan hasta el subtítulo
  const k = !cut ? Math.min(most, 1.42 / (v1 - feet), 1.9 / (u1 - u0)) : u1 - u0 < 2.25 ? Math.min(1, 1.9 / (u1 - u0)) : 1;
  if (k >= 1 && k < 1.05) { const low = reads.length ? edges(reads)[2] : 9, t = Math.min(0, Math.max(-0.45 - feet, -0.5 - low)), s = cut && u1 - u0 <= 1.9 ? Math.max(-0.95 - u0, Math.min(0.95 - u1, 0)) : 0; if (t < -0.04 || s) { e[8] -= s; e[9] -= t; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); how("baja", t); } return; }
  const s = Math.max(-0.95 - k * u0, Math.min(0.95 - k * u1, 0)), t = Math.min(0.9 - k * v1, Math.max(-0.52 - k * feet, 0.08 - k * (feet + v1) / 2));
  e[0] *= k; e[5] *= k; e[8] = k * e[8] - s; e[9] = k * e[9] - t; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); how("llena", k);
}
/** PRIMER PLANO CON LA CARA EN SU SITIO (25-12-2026, «the next shop»: al empujar, el cuerpo se inclina medio metro, la cámara miraba a los pies y salía media cara
 *  cortada por el borde): si la cabeza no cae cerca del centro, el cuadro se corre hasta ella. */
export function centerHead(c: THREE.PerspectiveCamera, root: THREE.Object3D, slack = 0.16): void {
  const o = headOf(root); if (!o) return; o.updateWorldMatrix(true, true); const u = o.localToWorld(new THREE.Vector3(0, 0.26, 0)).project(c).x;   // donde está de verdad, con la inclinación del gesto (en reposo no la tiene)
  if (Math.abs(u) <= slack) return; const e = c.projectionMatrix.elements; e[8] += 0.9 * (u - Math.sign(u) * slack); how("centerHead"); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); }
export function closeOn(c: THREE.PerspectiveCamera, root: THREE.Object3D, z: number, topPx = under(CLOSE_TOP), screenH = 1920): boolean {
  const h = headAt(c, root, screenH); if (!h || !(h.top < Infinity)) return false; const e = c.projectionMatrix.elements, dx = -z * h.u, dy = 1 - (2 * topPx) / screenH - z * (1 - (2 * h.top) / screenH);   // NDC' = z·NDC + d
  e[0] *= z; e[5] *= z; e[8] = z * e[8] - dx; e[9] = z * e[9] - dy; how("closeOn", z); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); return true;
}
/** LO QUE ACABA DE COGER, DENTRO (25-12-2026: la caña, la ristra de luces y la bolsa salían por primera vez en un plano de medio cuerpo y se quedaban fuera del cuadro). El plano se
 *  cierra solo hasta donde cabe el objeto (casi dos tercios de él, entre el titular y los subtítulos); si no cabe ni así, 0: se queda en el plano abierto. */
const SEE_B = new THREE.Box3(), SEE_V = new THREE.Vector3();
export function zoomSeeing(c: THREE.PerspectiveCamera, root: THREE.Object3D, obj: THREE.Object3D | null, z: number, topPx = under(CLOSE_TOP), screenH = 1920, whole?: { box: THREE.Box3; must: boolean }): number {
  const h = headAt(c, root, screenH); if (!h || !z) return z; if (whole) SEE_B.copy(whole.box); else if (obj) { obj.updateWorldMatrix(true, true); SEE_B.setFromObject(obj); } else return z; if (SEE_B.isEmpty()) return z;
  let u0 = 9, u1 = -9, y0 = 9e4, y1 = -9e4; for (let i = 0; i < 8; i++) { SEE_V.set(i & 1 ? SEE_B.max.x : SEE_B.min.x, i & 2 ? SEE_B.max.y : SEE_B.min.y, i & 4 ? SEE_B.max.z : SEE_B.min.z).project(c); const y = ((1 - SEE_V.y) / 2) * screenH; u0 = Math.min(u0, SEE_V.x); u1 = Math.max(u1, SEE_V.x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const part = (a: number, b: number, lo: number, hi: number) => Math.max(0, Math.min(b, hi) - Math.max(a, lo)) / Math.max(1e-6, b - a);
  const seen = (q: number) => part(q * (u0 - h.u), q * (u1 - h.u), -0.98, 0.98) * part(topPx + q * (y0 - h.top), topPx + q * (y1 - h.top), under(560), whole ? 1400 : 1480), first = (least: number) => { for (let q = z; q > 1.1; q -= 0.06) if (seen(q) >= least) return q; return 0; };
  if (whole) { const s = seen(z); return s >= 0.94 || (s <= 0.1 && !whole.must) ? z : first(0.94) || (whole.must ? first(SEE_MIN) : 0); }   // pantalla limpia: entero, o fuera del todo
  return first(SEE_MIN);
}
export const SEE_MIN = 0.62;
/** CORTE A LO QUE PASA AL LADO (25-12-2026, vídeo de la gata: en «…off the table» el corte de relleno se acercaba a él y el vaso que se cae se salía del plano; en
 *  «now it's a chair», media silla fuera). Cuando el sitio le pone algo al lado (`near`) y la frase habla de ESO, el corte va a eso, entero y centrado entre el titular
 *  y los subtítulos, como en una serie. */
export function closeOnBox(c: THREE.PerspectiveCamera, b: THREE.Box3, most = 2.1, topPx = under(655), lowPx = 1345, screenH = 1920): boolean {
  let u0 = 9, u1 = -9, v0 = 9, v1 = -9; const p = new THREE.Vector3();
  for (let i = 0; i < 8; i++) { p.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).project(c); if (p.z > 1) return false; u0 = Math.min(u0, p.x); u1 = Math.max(u1, p.x); v0 = Math.min(v0, p.y); v1 = Math.max(v1, p.y); }
  return closeOnRect(c, u0, u1, v0, v1, most, topPx, lowPx, screenH);
}
/** Lleva ese trozo de pantalla (−1…1) entre `topPx` y `lowPx`, ampliado como mucho `most` veces. */
function closeOnRect(c: THREE.PerspectiveCamera, u0: number, u1: number, v0: number, v1: number, most: number, topPx: number, lowPx: number, screenH = 1920): boolean {
  const z = Math.min(most, 1.8 / (u1 - u0), (2 * (lowPx - topPx)) / screenH / (v1 - v0)); if (!(z >= 1)) return false;
  const e = c.projectionMatrix.elements, dx = (-z * (u0 + u1)) / 2, dy = 1 - (topPx + lowPx) / screenH - (z * (v0 + v1)) / 2; e[0] *= z; e[5] *= z; e[8] = z * e[8] - dx; e[9] = z * e[9] - dy; how("closeOnRect", z); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); return true;
}
/** LO QUE NOMBRA LA FRASE, ENTERO TAMBIÉN EN EL PLANO GENERAL (26-12-2026: «she buys a SIGN» y el letrero que tiene al lado salía cortado por el borde). La imagen se corre hacia ese lado y, si
 *  aun así no caben los dos, se abre un poco con los pies en su sitio. Sin mover la cámara: no cambia la perspectiva. Él nunca se sale por el otro lado. */
export function fitBeside(c: THREE.PerspectiveCamera, me: Mark, b: THREE.Box3, most = 1.22): boolean {
  let u0 = 9, u1 = -9; const p = new THREE.Vector3(); for (let i = 0; i < 8; i++) { p.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).project(c); if (p.z > 1) return false; u0 = Math.min(u0, p.x); u1 = Math.max(u1, p.x); }
  const at = (dx: number, y: number) => p.set(me.X + dx, y, me.Z).project(c), m0 = at(-0.44, 1.2).x, m1 = at(0.44, 1.2).x, feet = at(0, 0).y, a0 = Math.min(u0, m0), a1 = Math.max(u1, m1); if (a0 > -0.95 && a1 < 0.95) return false;
  const lim = 0.95, z = Math.min(1, Math.max(1 / most, (2 * lim) / (a1 - a0))), want = z * a1 > lim ? lim - z * a1 : z * a0 < -lim ? -lim - z * a0 : 0;   // se corre lo justo
  const dx = Math.max(-lim - z * m0, Math.min(lim - z * m1, want)), dy = (1 - z) * feet, e = c.projectionMatrix.elements;
  e[0] *= z; e[5] *= z; e[8] = z * e[8] - dx; e[9] = z * e[9] - dy; how("fitBeside", z); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); return true;
}
/** NADIE CON LA CARA PARTIDA (26-12-2026, repaso de los 12 guiones del 26: el vecino con media cara en el borde en «A SAFE», el banquero en «GOLD IN THERE?», los padres en «THE KID RAISES HIS HAND»,
 *  la chica de la perrera…). En una serie, quien sale, sale con la cara entera: si ya se le veía una buena parte, el cuadro se corre y se abre lo justo (`most` como mucho) para que quepa, sin que
 *  se salga nadie que ya cabía ni lo que se está enseñando (`own`, trozos de pantalla de −1 a 1). `cutFaces` dice quién sigue partido después: ese no sale en ese plano. */
export const FACE_LIM = 0.94, FACE_SEEN = 0.38, FACE_CUT = 0.88;
const seenOf = (f: { u: number; r: number }) => Math.max(0, Math.min(1, (1 - (Math.abs(f.u) - f.r)) / (2 * f.r)));
export function wholeFaces(c: THREE.PerspectiveCamera, me: THREE.Object3D | null, others: THREE.Object3D[], own: [number, number][] = [], most = 1.24, least = FACE_SEEN): boolean {
  const F = others.flatMap((o) => { const h = headAt(c, o); return h ? [{ u: h.u, r: h.r }] : []; }), whole = F.filter((f) => Math.abs(f.u) + f.r <= 1), cut = F.filter((f) => Math.abs(f.u) + f.r > 1 && seenOf(f) >= least).sort((a, b) => seenOf(b) - seenOf(a)); if (!cut.length) return false;
  if (ENSAYO) how(`caras ${F.map((f) => `${f.u.toFixed(2)}±${f.r.toFixed(2)}`).join(" ")} · él ${me ? headAt(c, me)?.u.toFixed(2) : "-"} · suyo ${own.map((q) => q.map((x) => x.toFixed(2)).join("…")).join(" ")}`);
  const m = me ? headAt(c, me) : null, base = [...own, ...(m ? [[m.u - 1.3 * m.r, m.u + 1.3 * m.r] as [number, number]] : []), ...whole.map((f) => [f.u - f.r, f.u + f.r] as [number, number])];
  for (let n = cut.length; n > 0; n--) {
    const all = [...base, ...cut.slice(0, n).map((f) => [f.u - f.r, f.u + f.r] as [number, number])], a0 = Math.min(...all.map((q) => q[0])), a1 = Math.max(...all.map((q) => q[1])), z = Math.min(1, (2 * FACE_LIM) / (a1 - a0)); if (z < 1 / (n > 1 ? most * 1.06 : most)) continue;   // con uno a cada lado, un pelo más abierto
    const dx = z * a1 > FACE_LIM ? FACE_LIM - z * a1 : z * a0 < -FACE_LIM ? -FACE_LIM - z * a0 : 0, P = new THREE.Vector3(), feet = me ? me.getWorldPosition(P).project(c).y : -9, v = m && !(feet > -1) ? 1 - (2 * m.top) / 1920 : feet > -1 ? feet : 0, dy = (1 - z) * v, e = c.projectionMatrix.elements;   // al abrir, su coronilla (o sus pies, si se ven) no se mueven del sitio
    e[0] *= z; e[5] *= z; e[8] = z * e[8] - dx; e[9] = z * e[9] - dy; how("wholeFaces", z); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); return true;
  }
  return false;
}
/** Los animales y las cosas con cara del sitio, también en su sitio del plano: el que cruza de lado a lado no manda en el encuadre (26-12-2026: un ganso que se salía del cuadro lo cambiaba un fotograma). */
const STAY = new WeakMap<THREE.Object3D, { a: THREE.Vector3; b: THREE.Vector3 }>();
export function holdSpots(os: THREE.Object3D[], end: boolean): void { for (const o of os) { const had = STAY.get(o); if (!had || !end) STAY.set(o, { a: o.position.clone(), b: o.position.clone() }); else had.b.copy(o.position); } }
export const spotOf = (o: THREE.Object3D): THREE.Vector3 | null => { const q = STAY.get(o); return !q ? o.position : Math.hypot(q.a.x - q.b.x, q.a.z - q.b.z) > 0.25 ? null : q.b; };
/** Quien se queda con la cara partida por el borde (o con la cara fuera y una mano dentro). */
export const cutFaces = (c: THREE.PerspectiveCamera, others: THREE.Object3D[], least = FACE_CUT): THREE.Object3D[] => others.filter((o) => { const h = headAt(c, o), out = !!h && seenOf(h) < least; if (out && ENSAYO) how(`fuera ${h!.u.toFixed(2)}±${h!.r.toFixed(2)}`); return out; });
/** LA CARA Y LA COSA (26-12-2026, vídeo del tornillo: «ONE SCREW LEFT» enseñaba media cara cortada por el borde, con el tornillo detrás del titular). El plano corto de lo que lleva en la
 *  mano es de los dos: su cara y el objeto, enteros, entre el titular y los subtítulos. `pts` son la cabeza y el objeto en varios momentos del plano, así que la cámara no persigue la mano; `u` = por dónde va el plano (0–1): entra un pelo más abierto y se acerca despacio. */
export const THING_MOST = 2.75;
export function thingAndFace(c: THREE.PerspectiveCamera, pts: THREE.Vector3[], u: number): boolean {
  if (!pts.length) return false; let u0 = 9, u1 = -9, v0 = 9, v1 = -9; for (const q of pts) { TF_P.copy(q).project(c); if (TF_P.z > 1) return false; u0 = Math.min(u0, TF_P.x); u1 = Math.max(u1, TF_P.x); v0 = Math.min(v0, TF_P.y); v1 = Math.max(v1, TF_P.y); }
  const m = 0.03 + 0.045 * (1 - Math.min(1, Math.max(0, u))), w = m * (u1 - u0), h = m * (v1 - v0); return closeOnRect(c, u0 - w, u1 + w, v0 - h, v1 + h, THING_MOST, under(662), 1392);
}
const TF_P = new THREE.Vector3(), TF_C = new THREE.Vector3(), TF_H = new THREE.Vector3();
/** Por dónde se ve una pieza, en puntos: el centro de cada cara de la caja de cada malla y sus esquinas metidas hacia dentro (una cabeza es redonda: en las esquinas de su caja no hay nada, y
 *  contarlas alejaba la cámara una quinta parte). Lo oculto no cuenta: la cabeza lleva dentro todos los gorros. */
export function seenPoints(o: THREE.Object3D, out: THREE.Vector3[]): THREE.Vector3[] {
  if (!o.visible) return out; const m = o as THREE.Mesh;
  if (m.isMesh && m.geometry && !o.userData.noInk) { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const B = m.geometry.boundingBox!; B.getCenter(TF_C); B.getSize(TF_H).multiplyScalar(0.5);
    for (let i = 0; i < 14; i++) { const q = new THREE.Vector3(); if (i < 6) q.setComponent(i >> 1, i & 1 ? 1 : -1); else q.set(i & 1 ? 0.7 : -0.7, i & 2 ? 0.7 : -0.7, i & 4 ? 0.7 : -0.7); out.push(q.multiply(TF_H).add(TF_C).applyMatrix4(m.matrixWorld)); } }
  for (const ch of o.children) seenPoints(ch, out); return out;
}
/** TUMBADO EN EL SUELO (25-12-2026): con la cámara de siempre era una figura cortada por el borde (sin gorra ni frente) en el tercio de abajo y media pantalla de pared. La cámara baja, se
 *  acerca por donde estaba mirando y lo saca entero, de lado a lado, entre el titular y los subtítulos; en el corte de cerca, la cara y los hombros. `sd` = de qué lado tiene los pies. */
export const LIE_HALF = 1.06, LIE_FILL = 0.9, LIE_ROW = 1075;
export function lieShot(c: THREE.PerspectiveCamera, at: { X: number; Z: number; sd: number; y?: number }, fov: number, close: boolean, confine: (p: THREE.Vector3) => void, screenH = 1920): void {
  const x = close ? at.X - at.sd * 0.52 : at.X, up = at.y ?? 0 /* encima de una cama o de un sofá */, half = close ? 0.62 : up ? 1.34 : LIE_HALF, y = (close ? 0.5 : 0.42) + up * (close ? 1 : 0.6), dir = new THREE.Vector3(c.position.x - at.X, 0, c.position.z - at.Z), far = Math.min(9.5, Math.max(4.6, dir.length())); dir.normalize(); dir.x *= 0.7; dir.normalize();
  const p = new THREE.Vector3(x, 0, at.Z).addScaledVector(dir, far); p.y = (close ? 0.95 : 1.25) + 0.7 * up; confine(p); c.position.copy(p);
  const d = Math.max(2.2, Math.hypot(p.x - x, p.z - at.Z) - 0.3), k = half / (LIE_FILL * d * c.aspect); c.fov = Math.min(fov * 1.5, (Math.atan(k) * 360) / Math.PI); c.lookAt(x, y, at.Z); c.updateProjectionMatrix(); c.updateMatrixWorld();
  c.projectionMatrix.elements[9] -= 1 - (2 * (LIE_ROW - (CLEAN ? 90 : 0))) / screenH; how("lieShot"); c.projectionMatrixInverse.copy(c.projectionMatrix).invert();   // el centro de la figura, en LIE_ROW
}
/** METIDO EN LA CAMA (25-12-2026): desde los pies y algo por encima, de cabecero a colcha; en el corte de cerca, la cara en el almohadón. */
export function bedShot(c: THREE.PerspectiveCamera, at: { X: number; Z: number; w: number; top: number }, fov: number, close: boolean, confine: (p: THREE.Vector3) => void, screenH = 1920): void {
  const half = close ? 0.72 : Math.max(1.0, at.w / 2 + 0.24), y = close ? at.top + 0.5 : at.top + 0.24, dir = new THREE.Vector3(c.position.x - at.X, 0, c.position.z - at.Z).normalize(); dir.x *= 0.45; dir.normalize();
  const p = new THREE.Vector3(at.X, 0, at.Z).addScaledVector(dir, 8.2); p.y = close ? 2.1 : 2.75; confine(p); c.position.copy(p); const d = Math.max(2.4, Math.hypot(p.x - at.X, p.z - at.Z) - (close ? -0.5 : 0.9)); c.fov = Math.min(fov * 1.5, (Math.atan(half / (0.92 * d * c.aspect)) * 360) / Math.PI);
  c.lookAt(at.X, y, at.Z - (close ? 0.6 : 0)); c.updateProjectionMatrix(); c.updateMatrixWorld(); c.projectionMatrix.elements[9] -= 1 - (2 * ((close ? 1010 : 1060) - (CLEAN ? 110 : 0))) / screenH; how("bedShot"); c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
}
/** Los dos de cerca: lo que quepan las dos cabezas enteras (como mucho ×`most`). */
export function closeOnTwo(c: THREE.PerspectiveCamera, a: THREE.Object3D, b: THREE.Object3D, most: number, topPx = under(CLOSE_TOP), screenH = 1920): boolean {
  const p = headAt(c, a, screenH), q = headAt(c, b, screenH); if (!p || !q) return false; const mid = (p.u + q.u) / 2, z = Math.min(most, 0.95 / Math.max(Math.abs(p.u - mid) + p.r, Math.abs(q.u - mid) + q.r)), top = Math.min(p.top, q.top); if (!(z > 1.1) || !(top < Infinity)) return false;
  const e = c.projectionMatrix.elements, dx = -z * mid, dy = 1 - (2 * topPx) / screenH - z * (1 - (2 * top) / screenH); e[0] *= z; e[5] *= z; e[8] = z * e[8] - dx; e[9] = z * e[9] - dy; how("closeOnTwo", z); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); return true;
}
/** Segundo plano seguido en el mismo sitio: ya se ha visto dónde están, así que se acerca (la escalera de tamaños de siempre: general, medio, general…). */
export const AGAIN_ONE = 1.34, AGAIN_TWO = 1.3;
/** Con dos en plano: cuánto hay que acercarse a `a` para que `b` quede entero fuera (0 = están demasiado juntos: el plano sigue siendo de los dos). */
export function singleZoom(c: THREE.PerspectiveCamera, a: THREE.Object3D, b: THREE.Object3D): number {
  const p = headAt(c, a), q = headAt(c, b); if (!p || !q) return 0; const gap = Math.abs(p.u - q.u) - q.r; if (gap <= 0.05) return 0; const z = 1.02 / gap; return z > SINGLE_MAX ? 0 : Math.max(SINGLE_MIN, z);
}
/** A quién se le corta: al que tiene la reacción más fuerte; si están igual, al que no habla, y si no, por turnos. */
const REACTS: Record<string, number> = { shock: 6, scared: 6, cry: 6, disgust: 5, angry: 5, love: 5, evil: 4, stoned: 4, sad: 4, confused: 3, smug: 2, happy: 2, bored: 2 };
export function reactor(a: string | undefined, b: string | undefined, bTalks: boolean, k: number): 0 | 1 { const x = REACTS[a ?? ""] ?? 0, y = REACTS[b ?? ""] ?? 0; return x !== y ? (x > y ? 0 : 1) : bTalks ? 0 : k % 2 ? 0 : 1; }
/** Gestos que se cuentan con todo el cuerpo (o en el suelo): ahí el corte de cerca es el de siempre. */
export const FULL_FIGURE = new Set(["sit_down", "climb", "walk", "run", "jump", "fall", "dance", "lie", "kneel", "sneak", "hide", "hang", "spin", "ready", "grab", "sit", "stand_up", "bow", "clench", "sore"]);
// Plano sin el zoom del plano lleno para el beat actual (rótulos 2D: sello, VS, chat…). Lo fija Toon3D antes de encuadrar.
let WIDE = false;
export const setWideFrame = (w: boolean) => { WIDE = w; };


/** LA CABEZA, SIEMPRE POR DEBAJO DEL TITULAR (revisión del 23-12-2026 de los vídeos del 22: Earl volando con el traje de cajas salía
 *  en la PORTADA con la cabeza tapada por el titular; el jefe y la novia, en su primer plano, con la frente debajo; la cabeza gigante,
 *  igual). El encuadre se calcula con los pies en el suelo: si el personaje sube (vuela, salta, crece) o el plano es de cara, nadie
 *  miraba dónde quedaba la cabeza. Después de encuadrar se mide la coronilla de cada protagonista en pantalla y, si queda por encima de
 *  TITLE_SAFE_Y px, la imagen entera baja lo justo (desplazamiento de lente: no mueve la cámara ni a nadie). */
export const TITLE_SAFE_Y = 640, HEAD_TOP_M = 0.44, TITLE_SHIFT_MAX = 0.62;
/** Con una tarjeta debajo del titular («MISSION: …») la cabeza tiene que quedar por debajo de la tarjeta (23-12-2026: al subir los
 *  pies 80 px, la tarjeta tapaba los ojos de Rocco en la portada del apagón). */
export const TITLE_CARD_SAFE_Y = 800;   // la tarjeta acaba en y ≈ 760; + 40 px de aire (desde el 23-12 tarde se mide la cabeza de verdad, con gorra y orejas)
/** Con un rótulo 2D entre el titular y la cabeza (reloj, mensaje, chat… ≈ y 610–885) la cabeza se queda donde estaba antes de subir
 *  los pies: el rótulo tapaba la gorra y los ojos («3 HOURS EARLIER», vídeo del pavo). En esos planos los pies bajan hasta ~120 px (quedan detrás de los subtítulos). */
export const OVERLAY_SAFE_Y = 905;   // el rótulo acaba en y ≈ 885; + 20 px de aire (la cabeza ya se mide de verdad)
/** DÓNDE ACABA DE VERDAD LA CABEZA (23-12-2026, hoja de vehículos: en el carro, el coche de golf, la camioneta y la moto de agua la gorra
 *  quedaba debajo del titular). Antes se estimaba «el cuello + 0,44 m», que se queda unos 150 px corto: no cuenta el cráneo entero, la
 *  gorra, el moño ni las orejas, y los márgenes se habían ido subiendo a ojo para compensar. Ahora se mide lo que se dibuja: el punto
 *  más alto en pantalla de todas las piezas visibles de la cabeza (gorra, sombrero, orejas y pelo incluidos). */
const HB = new THREE.Box3(), HV = new THREE.Vector3();
/** El sombrero sí puede asomar por detrás del titular (24-12-2026): contándolo entero, un gorro de Papá Noel bajaba toda la imagen y los pies se salían. */
export const HAT_BEHIND = 0.45;   // parte del alto del sombrero que puede quedar detrás del titular (lo que importa que se vea entero, como el pájaro en su nido, lleva `whole`)
export function headTopPx(c: THREE.PerspectiveCamera, head: THREE.Object3D, screenH = 1920): number {
  let top = Infinity;
  const walk = (o: THREE.Object3D) => {
    if (!o.visible) return;
    if (typeof o.userData.ear === "number" && !o.userData.earAsRest) {   // las orejas, en reposo: cada respingo (y cada cambio de ánimo) subía o bajaba 28 px la imagen entera un tercio de segundo (26-12-2026, medido con el ensayo)
      const r = o.rotation.clone(), s = o.scale.clone(); o.rotation.set(0, 0, (o.userData.rest as number | undefined) ?? r.z); o.scale.setScalar(1); o.updateMatrixWorld(true); o.userData.earAsRest = true; walk(o); o.userData.earAsRest = false; o.rotation.copy(r); o.scale.copy(s); o.updateMatrixWorld(true); return; }
    const up = o !== head ? (o.userData.donUp as number) || 0 : 0; if (up) { o.position.y -= up; o.updateMatrixWorld(true); }   // el gorro que aún baja cuenta donde se va a quedar: si no, la imagen entera subía con él
    if (o.userData.addon && o !== head) { const keep = top; top = Infinity; o.children.forEach(walk); const y = top; top = keep; if (y < Infinity) { const base = (1 - o.getWorldPosition(HV).project(c).y) / 2 * screenH; top = Math.min(top, y + (o.userData.whole ? 0 : HAT_BEHIND) * Math.max(0, base - y)); } if (up) { o.position.y += up; o.updateMatrixWorld(true); } return; }
    const m = o as THREE.Mesh;
    if (m.isMesh && m.geometry) {
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      HB.copy(m.geometry.boundingBox!);
      for (let i = 0; i < 8; i++) { HV.set(i & 1 ? HB.max.x : HB.min.x, i & 2 ? HB.max.y : HB.min.y, i & 4 ? HB.max.z : HB.min.z).applyMatrix4(m.matrixWorld).project(c);
        if (HV.z > -1 && HV.z < 1) top = Math.min(top, (1 - HV.y) / 2 * screenH); }
    }
    for (const ch of o.children) walk(ch);
  };
  walk(head);
  return top;
}
export const LIFT_TOP = 575;   // px: borde de abajo del titular de dos líneas
/** LO QUE SE LEE EN UN PLANO DE DETALLE, POR ENCIMA DEL SUBTÍTULO (25-12-2026: en el culo de la vela, el «+ 15 MORE», que es el chiste, quedaba debajo de «OF NAMES»).
 *  `box`: hueco [arriba, abajo] en px; `y`: lo que ocupan los textos. Si no caben, cuánto se aleja la cámara (1 = nada)… */
export const textsFar = (y: [number, number] | null, box: [number, number]): number => (y && y[1] > box[1] && y[1] - y[0] > box[1] - box[0] ? Math.min(1.5, (y[1] - y[0]) / (box[1] - box[0])) : 1);
/** …y cuántos px sube la imagen: hasta sacarlos de debajo del subtítulo, sin que la pieza (`head`, su borde de arriba) se meta debajo del titular: el mapache del cubo no mete la cara. */
export const textsUp = (y: [number, number] | null, head: number, box: [number, number], screenH = 1920): number => { const up = y ? Math.min(0.25 * screenH, y[1] - box[1], head - (CLEAN ? CLEAN_SAFE : LIFT_TOP)) : 0; return up < 4 ? 0 : up; };
/** LAS CEJAS, A LA VISTA (24-12-2026, Rocco comiéndose las galletas): en el plano corto de comer, el titular le tapaba la frente y las cejas, que son media
 *  cara. La imagen baja lo justo para que las cejas queden por debajo de las letras. Devuelve cuánto (en parte del alto de la pantalla × 2). */
export function keepBrowsClear(c: THREE.PerspectiveCamera, root: THREE.Object3D, screenH = 1920, safeY = CLEAN ? CLEAN_SAFE : TITLE_SAFE_Y): number {
  let eyes: number[][] | null = null, M: THREE.Object3D | null = null, r = 0; root.traverse((o) => { const f = (o as THREE.Mesh).geometry?.userData?.face as { eyes: number[][]; r: number } | undefined; if (f && !eyes) { eyes = f.eyes; r = f.r; M = o; } });
  if (!eyes || !M) return 0; let top = Infinity; atRest(root, () => { (M as unknown as THREE.Object3D).updateWorldMatrix(true, false); for (const e of eyes as unknown as number[][]) { HV.set(e[0], e[1] + 2.1 * r, e[2]).applyMatrix4((M as unknown as THREE.Object3D).matrixWorld).project(c); if (HV.z > -1 && HV.z < 1) top = Math.min(top, (1 - HV.y) / 2 * screenH); } });
  if (!(top < safeY)) return 0; const d = Math.min(0.3, (safeY - top) / screenH * 2); c.projectionMatrix.elements[9] += d; how("keepBrowsClear"); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); return d;
}
export function keepHeadsBelowTitle(c: THREE.PerspectiveCamera, roots: (THREE.Object3D | null | undefined)[], screenH = 1920, safeY = CLEAN ? CLEAN_SAFE : TITLE_SAFE_Y): number {
  // si nadie ha recalculado la proyección desde la última vez (planos que no pasan por frameCast), se quita antes el desplazamiento anterior
  const prev = c.userData.titleShift as { d: number; sig: string } | undefined;
  if (prev && prev.sig === c.projectionMatrix.elements.join(",")) { c.projectionMatrix.elements[9] -= prev.d; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); }
  c.userData.titleShift = undefined;
  let top = Infinity; const v = new THREE.Vector3();
  for (const r of roots) {
    if (!r || !r.visible) continue;
    let head: THREE.Object3D | null = null; r.traverse((o) => { if (!head && o.userData.head) head = o; });
    if (!head) continue;
    const h = head as THREE.Object3D;
    atRest(r, () => { h.updateWorldMatrix(true, true);   // en reposo: la cámara no persigue los botes del cuerpo (Body.atRest)
      h.getWorldPosition(v); v.project(c);
      if (v.z < -1 || v.z > 1 || Math.abs(v.x) > 1.15) return;
      top = Math.min(top, headTopPx(c, h, screenH)); });
  }
  if (!(top < safeY)) return 0;
  const d = Math.min(TITLE_SHIFT_MAX, (safeY - top) / screenH * 2);
  c.projectionMatrix.elements[9] += d; how("keepHeadsBelowTitle"); c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  c.userData.titleShift = { d, sig: c.projectionMatrix.elements.join(",") };
  return d;
}
