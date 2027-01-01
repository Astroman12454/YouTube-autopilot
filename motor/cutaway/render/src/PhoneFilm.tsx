/** LO QUE SALE EN SU MÓVIL, ENCIMA DE LA IMAGEN (1-1-2027, réplica del vídeo que mandó Luis: «mira lo que hiciste ayer», seis vídeos):
 *   - `film`: la escena es un vídeo grabado con el móvil: la hora con su punto rojo a la izquierda, «2/6» a la derecha y, si hace falta, rótulos cortos que saltan en su palabra.
 *   - `ping`: le llega algo: el mensaje del amigo (con «6 VIDEOS» y la miniatura que se abre hasta llenar la pantalla) o el aviso de un pago (importe y concepto, cada uno en su momento).
 *  Va por debajo de lo que tapan las aplicaciones arriba (y ≥ 215) y por encima de la cara. */
import React from "react";
import { CardInk } from "./Overlays2D";
import { EASE, clamp } from "./util";

type At = number | string | undefined;
export type Say = { t: string; at?: At; off?: At; y?: number; red?: boolean };
export type Film = { time: string; n: string; say?: Say[] };
export type Ping = { from?: string; msg?: string; more?: string; thumb?: boolean; at?: At; more_at?: At; thumb_at?: At; open_at?: At; pay?: { to: string; time?: string; amount: string; note: string; amount_at?: At; note_at?: At } };
const SW = 1080, SH = 1920, F = "Montserrat", MARK = /^m(\d)([+-][\d.]+)?$/;
/** Como `when` de Beat.ts, pero con las marcas de este beat. */
const sec = (v: At, marks: number[] | undefined, d: number): number => { if (typeof v === "number") return v; if (typeof v !== "string") return d; const m = MARK.exec(v); return m ? (marks?.[+m[1]] ?? 0.4 + 1.1 * +m[1]) + Number(m[2] ?? 0) : Number(v) || d; };
const spring = (u: number) => { const v = clamp(u); return v <= 0 ? 0 : 1 + 2.2 * Math.pow(v - 1, 3) + 1.2 * Math.pow(v - 1, 2); };
const Pill: React.FC<{ x: number; y: number; w: number; h: number; c?: string; k?: number; children: React.ReactNode }> = ({ x, y, w, h, c = "#17122a", k = 1, children }) => <g transform={`translate(${x + w / 2},${y + h / 2}) scale(${k})`}>
  <rect x={-w / 2} y={-h / 2 + 5} width={w} height={h} rx={h * 0.28} fill="#000" opacity={0.28} /><rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h * 0.28} fill={c} opacity={0.92} />{children}</g>;

export const FilmTag: React.FC<{ f: Film; bt: number; marks?: number[]; t: number }> = ({ f, bt, marks, t }) => { const W = 74 + 25.5 * f.time.length; return <svg width={SW} height={SH} style={{ position: "absolute", inset: 0 }}>
  <Pill x={56} y={226} w={W} h={74}><circle cx={-W / 2 + 36} cy={0} r={13} fill="#ff2d3f" opacity={t % 1 < 0.62 ? 1 : 0.18} /><text x={-W / 2 + 62} y={14} fontFamily={F} fontWeight={900} fontSize={39} fill="#fff">{f.time}</text></Pill>
  <Pill x={SW - 56 - 128} y={226} w={128} h={74}><text y={14} textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={39} fill="#fff">{f.n}</text></Pill>
  {(f.say ?? []).map((s, i) => { const u = bt - sec(s.at, marks, 0.3), o = s.off !== undefined ? bt - sec(s.off, marks, 99) : -1; if (u < 0 || o > 0) return null; const w = 74 + 31 * s.t.length; return <Pill key={i} x={(SW - w) / 2} y={s.y ?? 330} w={w} h={84} c={s.red ? "#e3173e" : "#17122a"} k={spring(u / 0.2)}><text y={16} textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={45} letterSpacing={1} fill={s.red ? "#fff" : "#ffd84a"}>{s.t}</text></Pill>; })}
</svg>; };

/** La miniatura del primer vídeo: él de espaldas en la barra, con su botón de reproducir. */
const Thumb: React.FC = () => <g>
  <rect x={-250} y={-190} width={500} height={380} rx={26} fill="#fff" /><clipPath id="pfThumb"><rect x={-236} y={-176} width={472} height={352} rx={16} /></clipPath>
  <g clipPath="url(#pfThumb)"><rect x={-236} y={-176} width={472} height={352} fill="#2a1850" />{[-200, -140, -80, 90, 150, 205].map((x, i) => <rect key={x} x={x} y={-176} width={9} height={170} fill={["#ff3d9a", "#35d6ff", "#9a5cff"][i % 3]} />)}
    <rect x={-58} y={-150} width={130} height={58} rx={12} fill="#150d2b" /><text x={7} y={-106} textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={42} fill="#ff6ab4">CLUB</text>
    <rect x={-236} y={20} width={472} height={156} fill="#3c2674" /><rect x={-236} y={6} width={472} height={18} fill="#e8c8a8" /><rect x={-236} y={34} width={472} height={6} fill="#ff3d9a" />
    <g transform="translate(-60,70)"><rect x={-52} y={-20} width={104} height={130} rx={34} fill="#c8282e" stroke="#1b1e28" strokeWidth={6} /><circle cx={0} cy={-62} r={50} fill="#e8a27a" stroke="#1b1e28" strokeWidth={6} /><path d="M -52 -62 A 52 52 0 0 1 52 -62 L 52 -48 L -52 -48 Z" fill="#d6262e" stroke="#1b1e28" strokeWidth={6} /><path d="M 48 8 L 96 -62" stroke="#c8282e" strokeWidth={30} strokeLinecap="round" /><rect x={84} y={-118} width={34} height={46} rx={6} fill="#cfeaf5" stroke="#1b1e28" strokeWidth={5} /></g></g>
  <circle r={64} fill="#17122a" opacity={0.86} /><path d="M -20 -32 L 36 0 L -20 32 Z" fill="#fff" />
