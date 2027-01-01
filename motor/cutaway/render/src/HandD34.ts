/** Objetos de mano de los vídeos de ex, borracho y fumado (30-12-2026). */
import { rnd } from "./Pieces4";
/* eslint-disable @typescript-eslint/no-explicit-any */
type O = Record<string, any>;
/** FREGONA: palo azul y flecos grises mojados. */
export function mop(k: O, g0: O) { const g = k.group(0, 0.02, 0.014, g0); k.cyl(0.0115, 0.0115, 0.72, 0x2f86d8, 0, 0.12, 0, g, 12); k.ball(0.014, 0xffd23a, 0, 0.485, 0, g).scale.y = 1.4; k.box(0.1, 0.035, 0.05, 0xe0344a, 0, -0.245, 0, 0.012, g); for (let i = 0; i < 13; i++) { const b = k.cyl(0.0095, 0.012, 0.13 + 0.03 * rnd(i), i % 2 ? 0xe8ecf2 : 0xcfd6e0, -0.054 + i * 0.009, -0.32, i % 3 ? 0.012 : -0.012, g, 8); b.rotation.z = (i - 6) * 0.05; } }
/** ZAPATILLA rosa de andar por casa, agarrada por el talón, con su pompón (1-1-2027). */
export function slipper(k: O, g0: O) { const g = k.group(0, 0.085, 0.02, g0); g.rotation.set(0.12, 0.5, 0); const s = k.cyl(0.046, 0.046, 0.022, 0xd63f7c, 0, 0.055, 0, g, 24); s.rotation.x = Math.PI / 2; k.box(0.082, 0.19, 0.022, 0xd63f7c, 0, -0.035, 0, 0.02, g); k.box(0.07, 0.17, 0.012, 0xffd0e0, 0, -0.03, 0.014, 0.018, g); const t = k.cyl(0.05, 0.05, 0.05, 0xff5a9a, 0, 0.045, 0.03, g, 22); t.rotation.x = Math.PI / 2; t.scale.set(1, 1, 0.95); k.ball(0.026, 0xffffff, 0, 0.062, 0.062, g); }
