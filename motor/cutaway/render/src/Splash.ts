/** SALPICADURA DE DIBUJO para lo que cae al agua (26-12-2026, vídeo del algodón de azúcar). Eran siete bolitas iguales que subían en fila: parecían un collar de perlas. Ahora es agua: una corona que
 *  se levanta, se abre y cae, y gotas de distinto tamaño que salen cada una por su lado, en arco y con la punta hacia atrás. */
import * as THREE from "three";
import { crownGeo } from "./CelFx";
import { dropGeo } from "./FxShapes";

/* eslint-disable @typescript-eslint/no-explicit-any */
type O = Record<string, any>;
const rnd = (n: number) => { const x = Math.sin(n * 91.3458 + 47.17) * 47453.5453; return x - Math.floor(x); };
/** Metros por segundo al cuadrado: algo menos que de verdad, para que se vea el arco. */
const FALL = 6.2;
/** `x`, `y`, `z`: dónde se rompe la superficie; `w`: hasta dónde llega a cada lado (m); `h`: cuánto suben las gotas más altas (m). Devuelve lo que la mueve: `u` = segundos desde que toca el agua. */
export function splashUp(k: O, g: O, { x = 0, y = 0, z = 0.3, w = 0.95, h = 0.7, n = 15, c = 0xbfe9ff, c2 = 0xe9f8ff, seed = 1 }: { x?: number; y?: number; z?: number; w?: number; h?: number; n?: number; c?: number; c2?: number; seed?: number } = {}): (u: number) => void {
  const D = [...Array(n)].map((_, i) => { const a = rnd(i * 3 + seed), s = ((i + 0.5) / n) * 2 - 1 + 0.5 * (rnd(i * 7 + seed) - 0.5) / n, m = k.mesh(dropGeo(), i % 3 ? c : c2, 0, 0, 0, 0.012, g) as THREE.Mesh; m.castShadow = false; m.visible = false;
    return { m, r: 0.07 + 0.1 * a * a, vy: Math.sqrt(2 * FALL * h * (0.4 + 0.6 * rnd(i * 11 + seed)) * (1 - 0.45 * Math.abs(s))), vx: s * w * 1.35, t0: 0.05 * rnd(i * 5 + seed), z: z + 0.05 * rnd(i + seed) }; });
  const R = [0, 1].map((j) => { const m = k.mesh(crownGeo(9 - 2 * j, seed + 3 * j), j ? c2 : c, 0, 0, 0, 0.012, g) as THREE.Mesh; m.castShadow = false; m.visible = false; return m; });
  return (u: number) => {
    for (const d of D) { const v = u - d.t0, yy = d.vy * v - 0.5 * FALL * v * v; d.m.visible = v > 0 && yy > -0.03; if (!d.m.visible) continue;
      const up = d.vy - FALL * v; d.m.position.set(x + d.vx * (0.12 + v), y + yy, d.z); d.m.scale.setScalar(d.r); d.m.rotation.z = Math.atan2(d.vx, -up); }   // la punta, hacia de donde viene
    R.forEach((m, j) => { const v = (u - 0.05 * j) / (0.42 - 0.08 * j), up = v > 0 && v < 1 ? Math.sin(Math.PI * Math.min(1, 0.1 + 0.92 * v)) : 0, r = w * (0.36 - 0.1 * j) * (0.7 + 0.6 * Math.min(1, Math.max(0, v))); m.visible = up > 0.04; m.position.set(x, y - 0.02, z - 0.12); m.scale.set(r, h * (0.62 + 0.2 * j) * up, 0.12); });
  };
}
