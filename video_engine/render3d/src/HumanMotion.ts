/**
 * ORYNAX: deterministic 2D character-motion primitives, no React/Remotion.
 *
 * Renderer and QA tests share these equations. A walk cycle advances with
 * actual root displacement rather than an unrelated wall-clock oscillator.
 */
export const clampMotion01 = (v: number): number =>
  Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0;

export const motionEase = (p: number): number => {
  const u = clampMotion01(p);
  return u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
};

export const cycleFromTravel = (
  x: number, startX: number, stridePx: number,
): number => Math.abs(x - startX) / Math.max(1, Math.abs(stridePx));

/** Blend into the walking pose at departure and back into idle at arrival. */
export const gaitEnvelope = (
  t: number, start: number, end: number, enter = .18, settle = .24,
): number => {
  if (!(end > start)) return 0;
  return Math.max(0, Math.min(
    motionEase((t - start) / Math.max(.01, enter)),
    1 - motionEase((t - (end - settle)) / Math.max(.01, settle)),
  ));
};

/** Signed width crosses 0 smoothly, representing the edge-on silhouette. */
export const signedTurnWidth = (
  t: number, start: number, duration = .32,
): number => -Math.cos(Math.PI * motionEase((t - start) / Math.max(.01, duration)));

/**
 * Normalized displacement for parallax scenery in authored scroll walks.
 * Keep the sign for right-to-left movement and stop when the character stops.
 */
export const environmentTravel = (
  actorX: number, startX: number, parallaxFactor = .9,
): number => (actorX - startX) * parallaxFactor;
