import type * as THREE from "three";
import { delayRender } from "remotion";

/** Guardián del 3D (24-12-2026, Santa en el sofá visto en movimiento). A mitad de un trozo la máquina se quedó sin memoria y el sistema cerró el proceso
 *  gráfico de Chrome. El navegador lo abre otra vez él solo y sigue como si nada: salieron dos fotogramas en blanco, dos con solo el cielo y EL RESTO DEL
 *  TROZO SIN SUELO, y ningún control lo veía. Ahora se nota en el mismo fotograma y Remotion lo repite en una pestaña nueva, con todo recién hecho
 *  (hasta 4 veces; si sigue, el montaje falla y se repite entero, pero nunca sale un vídeo roto). */
const DEAD = new WeakSet<THREE.WebGLRenderer>(), RETRIES = 4;
export function guardGl(r: THREE.WebGLRenderer): THREE.WebGLRenderer { r.domElement.addEventListener("webglcontextlost", () => { DEAD.add(r); }); return r; }
/** Al acabar de pintar: leer un punto espera a que la tarjeta termine, así una caída de este fotograma se ve en este fotograma. */
export function checkGl(r: THREE.WebGLRenderer): boolean {
  const gl = r.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  if (!DEAD.has(r) && !gl.isContextLost()) return true;
  delayRender("Se perdió el 3D (proceso gráfico caído): se repite el fotograma en una pestaña nueva", { retries: RETRIES, timeoutInMilliseconds: 1 }); return false;
}
/** Al quitar un escenario se suelta su memoria gráfica en el acto: `dispose` no cierra el contexto y se quedaba ocupada hasta que el navegador pasara la escoba. */
export function dropGl(r: THREE.WebGLRenderer | null) { if (!r) return; r.dispose(); r.forceContextLoss(); }
