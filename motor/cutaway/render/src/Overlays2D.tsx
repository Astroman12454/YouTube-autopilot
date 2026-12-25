/** RÓTULOS Y EFECTOS EN 2D CON LA LÍNEA DE LA SERIE (25-12-2026, hoja de los 24 rótulos con el acabado de dibujos). La pantalla rota eran pelos blancos de 3 px, las rayas de
 *  velocidad unas barritas y las tarjetas no llevaban la línea gorda de los titulares: al lado de los personajes parecían de otro programa. */
import React from "react";

const SW = 1080, SH = 1920, INK = "#141a33";
const rnd = (i: number, j: number) => { const v = Math.sin(i * 91.7 + j * 47.3 + 1.7) * 43758.5453; return v - Math.floor(v); };
const out = (u: number) => 1 - (1 - Math.min(1, Math.max(0, u))) ** 3;
type P2 = [number, number];
const poly = (p: P2[]) => p.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** Borde de tinta y sombra dura de una tarjeta (como los titulares). Va justo ANTES de su rectángulo. */
export const CardInk: React.FC<{ x: number; y: number; w: number; h: number; r: number }> = ({ x, y, w, h, r }) => <>
  <rect x={x - 9} y={y + 3} width={w + 18} height={h + 18} rx={r + 9} fill={INK} opacity={0.9} /><rect x={x - 9} y={y - 9} width={w + 18} height={h + 18} rx={r + 9} fill={INK} />
</>;

const CX = 680, CY = 760, N = 11, R = [0, 96, 235, 430, 720, 1180], WD = [17, 14, 10, 7, 4, 0];
/** Cristal roto (`"crack_screen": true`): agujero con picos, grietas gordas que se afinan, telaraña entre ellas, facetas más claras y esquirlas que saltan. */
export const ScreenCrack: React.FC<{ bt: number }> = ({ bt }) => {
  const k = out(bt / 0.12), node = (i: number, j: number): P2 => { const q = ((i % N) + N) % N, a = (q / N) * Math.PI * 2 + (rnd(q, 0) - 0.5) * 0.36 + (rnd(q, j + 3) - 0.5) * 0.2 * Math.min(1, j / 2), r = R[j] * (0.82 + 0.36 * rnd(q, j + 11)) * k; return [CX + r * Math.cos(a), CY + r * Math.sin(a) * 1.08]; };
  const spokes = [...Array(N)].map((_, i) => { const L: P2[] = [], Q: P2[] = []; for (let j = 0; j < R.length; j++) { const [x, y] = node(i, j), [x2, y2] = node(i, Math.min(R.length - 1, j + 1)), [x0, y0] = node(i, Math.max(0, j - 1)), d = Math.hypot(x2 - x0, y2 - y0) || 1, nx = -(y2 - y0) / d, ny = (x2 - x0) / d, w = (WD[j] * (0.75 + 0.5 * rnd(i, 31))) / 2; L.push([x + nx * w, y + ny * w]); Q.unshift([x - nx * w, y - ny * w]); } return poly([...L, ...Q]); });
  const webs: string[] = [], cells: string[] = []; for (let j = 1; j <= 3; j++) for (let i = 0; i < N; i++) { const a = node(i, j), b = node(i + 1, j), m: P2 = [(a[0] + b[0]) / 2 + (CX - (a[0] + b[0]) / 2) * 0.07, (a[1] + b[1]) / 2 + (CY - (a[1] + b[1]) / 2) * 0.07]; if (rnd(i, j + 20) < [1, 0.8, 0.55][j - 1]) webs.push(`M ${a.join(" ")} L ${m.join(" ")} L ${b.join(" ")}`); if (rnd(i, j + 50) < 0.42) cells.push(poly([node(i, j - 1), a, m, b, node(i + 1, j - 1)])); }
  const hole = poly([...Array(N * 2)].map((_, i) => { const a = (i / (N * 2)) * Math.PI * 2 + 0.2, r = (i % 2 ? 26 : 58) * (0.8 + 0.5 * rnd(i, 71)) * k; return [CX + r * Math.cos(a), CY + r * Math.sin(a)] as P2; }));
  return <svg width={SW} height={SH} style={{ position: "absolute", inset: 0 }}>
    {cells.map((c, i) => <polygon key={`c${i}`} points={c} fill="#eaf8ff" opacity={0.2 + 0.12 * rnd(i, 5)} />)}
    <g fill="none" strokeLinejoin="round" strokeLinecap="round">{webs.map((d, i) => <path key={`k${i}`} d={d} stroke={INK} strokeWidth={15} />)}{spokes.map((p, i) => <polygon key={`s${i}`} points={p} stroke={INK} strokeWidth={11} fill={INK} />)}</g>
    <g fill="none" strokeLinejoin="round" strokeLinecap="round">{webs.map((d, i) => <path key={`w${i}`} d={d} stroke="#fff" strokeWidth={6} />)}{spokes.map((p, i) => <polygon key={`t${i}`} points={p} fill="#fff" />)}</g>
    <polygon points={hole} fill={INK} stroke="#fff" strokeWidth={9} strokeLinejoin="round" paintOrder="stroke" />
    {[...Array(9)].map((_, i) => { const u = bt - 0.03, a = (i / 9) * Math.PI * 2 + rnd(i, 91), v = 520 + 620 * rnd(i, 92), x = CX + Math.cos(a) * v * u, y = CY + Math.sin(a) * v * u * 0.8 - 260 * u + 1500 * u * u, s = 30 + 44 * rnd(i, 93); if (u <= 0 || y > SH + 80) return null;
      return <g key={`e${i}`} transform={`translate(${x},${y}) rotate(${(rnd(i, 94) - 0.5) * 900 * u + 360 * rnd(i, 95)})`}><polygon points={poly([[-s * 0.6, s * 0.5], [s * 0.15, -s * 0.8], [s * 0.62, s * 0.3]])} fill="#d9f3ff" stroke={INK} strokeWidth={8} strokeLinejoin="round" /><path d={`M ${-s * 0.22} ${s * 0.25} L ${s * 0.12} ${-s * 0.35}`} stroke="#fff" strokeWidth={7} strokeLinecap="round" /></g>; })}
  </svg>;
};

/** Rayas de velocidad (`"lines": "speed"`): cuñas gordas que nacen en el borde y acaban en punta, doce veces por segundo. */
export const SpeedLines: React.FC<{ t: number }> = ({ t }) => { const f = Math.floor(t * 12), r = (i: number, j: number) => rnd(i + f * 7.3, j + f * 1.9);
  return <svg width={SW} height={SH} style={{ position: "absolute", inset: 0 }}>{[...Array(26)].map((_, i) => { const y = 90 + r(i, 1) * (SH - 180), left = i % 2 === 0; if (y > 600 && y < 1500 && r(i, 4) < 0.62) return null; const len = (y > 600 && y < 1500 ? 130 : 260) + r(i, 2) * 330, w = 9 + r(i, 3) * 19, x0 = left ? -20 : SW + 20, x1 = left ? len : SW - len;
    return <polygon key={i} points={poly([[x0, y - w / 2], [x1, y + (r(i, 6) - 0.5) * 6], [x0, y + w / 2]])} fill="#ffffff" opacity={0.92} stroke={INK} strokeOpacity={0.35} strokeWidth={4} strokeLinejoin="round" paintOrder="stroke" />; })}</svg>; };
