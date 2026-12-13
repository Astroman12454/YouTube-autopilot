import { Pt } from "./types";

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const EASE = {
  linear: (t: number) => t,
  in: (t: number) => t * t * t,
  out: (t: number) => 1 - Math.pow(1 - t, 3),
  inOut: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
};
export type EaseName = keyof typeof EASE;

/** Valor fijo o par [desde, hasta] interpolado con t∈[0,1]. */
export const anim = (v: number | [number, number] | undefined, t: number, dflt = 0, ease: EaseName = "inOut") =>
  v === undefined ? dflt : Array.isArray(v) ? lerp(v[0], v[1], EASE[ease](clamp(t))) : v;

/** Pseudoaleatorio determinista. */
export const rand = (seed: number) => {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/** Puntos normalizados → píxeles del mundo. */
export const px = (p: Pt, W: number, H: number): Pt => [p[0] * W, p[1] * H];

/** Polilínea suavizada (Catmull-Rom → Bézier) como path SVG. */
export function smoothPath(pts: Pt[], closed = false): string {
  if (pts.length < 2) return "";
  if (pts.length === 2) return `M ${pts[0][0]} ${pts[0][1]} L ${pts[1][0]} ${pts[1][1]}`;
  const P = closed ? [pts[pts.length - 1], ...pts, pts[0], pts[1]] : [pts[0], ...pts, pts[pts.length - 1]];
  let d = `M ${P[1][0]} ${P[1][1]}`;
  for (let i = 1; i < P.length - 2; i++) {
    const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C ${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return closed ? d + " Z" : d;
}

export const polyPath = (pts: Pt[], closed = true) =>
  pts.map((p, i) => `${i ? "L" : "M"} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ") + (closed ? " Z" : "");

/** Punto y tangente a una fracción de la longitud de una polilínea (en píxeles). */
export function along(pts: Pt[], f: number): { p: Pt; angle: number } {
  if (pts.length === 1) return { p: pts[0], angle: 0 };
  const seg: number[] = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    seg.push(l); total += l;
  }
  let d = clamp(f) * total;
  for (let i = 0; i < seg.length; i++) {
    if (d <= seg[i] || i === seg.length - 1) {
      const t = seg[i] ? clamp(d / seg[i]) : 0;
      const a = pts[i], b = pts[i + 1];
      return { p: [lerp(a[0], b[0], t), lerp(a[1], b[1], t)], angle: Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI };
    }
    d -= seg[i];
  }
  return { p: pts[pts.length - 1], angle: 0 };
}

export const SKY: Record<string, [string, string]> = {
  day: ["#5aa8e6", "#c6e6f6"], dusk: ["#2b3560", "#e89a6a"], night: ["#05080f", "#18243c"],
  storm: ["#1d2329", "#4a545c"], overcast: ["#7d8a94", "#c3ccd2"], none: ["#0b0d10", "#0b0d10"],
  space: ["#000003", "#070a16"], dawn: ["#3a4a7a", "#f2b27a"], inferno: ["#2a0e06", "#c8501a"],
};

export const MAT_COLOR: Record<string, string> = {
  rock: "#4a4c50", rock_tan: "#8c7a62", earth: "#5e4430", sand: "#c9a872", snow: "#e8eef6", ice: "#a6d2e6",
  concrete: "#8e8c86", metal: "#5a646e", wood: "#7a5232", grass: "#4a6a32", seabed: "#4a5650",
  mud: "#4a3a28", coal: "#1e1e22", asphalt: "#36383c", brick: "#8a4030", gravel: "#7a766e", ash: "#6e6c68", jungle: "#24502a", clay: "#a8643a",
};
