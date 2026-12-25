/** RÓTULOS DE LA FRANJA, QUE SE LEEN EN EL MÓVIL (24-12-2026, repaso entero del motor: los 19 rótulos en una hoja). La franja libre entre el
 *  titular y la cabeza mide 1080 × 270 (y 622–892), pero el GPS, la reseña, la encuesta, la gráfica, el periódico y el mapa se dibujaban
 *  encogidos a la mitad con letras de 20–25 px: en un móvil no se leían. Aquí cada uno está pensado para esa franja, a lo ancho y con letras de
 *  44 px o más; el chat del directo y el «escribiendo…» dejan los lados y vienen también a la franja. */
import { CardInk } from "./Overlays2D";
import React from "react";
import { EASE, clamp } from "./util";

const SW = 1080, SH = 1920;
export const BAND_MID = 757, BAND_H = 270;   // centro y alto de la franja
/** Letra lo más grande posible sin salirse de `w` (Montserrat 900 en mayúsculas ≈ 0,71 em por letra). */
export const fitPx = (s: string, w: number, max: number, em = 0.71) => Math.min(max, Math.floor(w / (Math.max(1, s.length) * em)));
const Txt: React.FC<{ s: string; x?: number; y: number; px: number; fill?: string; a?: "start" | "middle" | "end"; mono?: boolean; stroke?: string }> = ({ s, x = 0, y, px, fill = "#1d1d22", a = "middle", mono, stroke }) =>
  <text x={x} y={y} textAnchor={a} fontFamily={mono ? "monospace" : "Montserrat"} fontWeight={900} fontSize={px} fill={fill} stroke={stroke} strokeWidth={stroke ? px * 0.16 : undefined} paintOrder="stroke">{s}</text>;
const Band: React.FC<{ k: number; tilt?: number; dx?: number; children: React.ReactNode }> = ({ k, tilt = 0, dx = 0, children }) =>
  <svg width={SW} height={SH} style={{ position: "absolute", inset: 0 }}><g transform={`translate(${SW / 2 + dx},${BAND_MID}) scale(${0.7 + 0.3 * k}) rotate(${tilt})`} opacity={k}>{children}</g></svg>;

