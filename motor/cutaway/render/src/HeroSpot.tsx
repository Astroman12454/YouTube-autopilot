/* ============================================================================================
 * DÓNDE ESTÁ LA CARA EN PANTALLA (25-12-2026). El círculo que se cierra sobre el protagonista, la estrella que se abre con él o el golpe de zoom
 * iban siempre al mismo punto (centro, 58 % del alto): si estaba a un lado, el círculo se cerraba sobre una nube. Toon3D apunta aquí dónde queda la
 * cabeza al dibujar cada plano, y las transiciones (Transitions.tsx) lo leen en ese mismo fotograma, ya con los movimientos de la imagen puestos.
 * ========================================================================================== */
import React, { useLayoutEffect, useState } from "react";
import { clamp } from "./util";

export type Spot = { x: number; y: number; r: number };
/** Sin protagonista (tarjeta, plano de detalle): el centro de la escena, entre el titular y los subtítulos. */
export const SPOT0: Spot = { x: 540, y: 900, r: 190 };
/** Escena a la que pertenece lo que se está dibujando («s3»; «s3~» mientras espera, quieta, a que la descubran). */
export const SceneIdCtx = React.createContext("");
type Raw = { cv: HTMLElement; u: number; v: number; r: number };   // centro de la cabeza (−1…1) y media anchura en la misma unidad
const HEADS = new Map<string, Raw>(), WATCH = new Set<() => void>();
/** Al dibujar un plano. Avisa a quien esté mirando: el 3D puede montarse un momento después que la transición (espera a que cargue la física). */
export const setHead = (id: string, raw: Raw | null) => { if (!id) return; if (raw) HEADS.set(id, raw); else if (!HEADS.delete(id)) return; WATCH.forEach((w) => w()); };

/** Centro y radio de la cabeza en píxeles del elemento `el` (1080 de ancho), aunque la escena esté ampliada o corrida. */
export function spotOf(ids: string[], el: Element | null): Spot {
  if (el) for (const id of ids) {
    const h = HEADS.get(id); if (!h || !h.cv.isConnected) continue;
    const c = h.cv.getBoundingClientRect(), b = el.getBoundingClientRect(); if (!c.width || !b.width) continue; const k = 1080 / b.width;
    const x = (c.left - b.left + ((h.u + 1) / 2) * c.width) * k, y = (c.top - b.top + ((1 - h.v) / 2) * c.height) * k;
    if (x < -80 || x > 1160 || y < 200 || y > 1800) continue;   // fuera de cuadro: no vale como centro
    return { x: clamp(x, 170, 910), y: clamp(y, 560, 1330), r: clamp((h.r * c.width / 2) * k, 90, 430) };
  }
  return SPOT0;
}
/** La cabeza de la primera escena de `ids` que la tenga. Se mide después de dibujar (los efectos de los hijos y de lo anterior ya han pasado) y, si ha cambiado,
 *  React repinta antes de la foto del fotograma: no depende de los fotogramas de antes. */
export function useSpot(ids: string[], ref: React.RefObject<Element | null>): Spot {
  const [c, set] = useState<Spot>(SPOT0);
  useLayoutEffect(() => {
    const look = () => { const n = spotOf(ids, ref.current); set((q) => (Math.abs(n.x - q.x) + Math.abs(n.y - q.y) + Math.abs(n.r - q.r) > 0.5 ? n : q)); };
    look(); WATCH.add(look); return () => { WATCH.delete(look); };
  });
  return c;
}