</g>;

export const PingCard: React.FC<{ p: Ping; bt: number; marks?: number[] }> = ({ p, bt, marks }) => {
  const at = sec(p.at, marks, 0.15), u = bt - at; if (u < 0) return null; const k = spring(u / 0.24), y0 = 232, drop = -150 * (1 - EASE.out(clamp(u / 0.18))), shake = u < 0.5 ? 5 * Math.sin(u * 95) * (1 - u / 0.5) : 0;
  if (p.pay) { const q = p.pay, a = bt - sec(q.amount_at, marks, 0.6), n = bt - sec(q.note_at, marks, 1.4), H = 236 + 176 * EASE.out(clamp(n / 0.2)), X = 70, W = SW - 2 * X; return <svg width={SW} height={SH} style={{ position: "absolute", inset: 0 }}><g transform={`translate(${shake},${drop})`} opacity={clamp(u / 0.1)}>
    <rect x={X} y={y0 + 8} width={W} height={H} rx={40} fill="#000" opacity={0.26} /><CardInk x={X} y={y0} w={W} h={H} r={40} /><rect x={X} y={y0} width={W} height={H} rx={40} fill="#fff" />
    <circle cx={X + 82} cy={y0 + 82} r={46} fill="#12a594" /><text x={X + 82} y={y0 + 101} textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={56} fill="#fff">$</text><text x={X + 152} y={y0 + 74} fontFamily={F} fontWeight={900} fontSize={48} fill="#14131c">PAYMENT SENT</text><text x={X + 152} y={y0 + 118} fontFamily={F} fontWeight={700} fontSize={33} fill="#6b6a78">{[q.to, q.time].filter(Boolean).join("  ·  ")}</text>
    <rect x={X + 40} y={y0 + 148} width={W - 80} height={4} fill="#e6e6ee" /><text x={X + 44} y={y0 + 208} fontFamily={F} fontWeight={800} fontSize={35} fill="#6b6a78">AMOUNT</text>{a >= 0 ? <g transform={`translate(${X + W - 46},${y0 + 211}) scale(${0.6 + 0.4 * spring(a / 0.2)})`}><text textAnchor="end" fontFamily={F} fontWeight={900} fontSize={60} fill="#12a594">{q.amount}</text></g> : <text x={X + W - 46} y={y0 + 206} textAnchor="end" fontFamily={F} fontWeight={900} fontSize={54} fill="#b9b8c6">{".".repeat(1 + (Math.floor(bt * 5) % 3))}</text>}
    {n >= 0 ? <g opacity={clamp(n / 0.12)}><text x={X + 44} y={y0 + 278} fontFamily={F} fontWeight={800} fontSize={35} fill="#6b6a78">NOTE</text><g transform={`translate(${SW / 2},${y0 + 356}) scale(${0.55 + 0.45 * spring(n / 0.24)})`}><text textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={84} fill="#c2143f">{q.note}</text></g></g> : null}
  </g></svg>; }
  const m = bt - sec(p.more_at, marks, at + 0.5), th = bt - sec(p.thumb_at, marks, at + 1.0), op = bt - sec(p.open_at, marks, 99), big = op > 0 ? 1 + 5.4 * EASE.in(clamp(op / 0.3)) : 1, X = 70, W = SW - 2 * X, H = 168;
  return <svg width={SW} height={SH} style={{ position: "absolute", inset: 0 }}><g transform={`translate(${SW / 2 + shake},${y0 + H / 2 + drop}) scale(${0.9 + 0.1 * k}) translate(${-SW / 2},${-y0 - H / 2})`} opacity={clamp(u / 0.1)}>
    <rect x={X} y={y0 + 8} width={W} height={H} rx={40} fill="#000" opacity={0.26} /><CardInk x={X} y={y0} w={W} h={H} r={40} /><rect x={X} y={y0} width={W} height={H} rx={40} fill="#fff" /><circle cx={X + 88} cy={y0 + 84} r={54} fill="#2f6bff" /><text x={X + 88} y={y0 + 104} textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={60} fill="#fff">{(p.from ?? "BRO").slice(0, 1)}</text>
    <text x={X + 168} y={y0 + 66} fontFamily={F} fontWeight={900} fontSize={36} fill="#2f6bff">{`${p.from ?? "BRO"}  ·  NOW`}</text><text x={X + 168} y={y0 + 122} fontFamily={F} fontWeight={800} fontSize={Math.min(45, 1290 / Math.max(10, (p.msg ?? "").length))} fill="#14131c">{p.msg}</text></g>
    {p.more && m >= 0 ? <Pill x={SW - 70 - 300} y={y0 + H + 22} w={300} h={80} c="#3fe0a0" k={spring(m / 0.2)}><text y={15} textAnchor="middle" fontFamily={F} fontWeight={900} fontSize={43} fill="#0e2a20">{p.more}</text></Pill> : null}
    {p.thumb && th >= 0 ? <g transform={`translate(${SW / 2},${735 + 200 * clamp(op / 0.3)}) scale(${spring(th / 0.24) * big})`}><Thumb /></g> : null}
  </svg>;
};
