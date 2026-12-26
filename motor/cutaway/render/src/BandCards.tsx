/** RÓTULOS DE LA FRANJA, QUE SE LEEN EN EL MÓVIL (24-12-2026, repaso entero del motor: los 19 rótulos en una hoja). La franja libre entre el
 *  titular y la cabeza mide 1080 × 270 (y 622–892), pero el GPS, la reseña, la encuesta, la gráfica, el periódico y el mapa se dibujaban
 *  encogidos a la mitad con letras de 20–25 px: en un móvil no se leían. Aquí cada uno está pensado para esa franja, a lo ancho y con letras de
 *  44 px o más; el chat del directo y el «escribiendo…» dejan los lados y vienen también a la franja. */
import { CardInk } from "./Overlays2D";
import { Portrait } from "./Portrait";
import React from "react";
import { has } from "./upgrades";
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
/** ELIGE (`"choice": ["CALL MOM", "RUN"]`, 26-12-2026): dos botones, A y B, que entran por los lados, y en medio un reloj que se vacía: 3, 2, 1. Para el final que se contesta en los comentarios. */
export const CHOICE_T0 = 0.35, CHOICE_STEP = 0.8;
export const Choice: React.FC<{ a: string[]; bt: number }> = ({ a, bt }) => {
  const k = EASE.out(clamp(bt / 0.24)), u = clamp((bt - CHOICE_T0) / (3 * CHOICE_STEP)), n = Math.max(1, 3 - Math.floor(u * 3)), tick = Math.max(0, bt - CHOICE_T0) % CHOICE_STEP, pop = u < 1 ? 1 + 0.22 * Math.exp(-tick * 9) : 1, R = 76, ang = Math.PI * 2 * (1 - u), big = ang > Math.PI ? 1 : 0;
  const half = (s: string) => { const w = s.toUpperCase().slice(0, 16).trim().split(/\s+/); if (w.length < 2) return w; let b = 1, d = 99; for (let i = 1; i < w.length; i++) { const q = Math.abs(w.slice(0, i).join(" ").length - w.slice(i).join(" ").length); if (q < d) { d = q; b = i; } } return [w.slice(0, b).join(" "), w.slice(b).join(" ")]; };
  return <Band k={Math.max(0.001, k)}>
    {a.slice(0, 2).map((t, i) => { const s = i ? 1 : -1, L = half(t), px = Math.min(...L.map((l) => fitPx(l, 300, L.length > 1 ? 74 : 92))), beat = u < 1 ? 0.035 * Math.max(0, Math.sin(bt * 7.8 + i * Math.PI)) : 0;
      return <g key={i} transform={`translate(${s * (262 + 620 * (1 - k))},0) rotate(${s * 2}) scale(${1 + beat})`}>
        <rect x={-204} y={-110} width={408} height={236} rx={44} fill="#1d1d22" /><rect x={-204} y={-124} width={408} height={236} rx={44} fill={i ? "#2a7de1" : "#ef3b3b"} stroke="#1d1d22" strokeWidth={9} /><path d="M -166 -98 Q -186 -98 -186 -72" stroke="#fff" strokeWidth={11} strokeLinecap="round" fill="none" opacity={0.75} />
        {L.map((l, j) => <Txt key={j} s={l} x={s * 26} y={(j - (L.length - 1) / 2) * px * 1.08 + px * 0.36 + 4} px={px} fill="#fff" stroke="#1d1d22" />)}
        <circle cx={s * 158} cy={-112} r={50} fill="#ffd23a" stroke="#1d1d22" strokeWidth={9} /><Txt s={i ? "B" : "A"} x={s * 158} y={-88} px={68} /></g>; })}
    <g transform={`scale(${pop})`}><circle r={R + 12} fill="#1d1d22" /><circle r={R} fill="#fff" />{u < 1 ? <path d={`M 0 0 L 0 ${-R} A ${R} ${R} 0 ${big} 0 ${(-Math.sin(ang) * R).toFixed(2)} ${(-Math.cos(ang) * R).toFixed(2)} Z`} fill="#ffd23a" /> : null}<circle r={R - 20} fill="#fff" stroke="#1d1d22" strokeWidth={6} /><Txt s={u < 1 ? String(n) : "?"} y={32} px={90} /></g>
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
    {pts.map((p, i) => { const nm = String(st[i]).toUpperCase().slice(0, 12), px = fitPx(nm, Math.min(300, 780 / n), 52), half = nm.length * px * 0.34, lx = Math.max(-424 + half, Math.min(424 - half, p[0])); return <g key={`p${i}`}><circle cx={p[0]} cy={p[1]} r={18} fill="#d6262e" stroke="#fff" strokeWidth={6} /><Txt s={nm} x={lx} y={p[1] + 30 + px * 0.72} px={px} fill="#3a2410" stroke="#efdcae" /></g>; })}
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
export const Typing: React.FC<{ who: string; bt: number; coon?: boolean }> = ({ who, bt, coon }) => {
  const k = EASE.out(clamp(bt / 0.2)), mins = Math.floor(bt * 9), nm = who.toUpperCase().slice(0, 12), tx = `${nm} IS TYPING… ${mins} MIN`, px = fitPx(tx, 820, 50, 0.66);
  return <Band k={k}>
    <Portrait who={nm} x={-356} y={-46} r={78} coon={coon} />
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
/** Renglones del ticket: el concepto que no cabe se parte por una palabra y el precio va en el segundo (26-12-2026: «NACHOS x60,000» salía «NACHOS X60,0», que era otra cosa). */
export const billRows = (items: [string, string][]): [string, string][] => items.slice(0, 5).flatMap(([a, b]): [string, string][] => { const A = String(a).toUpperCase().trim(); if (A.length <= 12) return [[A, b]]; const c = A.lastIndexOf(" ", 12); return c > 1 ? [[A.slice(0, c), ""], [A.slice(c + 1, c + 15), b]] : [[A.slice(0, 16), b]]; }).slice(0, 6);
/** Recibo que se imprime línea a línea (`"receipt": [["PRETZEL", "$9"], …]`), pegado al borde derecho: con el protagonista en el centro deja la cara libre. */
export const Receipt: React.FC<{ items: [string, string][]; bt: number }> = ({ items, bt }) => {
  const its = billRows(items), shown = Math.min(its.length, Math.floor(bt / 0.3) + 1), u = clamp((bt - (shown - 1) * 0.3) / 0.16), row = its.length > 3 ? 56 : 64, h = 104 + (shown - 1 + u) * row, W2 = 188;   // estrecho y pegado al borde: ni con cinco líneas pisa la gorra
  return <svg width={SW} height={SH} style={{ position: "absolute", inset: 0 }}><g transform={`translate(${SW - W2 - 26},606) rotate(2)`}>
    <path d={`M ${-W2} 0 H ${W2} V ${h} ${[...Array(10)].map((_, i) => `L ${W2 - (i + 0.5) * 37.6} ${h + 16} L ${W2 - (i + 1) * 37.6} ${h}`).join(" ")} Z`} fill="#141a33" stroke="#141a33" strokeWidth={20} strokeLinejoin="round" />
    <rect x={-W2 + 6} y={8} width={W2 * 2} height={h} fill="#000" opacity={0.22} /><rect x={-W2} y={0} width={W2 * 2} height={h} fill="#fbfbf6" stroke="#bdbdb0" strokeWidth={4} />
    <path d={`M ${-W2} ${h} ${[...Array(10)].map((_, i) => `L ${-W2 + (i + 0.5) * 37.6} ${h + 16} L ${-W2 + (i + 1) * 37.6} ${h}`).join(" ")}`} fill="#fbfbf6" stroke="#bdbdb0" strokeWidth={4} />
    <Txt s="RECEIPT" y={50} px={44} mono /><line x1={-W2 + 22} x2={W2 - 22} y1={66} y2={66} stroke="#1d1d22" strokeWidth={4} strokeDasharray="14 9" />
    {its.slice(0, shown).map(([a, b], i) => { const tot = /total/i.test(a), A = a, B = String(b).slice(0, 9), px = Math.min(42, Math.floor(336 / ((A.length + B.length + 1) * 0.602))); return <g key={i} opacity={i === shown - 1 ? u : 1}>
      <Txt s={A} x={-W2 + 18} y={112 + i * row} px={px} a="start" mono fill={tot ? "#d6262e" : "#1d1d22"} /><Txt s={B} x={W2 - 18} y={112 + i * row} px={px} a="end" mono fill={tot ? "#d6262e" : "#1d1d22"} /></g>; })}
  </g></svg>;
};

// ------------------------------------------------------------------ 25-12-2026: el salto de tiempo y el VS, con la línea de la serie
const INK = "#141a33";
const pts = (n: number, R: number, r: number, off = 0) => [...Array(n * 2)].map((_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / n + off, q = i % 2 ? r : R; return `${(Math.cos(a) * q).toFixed(1)},${(Math.sin(a) * q).toFixed(1)}`; }).join(" ");
export type Hour = "night" | "morning" | "day" | "evening" | "later";
/** Qué momento dice la tarjeta: de ahí salen el color y lo que hay detrás (luna y estrellas, sol, puesta de sol o rayos). */
export function hourOf(text: string): Hour {
  const T = text.toUpperCase(), m = T.match(/\b(\d{1,2})(?::\d{2})? ?(A|P)\.?M/); if (/MIDNIGHT|NIGHT/.test(T)) return "night"; if (/MORNING|SUNRISE|DAWN/.test(T)) return "morning"; if (/EVENING|SUNSET|DUSK/.test(T)) return "evening"; if (/NOON|AFTERNOON/.test(T)) return "day";
  if (m) { const h = (Number(m[1]) % 12) + (m[2] === "P" ? 12 : 0); return h < 5 || h >= 21 ? "night" : h < 11 ? "morning" : h < 18 ? "day" : "evening"; } return "later";
}
const SKY: Record<Hour, [string, string]> = { night: ["#2f3f8a", "#46589f"], morning: ["#ffb36a", "#ffc98a"], day: ["#4aaef0", "#74c3f6"], evening: ["#e2623a", "#f07d4c"], later: ["#ffb02a", "#ffc65c"] };
/** Salto de tiempo: cinta con el cielo de esa hora y un despertador que tiembla mientras le vuelan las agujas. */
export const TimeRibbon: React.FC<{ text: string; bt: number; px: number }> = ({ text, bt, px }) => {
  const k = EASE.out(clamp(bt / 0.2)) * (1 - EASE.inOut(clamp((bt - 2.3) / 0.3))), spin = (Math.min(bt, 0.9) + 0.25 * Math.max(0, bt - 0.9)) * 2400, hour = hourOf(text), [c, l] = SKY[hour], fast = Math.max(0, 1 - Math.max(0, bt - 0.9) / 1.6), sh = 5 * fast * Math.sin(bt * 70), tx = text.toUpperCase().slice(0, 18), pop = 1 + 0.16 * Math.exp(-bt * 9) * Math.cos(bt * 26);
  const body = "M -300 -84 H 448 L 414 0 L 448 84 H -300 Z", flat = has("clean_frame");   // pantalla limpia (26-12-2026): cinta de un color, sin rayos ni sombra debajo
  return <svg width={SW} height={SH} style={{ position: "absolute", inset: 0 }}><g transform={`translate(${SW / 2},790) scale(${(0.7 + 0.3 * k) * pop}) rotate(-1.5)`} opacity={k}>
    {flat ? null : <path d={body} transform="translate(7 14)" fill={INK} stroke={INK} strokeWidth={22} strokeLinejoin="round" opacity={0.9} />}<path d={body} fill={c} stroke={INK} strokeWidth={20} strokeLinejoin="round" />
    <clipPath id="ribclip"><path d={body} /></clipPath><g clipPath="url(#ribclip)">
      {hour === "later" ? flat ? null : [...Array(12)].map((_, i) => <path key={i} d={`M -310 0 L ${-310 + 1100 * Math.cos((i / 12) * Math.PI * 2 + bt * 0.5)} ${1100 * Math.sin((i / 12) * Math.PI * 2 + bt * 0.5)} L ${-310 + 1100 * Math.cos((i / 12) * Math.PI * 2 + bt * 0.5 + 0.26)} ${1100 * Math.sin((i / 12) * Math.PI * 2 + bt * 0.5 + 0.26)} Z`} fill={l} />) : <path d="M -320 34 Q -120 -22 90 26 T 470 10 V 110 H -320 Z" fill={l} />}
      {hour === "night" ? <>{[[-150, -56, 9], [-40, -64, 6], [96, -58, 8], [214, -66, 6], [330, -54, 9], [398, -20, 5]].map(([x, y, r], i) => <polygon key={i} points={pts(4, r * 1.5, r * 0.5)} transform={`translate(${x},${y})`} fill="#fff3c0" opacity={0.55 + 0.45 * Math.sin(bt * 6 + i * 2)} />)}</> : null}
      {hour === "day" || hour === "morning" ? [[330, -50], [60, 62]].map(([x, y], i) => <g key={i} transform={`translate(${x + 10 * Math.sin(bt + i)},${y})`} fill="#fff" opacity={0.75}><circle r={24} /><circle cx={26} cy={6} r={18} /><circle cx={-26} cy={6} r={17} /></g>) : null}
    </g><path d={body} fill="none" stroke={INK} strokeWidth={20} strokeLinejoin="round" />{/* el borde, por encima: el dibujo de dentro se le comía media línea */}
    <text x={84} y={px * 0.355} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={px} fill="#fff" stroke={INK} strokeWidth={px * 0.24} strokeLinejoin="round" paintOrder="stroke">{tx}</text>
    <g transform={`translate(${-338 + sh},${-4 + Math.abs(sh) * 0.6}) rotate(${sh * 1.4 - 6})`} stroke={INK} strokeLinejoin="round" strokeLinecap="round">
      <path d="M -54 84 L -74 112 M 54 84 L 74 112" strokeWidth={26} /><path d="M -54 84 L -74 112 M 54 84 L 74 112" stroke="#ffc62e" strokeWidth={10} />
      {[-1, 1].map((q) => <g key={q} transform={`rotate(${q * 36})`}><path d="M -34 -92 A 36 36 0 0 1 34 -92 Z" fill="#ffc62e" strokeWidth={10} /><path d="M -14 -108 A 20 20 0 0 1 4 -113" fill="none" stroke="#fff3c0" strokeWidth={6} /></g>)}
      <path d={`M 0 -96 V -122`} strokeWidth={14} /><circle cy={-126} r={11} fill="#ffc62e" strokeWidth={8} cx={fast > 0 ? 12 * Math.sin(bt * 90) : 0} />
      <circle r={94} fill="#e23b30" strokeWidth={12} /><circle r={70} fill="#fffaf0" strokeWidth={8} /><path d="M -78 -34 A 86 86 0 0 1 -36 -78" fill="none" stroke="#ff9a8a" strokeWidth={9} />
      {[...Array(12)].map((_, i) => <line key={i} y1={-58} y2={i % 3 ? -52 : -46} strokeWidth={i % 3 ? 5 : 8} transform={`rotate(${i * 30})`} />)}
      <line y2={-34} strokeWidth={12} transform={`rotate(${spin / 12})`} /><line y2={-50} stroke="#e23b30" strokeWidth={8} transform={`rotate(${spin})`} /><circle r={9} fill="#ffc62e" strokeWidth={6} />
    </g>
  </g></svg>;
};
/** VS de combate: dos bandas con tinta que chocan, y el «VS» encima de una estrella de golpe. */
export const VersusBands: React.FC<{ a: string; b: string; bt: number; y: number }> = ({ a, b, bt, y }) => {
  const k = EASE.out(clamp(bt / 0.2)), v = clamp((bt - 0.22) / 0.12), sc = v < 1 ? 3 - 2 * v : 1 + 0.1 * Math.exp(-(bt - 0.34) * 8) * Math.cos((bt - 0.34) * 30), jolt = bt > 0.2 ? 14 * Math.exp(-(bt - 0.2) * 9) * Math.sin((bt - 0.2) * 60) : 0;
  const A = a.toUpperCase().slice(0, 10), B = b.toUpperCase().slice(0, 10), W = 590, half = (x: number, yy: number, c: string, l: string, name: string, end: boolean) => { const px = fitPx(name, 400, 84, 0.74); return <g transform={`translate(${x},${yy})`}>
    <path d={end ? `M 40 -66 H ${W + 60} V 66 H 0 Z` : `M -60 -66 H ${W} L ${W - 40} 66 H -60 Z`} fill={INK} stroke={INK} strokeWidth={24} strokeLinejoin="round" transform="translate(0 9)" /><path d={end ? `M 40 -66 H ${W + 60} V 66 H 0 Z` : `M -60 -66 H ${W} L ${W - 40} 66 H -60 Z`} fill={c} stroke={INK} strokeWidth={18} strokeLinejoin="round" />
    <path d={end ? `M 44 -50 H ${W + 60} V -30 H 37 Z` : `M -60 -50 H ${W - 10} L ${W - 16} -30 H -60 Z`} fill={l} /><text x={end ? W - 44 : 44} y={px * 0.36 + 8} textAnchor={end ? "end" : "start"} fontFamily="Montserrat" fontWeight={900} fontSize={px} fill="#fff" stroke={INK} strokeWidth={px * 0.2} strokeLinejoin="round" paintOrder="stroke">{name}</text></g>; };
  return <svg width={SW} height={SH} style={{ position: "absolute", inset: 0 }}><g transform={`translate(${jolt},${y})`}>
    {half(-SW * (1 - k), -10, "#2f7fe0", "#6aa8f2", A, false)}{half(SW - W + SW * (1 - k), 118, "#e23b30", "#ff7a6c", B, true)}
    {bt >= 0.22 ? <g transform={`translate(${SW / 2},54) scale(${sc}) rotate(${-8 + 3 * Math.sin(bt * 5)})`}><polygon points={pts(11, 148, 104)} fill={INK} stroke={INK} strokeWidth={18} strokeLinejoin="round" transform="translate(4 9)" /><polygon points={pts(11, 148, 104)} fill="#ffc62e" stroke={INK} strokeWidth={13} strokeLinejoin="round" /><polygon points={pts(11, 108, 80, 0.14)} fill="#ffe27a" />
      <text y={44} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontStyle="italic" fontSize={124} fill="#e23b30" stroke={INK} strokeWidth={22} strokeLinejoin="round" paintOrder="stroke">VS</text></g> : null}
  </g></svg>;
};
