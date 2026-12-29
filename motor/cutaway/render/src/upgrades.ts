/** Mejoras del motor en prueba (taller de mejora nocturno, Luis 14-12-2026: «que el bot se vaya automejorando solo»).
 *  Cada mejora nueva se construye detrás de un nombre: solo se activa en los episodios que la piden en "upgrades" (y la pieza
 *  "upgrade" del banco de experimentos), así la audiencia decide si se queda. Uso en cualquier componente: `if (has("squash")) …`.
 *  Los nombres válidos están en spec.json → "upgrades" (un test exige que coincidan con UPGRADES). */
export const UPGRADES: string[] = ["cine_look", "grip_fit", "cam_sfx", "hook_freeze", "impact_frame", "squash_stretch", "cartoon_face", "hook_30", "smooth_30", "clay_depth", "rim_light", "pop_words", "impact_particles", "punch_sfx", "cartoon_ink", "tight_frame", "cast_v2", "body_v2", "hero_body", "hd_3d", "cel_look", "clean_frame"];
let ACTIVE = new Set<string>();
// Usar el reloj absoluto del episodio, para no volver a acelerar en cada escena.
export const setUpgrades = (u: string[] | null | undefined, frame = 0, fps = 30) => {
  ACTIVE = new Set(u ?? []);
  if (ACTIVE.has("hook_30") && frame >= 0 && frame < fps) ACTIVE.add("smooth_30");
};
export const has = (name: string) => ACTIVE.has(name);
/** Arreglos de montaje que Codex dejó dentro de clay_depth y que no cambian el aspecto aprobado (Luis, 18-12-2026: «sigue
 *  mejorando el motor a partir de lo de Codex, que GitHub lo pueda usar»): corte en el fotograma exacto de la voz, corte seco
 *  al cambiar de escenario 3D, barrido que mantiene al reparto en plano y titular protegido de los letreros. Siempre activos;
 *  el resto del acabado (clay_depth) es norma del humor desde el 18-12-2026: lo activa el motor en las props (validate.clay_on). */
export const cutFix = () => true;
