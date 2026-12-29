/** OBJETOS DE MANO de las réplicas del 29-12-2026: el palo con la nube de azúcar y el vaso de agua con hielo. Se dibujan alrededor del puño (origen), en metros. */
import { cut, rod, turn } from "./Pieces7";
import { paint } from "./Pieces18";
void cut;
/* eslint-disable @typescript-eslint/no-explicit-any */
type O = Record<string, any>;
export function marshStick(k: O, g0: O) { const g = k.group(0, 0, 0, g0); rod(k, g, [0, -0.12, -0.04], [0, 0.42, 0.3], 0.011, 0x8a5a34, 0.004); const m = k.cyl(0.055, 0.055, 0.1, 0xfff8ec, 0, 0.44, 0.32, g, 22); m.rotation.x = 0.66; const b = paint(k.cyl(0.05, 0.05, 0.01, 0xd89a52, 0, 0.485, 0.35, g, 22)); b.rotation.x = 0.66; }
export function iceWater(k: O, g0: O) { const g = k.group(0, 0.02, 0, g0); turn(k, g, [[0, -0.09], [0.052, -0.09], [0.066, 0.1], [0.06, 0.1], [0, 0.07]], 0xbfe8fa, 0, 0, 0, 28); [[-0.02, 0.1, 0.02], [0.025, 0.105, -0.01], [0, 0.1, -0.03]].forEach(([x, y, z], i) => { const c = k.box(0.036, 0.036, 0.036, 0xffffff, x, y, z, 0.007, g); c.rotation.set(i, i, 0.4); }); }
