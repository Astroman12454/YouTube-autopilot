/** ANDAR Y CORRER (24-12-2026, visto en el vídeo real «borracho a la carrera»: corriendo iba casi de rodillas y andando, siempre agachado).
 *  El pie que volvía solo se levantaba 15 cm y la cadera iba a una altura fija y baja, así que las dos rodillas bajaban al suelo. Ahora:
 *   - APOYO: el pie cae de talón, se queda plano, el talón se levanta y despega de punta (el tobillo gira alrededor de lo que toca el suelo).
 *   - VUELO: el talón sube hacia el culo, la rodilla pasa delante y la pierna se estira para volver a pisar.
 *   - CADERA: andando pasa por encima de la pierna estirada (sube y baja); corriendo se hunde al pisar y vuela entre paso y paso.
 *  Los dos huesos se resuelven hasta el TOBILLO y el zapato gira en él: lo que toca el suelo no se mueve (tools/foot_skate.mjs).
 *  Todo es función pura de la fase. */
import * as THREE from "three";

export const WALK_K = 6.0, RUN_K = 3.5;   // radianes del ciclo por metro
export const WALK_BETA = 0.56, RUN_BETA = 0.3;   // parte del ciclo que cada pie está en el suelo (corriendo, menos de la mitad: hay vuelo)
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
function footAt(q: number, run: boolean, beta: number, D: number, h: number, s: Shoe): Foot {
  const strike = run ? -0.12 : -0.36, off = run ? 0.95 : 0.72, w0 = run ? 0.12 : 0.18, w1 = run ? 0.42 : 0.58, bias = run ? -0.02 * h : 0;
  const stance = (v: number) => planted(s, bias + D / 2 - D * v, v < w0 ? strike * (1 - v / w0) : v > w1 ? off * Math.pow((v - w1) / (1 - w1), 1.5) : 0);
  if (q < beta) return stance(q / beta);
  const r = (q - beta) / (1 - beta), a = stance(1), z = stance(0);
  const X = run ? [0, 0.18, 0.42, 0.68, 0.88, 1] : [0, 0.2, 0.5, 0.75, 0.9, 1];
  const U = run ? [a.u, a.u - 0.1 * h, -0.13 * h, 0.38 * h, 0.47 * h, z.u] : [a.u, a.u + 0.07 * h, 0.04 * h, 0.3 * h, 0.36 * h, z.u];
  const Y = run ? [a.y, s.b + 0.32 * h, s.b + 0.45 * h, s.b + 0.34 * h, s.b + 0.12 * h, z.y] : [a.y, s.b + 0.215 * h, s.b + 0.17 * h, s.b + 0.115 * h, s.b + 0.06 * h, z.y];
  const T = run ? [a.th, 1.3, 1.05, 0.3, -0.05, z.th] : [a.th, 0.62, 0.22, -0.12, -0.32, z.th];
  return { u: spline(X, U, r), y: spline(X, Y, r), th: spline(X, T, r) };
}
/** Coloca las dos piernas en la fase `cyc` y devuelve cuánto sube o baja el cuerpo. `travel`: avanza por el mundo (número = K del paso
 *  dividido entre el normal: apretando el paso las zancadas son más largas); `false` = en el sitio. */
export function gaitLegs(L: LegG, R: LegG, cyc: number, run: boolean, scale: number, travel: boolean | number,
                         flatFoot: (knee: THREE.Object3D, ang: number, S: number) => void) {
  const T = -L.knee.position.y, h = L.hip.position.y, S = h - T, s = shoeOf(L.knee, S), S1 = -s.ay, Lw = (T + S1) * 0.998, kk = travel === true ? 1 : travel || 1;
  const beta = run ? RUN_BETA : WALK_BETA - 0.12 * Math.min(1, (1 - kk) / 0.3), D = travel ? (beta * 2 * Math.PI) / ((run ? RUN_K : WALK_K) * kk) / Math.max(0.2, scale) : (run ? 0.55 : 0.5) * h;
  const TAU = 2 * Math.PI, fr = (x: number) => x - Math.floor(x), q0 = fr(cyc / TAU + 0.25), at = (q: number) => footAt(fr(q), run, beta, D, h, s);
  const reach = (f: Foot) => f.y + Math.sqrt(Math.max(0.01, Lw * Lw - f.u * f.u));
  let H: number;
  if (run) {   // se hunde al pisar y sube en el vuelo: en el contacto, lo justo para que la pierna llegue
    const A = 0.085 * h, hc = Math.min(reach(at(0)), reach(at(beta * 0.999))) - 0.012 * h, c0 = Math.cos(TAU * beta);
    H = hc + A * c0 - A * Math.cos(2 * TAU * (q0 - beta / 2));
  } else {   // la cadera pasa por encima de la pierna de apoyo
    const raw = (q: number) => Math.min(reach(at(q)), reach(at(q + 0.5))); let m = 0; for (let i = -3; i <= 3; i++) m += raw(q0 + i * 0.03) / 7;
    H = Math.min(raw(q0), m + 0.004 * h) - 0.004 * h;
  }
  ([[L, 0], [R, 0.5]] as const).forEach(([leg, off]) => {
    const f = at(q0 + off), V = H - f.y, d = Math.min(T + S1 - 1e-4, Math.max(Math.abs(T - S1) + 1e-3, Math.hypot(f.u, V)));
    const knee = Math.PI - Math.acos(Math.max(-1, Math.min(1, (T * T + S1 * S1 - d * d) / (2 * T * S1))));
    const alpha = Math.acos(Math.max(-1, Math.min(1, (T * T + d * d - S1 * S1) / (2 * T * d))));
    leg.hip.rotation.x = -(Math.atan2(f.u, V) + alpha); leg.knee.rotation.x = knee;
    flatFoot(leg.knee, f.th - (leg.hip.rotation.x + knee), S);
  });
  return H - h;
}
/** Dónde tiene cada suela en el mundo (fuego y salpicaduras de los pies pegados al zapato, no a un punto fijo del suelo). */
export function solesOf(root: THREE.Object3D): THREE.Vector3[] | undefined {
  const legs = root.userData.legs as LegG[] | undefined; if (!legs) return undefined; root.updateMatrixWorld(true);
  return legs.map(({ hip, knee }) => { const s = shoeOf(knee, hip.position.y + knee.position.y); return knee.localToWorld(new THREE.Vector3(0, s.ay - 0.6 * s.b, 0.3 * s.heel)); });
}
