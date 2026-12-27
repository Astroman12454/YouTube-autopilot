/** LETRAS Y DIBUJOS NÍTIDOS (26-12-2026, Luis: «que se vean tan limpias… que parezca que está hecho por un estudio»). Los carteles, las pantallas, las letras de las camisetas y los papeles se pintaban
 *  en lienzos de 256 o 512 puntos y en pantalla ocupan el doble: al lado de la línea, que sí es nítida, las letras salían borrosas y a escalones («GAME DAY» en la pantalla del estadio). Con la pantalla
 *  limpia, cada lienzo tiene `HD` veces más puntos por lado y se sigue dibujando con las mismas cuentas de siempre. */
import * as THREE from "three";
import { ENSAYO } from "./EnsayoOn";
import { has } from "./upgrades";

export const HD = 2;
type Fine = HTMLCanvasElement & { hd?: number };
/** Justo después de darle sus medidas de siempre y antes de pedirle el pincel. */
export function fine<T extends HTMLCanvasElement>(cv: T, k = HD): T {
  if (!has("clean_frame") || !(cv.width > 0) || !(cv.height > 0)) return cv;
  cv.width = Math.round(cv.width * k); cv.height = Math.round(cv.height * k); (cv as Fine).hd = k; cv.getContext("2d")?.scale?.(k, k); return cv;
}
/** LETRAS SIN APLASTAR (27-12-2026, el rótulo de las noticias: «DOCTOR OF THE YEAR» metido en la mitad de su ancho). Cuando un texto no cabía, el pincel lo estrechaba hasta que cabía, y al lado de los
 *  demás letreros se notaba chupado. Ahora lo que falta se reparte: la mitad estrechando la letra (nunca más de una cuarta parte) y lo demás haciéndola más pequeña, como quien pinta un cartel. */
export const SQUASHED = new Map<string, number>(), leanOf = (r: number) => Math.max(0.74, Math.sqrt(r));
if (typeof CanvasRenderingContext2D !== "undefined" && !(CanvasRenderingContext2D.prototype as { sinAplastar?: boolean }).sinAplastar) {
  const P = CanvasRenderingContext2D.prototype as CanvasRenderingContext2D & { sinAplastar?: boolean }; P.sinAplastar = true;
  for (const name of ["fillText", "strokeText"] as const) { const was = P[name];
    P[name] = function (this: CanvasRenderingContext2D, t: string, x: number, y: number, max?: number) {
      if (max === undefined) return was.call(this, t, x, y); const r = has("clean_frame") && max > 0 ? max / Math.max(1e-6, this.measureText(t).width) : 1, f = this.font, size = Number(/([\d.]+)px/.exec(f)?.[1] ?? 0); if (r > 0.93 || !size) return was.call(this, t, x, y, max);
      if (ENSAYO) SQUASHED.set(t, Math.round(r * 100) / 100); const k = r / leanOf(r), l = this.lineWidth;
      this.font = f.replace(/([\d.]+)px/, `${size * k}px`); this.lineWidth = l * k; was.call(this, t, x, this.textBaseline === "alphabetic" ? y - 0.36 * size * (1 - k) : y, max); this.font = f; this.lineWidth = l; }; }
}
/** Alto del lienzo en las cuentas de siempre (sin contar los puntos de más). */
export const tall = (c: CanvasRenderingContext2D) => c.canvas.height / ((c.canvas as Fine).hd ?? 1);
/** Ancho en puntos de un cartel de `w` metros: los que ocupan media pantalla o más, más finos todavía. */
export const signPx = (w: number) => (!has("clean_frame") ? 512 : w > 3.2 ? 2048 : 1024);

/** CARAS NÍTIDAS (26-12-2026, noche). Ojos, cejas, gafas y boca se pintan en un lienzo de 256 puntos y en pantalla la cara mide de 300 a 600: iban blandos al lado de la línea, que sí es nítida. Los dos
 *  protagonistas, al triple; los demás, al doble. */
export const FACE_HD = { hero: 3, rest: 2 };
/** Lo dibujado se lee un escalón más fino de lo que pide la tarjeta gráfica (al encogerlo mezclaba dos tamaños y volvía a ablandarlo). La misma función para todos: comparten programa. */
const CRISP = (sh: { fragmentShader: string }) => { sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", THREE.ShaderChunk.map_fragment.replace("texture2D( map, vMapUv )", "texture2D( map, vMapUv, -0.8 )")); };
export function crisp<M extends THREE.Material>(m: M): M { if (has("clean_frame") && m.onBeforeCompile === THREE.Material.prototype.onBeforeCompile) m.onBeforeCompile = CRISP as THREE.Material["onBeforeCompile"]; return m; }
