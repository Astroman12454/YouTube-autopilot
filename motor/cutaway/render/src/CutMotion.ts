/** El mundo entra entero al primer fotograma de un corte. Los fundidos
 * de los otros formatos conservan sus 400 ms. */
export function worldMix(bg: string, transition: string | undefined, studio: boolean, t: number) {
  return bg.startsWith("toon_") && (studio || transition === "cut") ? 1 : Math.max(0, Math.min(1, t / .4));
}

// Mismo reloj de fotogramas para el mundo, el titular y las palabras.
// El plan puede contener 1.266667 en un corte que cae en el fotograma 38.
export const onFrame = (at: number, fps: number) => Math.round(at * fps) / fps;

export const SWEEP = .24;
export function sweep(t: number) {
  const x = Math.max(0, Math.min(1, t / SWEEP));
  // Frenada cúbica alrededor del sujeto. Primer y último fotograma nítidos.
  return { angle: .19 * (1 - x) ** 3, blur: 1.6 * 4 * x * (1 - x) };
}