/** GPS que se pierde (`"gps": "RECALCULATING"`): mapa con la flecha dando vueltas y el aviso bien grande. */
export const GpsCard: React.FC<{ text: string; bt: number }> = ({ text, bt }) => {
  const k = EASE.out(clamp(bt / 0.2)), turn = bt * 420 + Math.sin(bt * 7) * 40, blink = Math.floor(bt * 3) % 2 === 0, tx = text.toUpperCase().slice(0, 18), px = fitPx(tx, 510, 86), roll = (bt * 60) % 90;
  return <Band k={k}>
    <CardInk x={-450} y={-124} w={900} h={248} r={34} /><rect x={-450} y={-124} width={900} height={248} rx={34} fill="#1d1d22" stroke="#5a5a64" strokeWidth={8} />
    <clipPath id="gpsclip"><rect x={-428} y={-102} width={270} height={204} rx={20} /></clipPath>
    <g clipPath="url(#gpsclip)"><rect x={-428} y={-102} width={270} height={204} fill="#9bd4a0" />
      {[0, 1, 2, 3].map((i) => <path key={i} d={`M -440 ${-150 + i * 90 + roll} Q -300 ${-190 + i * 90 + roll} -140 ${-130 + i * 90 + roll}`} stroke="#fff" strokeWidth={20} fill="none" />)}
      <path d="M -293 -110 L -293 110" stroke="#ffd98a" strokeWidth={34} /><circle cx={-293} cy={6} r={58 + 10 * Math.sin(bt * 8)} fill="#1f6bff" opacity={0.22} />
      <polygon points="0,-52 38,42 0,20 -38,42" fill="#1f6bff" stroke="#fff" strokeWidth={8} transform={`translate(-293,6) rotate(${turn})`} /></g>
    <rect x={-136} y={-102} width={564} height={204} rx={20} fill={blink ? "#ffd21a" : "#fff"} />
    <Txt s={tx} x={146} y={px * 0.36 - 16} px={px} /><Txt s={"•".repeat(1 + (Math.floor(bt * 4) % 3))} x={146} y={82} px={52} fill="#d6262e" />
  </Band>;
};
/** Reseña de estrellas (`"rating": {"stars": 1, "text": "WORST NAP EVER"}`): entra por la derecha y las estrellas se llenan una a una. */
export const Rating: React.FC<{ stars: number; text?: string; bt: number }> = ({ stars, text, bt }) => {
  const k = EASE.out(clamp((bt - 0.05) / 0.25)) * (1 - EASE.inOut(clamp((bt - 2.6) / 0.3))), tx = text ? `“${text.toUpperCase().slice(0, 24)}”` : "", px = fitPx(tx, 780, 58), h = tx ? 246 : 160;
  const pts = [...Array(10)].map((_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 25 : 57; return `${Math.cos(a) * r},${Math.sin(a) * r}`; }).join(" ");
  return <Band k={Math.max(0.001, k)} tilt={-2.5} dx={700 * (1 - k)}>
    <rect x={-415} y={-h / 2} width={830} height={h} rx={36} fill="#fff" stroke="#1d1d22" strokeWidth={8} />
    {[0, 1, 2, 3, 4].map((j) => { const on = j < stars && bt >= 0.35 + j * 0.18, pop = on ? 1 + 0.45 * Math.exp(-Math.max(0, bt - 0.35 - j * 0.18) * 10) : 1;
      return <polygon key={j} points={pts} transform={`translate(${-272 + j * 136},${tx ? -42 : 4}) scale(${pop})`} fill={on ? "#ffc21a" : "#dcd7cb"} stroke="#1d1d22" strokeWidth={6} strokeLinejoin="round" />; })}
    {tx ? <Txt s={tx} y={92} px={px} /> : null}
  </Band>;
};
/** Encuesta (`"poll": {"q": "SHOULD EARL?", "a": ["YES", "NO"], "win": 0}`): dos barras que se llenan y gana una. */
export const Poll: React.FC<{ q: string; a: string[]; win: number; bt: number }> = ({ q, a, win, bt }) => {
  const k = EASE.out(clamp(bt / 0.22)), f = EASE.out(clamp((bt - 0.5) / 0.9)), ans = a.slice(0, 2), pct = (i: number) => Math.round((i === win ? 87 : 13) * f), Q = q.toUpperCase().slice(0, 26);
  return <Band k={k} tilt={-1.5}>
    <rect x={-430} y={-133} width={860} height={266} rx={36} fill="#fff" stroke="#1d1d22" strokeWidth={8} /><Txt s={Q} y={-74} px={fitPx(Q, 780, 54)} />
    {ans.map((t, i) => <g key={i} transform={`translate(0,${-46 + i * 84})`}>
      <rect x={-396} y={0} width={792} height={72} rx={36} fill="#e9e6ee" /><rect x={-396} y={0} width={Math.max(72, (720 * pct(i)) / 100)} height={72} rx={36} fill={i === win ? "#7b3cff" : "#c0b8d2"} />
      <Txt s={String(t).toUpperCase().slice(0, 13)} x={-366} y={52} px={46} a="start" fill={i === win && pct(i) > 25 ? "#fff" : "#1d1d22"} /><Txt s={`${pct(i)}%`} x={370} y={52} px={46} a="end" stroke="#fff" /></g>)}
  </Band>;
};
/** Gráfica de bolsa (`"chart": "up|down|crash"`): la línea avanza en zigzag con su flecha; en crash cae a pique y se pone roja. */
export const StockChart: React.FC<{ kind: string; bt: number }> = ({ kind, bt }) => {
  const up = kind === "up", n = 14, k = clamp((bt - 0.1) / 1.1), pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) { const u = i / n, base = up ? u : kind === "crash" ? (u < 0.72 ? 0.3 + u * 0.75 : 0.84 - (u - 0.72) * 3) : 1 - u; pts.push([-410 + 800 * u, 88 - 178 * base + (i % 2 ? -13 : 13) * (i < n ? 1 : 0)]); }
  const m = Math.max(1, Math.round(k * n)), vis = pts.slice(0, m + 1), last = vis[vis.length - 1], prev = vis[vis.length - 2] ?? last, col = up ? "#2bd46a" : "#ff3b3b", ang = (Math.atan2(last[1] - prev[1], last[0] - prev[0]) * 180) / Math.PI;
  const lab = up ? "▲ +4,200%" : kind === "crash" ? "▼ -99.9%" : "▼ -62%", lx = up ? -418 : 418, shake = kind === "crash" && bt > 1 ? 5 * Math.exp(-(bt - 1) * 4) * Math.sin(bt * 70) : 0;
  return <Band k={EASE.out(clamp(bt / 0.15))} dx={shake}>
    <CardInk x={-450} y={-132} w={900} h={264} r={30} /><rect x={-450} y={-132} width={900} height={264} rx={30} fill="#0d1420" stroke={col} strokeWidth={8} />
    {[0, 1, 2, 3].map((i) => <line key={i} x1={-425} x2={425} y1={-84 + i * 56} y2={-84 + i * 56} stroke="#24324a" strokeWidth={3} />)}
    <polygon points={[...vis, [last[0], 112], [vis[0][0], 112]].map((p) => p.join(",")).join(" ")} fill={col} opacity={0.18} />
    <polyline points={vis.map((p) => p.join(",")).join(" ")} fill="none" stroke={col} strokeWidth={14} strokeLinejoin="round" strokeLinecap="round" /><polygon points="-8,-30 50,0 -8,30" fill={col} transform={`translate(${last[0]},${last[1]}) rotate(${ang})`} />
    <Txt s={lab} x={lx} y={-70} px={62} fill={col} a={up ? "start" : "end"} stroke="#0d1420" />
  </Band>;
};
/** Periódico que entra girando y se para de golpe (`"news": "EARL BANNED FROM COSTCO"`): cabecera y titular a toda plana. */
export const Newspaper: React.FC<{ text: string; bt: number }> = ({ text, bt }) => {
  const k = EASE.out(clamp(bt / 0.55)), rot = (1 - k) * 720 - 2.5, sc = 0.08 + 0.92 * k, words = text.toUpperCase().slice(0, 44).split(" "), half = words.join(" ").length / 2;
  const lines: string[] = [""]; for (const w of words) { const l = lines[lines.length - 1]; if (l && lines.length < 2 && (l + " " + w).length > Math.max(13, half + 3)) lines.push(w); else lines[lines.length - 1] = (l + " " + w).trim(); }
  const px = Math.min(...lines.map((l) => fitPx(l, 800, lines.length > 1 ? 74 : 104)));
  return <svg width={SW} height={SH} style={{ position: "absolute", inset: 0 }}><g transform={`translate(${SW / 2},${BAND_MID}) rotate(${rot}) scale(${sc})`}>
    <rect x={-428} y={-122} width={870} height={262} fill="#000" opacity={0.25} /><rect x={-440} y={-133} width={880} height={266} fill="#f4efe2" stroke="#2a2a2a" strokeWidth={7} />
    <text y={-88} textAnchor="middle" fontFamily="Georgia, serif" fontWeight={900} fontSize={44} fill="#1d1d22">THE DAILY GAZETTE</text><line x1={-414} x2={414} y1={-70} y2={-70} stroke="#1d1d22" strokeWidth={5} />
    {lines.map((l, i) => <Txt key={i} s={l} y={(lines.length > 1 ? 10 : 42) + i * (px + 8) + (lines.length > 1 ? (74 - px) * 0.1 : 0)} px={px} fill="#111" />)}
    {[0, 1].map((i) => <rect key={i} x={-414} y={108 + i * 11} width={i ? 640 : 828} height={5} fill="#a8a296" />)}
  </g></svg>;
};
/** Mapa de viaje (`"travel": ["VEGAS", "OHIO"]`): pergamino a lo ancho, línea roja que avanza y el avioncito que la va dibujando. */
export const TravelMap: React.FC<{ stops: string[]; bt: number }> = ({ stops, bt }) => {
  const st = stops.slice(0, 4), n = st.length, pts = st.map((_, i): [number, number] => [n > 1 ? -330 + (i * 660) / (n - 1) : 0, i % 2 ? -8 : 46]), k = clamp((bt - 0.2) / 1.2), seg = k * (n - 1), j = Math.max(0, Math.min(n - 2, Math.floor(seg))), u = seg - j;
  const arc = (a: [number, number], b: [number, number], t: number): [number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 58 * Math.sin(Math.PI * t)];
  const pl = n > 1 ? arc(pts[j], pts[j + 1], u) : pts[0], q = n > 1 ? arc(pts[j], pts[j + 1], Math.min(1, u + 0.03)) : pts[0], ang = (Math.atan2(q[1] - pl[1], q[0] - pl[0]) * 180) / Math.PI;
  return <Band k={EASE.out(clamp(bt / 0.2))} tilt={-1.2}>
    <path d="M -450 -122 L -300 -132 L -120 -120 L 90 -132 L 290 -121 L 450 -130 L 442 0 L 450 126 L 250 118 L 60 130 L -150 119 L -330 130 L -450 120 L -442 10 Z" fill="#efdcae" stroke="#7a5a2c" strokeWidth={8} strokeLinejoin="round" />
    <path d="M -400 -40 Q -250 -110 -90 -60 T 180 -80 Q 380 -90 400 20 Q 370 100 180 92 T -180 96 Q -390 100 -400 -40 Z" fill="#c3d88f" stroke="#8a9a5a" strokeWidth={4} opacity={0.75} />
    {pts.slice(0, -1).map((p, i) => { const d = clamp(seg - i), N = 22, l = [...Array(N + 1)].map((_, h) => arc(p, pts[i + 1], (h / N) * d)); return d > 0 ? <polyline key={i} points={l.map((z) => z.join(",")).join(" ")} fill="none" stroke="#d6262e" strokeWidth={12} strokeDasharray="22 16" strokeLinecap="round" /> : null; })}
    {pts.map((p, i) => { const nm = String(st[i]).toUpperCase().slice(0, 12), px = fitPx(nm, Math.min(300, 780 / n), 52); return <g key={`p${i}`}><circle cx={p[0]} cy={p[1]} r={18} fill="#d6262e" stroke="#fff" strokeWidth={6} /><Txt s={nm} x={p[0]} y={p[1] + 30 + px * 0.72} px={px} fill="#3a2410" stroke="#efdcae" /></g>; })}
    <g transform={`translate(${pl[0]},${pl[1]}) rotate(${ang})`}><path d="M 46 0 Q 34 -11 6 -10 L -14 -42 L -28 -42 L -16 -9 L -40 -7 L -50 -22 L -60 -22 L -54 0 L -60 22 L -50 22 L -40 7 L -16 9 L -28 42 L -14 42 L 6 10 Q 34 11 46 0 Z" fill="#fff" stroke="#1d1d22" strokeWidth={6} strokeLinejoin="round" /></g>
  </Band>;
};
/** Chat de directo (`"chat": ["W EARL", "ratio", "bro is cooked"]`): los tres últimos mensajes, grandes, subiendo por la franja. */
export const LiveChat: React.FC<{ msgs: string[]; bt: number }> = ({ msgs, bt }) => {
  const NAMES = ["xXgamerXx", "taco_luvr", "mom_of_3", "chad99", "bigdawg", "kevin", "user8812", "nana_rose"], COLS = ["#ff6b6b", "#5bb9ff", "#ffc21a", "#5be07a", "#d08dff", "#ff9a4d"];
  const ms = msgs.slice(0, 6), n = Math.min(ms.length, Math.floor(Math.max(0, bt - 0.15) / 0.35) + (bt >= 0.15 ? 1 : 0)), k = EASE.out(clamp(bt / 0.2));
  return <Band k={k}>
    <CardInk x={-450} y={-134} w={900} h={268} r={28} /><rect x={-450} y={-134} width={900} height={268} rx={28} fill="#23252f" /><rect x={-430} y={-118} width={112} height={50} rx={10} fill="#e8202c" /><Txt s="LIVE" x={-374} y={-80} px={36} fill="#fff" />
    <circle cx={-288} cy={-93} r={10} fill="#e8202c" opacity={0.4 + 0.6 * Math.abs(Math.sin(bt * 5))} /><Txt s={`${(12400 + Math.floor(bt * 3100)).toLocaleString("en-US")} WATCHING`} x={-266} y={-80} px={34} fill="#cfcfd6" a="start" />
    {ms.slice(Math.max(0, n - 3), n).map((m, i, arr) => { const j = ms.indexOf(m), y = 112 - (arr.length - 1 - i) * 62, fresh = clamp((bt - 0.15 - j * 0.35) / 0.15), nm = NAMES[(j * 3 + msgs.length) % NAMES.length], t = String(m).slice(0, 24), px = Math.min(46, Math.floor(840 / ((nm.length * 0.62 + t.length * 0.66) || 1)));
      return <text key={j} x={-426} y={y + (1 - fresh) * 30} opacity={fresh} fontFamily="Montserrat" fontWeight={900} fontSize={px}><tspan fill={COLS[j % COLS.length]}>{nm} </tspan><tspan fill="#fff">{t}</tspan></text>; })}
  </Band>;
};
/** «MOM is typing…» que no acaba nunca (`"typing": "MOM"`): burbuja con los tres puntos y los minutos que lleva. */
export const Typing: React.FC<{ who: string; bt: number }> = ({ who, bt }) => {
  const k = EASE.out(clamp(bt / 0.2)), mins = Math.floor(bt * 9), nm = who.toUpperCase().slice(0, 12), tx = `${nm} IS TYPING… ${mins} MIN`, px = fitPx(tx, 820, 50, 0.66);
  return <Band k={k}>
    <circle cx={-352} cy={-44} r={62} fill="#ff7ab4" stroke="#fff" strokeWidth={8} /><Txt s={nm[0] ?? "?"} x={-352} y={-20} px={70} fill="#fff" />
    <path d="M -262 -44 L -296 -14 L -236 -4 Z" fill="#f2f2f6" /><rect x={-262} y={-124} width={380} height={150} rx={75} fill="#f2f2f6" stroke="#1d1d22" strokeWidth={6} />
    {[0, 1, 2].map((i) => <circle key={i} cx={-162 + i * 90} cy={-49 - 22 * Math.max(0, Math.sin(bt * 9 - i * 0.9))} r={25} fill="#7a7a86" />)}
    <CardInk x={-440} y={46} w={880} h={80} r={40} /><rect x={-440} y={46} width={880} height={80} rx={40} fill="#23252f" /><Txt s={tx} y={46 + 40 + px * 0.36} px={px} fill="#fff" />
  </Band>;
};
/** Logro desbloqueado (`"achievement": "ATE THE MYSTERY SAMPLE"`): aviso de consola que baja por arriba, sin pisar la cuenta atrás. */
export const Achievement: React.FC<{ text: string; bt: number }> = ({ text, bt }) => {
  const k = EASE.out(clamp((bt - 0.1) / 0.25)) * (1 - EASE.inOut(clamp((bt - 2.4) / 0.3))), tx = text.toUpperCase().slice(0, 30), sh = clamp((bt - 0.45) / 0.6);
  return <svg width={SW} height={SH} style={{ position: "absolute", inset: 0 }}><g transform={`translate(${SW / 2 - 56},${OVER_TOP_Y - 240 * (1 - k)})`} opacity={k}>
    <clipPath id="achclip"><rect x={-430} y={-70} width={860} height={140} rx={70} /></clipPath>
    <CardInk x={-430} y={-70} w={860} h={140} r={70} /><rect x={-430} y={-70} width={860} height={140} rx={70} fill="#1d1d22" stroke="#3ad06a" strokeWidth={8} /><g clipPath="url(#achclip)"><rect x={-600 + 1200 * sh} y={-90} width={60} height={190} fill="#fff" opacity={0.18} transform="skewX(-20)" /></g>
    <circle cx={-362} cy={0} r={54} fill="#3ad06a" /><path d="M -388 -30 L -336 -30 L -340 2 Q -344 18 -362 20 Q -380 18 -384 2 Z M -368 20 L -356 20 L -356 32 L -342 38 L -382 38 L -368 32 Z" fill="#ffd23a" stroke="#1d1d22" strokeWidth={4} strokeLinejoin="round" />
    <Txt s="ACHIEVEMENT UNLOCKED" x={-290} y={-14} px={34} fill="#9ae8b0" a="start" /><Txt s={tx} x={-290} y={40} px={fitPx(tx, 680, 50)} fill="#fff" a="start" />
  </g></svg>;
};
/** Un sello, el cartel VS y el logro: norma de la franja (21-12-2026): ningún rótulo sobre el personaje; el logro va arriba, como un aviso de consola. */
export const OVER_TOP_Y = 235;
/** Recibo que se imprime línea a línea (`"receipt": [["PRETZEL", "$9"], …]`), pegado al borde derecho: con el protagonista en el centro deja la cara libre. */
export const Receipt: React.FC<{ items: [string, string][]; bt: number }> = ({ items, bt }) => {
  const its = items.slice(0, 5), shown = Math.min(its.length, Math.floor(bt / 0.3) + 1), u = clamp((bt - (shown - 1) * 0.3) / 0.16), row = its.length > 3 ? 56 : 64, h = 104 + (shown - 1 + u) * row, W2 = 188;   // estrecho y pegado al borde: ni con cinco líneas pisa la gorra
  return <svg width={SW} height={SH} style={{ position: "absolute", inset: 0 }}><g transform={`translate(${SW - W2 - 26},606) rotate(2)`}>
    <path d={`M ${-W2} 0 H ${W2} V ${h} ${[...Array(10)].map((_, i) => `L ${W2 - (i + 0.5) * 37.6} ${h + 16} L ${W2 - (i + 1) * 37.6} ${h}`).join(" ")} Z`} fill="#141a33" stroke="#141a33" strokeWidth={20} strokeLinejoin="round" />
    <rect x={-W2 + 6} y={8} width={W2 * 2} height={h} fill="#000" opacity={0.22} /><rect x={-W2} y={0} width={W2 * 2} height={h} fill="#fbfbf6" stroke="#bdbdb0" strokeWidth={4} />
    <path d={`M ${-W2} ${h} ${[...Array(10)].map((_, i) => `L ${-W2 + (i + 0.5) * 37.6} ${h + 16} L ${-W2 + (i + 1) * 37.6} ${h}`).join(" ")}`} fill="#fbfbf6" stroke="#bdbdb0" strokeWidth={4} />
    <Txt s="RECEIPT" y={50} px={44} mono /><line x1={-W2 + 22} x2={W2 - 22} y1={66} y2={66} stroke="#1d1d22" strokeWidth={4} strokeDasharray="14 9" />
    {its.slice(0, shown).map(([a, b], i) => { const tot = /total/i.test(a), A = String(a).toUpperCase().slice(0, 12), B = String(b).slice(0, 9), px = Math.min(42, Math.floor(336 / ((A.length + B.length + 1) * 0.602))); return <g key={i} opacity={i === shown - 1 ? u : 1}>
      <Txt s={A} x={-W2 + 18} y={112 + i * row} px={px} a="start" mono fill={tot ? "#d6262e" : "#1d1d22"} /><Txt s={B} x={W2 - 18} y={112 + i * row} px={px} a="end" mono fill={tot ? "#d6262e" : "#1d1d22"} /></g>; })}
  </g></svg>;
};
