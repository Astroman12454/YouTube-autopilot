/** ANDAR Y CORRER (24-12-2026, visto en el vídeo real «borracho a la carrera»: corriendo iba casi de rodillas y andando, siempre agachado).
 *  El pie que volvía solo se levantaba 15 cm y la cadera iba a una altura fija y baja, así que las dos rodillas bajaban al suelo. Ahora:
 *   - APOYO: el pie cae de talón, se queda plano, el talón se levanta y despega de punta (el tobillo gira alrededor de lo que toca el suelo).
 *   - VUELO: el talón sube hacia el culo, la rodilla pasa delante y la pierna se estira para volver a pisar.
 *   - CADERA: andando pasa por encima de la pierna estirada (sube y baja); corriendo se hunde al pisar y vuela entre paso y paso.
 *  Los dos huesos se resuelven hasta el TOBILLO y el zapato gira en él: lo que toca el suelo no se mueve (tools/foot_skate.mjs).
 *  Todo es función pura de la fase. */
import * as THREE from "three";
import { has } from "./upgrades";
import { gaitMood } from "./Tipsy";

export const WALK_K = 6.0, RUN_K = 3.5;   // radianes del ciclo por metro
export const WALK_BETA = 0.56, RUN_BETA = 0.3;   // parte del ciclo que cada pie está en el suelo (corriendo, menos de la mitad: hay vuelo)
/** CADA ÁNIMO, SU PASO (27-12-2026, Luis: «sigue mejorando animaciones»). Andaban todos igual, de cintura para abajo: el contento, el triste y el que huye daban el mismo paso y solo cambiaban los brazos. En una serie
 *  a un personaje se le conoce de espaldas por cómo anda. Se escribe con pocas cosas: `v` lo deprisa que va y `k` lo cortos que son los pasos (respecto a lo normal), `lift` cuánto levanta el pie, `dip` cuánto se hunde al
 *  caer el peso (en piernas) y `two` si bota dos veces por paso, `bend` rodillas siempre dobladas, `strike` cómo cae el pie (− de talón, 0 plano), `toes` de puntillas todo el apoyo, `tip` cuánto se sube a la punta al
 *  pasar, `roll` cuánto se va el cuerpo hacia el pie que pisa, `wide` pies separados (m). Corriendo, `air` es cuánto vuela. sfx.py lleva `v` y `k`: cada pisada suena cuando el pie toca. */
