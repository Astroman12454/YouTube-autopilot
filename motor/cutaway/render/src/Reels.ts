/** LOS BAILES Y LAS RISAS GRABADOS (29-12-2026). Se probaron veintisiete grabaciones contra lo hecho a mano, plano a plano: aquí están las que ganaron. Bostezar, sobresaltarse, ir de puntillas y saludar
 *  se quedaron con el gesto dibujado: con cabeza grande y piernas cortas, el de una persona no se lee. Añadir otra: `python tools/mocap.py`. */
import type { H } from "./Gestures";
import { clipLen, play, rowAt, type Clip, type RealOpt } from "./Real";
import rusa from "./real/rusa.json"; import repollo from "./real/repollo.json"; import pollo from "./real/pollo.json"; import charleston from "./real/charleston.json"; import risa from "./real/risa.json";
const CLIPS = { rusa, repollo, pollo, charleston, risa } as unknown as Record<string, Clip>;
/** Cómo se pide cada baile en el guion (`"dance"`) y qué número de versión de `dance` es (Attitudes.VARIANTS). = engine/dances.NAMES */
export const DANCES: Record<string, number> = { freestyle: 0, disco: 1, roof: 2, twist: 3, russian: 4, cabbage: 5, chicken: 6, charleston: 7 };
const LOOP = 0.45;
export const reelLen = (n: string) => clipLen(CLIPS[n], LOOP);
/** Toca la grabación `n` desde que empieza el gesto; al acabar vuelve a empezar, sin salto. */
export function reel(n: string, h: H, o: RealOpt = {}) { play(h.q, rowAt(CLIPS[n], h.bt, LOOP), { stay: 1, yaw: h.p.turn ?? 0, mirror: (h.p.fx ?? 0.5) > 0.6, more: 1.15, ...o }); }
