/** DESDE DÓNDE SE MIRA UN SITIO PUESTO A MANO (30-12-2026). Lo rellena `KitSets.build` con la pieza `plano` antes de montar lo demás: así el gentío sabe a quién se le va a ver y el decorado de
 *  fondo (Stage.ts) dónde queda hueco. Metros del mundo; la cámara mira a (`x`, `y`, `z`) desde `d`, girada `ry` y `pitch`. */
type V = { x: number; y: number; z: number; ry: number; pitch: number; d: number };
export const VIEW = { on: false, /** cada sitio por el que pasa la cámara en este plano */ at: [] as V[], fov: 40, /** dónde están los que salen [x, z] y las piezas del sitio, para las que dependen de ellos (la almohada debajo de cada cabeza, una sola manta para dos) */ cast: [] as [number, number][], props: [] as unknown[] };
const RATIO = 1080 / 1920;

export function lookFrom(props: unknown[]) {
  VIEW.props = props; VIEW.cast = (props as [string, number, number][]).filter((w) => w[0] === "actor").map((w) => [w[1], w[2]]);
  const q = (props as [string, number, number, number?, Record<string, any>?][]).find((w) => w[0] === "plano"); VIEW.on = !!q; VIEW.at = []; if (!q) return;   // eslint-disable-line @typescript-eslint/no-explicit-any
  const o = q[4] ?? {}, a: V = { x: q[1], y: o.y ?? 1.1, z: q[2], ry: q[3] ?? 0, pitch: o.pitch ?? 0.08, d: o.d ?? 6 }; VIEW.fov = o.fov ?? 40; VIEW.at = [a]; let p = a;
  for (const c of [...(o.via ?? []).map((v: unknown[]) => v[1]), ...(o.to ? [o.to] : [])]) { p = { ...p, ...pick(c) }; VIEW.at.push(p); }
  for (const c of o.cuts ?? []) VIEW.at.push({ ...a, ...pick(c) });
}
const pick = (c: Partial<V>) => Object.fromEntries(Object.entries(c).filter(([k, v]) => k in { x: 1, y: 1, z: 1, ry: 1, pitch: 1, d: 1 } && typeof v === "number")) as Partial<V>;
/** Dónde cae un punto en la pantalla desde una de esas cámaras: u y v de −1 a 1 (dentro) y a qué distancia. */
export function seen(v: V, x: number, y: number, z: number): { u: number; v: number; far: number } {
  const cy = Math.cos(v.ry), sy = Math.sin(v.ry), cp = Math.cos(v.pitch), sp = Math.sin(v.pitch), dx = x - v.x, dy = y - v.y, dz = z - v.z, side = dx * cy - dz * sy, fw = dx * sy + dz * cy;   // `fw`: hacia la cámara
  const near = fw * cp + dy * sp, up = dy * cp - fw * sp, far = v.d - near, t = Math.tan((VIEW.fov * Math.PI) / 360); return { u: side / (Math.max(0.05, far) * t * RATIO), v: up / (Math.max(0.05, far) * t), far };
}
/** Lo que se abre y se corre el cuadro para no cortar una cara (`Framing.HAND_MOST` y `HAND_SHIFT`): (1 + 0,28) × 1,18. */
export const WIDE = 1.52;
/** ¿Cabe algo de esta bola en el plano, en algún momento del recorrido de la cámara? Con un margen ancho (los acercamientos y el temblor de la cámara). Lo que no, ni se dibuja: en las habitaciones completas y en los prados, más de
 *  la mitad de los triángulos de cada fotograma estaban detrás de la cámara o fuera del cuadro (medido el 30-12-2026). */
export function ballSeen(x: number, y: number, z: number, r: number): boolean {
  if (!VIEW.on) return true; const t = Math.tan((VIEW.fov * Math.PI) / 360), A = VIEW.at, mid = (a: V, b: V): V => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2, ry: (a.ry + b.ry) / 2, pitch: (a.pitch + b.pitch) / 2, d: (a.d + b.d) / 2 });
  return [...A, ...A.slice(1).map((b, i) => mid(A[i], b))].some((v) => { const s = seen(v, x, y, z), far = Math.max(0.05, s.far), h = far * t; if (s.far < -r - 0.3) return false; const pad = r * 1.3 + 0.35; return Math.abs(s.u) * h * RATIO < h * RATIO * WIDE + pad && Math.abs(s.v) * h < h * 1.4 + pad; });
}
/** La x del centro de la pantalla a esa profundidad (con la cámara girada no es la del protagonista). */
export function axisX(v: V, z: number): number { let x = v.x; for (let i = 0; i < 4; i++) { const a = seen(v, x, v.y, z).u, b = seen(v, x + 0.1, v.y, z).u; if (Math.abs(b - a) < 1e-6) break; x -= (a * 0.1) / (b - a); } return x; }
/** ¿Se le ve en algún momento del plano? `m` = margen (1 = justo hasta el borde). */
export const inView = (x: number, y: number, z: number, m = 1.3) => !VIEW.on || VIEW.at.some((v) => { const s = seen(v, x, y, z); return s.far > 0.4 && Math.abs(s.u) < m && Math.abs(s.v) < m + 0.25; });