export type Step = { v: number; k: number; lift: number; dip: number; two: number; bend: number; strike: number; toes: number; tip: number; roll: number; wide: number; air: number; brake: number };
const PLAIN: Step = { v: 1, k: 1, lift: 1, dip: 0, two: 0, bend: 0, strike: -0.36, toes: 0, tip: 0, roll: 0, wide: 0, air: 1, brake: 0 };
/** PARARSE (27-12-2026): llegaba a toda velocidad y se clavaba en un fotograma. Ahora frena: estos segundos tarda en pararse (corriendo, con los talones por delante y el cuerpo echado atrás). */
export const STOP_RUN = 0.36, STOP_WALK = 0.24;
export const braking = (p: { pose?: string; left?: number }) => { const u = p.pose === "run" && p.left !== undefined ? Math.min(1, Math.max(0, (STOP_RUN + 0.04 - p.left) / 0.24)) : 0; return u * u * (3 - 2 * u); };   // `left`: segundos que faltan para llegar
export const WALKS: Record<string, Partial<Step>> = {
  neutral: { lift: 1.15, dip: 0.02, tip: 0.35, roll: 0.03 },
  happy: { v: 1.05, k: 0.94, lift: 1.55, dip: 0.05, two: 1, strike: -0.5, tip: 0.8, roll: 0.05 },   // el bote doble de los dibujos de siempre
  smug: { v: 0.92, k: 0.86, lift: 1.35, dip: 0.035, strike: -0.6, tip: 0.6, roll: 0.075, wide: 0.02 },
  angry: { v: 1.25, k: 1.02, lift: 1.5, dip: 0.03, bend: 0.01, strike: -0.08, tip: 0, roll: 0.03, wide: 0.05 },   // a pisotones
  sad: { v: 0.72, k: 1.12, lift: 0.32, dip: 0.02, bend: 0.045, strike: -0.04, tip: 0, roll: 0.05 },   // arrastra los pies
  scared: { v: 0.8, k: 1.55, lift: 0.75, dip: 0.02, bend: 0.1, strike: 0.2, toes: 0.3, tip: 0, roll: 0.01, wide: -0.03 },   // de puntillas, pasitos cortos
  stoned: { v: 0.8, k: 0.88, lift: 1.3, dip: 0.05, bend: 0.02, strike: -0.4, tip: 0.5, roll: 0.09, wide: 0.02 },
  drunk: { v: 0.85, k: 0.96, lift: 1.6, dip: 0.065, bend: 0.03, strike: -0.2, tip: 0.2, roll: 0.13, wide: 0.075 },   // con los pies abiertos, para no caerse, y el cuerpo que se va entero al pie que pisa
  hungover: { v: 0.66, k: 1.15, lift: 0.3, dip: 0.02, bend: 0.06, strike: -0.03, tip: 0, roll: 0.05 },
  evil: { v: 0.8, k: 0.98, lift: 1.7, dip: 0.03, bend: 0.075, strike: 0.15, toes: 0.25, tip: 0.6, roll: 0.03 },   // acechando
};
export const RUNS: Record<string, Partial<Step>> = {
  neutral: {}, happy: { k: 0.86, lift: 1.05, air: 1.7, roll: 0.05 }, scared: { v: 1.08, k: 1.24, lift: 1.12, air: 0.8 }, angry: { v: 1.05, k: 1.04, lift: 1.05, air: 0.75, wide: 0.04 }, sad: { v: 0.78, k: 1.08, lift: 0.6, air: 0.6, roll: 0.05 },
  smug: { v: 0.8, k: 1.02, lift: 0.72, air: 1.05, roll: 0.04 }, stoned: { v: 0.88, k: 0.9, lift: 0.95, air: 1.4, roll: 0.08 }, drunk: { v: 0.96, k: 0.94, lift: 1.12, air: 1.1, roll: 0.11, wide: 0.06 }, hungover: { v: 0.75, k: 1.1, lift: 0.55, air: 0.5, roll: 0.05 }, evil: { v: 0.95, k: 1.25, lift: 1.15, air: 0.6 },   // a pasitos rápidos, encogido, con lo que sea entre manos
};
const AS: Record<string, string> = { love: "happy", cry: "sad", bored: "sad", shock: "scared", disgust: "angry", confused: "neutral" };
/** El paso de este ánimo (el del guion, no el de cada palabra: la zancada no cambia a mitad de camino). */
export function stepOf(p: { pose?: string; mood?: string; mood0?: string; gait?: string; left?: number; state?: string }): Step {
  if (!has("clean_frame") || p.gait) return PLAIN; const m = gaitMood(p as never), T = p.pose === "run" || p.pose === "fall" ? RUNS : WALKS, k = m in T ? m : AS[m] ?? "neutral", b = braking(p), s = { ...PLAIN, ...T[k] }; return b ? { ...s, brake: b, air: s.air * (1 - b), lift: s.lift * (1 - 0.6 * b) } : s;
}
const FALL = 0.07, FALL_N = 4;   // la caída del cuerpo sobre el pie que pisa dura ± esto (en ciclos: dos fotogramas a paso normal)
/** UN PASEO ESCRITO A MANO (`seq`, 27-12-2026): de un punto a otro en `T` segundos. Iba a velocidad constante, arrancaba y se clavaba en seco, y si había prisa daba el doble de pasos en vez de zancadas largas. `first`/`last`:
 *  antes o después está parado (arranca, frena). Devuelve por dónde va (0–1) y lo que necesita el andar (`dist`, `gaitK`, `left`). */
