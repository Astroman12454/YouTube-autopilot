/** Mejoras del motor en prueba (taller de mejora nocturno, Luis 14-12-2026: «que el bot se vaya automejorando solo»).
 *  Cada mejora nueva se construye detrás de un nombre: solo se activa en los episodios que la piden en "upgrades" (y la pieza
 *  "upgrade" del banco de experimentos), así la audiencia decide si se queda. Uso en cualquier componente: `if (has("squash")) …`.
 *  Los nombres válidos están en spec.json → "upgrades" (un test exige que coincidan con UPGRADES). */
export const UPGRADES: string[] = [];
let ACTIVE = new Set<string>();
export const setUpgrades = (u?: string[] | null) => { ACTIVE = new Set(u ?? []); };
export const has = (name: string) => ACTIVE.has(name);