export function stroll(D: number, T: number, v: number, p: { pose?: string; mood?: string; state?: string }, first: boolean, last: boolean) {
  const run = p.pose === "run", st = stepOf(p), r0 = first ? Math.min(0.22, T * 0.25) : 0, r1 = last ? Math.min(run ? STOP_RUN : STOP_WALK, T * 0.3) : 0, top = D / Math.max(0.05, T - (r0 + r1) / 2), u = Math.min(T, Math.max(0, v));
  const s = u < r0 ? (top * u * u) / (2 * r0) : u > T - r1 ? D - (top * (T - u) ** 2) / (2 * r1) : top * (u - r0 / 2), gaitK = st.k * Math.min(run ? 1.9 : 1.5, Math.max(run ? 0.8 : 0.7, Math.sqrt(((run ? 3.4 : 1.3) * st.v) / Math.max(0.2, top))));
  return { w: D > 0 ? s / D : u / T, dist: s * gaitK, gaitK, left: last && run ? T - v : undefined };
}
type LegG = { hip: THREE.Object3D; knee: THREE.Object3D };
type Shoe = { ay: number; b: number; toe: number; heel: number };
type Foot = { u: number; y: number; th: number };

/** Curva suave por los puntos (Hermite con tangentes de Catmull-Rom; pasa por todos). */
export function spline(xs: number[], ys: number[], x: number) {
  const n = xs.length; if (x <= xs[0]) return ys[0]; if (x >= xs[n - 1]) return ys[n - 1];
  let i = 0; while (i < n - 2 && x > xs[i + 1]) i++;
  const m = (j: number) => (j <= 0 ? (ys[1] - ys[0]) / (xs[1] - xs[0]) : j >= n - 1 ? (ys[n - 1] - ys[n - 2]) / (xs[n - 1] - xs[n - 2]) : (ys[j + 1] - ys[j - 1]) / (xs[j + 1] - xs[j - 1]));
  const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m(i) + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m(i + 1);
}
/** Medidas del zapato en la rodilla: altura del tobillo sobre la suela y hasta dónde llegan punta y talón. */
function shoeOf(knee: THREE.Object3D, S: number): Shoe {
  const hit = knee.userData.shoe as Shoe | undefined; if (hit) return hit;
  const ay = -S + 0.12 * S / 0.36, bx = new THREE.Box3(), m4 = new THREE.Matrix4(), one = new THREE.Box3();
  for (const c of knee.children) { const m = c as THREE.Mesh; if (!m.isMesh || c.position.y >= -0.6 * S || (m.material as THREE.Material).side === THREE.BackSide) continue;
    m.geometry.computeBoundingBox(); m4.compose(m.position, m.quaternion, m.scale); bx.union(one.copy(m.geometry.boundingBox!).applyMatrix4(m4)); }
  const ok = !bx.isEmpty(), sh = { ay, b: ok ? Math.max(0.04, ay - bx.min.y) : 0.12 * S / 0.36, toe: ok ? 0.82 * bx.max.z : 0.14, heel: ok ? 0.85 * bx.min.z : -0.06 };
  knee.userData.shoe = sh; return sh;
}
/** Tobillo con el pie apoyado girado `th` (positivo = de puntillas) y su punto de apoyo quieto en `u0`. */
const planted = (s: Shoe, u0: number, th: number): Foot => { const z = th >= 0 ? s.toe : s.heel, c = Math.cos(th), n = Math.sin(th); return { u: u0 + z * (1 - c) + s.b * n, y: s.b * c + z * n, th }; };
function footAt(q: number, run: boolean, beta: number, D: number, h: number, s: Shoe, st: Step): Foot {
  const strike = run ? -0.12 : st.strike, off = run ? 0.95 : 0.72 + 0.2 * st.tip, w0 = run ? 0.12 : 0.18, w1 = run ? 0.42 : 0.58 - 0.24 * st.tip, bias = run ? (0.24 * st.brake - 0.02) * h : 0, flat = run ? -0.3 * st.brake : st.toes, up = st.lift;
  const stance = (v: number) => planted(s, bias + D / 2 - D * v, v < w0 ? strike + (flat - strike) * (v / w0) : v > w1 ? flat + (off - flat) * Math.pow((v - w1) / (1 - w1), 1.5) : flat);
  if (q < beta) return stance(q / beta);
  const r = (q - beta) / (1 - beta), a = stance(1), z = stance(0);
  const X = run ? [0, 0.18, 0.42, 0.68, 0.88, 1] : [0, 0.2, 0.5, 0.75, 0.9, 1];
  const fwd = (k: number) => (st === PLAIN ? (k > 0.9 ? 0.36 : 0.3) * h : 0.04 * h + (z.u - 0.04 * h) * k);   // medido en h, a los de piernas cortas (Earl, Rocco) el pie les llegaba al sitio de un salto en el último fotograma
  const U = run ? [a.u, a.u - 0.1 * h, -0.13 * h, 0.38 * h, 0.47 * h, z.u] : [a.u, a.u + 0.07 * h, 0.04 * h, fwd(0.72), fwd(0.96), z.u];
  const Y = run ? [a.y, s.b + 0.32 * h * up, s.b + 0.45 * h * up, s.b + 0.34 * h * up, s.b + 0.12 * h, z.y] : [a.y, s.b + 0.215 * h * up, s.b + 0.17 * h * up, s.b + 0.115 * h * up, s.b + 0.06 * h * Math.min(1.2, up), z.y];
  const T = run ? [a.th, 1.3, 1.05, 0.3, -0.05, z.th] : [a.th, 0.62, 0.22, strike / 3, strike * 0.89, z.th], y = spline(X, Y, r), th = spline(X, T, r);
  return { u: spline(X, U, r), y: st === PLAIN ? y : Math.max(y, s.b * Math.cos(th) + (th >= 0 ? s.toe : s.heel) * Math.sin(th) + 0.004 * h), th };   // arrastrando el pie, la punta roza el suelo pero no se mete
}
/** Cuánto pesa en cada momento del paso (`ph`: 0 = el pie toca el suelo, 1 = toca el otro): 1 hundido, 0 arriba del todo. `two`: además, un bote pequeño a mitad de paso. */
export const weigh = (ph: number, two = 0) => { const c = (x: number) => 0.5 + 0.5 * Math.cos(2 * Math.PI * x); return two ? 0.75 * c(2 * (ph - 0.16)) + 0.25 * c(ph - 0.16) : c(ph - 0.2); };
/** En qué punto del ciclo va (radianes): por el mundo, según los metros andados; en el sitio, según el reloj. */
export const cycleOf = (p: { dist?: number }, t: number, run: boolean, st: Step = PLAIN) => (p.dist !== undefined ? p.dist * (run ? RUN_K : WALK_K) + 0.9 : (run ? t * 11 : t * 8.5) * st.v * st.k + (run ? 0.9 : 0));
/** Coloca las dos piernas en la fase `cyc` y devuelve cuánto sube o baja el cuerpo. `travel`: avanza por el mundo (número = K del paso
 *  dividido entre el normal: apretando el paso las zancadas son más largas); `false` = en el sitio. */
export function gaitLegs(L: LegG, R: LegG, cyc: number, run: boolean, scale: number, travel: boolean | number,
                         flatFoot: (knee: THREE.Object3D, ang: number, S: number) => void, st: Step = PLAIN) {
  const T = -L.knee.position.y, h = L.hip.position.y, S = h - T, s = shoeOf(L.knee, S), S1 = -s.ay, Lw = (T + S1) * 0.998, kk = travel === true ? 1 : travel || 1;
  const beta = run ? RUN_BETA : WALK_BETA - 0.12 * Math.max(0, Math.min(1, (1 - kk) / 0.3)), D = travel ? (beta * 2 * Math.PI) / ((run ? RUN_K : WALK_K) * kk) / Math.max(0.2, scale) * (1 - 0.35 * st.brake) : (run ? 0.55 : 0.5) * h;
  const TAU = 2 * Math.PI, fr = (x: number) => x - Math.floor(x), q0 = fr(cyc / TAU + 0.25), at = (q: number) => footAt(fr(q), run, beta, D, h, s, st);
  const reach = (f: Foot) => f.y + Math.sqrt(Math.max(0.01, Lw * Lw - f.u * f.u));
  let H: number;
  if (run) {   // se hunde al pisar y sube en el vuelo: en el contacto, lo justo para que la pierna llegue
    const A = 0.085 * h * st.air, hc = Math.min(reach(at(0)), reach(at(beta * 0.999))) - 0.012 * h, c0 = Math.cos(TAU * beta);
    H = hc + A * c0 - A * Math.cos(2 * TAU * (q0 - beta / 2));
  } else {   // la cadera pasa por encima de la pierna de apoyo
    const raw = (q: number) => Math.min(reach(at(q)), reach(at(q + 0.5)));
    if (st === PLAIN) { let m = 0; for (let i = -3; i <= 3; i++) m += raw(q0 + i * 0.03) / 7; H = Math.min(raw(q0), m + 0.004 * h) - 0.004 * h; }
    else {   // en el contacto la pierna no daba más y la cadera caía 5 cm en UN fotograma, en cada paso: el mínimo de alrededor, suavizado (nunca pasa de lo que la pierna alcanza), reparte la caída
      const W = (FALL * Math.max(1, st.v * st.k)) / FALL_N, R = Array.from({ length: 4 * FALL_N + 1 }, (_, i) => raw(q0 + (i - 2 * FALL_N) * W)); let m = 0, w = 0;
      for (let i = -FALL_N; i <= FALL_N; i++) { let lo = Infinity; for (let j = -FALL_N; j <= FALL_N; j++) lo = Math.min(lo, R[i + j + 2 * FALL_N]); const k = 0.5 + 0.5 * Math.cos((Math.PI * i) / (FALL_N + 1)); m += lo * k; w += k; }
      H = m / w - 0.002 * h - h * (st.bend + st.dip * weigh(2 * q0, st.two));   // y se hunde al caerle el peso encima
    }
  }
  ([[L, 0], [R, 0.5]] as const).forEach(([leg, off], i) => {
    const f = at(q0 + off), V = H - f.y, d = Math.min(T + S1 - 1e-4, Math.max(Math.abs(T - S1) + 1e-3, Math.hypot(f.u, V)));
    const knee = Math.PI - Math.acos(Math.max(-1, Math.min(1, (T * T + S1 * S1 - d * d) / (2 * T * S1))));
    const alpha = Math.acos(Math.max(-1, Math.min(1, (T * T + d * d - S1 * S1) / (2 * T * d))));
    leg.hip.rotation.x = -(Math.atan2(f.u, V) + alpha); leg.knee.rotation.x = knee; leg.hip.rotation.z = Math.asin(Math.max(-0.3, Math.min(0.3, st.wide / (T + S1 * Math.cos(knee))))) * (leg.hip.position.x < 0 || !leg.hip.position.x && i === 0 ? -1 : 1);
    flatFoot(leg.knee, f.th - (leg.hip.rotation.x + knee), S);
  });
  return H - h;
}
/** Dónde tiene cada suela en el mundo (fuego y salpicaduras de los pies pegados al zapato, no a un punto fijo del suelo). */
export function solesOf(root: THREE.Object3D): THREE.Vector3[] | undefined {
  const legs = root.userData.legs as LegG[] | undefined; if (!legs) return undefined; root.updateMatrixWorld(true);
  return legs.map(({ hip, knee }) => { const s = shoeOf(knee, hip.position.y + knee.position.y); return knee.localToWorld(new THREE.Vector3(0, s.ay - 0.6 * s.b, 0.3 * s.heel)); });
}
