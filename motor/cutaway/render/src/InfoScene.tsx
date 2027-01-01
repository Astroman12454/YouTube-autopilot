import { BUZZ } from "./Tipsy";
import { useAs } from "./Tools";
import { seatNamed } from "./Seats";
import { carried, foodInMind } from "./FoodProps";
import { kin, seen } from "./Kin";
import { focusWords } from "./KitSets";
import { CardInk, ScreenCrack, SpeedLines } from "./Overlays2D";
import React, { useContext, useEffect, useMemo, useState } from "react";
import { NoTitlesCtx } from "./Speech";
import { continueRender, delayRender, staticFile } from "remotion";
import { geoGraticule10, geoMercator, geoOrthographic, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import { getLength, getPointAtLength, getTangentAtLength } from "@remotion/paths";
import countries50 from "world-atlas/countries-50m.json";
import countries110 from "world-atlas/countries-110m.json";
import { InfoBeat, InfoGraphic, InfoTone, InfoVisual } from "./types";
import { ClayTitles, TagChip } from "./ClayTitles";
import { onFrame, worldMix } from "./CutMotion";
import { EASE, clamp, rand } from "./util";
import { Achievement, GpsCard, LiveChat, Newspaper, Choice, Poll, Rating, Receipt, StockChart, TravelMap, TimeRibbon, Typing, VersusBands } from "./BandCards";
import { Vehicle, VEHICLE_LEN } from "./Vehicles";
import { LEN2 } from "./Vehicles2";
import { COMEDY_GRAPHICS, ComedyLayer, GroundCtx, EARL_SIZE } from "./Comedy";
/** 21-12-2026 (revisión de los vídeos del día, Luis: «ser más detallista»): el sello, el cartel VS y el logro caían sobre el cuerpo del
 *  protagonista (piernas y torso tapados en los 3 vídeos). Norma: ningún rótulo sobre el personaje. La franja libre está entre el
 *  titular y la cabeza (≈ y 610–860 de 1920, donde ya iba el reloj de `timecard`); el logro va arriba, como un aviso de consola. */
export const OVER_BAND_Y = 835;
/** La gráfica va en la franja entre el titular y la cabeza, como el reloj y los mensajes (23-12-2026). Antes iba en y = 1390 a ×0,8
 *  (de 1238 a 1542): encima de las piernas del protagonista en todos los vídeos reales y, desde hoy, también encima de los subtítulos. */
export const CHART_Y = 786;
// Los rótulos de la franja (GPS, encuesta, reseña, gráfica, periódico, mapa, chat, «escribiendo…», logro y recibo) están en BandCards.tsx.
/** Rótulos 2D que se dibujan encima de la escena en posiciones fijas, pensadas para el personaje a 1/3 del alto (norma del 21-12:
 *  «los rótulos nunca encima del personaje»). En esos beats el plano va sin el zoom del plano lleno (`Toon3D wide`): el sello cae en
 *  su franja libre entre el titular y la cabeza, no sobre la gorra (revisión del 23-12: «FINED» y «GUILTY» tapaban la cara). */
/** Rótulos que van en la franja fija bajo el titular: con ellos el corte de relleno también puede acercarse (los que se colocan junto
 *  al personaje —sello, recibo, chat, calendario, llamada— no, porque se descolocarían). */
export const BAND_KEYS = ["gps", "choice", "poll", "chart", "timecard", "loading", "travel", "texts", "news", "rating", "typing", "achievement", "freeze", "vs", "chat"];
export const bandOnly = (b: unknown): boolean => { const o = (b ?? {}) as Record<string, unknown>;
  return OVERLAY_KEYS.every((k) => { const v = o[k]; const on = v !== undefined && v !== null && v !== false && v !== "" && !(Array.isArray(v) && !v.length); return !on || BAND_KEYS.includes(k); }); };
const NO_FACE_POSES = ["use", "grab", "lie", "sit", "fall", "run", "walk", "kneel", "hide", "bow", "sleep", "dead", "faint", "spin", "dance"];
export const autoFaceOk = (b: unknown, gr: Record<string, unknown>[], bg: string): boolean => {
  const o = (b ?? {}) as Record<string, unknown>, cast = gr.filter((g) => g.type === "mascot");
  return bg.startsWith("toon_") && cast.length === 1 && !overlay2d(b) && !o.crowd && !o.stage && !o.insert && !o.shows && !o.drop && !cast[0].ride && !cast[0].pov && !cast[0].scale
    && !NO_FACE_POSES.includes(String(cast[0].pose ?? "")) && gr.every((g) => g.type === "mascot");
};
export const OVERLAY_KEYS = ["stamp", "vs", "chat", "rating", "receipt", "call", "typing", "gps", "calendar", "choice", "poll", "chart", "timecard", "loading", "travel", "texts", "freeze", "panels", "achievement", "news"] as const;
export const overlay2d = (b: unknown): boolean => { const o = (b ?? {}) as Record<string, unknown>; return OVERLAY_KEYS.some((k) => { const v = o[k]; return v !== undefined && v !== null && v !== false && v !== "" && !(Array.isArray(v) && !v.length); }); };
/** Sello de goma que cae de golpe (`"stamp": "DENIED"`): rojo (verde si es APPROVED/PASSED/OK), tinta irregular, rebote. */
// El sello esquiva la cabeza (revisión del 23-12-2026: «CLOSED», «ON SALE», «FINED» y «GUILTY» caían sobre la gorra y la cara cuando la
// cámara sube o se acerca). `at` es dónde está el protagonista en pantalla: el sello va justo encima de su cabeza si cabe bajo el
// titular; si no cabe, al lado contrario de la cabeza y más pequeño. Nunca sobre la cara ni sobre el cuerpo.
export function stampSpot(at: { x: number; y: number; h: number } | null | undefined): { x: number; y: number; k: number } | null {
  if (!at) return null;
  const top = at.y - at.h;
  // 23-12-2026 («WRONG HOUSE» pequeño y encima de la vecina): en los planos con sello las cabezas ya bajan por debajo de la franja
  // (OVERLAY_SAFE_Y), así que el sello va SIEMPRE en la franja bajo el titular, a tamaño completo; antes, si la estimación de la cabeza
  // salía alta, se encogía al 62 % y se iba a un lado, donde podía caer sobre el segundo personaje.
  return { x: SW / 2, y: Math.min(OVER_BAND_Y - 12, Math.max(OVER_BAND_Y - 60, top - 115)), k: 1 };
}
export const STAMP_PAPER = 0.9, STAMP_CH = 90;   // opacidad del papel y ancho por letra del marco (62 dejaba fuera la primera y la última)
const Stamp: React.FC<{ text: string; bt: number; at?: { x: number; y: number; h: number } | null }> = ({ text, bt, at }) => {
  const spot = stampSpot(at);
  const u = clamp((bt - 0.15) / 0.16), sc = u < 1 ? 2.6 - 1.6 * EASE.inOut(u) : 1 + 0.08 * Math.exp(-(bt - 0.31) * 9) * Math.cos((bt - 0.31) * 40);
  const ok = /approv|pass|ok|accept|hired|promot|winner|legal/i.test(text), col = ok ? "#1f9a46" : "#d6262e", tx = text.toUpperCase().slice(0, 14);
  const w = Math.max(360, tx.length * STAMP_CH + 110), fit = Math.min(1, (SW - 110) / (w * 0.8));   // el marco abarca todas las letras y el sello entero cabe en pantalla
  return <svg width={SW} height={SH} style={{ position: "absolute", inset: 0 }}><g transform={spot ? `translate(${spot.x},${spot.y}) rotate(-12) scale(${sc * 0.8 * spot.k * fit})` : `translate(${SW / 2},${OVER_BAND_Y - 12}) rotate(-12) scale(${sc * 0.8 * fit})`} opacity={bt < 0.15 ? 0 : Math.min(1, u * 3)}>
    {/* papel bajo la tinta (23-12-2026, «WRONG HOUSE» sobre la casa nevada no se leía): el sello se lee sobre cualquier fondo */}
    <rect x={-w / 2 - 14} y={-109} width={w + 28} height={218} rx={30} fill="#fff8ec" opacity={STAMP_PAPER} />
    <rect x={-w / 2} y={-95} width={w} height={190} rx={22} fill="none" stroke={col} strokeWidth={16} strokeDasharray="70 6 40 5 90 7" />
    <rect x={-w / 2 + 20} y={-75} width={w - 40} height={150} rx={12} fill="none" stroke={col} strokeWidth={5} />
    <text y={42} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={118} letterSpacing={6} fill={col}>{tx}</text>
    {[...Array(9)].map((_, i) => <circle key={i} cx={(((i * 97) % 100) / 100 - 0.5) * w} cy={((i * 53) % 160) - 80} r={4 + (i % 3) * 3} fill="#fff" opacity={0.55} />)}
  </g></svg>;
};
/** Barra de carga (`"loading": "BRAIN"`): «LOADING BRAIN…» sube a 99 %, se atasca, parpadea y sale «ERROR». */
const Loading: React.FC<{ what: string; bt: number }> = ({ what, bt }) => {
  const pct = Math.min(99, Math.floor(99 * EASE.out(clamp((bt - 0.1) / 1.1)))), err = bt > 1.7, blink = err && Math.floor(bt * 8) % 2 === 0;
  return <svg width={SW} height={SH} style={{ position: "absolute", inset: 0 }}><g transform={`translate(${SW / 2},${CHART_Y + 8}) scale(0.9)`} opacity={EASE.out(clamp(bt / 0.15))}>
    <CardInk x={-430} y={-110} w={860} h={200} r={20} />
    <rect x={-430} y={-110} width={860} height={200} rx={20} fill="#1d1d22" opacity={0.9} stroke={err ? "#e8202c" : "#fff"} strokeWidth={5} />
    <text x={-390} y={-48} fontFamily="monospace" fontWeight={900} fontSize={40} fill={err ? "#ff5b5b" : "#fff"}>{err ? `ERROR: ${what.toUpperCase().slice(0, 18)} NOT FOUND` : `LOADING ${what.toUpperCase().slice(0, 18)}...`}</text>
    <rect x={-390} y={-10} width={780} height={60} rx={8} fill="#333" />
    <rect x={-384} y={-4} width={768 * pct / 100} height={48} rx={6} fill={err ? (blink ? "#e8202c" : "#7a1016") : "#3ad06a"} />
    <text x={0} y={36} textAnchor="middle" fontFamily="monospace" fontWeight={900} fontSize={38} fill="#fff">{pct}%</text>
  </g></svg>;
};
/** CUENTA (`"count": [1, 10]`, 25-12-2026, «You count to ten»): números gordos a su lado, uno por latido durante el plano; el último se queda botando. */
export const countAt = (c: [number, number], bt: number, dur: number) => { const n = Math.abs(c[1] - c[0]) + 1, step = Math.max(0.07, (dur - 0.3) / n), i = Math.min(n - 1, Math.max(0, Math.floor((bt - 0.08) / step))); return { v: c[0] + Math.sign(c[1] - c[0]) * i, i, n, since: bt - 0.08 - i * step }; };
const CountUp: React.FC<{ c: [number, number]; bt: number; dur: number; right: boolean }> = ({ c, bt, dur, right }) => {
  const q = countAt(c, bt, dur), last = q.i === q.n - 1, s = 1 + 0.42 * Math.exp(-Math.max(0, q.since) * 13) + (last ? 0.05 * Math.sin(bt * 14) : 0), rot = (q.i % 2 ? 5 : -5) * (last ? 0.4 : 1);
  return bt < 0.05 ? null : <svg width={SW} height={SH} style={{ position: "absolute", inset: 0 }}><g transform={`translate(${SW * (right ? 0.77 : 0.23)},735) rotate(${rot}) scale(${s * (last ? 1.18 : 1)})`}>
    <text textAnchor="middle" y={72} fontFamily="Anton" fontSize={210} fill={last ? "#ff4a3a" : "#ffd23a"} stroke="#1d1d22" strokeWidth={26} strokeLinejoin="round" paintOrder="stroke">{q.v}</text></g></svg>;
};
/** Cartel VS de juego de lucha inventado (`"vs": ["EGO", "WALLET"]`): dos franjas que entran por los lados y el «VS» de golpe. */
const VersusCard: React.FC<{ a: string; b: string; bt: number }> = ({ a, b, bt }) => {
  if (has("cel_look")) return <VersusBands a={a} b={b} bt={bt} y={OVER_BAND_Y - 110} />;
  const k = EASE.out(clamp(bt / 0.2)), v = clamp((bt - 0.22) / 0.12), sc = v < 1 ? 3 - 2 * v : 1 + 0.1 * Math.exp(-(bt - 0.34) * 8) * Math.cos((bt - 0.34) * 30);
  return <svg width={SW} height={SH} style={{ position: "absolute", inset: 0 }}><g transform={`translate(0,${OVER_BAND_Y - 110})`}>
    <g transform={`translate(${-SW * (1 - k)},0) skewY(-6)`}><rect x={0} y={-80} width={SW * 0.56} height={140} fill="#1f6bff" /><text x={60} y={22} fontFamily="Montserrat" fontWeight={900} fontSize={76} fill="#fff">{a.toUpperCase().slice(0, 9)}</text></g>
    <g transform={`translate(${SW * (1 - k)},120) skewY(-6)`}><rect x={SW * 0.44} y={-80} width={SW * 0.56} height={140} fill="#ff2a3d" /><text x={SW - 60} y={22} textAnchor="end" fontFamily="Montserrat" fontWeight={900} fontSize={76} fill="#fff">{b.toUpperCase().slice(0, 9)}</text></g>
    {bt >= 0.22 ? <text x={SW / 2} y={110} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontStyle="italic" fontSize={170} fill="#ffd21a" stroke="#1d1d22" strokeWidth={10} paintOrder="stroke" transform={`translate(${SW / 2},60) scale(${sc}) translate(${-SW / 2},-60)`}>VS</text> : null}
  </g></svg>;
};
/** Rótulo de salto de tiempo (`"timecard": "THURSDAY 3:12 AM"`): tarjeta con reloj cuyas agujas giran a toda velocidad. */
export const timeFont = (text: string) => Math.round(Math.min(72, 640 / (Math.max(1, Math.min(18, text.length)) * 0.66)));   // ancho útil 640 px
const TimeCard: React.FC<{ text: string; bt: number }> = ({ text, bt }) => {
  if (has("cel_look")) return <TimeRibbon text={text} bt={bt} px={Math.min(70, Math.round(610 / (Math.max(1, Math.min(18, text.length)) * 0.68)))} />;
  const k = EASE.out(clamp(bt / 0.2)) * (1 - EASE.inOut(clamp((bt - 2.3) / 0.3))), spin = (Math.min(bt, 0.9) + 0.25 * Math.max(0, bt - 0.9)) * 2400;   // las agujas siguen girando mientras dura la tarjeta (24-12-2026)
  return <svg width={SW} height={SH} style={{ position: "absolute", inset: 0 }}><g transform={`translate(${SW / 2},790) scale(${0.7 + 0.3 * k})`} opacity={k}>
    <CardInk x={-430} y={-95} w={860} h={190} r={24} />
    <rect x={-430} y={-95} width={860} height={190} rx={24} fill="#1d1d22" opacity={0.92} stroke="#ffd21a" strokeWidth={6} />
    <circle cx={-335} cy={0} r={66} fill="#fff" stroke="#ffd21a" strokeWidth={6} />
    <line x1={-335} y1={0} x2={-335} y2={-50} stroke="#1d1d22" strokeWidth={8} strokeLinecap="round" transform={`rotate(${spin} -335 0)`} />
    <line x1={-335} y1={0} x2={-335} y2={-32} stroke="#d6262e" strokeWidth={10} strokeLinecap="round" transform={`rotate(${spin / 12} -335 0)`} />
    {/* 23-12-2026 (vídeo real de Costco): «YESTERDAY 8:58 PM» se salía de la tarjeta y de la pantalla; la letra se encoge para caber */}
    <text x={-240} y={26 - (72 - timeFont(text)) * 0.3} fontFamily="Montserrat" fontWeight={900} fontSize={timeFont(text)} fill="#fff">{text.toUpperCase().slice(0, 18)}</text>
  </g></svg>;
};
/** Llamada entrante (`"call": "MOM"`): pantalla de móvil que vibra con colgar y descolgar; a los 1,6 s la cuelga él (botón rojo pulsado). */
const IncomingCall: React.FC<{ who: string; bt: number; out?: boolean; take?: boolean; aside?: boolean }> = ({ who, bt, out, take, aside }) => {   // out (`call_out`): llama ÉL (24-12-2026); take (`call_take`): la COGE (25-12-2026: «it's Grandma» la colgaba)
  const k = EASE.out(clamp(bt / 0.2)), buzz = !out && bt < 1.6 ? Math.sin(bt * 90) * 7 * (Math.floor(bt * 3) % 2) : 0, ans = !out && !!take && bt >= 1.6, dec = !out && !take && bt >= 1.6;
  return <svg width={SW} height={SH} style={{ position: "absolute", inset: 0 }}><g transform={`translate(${SW - (aside ? 232 : 208) + buzz},${(aside ? 905 : 1070) + 500 * (1 - k)}) rotate(${4 + buzz * 0.3}) scale(${aside ? 0.96 : 0.78})`}>
    <CardInk x={-190} y={-330} w={380} h={660} r={54} />
    <rect x={-190} y={-330} width={380} height={660} rx={54} fill="#111" stroke="#2a2a2e" strokeWidth={10} />
    <rect x={-170} y={-305} width={340} height={610} rx={40} fill={dec ? "#3a0d10" : ans ? "#0f3a24" : "#1c2a44"} />
    <text y={-200} textAnchor="middle" fontFamily="Montserrat" fontWeight={700} fontSize={30} fill="#aab">{out ? "CALLING" + ".".repeat(1 + (Math.floor(bt * 3) % 3)) : dec ? "CALL DECLINED" : ans ? `0:0${1 + Math.floor(bt - 1.6)}` : "INCOMING CALL"}</text>
    <Portrait who={who} x={0} y={-82} r={86} coon={isCoon()} rim="#0b1020" />
    <text y={50} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={52} fill="#fff">{who.toUpperCase().slice(0, 10)}</text>
    <g transform={out ? "translate(90,0)" : undefined}><circle cx={-90} cy={200} r={dec ? 52 * (1 - 0.15 * Math.exp(-(bt - 1.6) * 10)) : 52} fill="#e8202c" /><rect x={-118} y={192} width={56} height={16} rx={8} fill="#fff" /></g>
    {out ? null : <><circle cx={90} cy={200} r={ans ? 52 * (1 - 0.15 * Math.exp(-(bt - 1.6) * 10)) : 52} fill="#2bd46a" opacity={dec ? 0.3 : 1} /><rect x={62} y={192} width={56} height={16} rx={8} fill="#fff" transform="rotate(-35 90 200)" /></>}
  </g></svg>;
};
/** Calendario que pierde hojas (`"calendar": ["MON", "TUE", "WED"]`): cada 0,35 s se arranca una hoja que sale volando. Si la frase dice qué día es («DAY SIX») o cuántos pasan («TWO WEEKS LATER»), las
 *  hojas llevan ese número (25-12-2026: ponía MON con «DAY SIX» en el titular). */
const NUMS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];
const numOf = (w: string) => { const i = NUMS.indexOf(w.toLowerCase()); return i >= 0 ? i : /^\d{1,4}$/.test(w) ? Number(w) : w.toLowerCase() === "a" || w.toLowerCase() === "an" ? 1 : NaN; };
export function calendarPages(days: string[], says: string): { top: string; big: string }[] {
  const on = says.match(/\b(day|week|month|year) (?:number )?([a-z]+|\d{1,4})\b/i), many = says.match(/\b([a-z]+|\d{1,4}) (day|week|month|year)s?\b/i), n = on ? numOf(on[2]) : many ? numOf(many[1]) : NaN, unit = (on ? on[1] : many ? many[2] : "").toUpperCase();
  if (n >= 1) { const len = Math.min(5, Math.max(1, on ? Math.min(3, n) : n)); return Array.from({ length: len }, (_, i) => ({ top: unit, big: String(on || n <= 5 ? n - len + 1 + i : Math.round(1 + ((n - 1) * i) / (len - 1))) })); }
  return days.slice(0, 5).map((d) => { const m = d.trim().match(/^(day|week|month|year|[a-z]{3,9})\.? (\d{1,4})$/i); return m ? { top: m[1].toUpperCase().slice(0, 9), big: m[2] } : { top: "", big: d.toUpperCase().slice(0, 9) }; });
}
const Calendar: React.FC<{ days: string[]; bt: number; says?: string }> = ({ days, bt, says = "" }) => {
  const ds = calendarPages(days, says), k = EASE.out(clamp(bt / 0.2)), cur = Math.min(ds.length - 1, Math.floor(Math.max(0, bt - 0.3) / 0.35)), INK = "#1b1d2e", last = cur === ds.length - 1 ? clamp((bt - 0.3 - cur * 0.35) / 0.22) : 0, pop = last > 0 && last < 1 ? 1 + 0.1 * Math.sin(Math.PI * last) : 1;
  const page = (d: { top: string; big: string }, under = false) => <>
    <path d="M -168 -150 H 168 V 122 L 132 158 H -168 Z" fill="#fffdf6" stroke={INK} strokeWidth={9} strokeLinejoin="round" /><path d="M 168 122 L 132 158 L 136 126 Z" fill="#d9d2c0" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    <path d="M -168 -150 H 168 V -62 H -168 Z" fill="#e23b30" stroke={INK} strokeWidth={9} strokeLinejoin="round" /><path d="M -158 -140 H 158 V -122 H -158 Z" fill="#ff6a5a" />
    {d.top && !under ? <text y={-78} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={52} letterSpacing={4} fill="#fff">{d.top}</text> : null}
    {under ? null : <text y={d.big.length > 3 ? 74 : 104} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={d.big.length > 5 ? 62 : d.big.length > 3 ? 92 : d.big.length > 2 ? 112 : 178} fill={INK}>{d.big}</text>}</>;
  return <svg width={SW} height={SH} style={{ position: "absolute", inset: 0 }}><g transform={`translate(${SW - 240},${900 - 400 * (1 - k)}) rotate(${5 + 2.2 * Math.sin(bt * 2.1)}) scale(${pop})`}>
    <path d="M -160 -140 H 176 V 172 H -160 Z" fill={INK} opacity={0.22} transform="translate(10 14)" />
    <g transform="translate(9 9)">{page(ds[cur], true)}</g>{page(ds[cur])}
    {ds.slice(0, cur).map((d, i) => { const solid = has("clean_frame"), u = clamp((bt - 0.3 - i * 0.35) / (solid ? 0.62 : 0.5)); return u < 1 ? <g key={i} opacity={solid ? 1 : 1 - u * u} transform={solid /* entera hasta que sale del cuadro: medio transparente encima de la cara parecía un fantasma */ ? `translate(${-180 * u - 1150 * u * u},${-330 * u - 760 * u * u}) rotate(${-120 * u}) scale(1 ${1 - 0.35 * Math.sin(Math.PI * u)})` : `translate(${-260 * u},${-160 * u + 420 * u * u}) rotate(${-70 * u}) scale(${1 - 0.12 * u} ${1 - 0.3 * Math.sin(Math.PI * u)})`}>{page(d)}</g> : null; })}
    {[-105, -35, 35, 105].map((x) => <g key={x}><circle cx={x} cy={-134} r={9} fill={INK} /><path d={`M ${x} -134 V -168 a 9 9 0 0 1 18 0 V -150`} fill="none" stroke={INK} strokeWidth={13} strokeLinecap="round" /><path d={`M ${x} -134 V -168 a 9 9 0 0 1 18 0 V -150`} fill="none" stroke="#c9d0da" strokeWidth={6} strokeLinecap="round" /></g>)}
  </g></svg>;
};
/** Ticket de compra que sale de la impresora línea a línea (`"receipt": [["PRETZEL", "$9"], ["TOTAL", "$84"]]`). */
// El recibo va AL LADO de la cabeza (revisión del 23-12-2026: tapaba la cara de Rocco en el bingo y en la tienda de colchones).
export function sideSpot(at: { x: number; y: number; h: number } | null | undefined, halfW: number): { x: number; left: boolean } | null {
  if (!at) return null;
  const left = at.x > SW / 2 + 30, gap = 0.2 * at.h + halfW + 14;
  return { x: left ? Math.max(halfW + 14, Math.min(at.x - gap, SW / 2 - halfW)) : Math.min(SW - halfW - 14, Math.max(at.x + gap, SW / 2 + halfW)), left };
}
/** «TO BE CONTINUED» con su flecha (el mundo ya está congelado en sepia). Va por el lado que él deja libre: le cruzaba las piernas (26-12-2026, pendiente desde el 23). `at`: dónde está él en pantalla. */
const ToBeContinued: React.FC<{ bt: number; at?: { x: number } | null }> = ({ bt, at }) => {
  const k = EASE.out(clamp(bt / 0.3)), left = (at?.x ?? SW) > SW / 2 + 70, z = 0.78, x = left ? -470 + 500 * k : SW + 20 - (SW + 20 - (SW - 30 - 560 * z)) * k;
  return <svg width={SW} height={SH} style={{ position: "absolute", inset: 0 }}>
    <g transform={`translate(${x},1316) scale(${z})`}>{/* encima del subtítulo (25-12-2026: se pisaban) */}
      <path d="M 0 -62 L 470 -62 L 470 -96 L 560 0 L 470 96 L 470 62 L 0 62 Z" fill="#f2e6c8" stroke="#3a2a14" strokeWidth={10} strokeLinejoin="round" />
      <text x={240} y={-4} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={46} fill="#3a2a14">TO BE</text>
      <text x={240} y={42} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={46} fill="#3a2a14">CONTINUED</text>
    </g></svg>;
};
/** Sueño (`"dream": true`): borde de nubes blancas que respira alrededor de la imagen. */
const DreamFrame: React.FC<{ t: number }> = ({ t }) => <svg width={SW} height={SH} style={{ position: "absolute", inset: 0 }}>
  <defs><radialGradient id="dreamv" cx="50%" cy="50%" r="70%"><stop offset="60%" stopColor="#fff" stopOpacity={0} /><stop offset="100%" stopColor="#fff" stopOpacity={0.75} /></radialGradient></defs>
  <rect width={SW} height={SH} fill="url(#dreamv)" />
  {[...Array(30)].map((_, i) => { const u = i / 30, per = 2 * (SW + SH), d = u * per, [x, y] = d < SW ? [d, 0] : d < SW + SH ? [SW, d - SW] : d < 2 * SW + SH ? [SW - (d - SW - SH), SH] : [0, SH - (d - 2 * SW - SH)];
    return <circle key={i} cx={x} cy={y} r={120 + 30 * Math.sin(t * 1.6 + i * 1.3)} fill="#ffffff" opacity={0.92} />; })}
</svg>;
/** Película antigua (`grade: "oldfilm"`): grano, rayas verticales que saltan, viñeta y parpadeo. */
const OldFilm: React.FC<{ t: number }> = ({ t }) => { const f = Math.floor(t * 15), r = (i: number) => { const v = Math.sin(i * 12.9898 + f * 78.233) * 43758.5453; return v - Math.floor(v); };
  return <svg width={SW} height={SH} style={{ position: "absolute", inset: 0 }}>
    <defs><radialGradient id="ofv" cx="50%" cy="50%" r="72%"><stop offset="55%" stopColor="#000" stopOpacity={0} /><stop offset="100%" stopColor="#1a1005" stopOpacity={0.75} /></radialGradient></defs>
    <rect width={SW} height={SH} fill="url(#ofv)" /><rect width={SW} height={SH} fill="#fff" opacity={0.04 * r(99)} />
    {[0, 1, 2].map((i) => r(i) < 0.6 ? <rect key={i} x={r(i + 10) * SW} y={0} width={2 + 3 * r(i + 20)} height={SH} fill={i % 2 ? "#fff" : "#2a1a0a"} opacity={0.35} /> : null)}
    {[...Array(40)].map((_, i) => <circle key={`g${i}`} cx={r(i + 40) * SW} cy={r(i + 90) * SH} r={1.5 + 2.5 * r(i + 140)} fill={i % 2 ? "#fff" : "#000"} opacity={0.35} />)}
  </svg>; };
/** Líneas de manga (19-12-2026): `"lines": "speed"` (rayas de velocidad horizontales por los bordes) o `"focus"` (rayas que convergen
 *  hacia el centro, momento dramático). Cambian 15 veces por segundo, como dibujadas a mano. */
const MangaLines: React.FC<{ kind: string; t: number }> = ({ kind, t }) => {
  const f = Math.floor(t * 15), r = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7 + f * 17.3) * 43758.5453; return v - Math.floor(v); };
  if (kind === "speed" && has("cel_look")) return <SpeedLines t={t} />;
  if (kind === "speed") return <svg width={SW} height={SH} style={{ position: "absolute", inset: 0 }}>{[...Array(26)].map((_, i) => {
    const y = 120 + r(i, 1) * (SH - 240), left = i % 2 === 0, len = 180 + r(i, 2) * 320, w = 3 + r(i, 3) * 7;
    if (y > 620 && y < 1500 && r(i, 4) < 0.7) return null;
    return <rect key={i} x={left ? -20 : SW - len + 20} y={y} width={len} height={w} rx={w / 2} fill="#ffffff" opacity={0.75} />; })}</svg>;
  const cx = SW / 2, cy = 960;
  return <svg width={SW} height={SH} style={{ position: "absolute", inset: 0 }}>{[...Array(64)].map((_, i) => {
    const a = (i / 64) * Math.PI * 2 + r(i, 1) * 0.05, R0 = 470 + r(i, 2) * 240, R1 = 1400, w = 12 + r(i, 3) * 24;
    const p = (R: number) => `${cx + Math.cos(a) * R},${cy + Math.sin(a) * R * 1.25}`;
    return <polygon key={i} points={`${p(R1)} ${cx + Math.cos(a + w / 1400) * R1},${cy + Math.sin(a + w / 1400) * R1 * 1.25} ${p(R0)}`} fill="#111" opacity={0.85} />; })}</svg>;
};
/** Notificaciones del móvil (19-12-2026): `"texts": [{"from": "MOM", "msg": "WHERE ARE YOU"}]` en el beat, una cada 0,45 s, con su «ding». */
const Notifs: React.FC<{ items: { from: string; msg: string }[]; bt: number }> = ({ items, bt }) => <svg width={SW} height={SH} style={{ position: "absolute", inset: 0 }}>
  {items.slice(0, 3).map((it, i) => { const u = bt - 0.15 - i * 0.45; if (u < 0) return null; const k = EASE.out(clamp(u / 0.18)), y = 700 + i * 150;
    return <g key={i} transform={`translate(${SW / 2 + 40 * (1 - k)},${y}) scale(${0.85 + 0.15 * k})`} opacity={k}>
      <CardInk x={-470} y={-62} w={940} h={124} r={30} />
      <rect x={-470} y={-62} width={940} height={124} rx={30} fill="#ffffff" opacity={0.96} stroke="#d8d8e0" strokeWidth={3} />
      <Portrait who={String(it.from || "?")} x={-404} y={0} r={48} coon={isCoon()} />
      <text x={-345} y={-12} fontFamily="Montserrat" fontWeight={900} fontSize={30} fill="#111">{String(it.from).toUpperCase().slice(0, 24)}</text>
      <text x={-345} y={30} fontFamily="Montserrat" fontWeight={600} fontSize={32} fill="#333">{String(it.msg).slice(0, 34)}</text>
    </g>; })}
</svg>;
/** Rótulo del «ese soy yo»: velo cálido de foto congelada, cartel blanco que entra de golpe y flecha roja a la cabeza. */
/** FOTO (26-12-2026, «you're front row»): a los PHOTO_AT s salta el destello, la escena se queda quieta y se ve como una foto pegada: marco blanco con su sombra, un pelín torcida, y el pie a
 *  rotulador. El hueco queda entre el titular y el subtítulo. */
export const PHOTO_AT = 0.6;
const SnapShot: React.FC<{ text: string; bt: number }> = ({ text, bt }) => {
  const k = 1 - Math.exp(-bt * 13) * Math.cos(bt * 17), X = 58, Y = 585, W = SW - 2 * X, H = 745, B = 26, FOOT = 128, r = -2.4 + 5 * (1 - k), s = 1 + 0.1 * (1 - k), cx = SW / 2, cy = Y + H / 2, px = Math.min(70, 1230 / Math.max(8, text.length));
  const box = `M ${X - B} ${Y - B} H ${X + W + B} V ${Y + H + FOOT} H ${X - B} Z M ${X} ${Y} V ${Y + H} H ${X + W} V ${Y} Z`;
  return <svg width={SW} height={SH} style={{ position: "absolute", inset: 0 }}>
    <g transform={`rotate(${r} ${cx} ${cy}) translate(${cx},${cy}) scale(${s}) translate(${-cx},${-cy})`}>
      <path d={`M ${-SW} ${-SH} H ${2 * SW} V ${2 * SH} H ${-SW} Z M ${X} ${Y} V ${Y + H} H ${X + W} V ${Y} Z`} fillRule="evenodd" fill="#1a1430" opacity={0.5 * clamp(bt / 0.12)} />
      <path d={box} fillRule="evenodd" fill="#1a1430" opacity={0.35} transform="translate(12,18)" /><path d={box} fillRule="evenodd" fill="#fffdf6" stroke="#1d1d22" strokeWidth={7} strokeLinejoin="round" />
      <text x={cx} y={Y + H + FOOT * 0.56} textAnchor="middle" dominantBaseline="middle" fontFamily="Montserrat, Arial" fontWeight={900} fontSize={px} fill="#4a1f86">{text}</text>
    </g>
    <rect width={SW} height={SH} fill="#ffffff" opacity={bt < 0.05 ? 1 : Math.max(0, 1 - (bt - 0.05) / 0.2) ** 1.6} />
  </svg>;
};
const FreezeTag: React.FC<{ text: string; at: { x: number; y: number; h: number }; bt: number }> = ({ text, at, bt }) => {
  const k = Math.min(1, bt / 0.12), side = at.x > SW / 2 ? -1 : 1, hx = at.x, hy = at.y - at.h * 0.85;
  const words0 = String(text).toUpperCase().slice(0, 40), fs = Math.min(56, 820 / Math.max(8, words0.length)), bw = Math.min(520, words0.length * fs * 0.62 + 70);
  const bx = Math.max(bw / 2 + 30, Math.min(SW - bw / 2 - 30, hx + side * 240)), by = Math.max(720, hy - 170);
  return <>
    <div style={{ position: "absolute", inset: 0, background: "rgba(255,214,150,0.16)", mixBlendMode: "multiply" }} />
    <svg width={SW} height={SH} style={{ position: "absolute", inset: 0 }}>
      <g transform={`translate(${bx},${by}) scale(${0.6 + 0.4 * k}) rotate(${-3 * side})`} opacity={k}>
        <rect x={-bw / 2} y={-52} width={bw} height={104} rx={10} fill="#fff" stroke="#111" strokeWidth={8} />
        <text y={20} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={fs} fill="#111">{words0}</text>
      </g>
      <path d={`M ${bx - side * bw * 0.3} ${by + 56} Q ${bx - side * bw * 0.45} ${(by + hy) / 2 + 40} ${hx + side * 70} ${hy}`} fill="none" stroke="#ff312d" strokeWidth={14} strokeLinecap="round"
        strokeDasharray={900} strokeDashoffset={900 * (1 - Math.min(1, bt / 0.25))} />
      {bt > 0.22 ? <path d={`M ${hx + side * 70} ${hy} l ${side * 4} ${-46} M ${hx + side * 70} ${hy} l ${side * 44} ${-10}`} stroke="#ff312d" strokeWidth={14} strokeLinecap="round" /> : null}
    </svg>
  </>;
};
/** ¿Alguna de estas palabras (o su plural) sale en el titular, la palabra resaltada o el texto del beat? */
export function namesAny(words: string[], b: Record<string, unknown>): boolean {
  if (!words.length) return false;
  const txt = " " + [b.head, b.hi, b.on, b.say].filter((x) => typeof x === "string").join(" ").toLowerCase().replace(/[^a-z0-9 ]/g, " ") + " ";
  return words.some((w) => w.length >= 3 && (txt.includes(" " + w + " ") || txt.includes(" " + w + "s ")));
}
/** Lo que dice el beat, para que el plano enseñe la pieza que nombra (Named.ts): titular, palabra resaltada, en qué palabra entra y texto. */
/** «You put on the hat», «he tries on the crown», «they crown you king»: se lo pone delante de la cámara (Gestures.donHat). */
export const DON = /\b(?:put(?:s|ting)?|slap(?:s|ped)?|throw(?:s|n)?|pop(?:s|ped)?|tr(?:y|ies|ied)) (?:it on\b|on\b|(?:the|a|an|his|her|your|my|that|this) (?:\w+ )?\w+ on\b)|\bcrown(?:s|ed)? (?:you|him|her|me)\b/i;
export const saysOf = (b: Record<string, unknown>) => [b.head, b.hi, b.on, b.say].filter((x) => typeof x === "string").join(" ");
/** ¿El titular nombra a alguien del reparto sentado en el grupo? Devuelve su puesto en `crowd_cast` (−1 si no). «Mom» ↔ n_mom, mom… */
const CAST_WORDS: Record<string, string[]> = { mom: ["mom", "mother", "mama"], dad: ["dad", "father", "papa"], grandma: ["grandma", "granny", "nana"], grandpa: ["grandpa", "granddad"],
  brother: ["brother", "bro"], sister: ["sister", "sis"], girlfriend: ["girlfriend"], uncle: ["uncle"], aunt: ["aunt"], boss: ["boss", "manager"], gary: ["gary"] };
export function castNamed(b: Record<string, unknown>): number {
  const cast = b.crowd_cast; if (!Array.isArray(cast)) return -1;
  const txt = " " + [b.head, b.hi].filter((x) => typeof x === "string").join(" ").toLowerCase().replace(/[^a-z ]/g, " ") + " ";
  return cast.findIndex((n) => { const key = String(n).replace(/^n_/, ""); return (CAST_WORDS[key] ?? [key]).some((w) => txt.includes(" " + w + " ")); });
}
/** ¿La frase nombra el objeto que lleva el protagonista? Compara el nombre del objeto (y su plural o singular) con el titular, la palabra
 *  resaltada y el texto del beat. */
export function propNamed(gr: Record<string, unknown>[], b: Record<string, unknown>): boolean {
  const m = gr.find((g) => g.type === "mascot" && typeof (g.prop ?? g._prop) === "string"); if (!m) return false; if (typeof m.prop !== "string") return true;   // lo puso la propia frase
  const name = String(m.prop).replace(/_/g, " ").toLowerCase(), words = [name, name.replace(/s$/, ""), name + "s", name.replace(/ /g, "")];
  const txt = [b.head, b.hi, b.on, b.say].filter((x) => typeof x === "string").join(" ").toLowerCase().replace(/[^a-z0-9 ]/g, " ");
  return words.some((w) => w.length >= 3 && (" " + txt + " ").includes(" " + w + " "));
}
/** COME DE LO QUE HAY (23-12-2026, vídeo del pavo: «Grandma takes one bite» y la abuela mordía una hamburguesa junto al pavo). Quien come
 *  sin objeto propio prueba lo que lleva el otro personaje del beat: un muslo del pavo, una galleta del plato… Solo si no hay nada, hamburguesa. */
export const TASTE: Record<string, string> = { turkey: "drumstick", cookies: "cookie", ham: "drumstick", fries: "fries", popcorn: "popcorn", hotdog: "hotdog", taco: "taco", sample_tray: "cookie" };
const tasteOf = (gr: Record<string, unknown>[], g: Record<string, unknown>) => { const o = gr.find((x) => x.type === "mascot" && x !== g && typeof x.prop === "string" && TASTE[x.prop as string]); return o ? TASTE[o.prop as string] : (g._mind as string | undefined) ?? "burger"; };
/** Por dónde empieza la variedad de gestos de este vídeo (Attitudes.VARIANTS). Igual en Python: foley.variety_seed. */
export const varietySeed = (b: { head?: string; hi?: string } | undefined): number => [...`${b?.head ?? ""}${b?.hi ?? ""}`].reduce((a, c) => a + c.charCodeAt(0), 0) % 97;
/** Gestos que solo valen si los hacen los DOS a la vez (24-12-2026): si uno choca los cinco o da la mano, el otro también. */
const TOGETHER = new Set(["high_five", "handshake"]);
const person3d = (gr: Record<string, unknown>[], bt: number, grAll?: Record<string, unknown>[]) => {
  const g0 = gr.find((x) => x.type === "mascot" && !isCast(x.who) && (x.look === "3d" || (x.who === "earl" && x.look !== "2d"))); if (!g0) return null;
  const both = !grAll && gr.find((x) => x !== g0 && x.type === "mascot" && TOGETHER.has(String(x.pose))), g = both ? { ...g0, pose: both.pose } : g0;   // Earl en 3D por defecto en escenarios 3D (Luis, 11-12-2026)
  const mv = g.move as [number, number] | undefined, md = (g.move_s as number) ?? 1.6, k = Math.min(1, Math.max(0, bt / md));
  const fx = mv ? mv[0] + (mv[1] - mv[0]) * (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2) : ((g.x as number) ?? 0.5);
  const sp = asSpill({ pose: (g.pose as string) ?? "stand", spill: g.spill as string | undefined });   // `slip`, `trip`, `faint`…: una caída, y de qué clase (Spills.ts)
  return { dance: g.dance as string | undefined, nth: g._nth as number | undefined, vs: g._vs as number | undefined, fx, pose: useAs(sp.pose, g.prop as string | undefined), spill: sp.spill, thing: g.thing as string | undefined, side: g.side as number | undefined, mood: (g.mood as string) ?? "smug", state: (g.state as string | undefined) ?? (g._other ? undefined : BUZZ.state ?? undefined), hics: g._other ? undefined : true /* fumado o borracho (Tipsy.ts): lo dice la historia, o el guion a mano */, prop: (g.prop as string | undefined) ?? (g._prop as string | undefined) ?? ({ drink: (g._mind as string | undefined) ?? "water", eat: tasteOf(grAll ?? gr, g), throw: "ball", phone: "smartphone", call: "smartphone", give: "cash", pay: "cash", write: "notepad", hammer: "hammer" } as Record<string, string>)[String(g.pose)], bt, size: g.size as number | undefined, outfit: g.outfit as Outfit | undefined,
    does: g.does as string | undefined, path: g.path as [number, number][] | undefined, dur: g.move_s as number | undefined, fixed: !!mv, evenly: (grAll ?? gr).filter((x) => x.type === "mascot" && (x.pose === "walk" || x.pose === "run")).length > 1 || undefined,
    take: g.take as string | undefined, belly: g.belly as number | [number, number] | undefined, hat: g.hat as string | undefined, think: g.think as string | undefined, ride: g.ride as string | undefined, scale: typeof g.scale === "number" ? g.scale : undefined, up: typeof g.up === "number" ? g.up : undefined, lights: !!g.lights, pole: !!g.pole, holds: !!g.holds, dir: typeof g.dir === "number" ? g.dir : undefined, sign: g.sign as string | undefined,
    pov: !!g.pov, sides: g.sides as { left: string; right: string; talk?: string } | undefined, glance: g.glance as string | undefined,
    mark: g.mark as boolean | undefined, pants: g.pants as string | undefined, gait: g.gait as string | undefined, fly: g.fly as string | undefined,   // discoteca (21-12-2026): pantalón manchado y andar de pato
    cues: g.cues as [number, string][] | undefined, listen: g.listen as [number, string][] | undefined, pauses: g.pauses as number[] | undefined };   // gestos que entienden la frase (gestures.py, 20-12-2026)
};
// personaje secundario (cast: secondary, 14-12-2026): gráfico mascota con who "secondary", siempre en 3D
export const CAST2 = ["secondary", "dad", "mom", "brother", "sister", "girlfriend", "dog", "cat", "cop", "boss", "doctor", "cashier", "loretta", "mei", "grandma", "mocker", "santa", "margaret"];   // + reparto nuevo 19-12-2026, burlón 20-12-2026   // familia y mascotas: 18-12-2026
// 21-12-2026 (Luis: «aparecen dos personajes»): dos guiones escribieron `who: "gary"` en vez de `secondary`; al no estar en la lista salía
// el muñeco plano 2D del canal antiguo al lado de Earl en plena escena 3D. El nombre propio es un alias del secundario.
export const WHO_ALIAS: Record<string, string> = { gary: "secondary", neighbor: "secondary" };
export const castWho = (w: unknown): string => WHO_ALIAS[String(w).toLowerCase()] ?? String(w);
const isCast = (w: unknown): boolean => CAST2.includes(castWho(w));
// Reacciones de fondo (18-12-2026): si el guion no da pose al acompañante (familia, Gary, mascotas), reacciona solo al gesto del
// protagonista, un cuarto de segundo después (el tiempo de la reacción en los dibujos): se asusta con él, se tapa la cara, celebra…
const REACT: Record<string, [string, string]> = {
  fall: ["recoil", "shock"], jump: ["cheer", "happy"], dance: ["dance", "happy"],
  nod: ["look", "happy"], shake_head: ["shrug", "sad"],
  panic: ["recoil", "shock"], recoil: ["facepalm", "smug"], cheer: ["cheer", "happy"], point: ["look", "smug"], facepalm: ["shrug", "smug"],
  shrug: ["facepalm", "angry"], plead: ["cross_arms", "smug"], run: ["panic", "shock"], think: ["look", "smug"], wave: ["wave", "happy"],
  // 23-12-2026: el acompañante solo reaccionaba a 13 de las 49 acciones; con las demás se quedaba de pie mirando a cámara
  punch: ["recoil", "scared"], scream: ["cover", "scared"], laugh: ["laugh", "happy"], kiss: ["recoil", "shock"], hug: ["hug", "love"], lie: ["look", "confused"],
  eat: ["look", "disgust"], drink: ["cross_arms", "angry"], sneak: ["point", "angry"], hide: ["look", "confused"], flex: ["facepalm", "bored"],
  clap: ["cheer", "happy"], thumbs_up: ["thumbs_up", "happy"], throw: ["recoil", "shock"], grab: ["recoil", "angry"], give: ["grab", "happy"],
  cross_arms: ["plead", "sad"], sit: ["look", "neutral"], kneel: ["recoil", "shock"], shiver: ["look", "confused"], salute: ["salute", "smug"],
  stretch: ["look", "bored"], spin: ["clap", "happy"], bow: ["clap", "happy"], cover: ["point", "smug"], clench: ["recoil", "scared"], phone: ["cross_arms", "bored"],
  high_five: ["high_five", "happy"], handshake: ["handshake", "happy"], whisper: ["look", "shock"], shove: ["recoil", "scared"], shake: ["recoil", "shock"], pat: ["stand", "happy"],
  hands_up: ["point", "angry"], inspect: ["look", "confused"], work: ["look", "confused"], hammer: ["cover", "scared"], finger_pull: ["recoil", "shock"], zip: ["look", "confused"],
  write: ["look", "confused"], pull: ["pull", "angry"], walk: ["look", "neutral"], open_door: ["look", "confused"], stand_up: ["look", "neutral"], hang: ["point", "shock"],
};
const person3d2 = (gr: Record<string, unknown>[], bt: number) => {
  const hero = gr.find((x) => x.type === "mascot" && !isCast(x.who));
  // con una reacción extrema del protagonista (take) el acompañante reacciona a eso antes que a la pose (19-12-2026)
  const tk = hero?.take ? String(hero.take) : "";
  const r = tk ? (REACT_TAKE[tk] ?? ["recoil", "shock"]) : REACT[String(hero?.pose ?? "")];
  return person3d(gr.filter((x) => isCast(x.who)).map((x) => ({ ...x, who: "earl", look: "3d", _other: true, listen: hero?.cues,   // asiente en los golpes de la frase del protagonista
    ...(TOGETHER.has(String(hero?.pose)) ? { pose: hero!.pose, mood: x.mood ?? "happy" } : x.pose === undefined && r ? { pose: r[0], mood: x.mood ?? r[1] } : {}) })), TOGETHER.has(String(hero?.pose)) ? bt : x0(gr, bt), gr);
};
const REACT_TAKE: Record<string, [string, string]> = { heart_eyes: ["facepalm", "disgust"], money_eyes: ["shrug", "smug"], steam: ["recoil", "scared"], fire_ears: ["recoil", "shock"],
  angel: ["cheer", "happy"], devil: ["recoil", "scared"], tiny: ["point", "smug"], float: ["wave", "shock"] };
const x0 = (gr: Record<string, unknown>[], bt: number) => gr.some((x) => isCast(x.who) && x.pose === undefined) ? bt - 0.25 : bt;
const who2Of = (gr: Record<string, unknown>[]) => { const g = gr.find((x) => x.type === "mascot" && isCast(x.who)); return g ? castWho(g.who) : undefined; };
const personSize = (gr: Record<string, unknown>[]) => (gr.find((g) => g.type === "mascot")?.size as number | undefined) ?? EARL_SIZE;
import { asSpill, coverLead, spillSide } from "./Spills";
import { COMEDY_SETS } from "./ComedySets";
import { Impact } from "./Impact";
import { burstFor, BURST_S } from "./Particles";
import { headlineBand, hasPlaque, protectTitle } from "./HeadlineBand";
import { has, cutFix } from "./upgrades";
import { isCoon, type Outfit, personOnSet, POSE_ALIAS, Toon3D } from "./Toon3D";
import { Portrait } from "./Portrait";
import type { PhoneSay } from "./PhoneHand";
import { FilmTag, PingCard, type Film, type Ping } from "./PhoneFilm";

/* ============================================================================================
 * Estilo «infografía» (Mayday Atlas, 25-11-2026): gráficos planos + titular cinético que
 * cambia cada 2–3 s, como los explicativos virales de mapas y datos.
 *  - Cada escena es una lista de «beats»; el motor (timeline.py) fija `at` (s) a partir de la
 *    palabra `on` de la narración, así el titular cambia justo cuando la voz lo dice.
 *  - El gráfico de un beat persiste hasta que otro beat lo cambia (o lo quita con null).
 *  - Paleta fija: marino/pizarra, amarillo = clave, rojo = peligro, azul hielo = frío/agua.
 * ========================================================================================== */

const SW = 1080, SH = 1920;
const GY = 1190;                                   // línea del suelo cuando hay `ground`
const AREA = { x0: 60, y0: 640, x1: 1020, y1: 1400 };   // región del gráfico (fuera de la UI de Shorts)
export const TONES: Record<InfoTone, string> = { white: "#ffffff", yellow: "#ffcf3a", red: "#ff5a4a", ice: "#a9dcff", green: "#5fe08a", grey: "#9aa6b2" };
const tone = (t: string | undefined, d: InfoTone = "white") => TONES[(t ?? d) as InfoTone] ?? t ?? TONES[d];
const FONT: React.CSSProperties = { fontFamily: "Montserrat", fontWeight: 900, textTransform: "uppercase", letterSpacing: 1 };
const SHADOW = "0 6px 22px rgba(0,0,0,.55), 0 2px 0 rgba(0,0,0,.35)";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const COUNTRIES = (feature(countries50 as any, (countries50 as any).objects.countries) as any).features as any[];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const COAST110 = feature(countries110 as any, (countries110 as any).objects.land) as any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const COUNTRIES110 = (feature(countries110 as any, (countries110 as any).objects.countries) as any).features as any[];   // costa simplificada: el halo de la plataforma con 50m costaba ~0,7 s/fotograma

// --------------------------------------------------------------------------------- fondos
export const INFO_BGS = ["navy", "slate", "night", "dark", "ice", "dusk", "fog", "paper", "storm", "pink_burst", "yellow_burst", "red", "green", "sea", "beach", "purple", "set_river", "set_suburb", "set_corn", "set_airport", "set_whitehouse", "set_launch", "set_nursery", "set_living", "set_highway", "set_forest"] as const;
const LIGHT = new Set(["paper", "ice", "yellow_burst", "beach"]);   // fondos claros: texto oscuro
const BG: Record<string, [string, string]> = {
  navy: ["#132033", "#080d15"], slate: ["#a3aab3", "#5c636c"], night: ["#0d1119", "#05070b"],
  dark: ["#1b1f25", "#0c0e11"], ice: ["#d9e3ec", "#9fb2c3"], dusk: ["#3a3550", "#14121d"], fog: ["#b9bec4", "#7d848c"], paper: ["#fbfaf7", "#ecebe6"], storm: ["#2a3038", "#111418"],
  // humor (Mayday Mike, 10-12-2026)
  pink_burst: ["#ff7eb3", "#ff5c9e"], yellow_burst: ["#ffd84a", "#ffc21a"], red: ["#c8323c", "#8e1f28"], green: ["#2f8f4e", "#1d6a37"],
  sea: ["#3fa9e6", "#0f5e9c"], beach: ["#8fd3ff", "#bfe7ff"], purple: ["#6a4bc4", "#3e2a80"],
  // escenarios dibujados (ComedySets.tsx): el degradado solo se ve un instante; encima va el decorado
  set_river: ["#7ec4f0", "#d7efff"],
  set_suburb: ["#7ec4f0", "#d7efff"],
  set_corn: ["#7ec4f0", "#d7efff"],
  set_airport: ["#7ec4f0", "#d7efff"],
  set_whitehouse: ["#7ec4f0", "#d7efff"],
  set_launch: ["#7ec4f0", "#d7efff"],
  set_nursery: ["#7ec4f0", "#d7efff"],
  set_living: ["#7ec4f0", "#d7efff"],
  set_highway: ["#7ec4f0", "#d7efff"],
  set_forest: ["#7ec4f0", "#d7efff"],
  toon_suburb: ["#7ec4f0", "#d7efff"],
  toon_river: ["#93b4cc", "#e8d2a8"],
  toon_driveway: ["#7ec4f0", "#d7efff"],
  toon_locked: ["#7ec4f0", "#d7efff"],
  toon_cornroad: ["#7ec4f0", "#d7efff"],
  toon_nursery: ["#7ec4f0", "#d7efff"],
  toon_corn: ["#7ec4f0", "#d7efff"],
  toon_airport: ["#7ec4f0", "#d7efff"],
  toon_whitehouse: ["#7ec4f0", "#d7efff"],
  toon_launch: ["#7ec4f0", "#d7efff"],
  toon_liftoff: ["#7ec4f0", "#d7efff"],
  toon_living: ["#7ec4f0", "#d7efff"],
  toon_highway: ["#7ec4f0", "#d7efff"],
  toon_forest: ["#7ec4f0", "#d7efff"],
  toon_coffee: ["#7ec4f0", "#d7efff"],
  toon_suburb_tip: ["#7ec4f0", "#d7efff"],
  toon_living_tip: ["#7ec4f0", "#d7efff"],
  toon_airport_tip: ["#7ec4f0", "#d7efff"],
  toon_whitehouse_tip: ["#7ec4f0", "#d7efff"],
  toon_liftoff_tip: ["#7ec4f0", "#d7efff"],
  toon_suburb_bow: ["#7ec4f0", "#d7efff"],
  toon_corn_cult: ["#7ec4f0", "#d7efff"],
  toon_corn_temple: ["#7ec4f0", "#d7efff"],
  toon_corn_left: ["#7ec4f0", "#d7efff"],
  toon_highway_cult: ["#7ec4f0", "#d7efff"],
  toon_whitehouse_cult: ["#7ec4f0", "#d7efff"],
  toon_coffee_survey: ["#7ec4f0", "#d7efff"],
  toon_living_captcha: ["#7ec4f0", "#d7efff"],
  toon_living_robot: ["#7ec4f0", "#d7efff"],
  toon_suburb_bots: ["#7ec4f0", "#d7efff"],
  toon_whitehouse_bots: ["#7ec4f0", "#d7efff"],
  toon_whitehouse_ask: ["#7ec4f0", "#d7efff"],
  toon_whitehouse_study: ["#7ec4f0", "#d7efff"],
  toon_living_toast: ["#7ec4f0", "#d7efff"],
  toon_gas: ["#7ec4f0", "#d7efff"],
  toon_gas_found: ["#7ec4f0", "#d7efff"],
  toon_bowling: ["#7ec4f0", "#d7efff"],
  toon_laundro: ["#7ec4f0", "#d7efff"],
  toon_rodeo: ["#7ec4f0", "#d7efff"],
  toon_rodeo_count: ["#7ec4f0", "#d7efff"],
  toon_rodeo_found: ["#7ec4f0", "#d7efff"],
  toon_xmasyard: ["#0b1430", "#2a3a6a"],
  toon_xmasyard_wrap: ["#0b1430", "#2a3a6a"],
  toon_xmasyard_on: ["#0b1430", "#2a3a6a"],
  toon_xmasyard_blackout: ["#0b1430", "#2a3a6a"],
  toon_xmasyard_prize: ["#0b1430", "#2a3a6a"],
  toon_substation: ["#0b1430", "#2a3a6a"],
  toon_hardware: ["#7ec4f0", "#d7efff"],
  toon_checkout: ["#7ec4f0", "#d7efff"],
  toon_checkout_unexpected: ["#7ec4f0", "#d7efff"],
  toon_checkout_alarm: ["#7ec4f0", "#d7efff"],
  toon_lot: ["#7ec4f0", "#d7efff"],
  toon_dmv: ["#7ec4f0", "#d7efff"],
  toon_dmv_wait: ["#7ec4f0", "#d7efff"],
  toon_heaven: ["#f6c8e0", "#fff2d0"],
  toon_cabin: ["#7ec4f0", "#d7efff"],
  toon_cabin_war: ["#7ec4f0", "#d7efff"],
  toon_baggage: ["#7ec4f0", "#d7efff"],
  toon_baggage_row: ["#7ec4f0", "#d7efff"],
  toon_hoa: ["#7ec4f0", "#d7efff"],
  toon_hoa_spy: ["#f0a87e", "#ffe2c8"],
  toon_hoa_paved: ["#7ec4f0", "#d7efff"],
  toon_clubhouse: ["#7ec4f0", "#d7efff"],
  toon_clubhouse_fines: ["#7ec4f0", "#d7efff"],
  toon_carwash: ["#7ec4f0", "#d7efff"],
  toon_carwash_wax: ["#7ec4f0", "#d7efff"],
  toon_washlot: ["#7ec4f0", "#d7efff"],
  toon_washlot_scan: ["#7ec4f0", "#d7efff"],
  toon_washlot_bill: ["#7ec4f0", "#d7efff"],
  toon_washlot_mud: ["#7ec4f0", "#d7efff"],
  toon_curb: ["#0b1430", "#2a3a6a"],
  toon_curb_denied: ["#0b1430", "#2a3a6a"],
  toon_curb_welcome: ["#0b1430", "#2a3a6a"],
  toon_curb_cops: ["#0b1430", "#2a3a6a"],
  toon_attic: ["#7a5a36", "#b08a5a"],
  toon_attic_plate: ["#7a5a36", "#b08a5a"],
  toon_saucerlot: ["#0b1430", "#2a3a6a"],
  toon_saucerlot_film: ["#0b1430", "#2a3a6a"],
  toon_saucerlot_owner: ["#0b1430", "#2a3a6a"],
  toon_stash: ["#6a7484", "#9aa8b8"],
  toon_stash_tax: ["#6a7484", "#9aa8b8"],
  toon_stash_raid: ["#6a7484", "#9aa8b8"],
  toon_lot_swat: ["#7ec4f0", "#d7efff"],
  toon_garage: ["#7ec4f0", "#d7efff"],
  toon_garage_captcha: ["#7ec4f0", "#d7efff"],
  toon_garage_robot: ["#7ec4f0", "#d7efff"],
  toon_trailer: ["#7ec4f0", "#d7efff"],
  toon_trailer_bots: ["#7ec4f0", "#d7efff"],
  toon_mall: ["#7ec4f0", "#d7efff"],
  toon_mall_bots: ["#7ec4f0", "#d7efff"],
  toon_oval: ["#7ec4f0", "#d7efff"],
  toon_oval_ask: ["#7ec4f0", "#d7efff"],
  toon_oval_study: ["#7ec4f0", "#d7efff"],
  toon_kitchen: ["#7ec4f0", "#d7efff"],
  toon_kitchen_toast: ["#7ec4f0", "#d7efff"],
};

const Background: React.FC<{ bg: string; ground: boolean; t: number; uid: string }> = ({ bg, ground, t, uid }) => {
  const [a, b] = BG[bg] ?? (bg.startsWith("toon_") ? ["#7ec4f0", "#d7efff"] : BG.navy);   // escenarios del kit (KitSets.ts): mismo degradado que los 3D
  return <g>
    <defs>
      <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={a} /><stop offset={ground ? 0.62 : 1} stopColor={b} /></linearGradient>
      <radialGradient id={`${uid}-vig`} cx="0.5" cy="0.48" r="0.78"><stop offset="0.55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity={bg === "paper" ? 0.08 : 0.5} /></radialGradient>
    </defs>
    <rect width={SW} height={SH} fill={`url(#${uid}-bg)`} />
    <ComedyLayer bg={bg} t={t} />
    {COMEDY_SETS[bg] ? React.createElement(COMEDY_SETS[bg], { t }) : null}
    {bg === "night" ? [...Array(70)].map((_, i) => <circle key={i} cx={rand(i) * SW} cy={rand(i + 99) * (ground ? GY : SH)} r={1 + rand(i + 7) * 2.2} fill="#fff"
      opacity={0.25 + 0.35 * Math.abs(Math.sin(t * (0.6 + rand(i + 3)) + i))} />) : null}
    {ground ? <g>
      <rect x={0} y={GY} width={SW} height={SH - GY} fill="#1d1e20" />
      <rect x={0} y={GY - 3} width={SW} height={6} fill="#000" opacity={0.25} />
      {[...Array(160)].map((_, i) => <circle key={i} cx={rand(i + 300) * SW} cy={GY + 8 + rand(i + 500) * (SH - GY)} r={1.2 + rand(i + 700) * 2} fill="#3a3b3e" opacity={0.7} />)}
    </g> : null}
    {bg === "fog" ? [...Array(9)].map((_, i) => {   // bancos de niebla que pasan despacio (delante y detrás)
      const w = 700 + rand(i + 200) * 600; const x = ((rand(i + 201) * (SW + w) + t * (25 + rand(i + 202) * 35)) % (SW + w)) - w;
      return <ellipse key={`f${i}`} cx={x + w / 2} cy={300 + rand(i + 203) * 1300} rx={w / 2} ry={110 + rand(i + 204) * 120} fill="#e8ecef" opacity={0.18 + 0.12 * Math.sin(t * 0.4 + i)} />; }) : null}
    {bg === "storm" ? <g>{[...Array(90)].map((_, i) => { const x = (rand(i + 400) * (SW + 300) + t * 220) % (SW + 300) - 150; const y = (rand(i + 401) * SH + t * (1400 + rand(i + 402) * 500)) % SH;
        return <line key={`rn${i}`} x1={x} y1={y} x2={x - 22} y2={y + 70} stroke="#9fb3c8" strokeWidth={2.5} opacity={0.35} />; })}
      {(() => { const c = t % 3.7; const on = c > 3.2 && (c < 3.28 || (c > 3.36 && c < 3.42)); return on ? <rect width={SW} height={SH} fill="#dfe8ff" opacity={0.45} /> : null; })()}</g> : null}
    {/* motas a contraluz: el plano nunca está muerto */}
    {[...Array(44)].map((_, i) => { const x = (rand(i + 40) * SW + t * (18 + rand(i + 41) * 30)) % SW; const y = (rand(i + 42) * SH - t * (10 + rand(i + 43) * 18) + SH * 9) % SH;
      return <circle key={`m${i}`} cx={x} cy={y} r={2 + rand(i + 44) * 4} fill="#fff" opacity={0.1 + 0.1 * Math.sin(t * 2 + i)} />; })}
    <rect width={SW} height={SH} fill={`url(#${uid}-vig)`} />
  </g>;
};

// --------------------------------------------------------------------------------- texto
function wrap(s: string, max: number): string[] {
  const out: string[] = [];
  for (const part of s.split("\n")) {
    let l = "";
    for (const w of part.split(" ")) { if ((l + " " + w).trim().length > max && l) { out.push(l); l = w; } else l = (l + " " + w).trim(); }
    if (l) out.push(l);
  }
  return out;
}

/** Líneas que ocupa el titular del beat (para saber hasta dónde tapa: Toon3D apaga los letreros que quedan debajo). */
export const titleRows = (b: InfoBeat): number => (b.pre ? wrap(b.pre.toUpperCase(), 22).length : 0) + (b.head ? wrap(b.head.toUpperCase(), 14).length : 0) + (b.hi ? wrap(b.hi.toUpperCase(), 14).length : 0);

const Line: React.FC<{ s: string; size: number; color: string; q: number; i: number; light?: boolean }> = ({ s, size, color, q, i, light }) => {
  const k = EASE.out(clamp(q * 1.6 - i * 0.18));
  const fs = Math.min(size, Math.floor(1320 / Math.max(4, s.length)));
  return <div style={{ ...FONT, fontSize: fs, lineHeight: 1.04, color, textShadow: light ? "0 3px 0 rgba(0,0,0,.08)" : SHADOW, opacity: k, transform: `translateY(${(1 - k) * 46}px) scale(${0.9 + 0.1 * k})` }}>{s}</div>;
};

const Headline: React.FC<{ b: InfoBeat; tag?: string; bt: number; out: number; light?: boolean; cover?: boolean; protect?: boolean }> = ({ b, tag, bt, out, light, cover, protect }) => {
  const W0 = light ? "#1b1f25" : "#fff"; const Y0 = light ? "#d99a00" : TONES.yellow;
  const tn = (t: string | undefined, d: "w" | "y") => (t === "white" && light ? W0 : t === "yellow" && light ? Y0 : t ? tone(t) : d === "w" ? W0 : Y0);
  const q = clamp(bt / 0.5);
  const pre = b.pre ? wrap(b.pre.toUpperCase(), 22) : [];
  const head = b.head ? wrap(b.head.toUpperCase(), 14) : [];
  const hi = b.hi ? wrap(b.hi.toUpperCase(), 14) : [];
  const sub = b.sub ? wrap(b.sub.toUpperCase(), 20) : [];
  const pill = EASE.out(clamp(bt / 0.3));
  const rows = pre.length + head.length + hi.length;
  const cap = rows >= 3 ? 290 / rows : Infinity;
  let i = 0;
  // velo oscuro detrás del titular (15-12-2026: la revisión rechazó 2 pruebas de Rocco por titulares encima de rótulos del escenario 3D,
  // «DEPARTMENT OF MOTOR VEHICLES», «BURGER BARN»): el titular se lee siempre, sin tapar al personaje (acaba antes de su cabeza)
  const band = protect ? headlineBand(rows, !!tag, !!cover) : undefined;
  const veil = !light && rows ? <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 380 + rows * 120,
    background: "linear-gradient(180deg, rgba(10,12,18,.0) 0%, rgba(10,12,18,.55) 22%, rgba(10,12,18,.5) 62%, rgba(10,12,18,0) 100%)", ...band }} /> : null;
  return <div style={{ position: "absolute", inset: 0, opacity: out }}>
    {veil}
    {tag ? <div style={{ position: "absolute", top: 268, width: "100%", display: "flex", justifyContent: "center" }}>
      <div style={{ ...FONT, fontWeight: 800, fontSize: 30, color: "#111", background: "#ffcf3a", borderRadius: 40, padding: "8px 30px", letterSpacing: 2,
        transform: `scale(${0.85 + 0.15 * pill})`, boxShadow: "0 4px 16px rgba(0,0,0,.35)" }}>{tag.toUpperCase()}</div>
    </div> : null}
    <div style={{ position: "absolute", top: cover && !tag ? 303 : 350, left: 40, right: 40, textAlign: "center", transform: `translateY(${4 * Math.sin(bt * 1.6)}px) scale(${1 + 0.012 * Math.sin(bt * 2.1)})` }}>
      {pre.map((s) => <Line key={`p${s}`} s={s} size={58} color={W0} q={q} i={i++} light={light} />)}
      {head.map((s) => <Line key={`h${s}`} s={s} size={Math.min(cap, pre.length ? 104 : cover ? 139 : 118)} color={tn(b.tone, "w")} q={q} i={i++} light={light} />)}
      {hi.map((s) => <Line key={`x${s}`} s={s} size={Math.min(cap, cover ? 132 : 112)} color={tn(b.hi_tone, "y")} q={q} i={i++} light={light} />)}
    </div>
    {sub.length || b.note ? <div style={{ position: "absolute", top: 1418, left: 60, right: 60, textAlign: "center" }}>
      {sub.map((s, j) => <Line key={`s${s}`} s={s} size={56} color={W0} q={clamp((bt - 0.25) / 0.5)} i={j} light={light} />)}
      {b.note ? <Line s={b.note.toUpperCase()} size={38} color={tn(b.note_tone, "y")} q={clamp((bt - 0.45) / 0.5)} i={0} light={light} /> : null}
    </div> : null}
  </div>;
};

/** Signo que salta sobre la escena («?» de misterio, «!» de alarma): sube con rebote y se balancea. */
const Pop: React.FC<{ s: string; bt: number }> = ({ s, bt }) => {
  const k = clamp(bt / 0.35); const bounce = k < 1 ? 1.25 * Math.sin(k * Math.PI * 0.75) / Math.sin(Math.PI * 0.75) : 1;
  return <div style={{ position: "absolute", top: 640, width: "100%", textAlign: "center", opacity: clamp(bt / 0.1),
    transform: `translateY(${(1 - k) * 80}px) scale(${0.4 + 0.6 * Math.min(1.2, bounce)}) rotate(${6 * Math.sin(bt * 3)}deg)` }}>
    <span style={{ ...FONT, fontSize: 300, color: "#ff3b30", WebkitTextStroke: "14px #fff", paintOrder: "stroke fill", textShadow: "0 12px 30px rgba(0,0,0,.45)" }}>{s}</span>
  </div>;
};

// --------------------------------------------------------------------------------- iconos
const ICON: Record<string, (c: string) => React.ReactNode> = {
  person: (c) => <g fill={c}><circle cx={50} cy={22} r={15} /><path d="M 30 44 Q 30 38 36 38 L 64 38 Q 70 38 70 44 L 70 70 Q 70 76 64 76 L 62 76 L 62 98 L 38 98 L 38 76 L 36 76 Q 30 76 30 70 Z" /></g>,
  plane: (c) => <path fill={c} d="M 8 56 Q 6 48 16 46 L 78 44 Q 94 46 96 54 Q 94 60 80 60 L 16 60 Q 8 60 8 56 Z M 14 46 L 8 24 L 20 24 L 34 46 Z M 44 52 L 60 76 L 70 76 L 62 52 Z" />,
  engine: (c) => <g><circle cx={50} cy={50} r={42} fill="none" stroke={c} strokeWidth={9} />{[0, 1, 2, 3, 4, 5].map((k) => <path key={k} d="M 50 50 L 50 16 Q 62 22 58 44 Z" fill={c} transform={`rotate(${k * 60} 50 50)`} />)}<circle cx={50} cy={50} r={9} fill={c} /></g>,
  ship: (c) => <path fill={c} d="M 6 58 L 94 58 L 82 84 L 18 84 Z M 26 58 L 26 40 L 64 40 L 64 58 Z M 36 40 L 36 26 L 48 26 L 48 40 Z" />,
  house: (c) => <path fill={c} d="M 50 10 L 92 46 L 82 46 L 82 92 L 18 92 L 18 46 L 8 46 Z" />,
  drop: (c) => <path fill={c} d="M 50 6 C 50 6 18 46 18 64 A 32 32 0 0 0 82 64 C 82 46 50 6 50 6 Z" />,
  square: (c) => <rect x={8} y={8} width={84} height={84} rx={14} fill={c} />,
  can: (c) => <g fill={c}><ellipse cx={50} cy={30} rx={38} ry={12} /><path d="M 12 30 L 12 72 A 38 12 0 0 0 88 72 L 88 30 A 38 12 0 0 1 12 30 Z" /><path d="M 12 46 L 88 46 L 88 56 L 12 56 Z" fill="#000" opacity={0.25} /></g>,
  spoon: (c) => <g fill={c}><ellipse cx={50} cy={26} rx={18} ry={22} /><rect x={45} y={44} width={10} height={50} rx={5} /></g>,
  glass: (c) => <g><path d="M 22 8 L 78 8 L 70 94 L 30 94 Z" fill="none" stroke={c} strokeWidth={7} strokeLinejoin="round" /><path d="M 26 52 L 74 52 L 70 90 L 30 90 Z" fill={c} /></g>,
  cookie: (c) => <g><path d="M 50 8 A 42 42 0 0 0 50 92 Z" fill={c} /><path d="M 50 8 A 42 42 0 0 1 50 92" fill="none" stroke={c} strokeWidth={5} strokeDasharray="8 8" opacity={0.6} /><circle cx={34} cy={36} r={5} fill="#000" opacity={0.35} /><circle cx={30} cy={62} r={6} fill="#000" opacity={0.35} /><circle cx={42} cy={76} r={4} fill="#000" opacity={0.35} /></g>,
  train: (c) => <path fill={c} d="M 14 20 Q 14 8 26 8 L 74 8 Q 86 8 86 20 L 86 78 L 14 78 Z M 22 86 L 34 78 L 42 78 L 30 94 Z M 78 86 L 66 78 L 58 78 L 70 94 Z" />,
  car: (c) => <path fill={c} d="M 6 64 L 6 50 L 22 46 L 34 28 L 70 28 L 82 46 L 94 50 L 94 64 Z M 26 64 A 10 10 0 1 0 26.1 64 Z M 74 64 A 10 10 0 1 0 74.1 64 Z" />,
};
export const INFO_ICONS = Object.keys(ICON);

// --------------------------------------------------------------------------------- gráficos
type G = InfoGraphic & Record<string, any>;   // eslint-disable-line @typescript-eslint/no-explicit-any
interface GP { g: G; prev: G | null; bt: number; rt: number; dur: number; t: number; uid: string }

const Dust: React.FC<{ x: number; y: number; t0: number; t: number; big?: boolean }> = ({ x, y, t0, t, big }) => {
  const a = t - t0; if (a < 0 || a > 2.6) return null;
  return <g>{[...Array(big ? 16 : 9)].map((_, i) => { const r = (big ? 40 : 26) + a * (60 + rand(i) * 70); const dx = -a * (90 + rand(i + 5) * 160) - rand(i + 9) * 40;
    return <circle key={i} cx={x + dx} cy={y - r * 0.35 - rand(i + 2) * 20} r={r} fill="#8d8378" opacity={Math.max(0, 0.42 * (1 - a / 2.6))} />; })}</g>;
};

const VehicleG: React.FC<GP> = ({ g, bt, rt, dur, t }) => {
  const len = VEHICLE_LEN[g.vehicle as string] ?? LEN2[g.vehicle as string] ?? 700;
  const sc = (g.scale ?? 1) * Math.min(1.25, 820 / len);
  const motion = (g.motion ?? "still") as string;
  const ground = GY - 52 * sc;
  const T = (g.continue ? rt : bt);
  let x = (g.x ?? 0.5) * SW, y = g.y !== undefined ? g.y * SH : ground, rot = 0, touch = -1, big = false;
  if (motion === "fly") { const u = clamp(T / Math.max(2, dur)); x = SW * (0.42 + 0.16 * EASE.inOut(u)); y = (g.y ?? 0.42) * SH + 10 * Math.sin(t * 1.6); rot = 1.2 * Math.sin(t * 1.1); }
  if (motion === "land") { const D = 2.2; const u = EASE.out(clamp(T / D)); x = SW * (0.3 + 0.22 * u + 0.04 * clamp((T - D) / 3)); y = lerp(SH * 0.36, ground, u); rot = -5 * (1 - u); touch = D * 0.85; }
  if (motion === "crash") { const D = 1.5; const u = EASE.in(clamp(T / D)); x = SW * (0.32 + 0.2 * u); y = lerp(SH * 0.3, ground + 8 * sc, u); rot = 14 * u - 10 * clamp((T - D) / 0.4) + 3; touch = D; big = true; }
  if (motion === "hover") { y = (g.y ?? 0.4) * SH + 14 * Math.sin(t * 2 + x); x += 18 * Math.sin(t * 0.7 + (g.x ?? 0) * 9); }
  if (motion === "drift") { x += (T - dur / 2) * 22; y = (g.y ?? 0.6) * SH + 6 * Math.sin(t * 1.4); rot = 1.5 * Math.sin(t * 1.2); }
  if (motion === "sink") { const u = EASE.inOut(clamp(T / Math.max(2, dur))); y = (g.y ?? 0.6) * SH + 160 * u; rot = 9 * u; }
  if (motion === "still" || motion === "wreck") y += 2 * Math.sin(t * 0.8);
  const shake = touch >= 0 && T > touch && T < touch + 0.5 ? (big ? 14 : 5) * (1 - (T - touch) / 0.5) * Math.sin(T * 90) : 0;
  const wreck = motion === "wreck" || g.damaged;
  const water = motion === "sink" || motion === "drift";
  return <g transform={`translate(0,${shake})`}>
    <defs><filter id={`flat-${g.vehicle}-${wreck ? 1 : 0}`}><feColorMatrix type="saturate" values={wreck ? "0" : "0.12"} />
      <feComponentTransfer><feFuncR type="linear" slope={wreck ? 0.55 : 0.62} intercept={wreck ? 0.22 : 0.34} /><feFuncG type="linear" slope={wreck ? 0.55 : 0.62} intercept={wreck ? 0.22 : 0.35} /><feFuncB type="linear" slope={wreck ? 0.55 : 0.62} intercept={wreck ? 0.23 : 0.37} /></feComponentTransfer></filter></defs>
    {touch >= 0 ? <Dust x={x - 60 * sc} y={ground + 50 * sc} t0={touch} t={T} big={big} /> : null}
    <g transform={`translate(${x},${y}) rotate(${rot}) scale(${g.flip ? -sc : sc},${sc})`} filter={g.color ? undefined : `url(#flat-${g.vehicle}-${wreck ? 1 : 0})`}>
      <Vehicle v={{ type: g.vehicle, x: 0, y: 0, color: g.color } as never} t={t} lit={false} />
    </g>
    {wreck ? [...Array(10)].map((_, i) => { const a = ((t * 0.35 + i / 10) % 1); const air = motion !== "wreck";   // en vuelo el humo sale de la cola y queda atrás
      const sx = air ? x - 330 * sc - a * 520 : x + (rand(i + 60) - 0.5) * 420 * sc + a * 90;
      return <circle key={`sm${i}`} cx={sx} cy={air ? y - 60 * sc - a * 60 + (rand(i + 61) - 0.5) * 40 : y - 40 * sc - a * 520} r={(30 + a * 110) * Math.max(0.6, sc)} fill="#3b3d42" opacity={0.55 * (1 - a) * clamp(T / 0.6)} />; }) : null}
    {wreck && motion === "wreck" ? [...Array(7)].map((_, i) => <rect key={`db${i}`} x={x + (rand(i + 80) - 0.5) * 900 * sc} y={ground + 40 * sc + rand(i + 90) * 30} width={16 + rand(i + 70) * 40} height={8 + rand(i + 71) * 12}
      fill="#8e959c" transform={`rotate(${rand(i + 72) * 60 - 30} ${x} ${ground})`} />) : null}
    {water ? <g><rect x={0} y={(g.y ?? 0.6) * SH + 20 * sc} width={SW} height={SH} fill="#13314b" opacity={0.92} />
      {[...Array(18)].map((_, i) => <path key={i} d={`M ${((i * 90 + t * 40) % (SW + 120)) - 60} ${(g.y ?? 0.6) * SH + 20 * sc + 4} q 22 -10 44 0`} fill="none" stroke="#6fa3c8" strokeWidth={5} opacity={0.6} />)}</g> : null}
    {g.hole ? (() => { const h = g.hole as G; const hx = x + (h.x ?? 0) * sc * 330 * (g.flip ? -1 : 1), hy = y + (h.y ?? 0.4) * sc * 45; const k = clamp((T - (h.start ?? 0.3)) / 0.3);
      return k > 0 ? <g>
        <circle cx={hx} cy={hy} r={(22 + 6 * Math.sin(t * 6)) * Math.max(0.7, sc)} fill="none" stroke="#ff5a4a" strokeWidth={5} opacity={k} />
        <circle cx={hx} cy={hy} r={9 * Math.max(0.7, sc)} fill="#111" opacity={k} />
        {[...Array(14)].map((_, i) => { const a = ((t * 1.6 + i / 14) % 1); const ang = (rand(i + 120) - 0.5) * 1.4 + (h.inward === false ? 0 : Math.PI / 2);
          return <line key={`j${i}`} x1={hx + Math.cos(ang) * 14} y1={hy + Math.sin(ang) * 14} x2={hx + Math.cos(ang) * (30 + a * 120)} y2={hy + Math.sin(ang) * (30 + a * 120)}
            stroke="#a9dcff" strokeWidth={5 * (1 - a) + 1} strokeLinecap="round" opacity={k * (1 - a)} />; })}
        {h.label ? <text x={hx} y={hy + 90} textAnchor="middle" style={FONT} fontSize={30} fill="#ff5a4a" stroke="#000" strokeWidth={6} paintOrder="stroke" opacity={k}>{String(h.label).toUpperCase()}</text> : null}
      </g> : null; })() : null}
  </g>;
};
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

const FILL: Record<string, string> = { yellow: "#f2d02b", red: "#c8322b", purple: "#8e3fc4", blue: "#2f6fd1", green: "#3f9b4f", orange: "#e8812b", grey: "#7b8590", white: "#e9ecef", ice: "#a9dcff", dark: "#1c232c" };
const hex = (c: string) => { const m = /^#?([0-9a-f]{6})$/i.exec(c); const n = m ? parseInt(m[1], 16) : 0; return [n >> 16, (n >> 8) & 255, n & 255]; };
const mix = (a: string, b: string, u: number) => { const [x, y] = [hex(a), hex(b)]; return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * u)).join(",")})`; };
const fillColor = (f: G) => (f.color as string) ?? FILL[f.tone as string] ?? FILL.yellow;

const Blast: React.FC<{ x: number; y: number; a: number; drop: boolean; z: number; big?: boolean }> = ({ x, y, a, drop, z, big }) => {
  const fall = drop ? 0.6 : 0; if (a < 0) return null;
  if (a < fall) { const u = EASE.in(a / fall);   // bomba que cae sobre el punto
    return <g transform={`translate(${x},${y - (1 - u) * 320 / z}) scale(${1.3 / z})`}><ellipse rx={13} ry={26} fill="#555b63" stroke="#000" strokeWidth={3} /><path d="M -12 -20 L 0 -38 L 12 -20 Z" fill="#3a3f45" /></g>; }
  const b = a - fall; const S = (big ? 1.7 : 1) / z;
  return <g transform={`translate(${x},${y}) scale(${S})`}>
    {b < 1.3 ? <g opacity={1 - b / 1.3}>
      <circle r={20 + b * 150} fill="none" stroke="#fff" strokeWidth={10 * (1 - b / 1.3)} />
      {[...Array(10)].map((_, i) => { const an = i * 36 * Math.PI / 180; const r0 = 20 + b * 70, r1 = 40 + b * 130;
        return <line key={i} x1={Math.cos(an) * r0} y1={Math.sin(an) * r0} x2={Math.cos(an) * r1} y2={Math.sin(an) * r1} stroke="#ffcf3a" strokeWidth={8} strokeLinecap="round" />; })}
      <circle r={Math.min(70, 30 + b * 120)} fill="#ff8a2a" /><circle r={Math.min(42, 18 + b * 70)} fill="#ffe07a" />
    </g> : null}
    <circle r={20 + 6 * Math.sin(a * 9)} fill="#ff6a2a" opacity={0.55} /><circle r={10} fill="#ffd04a" />
  </g>;
};

const PlaneGlyph: React.FC<{ c: string }> = ({ c }) => <path fill={c} stroke="#000" strokeOpacity={0.35} strokeWidth={1.5}
  d="M 26 0 L 6 -3 L -6 -22 L -13 -22 L -6 -3 L -18 -2 L -24 -10 L -29 -10 L -25 0 L -29 10 L -24 10 L -18 2 L -6 3 L -13 22 L -6 22 L 6 3 Z" />;

const MapG: React.FC<GP> = ({ g, prev, bt, rt, t, uid }) => {
  const bbox = g.bbox as [number, number, number, number];
  const proj = useMemo(() => geoMercator().fitExtent([[AREA.x0 + 20, AREA.y0 + 20], [AREA.x1 - 20, AREA.y1 - 20]],
    { type: "MultiPoint", coordinates: [[bbox[0], bbox[1]], [bbox[2], bbox[3]]] } as never), [bbox[0], bbox[1], bbox[2], bbox[3]]);
  const path = geoPath(proj);
  // Rendimiento (26-11-2026): los trazados de los países se calculan UNA vez por encuadre (no en cada fotograma) y solo se dibujan
  // los que caen cerca de la pantalla. Antes un mapa costaba ~1,6 s por fotograma; así baja a una fracción.
  const vis = useMemo(() => COUNTRIES.map((f, i) => { const d = path(f) ?? ""; if (!d) return null; const [[x0, y0], [x1, y1]] = path.bounds(f);
    return x1 < -400 || x0 > SW + 400 || y1 < -200 || y0 > SH + 200 ? null : { f, i, d, name: String(f.properties?.name ?? "").toLowerCase() }; })
    .filter(Boolean) as { f: any; i: number; d: string; name: string }[], [proj]);   // eslint-disable-line @typescript-eslint/no-explicit-any
  const shelf = useMemo(() => path(COAST110) ?? "", [proj]);
  const hl = new Set(((g.highlight ?? []) as string[]).map((s) => s.toLowerCase()));
  const relief = g.relief !== false;   // relieve dibujado: plataforma costera + sombreado del terreno (no hay imágenes satélite)
  const fills: Record<string, string> = Object.fromEntries(((g.fills ?? []) as G[]).map((f) => [String(f.country).toLowerCase(), fillColor(f)]));
  const prevFills: Record<string, string> = prev && prev.type === "map" ? Object.fromEntries(((prev.fills ?? []) as G[]).map((f) => [String(f.country).toLowerCase(), fillColor(f)])) : {};
  for (const k of Object.keys(prevFills)) if (!(k in fills) && g.keep_fills !== false) fills[k] = prevFills[k];
  const faces = (g.faces ?? []) as G[];
  const routes = (g.routes ?? (g.route ? [g.route] : [])) as G[];
  const prevRoutes = prev && prev.type === "map" ? ((prev.routes ?? (prev.route ? [prev.route] : [])) as G[]).map((r) => JSON.stringify(r.coords)) : [];
  const cx = (AREA.x0 + AREA.x1) / 2, cy = (AREA.y0 + AREA.y1) / 2;
  const z = 1 + 0.06 * EASE.inOut(clamp(rt / 8)) + (g.zoom ?? 0) * EASE.inOut(clamp(bt / 1.2));
  const fz = (g.focus ? proj(g.focus as [number, number]) : null) ?? [cx, cy];
  const fq = g.focus ? EASE.inOut(clamp(rt / 1.4)) : 0;
  const ox = (cx - fz[0]) * fq, oy = (cy - fz[1]) * fq;
  return <g>
    <defs>
      <linearGradient id={`${uid}-mf`} x1="0" y1="0" x2="0" y2="1">{relief   // con relieve el mapa llena la pantalla, como en los explicativos de mapas
        ? <><stop offset="0.04" stopColor="#fff" stopOpacity="0" /><stop offset="0.14" stopColor="#fff" /><stop offset="0.86" stopColor="#fff" /><stop offset="0.96" stopColor="#fff" stopOpacity="0" /></>
        : <><stop offset="0.25" stopColor="#fff" stopOpacity="0" /><stop offset="0.33" stopColor="#fff" /><stop offset="0.74" stopColor="#fff" /><stop offset="0.82" stopColor="#fff" stopOpacity="0" /></>}</linearGradient>
      <mask id={`${uid}-mm`}><rect width={SW} height={SH} fill={`url(#${uid}-mf)`} /></mask>
      <radialGradient id={`${uid}-oc`} cx="0.5" cy="0.5" r="0.7"><stop offset="0" stopColor="#1b5566" /><stop offset="1" stopColor="#0c2b36" /></radialGradient>
      <filter id={`${uid}-rl`} x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="3" seed="7" result="n" />
        <feDiffuseLighting in="n" lightingColor="#fff" surfaceScale="3.5" result="l"><feDistantLight azimuth="235" elevation="50" /></feDiffuseLighting>
        <feComposite in="l" in2="SourceGraphic" operator="in" result="lit" /><feBlend in="SourceGraphic" in2="lit" mode="multiply" /></filter>
    </defs>
    <g mask={`url(#${uid}-mm)`}>{relief ? <rect x={0} y={0} width={SW} height={SH} fill={`url(#${uid}-oc)`} /> : null}
    <g transform={`translate(${cx + ox},${cy + oy}) scale(${z}) translate(${-cx},${-cy})`}>
      <path d={path(geoGraticule10()) ?? ""} fill="none" stroke="#2a3a4f" strokeWidth={1.2 / z} opacity={0.6} />
      {relief ? <path d={shelf} fill="none" stroke="#4fa3bd" strokeOpacity={0.3} strokeWidth={22 / z} /> : null}
      <g>{vis.map(({ d, i, name }) => { const on = hl.has(name);
        const fc = fills[name]; const pc = prevFills[name] ?? (relief ? "#6b7a5c" : "#2b3542");
        const fill = fc ? mix(pc.startsWith("#") ? pc : "#6b7a5c", fc, EASE.inOut(clamp((bt - 0.1) / 0.8))) : on ? "#3b4a5e" : relief ? "#6b7a5c" : "#2b3542";
        return <path key={i} d={d} fill={fill} stroke={on ? "#ffcf3a" : fc ? "#111" : "#7f8fa3"} strokeOpacity={on ? 0.9 : fc ? 0.8 : 0.55} strokeWidth={(on ? 3 : fc ? 2.2 : 1.6) / z} />; })}</g>
      {relief ? <g opacity={0.85}>{vis.map(({ d, i }) => <path key={`rl${i}`} d={d} fill="url(#tex-terrain)" />)}</g> : null}
      {faces.map((fc, i) => { const f = COUNTRIES.find((c) => String(c.properties?.name ?? "").toLowerCase() === String(fc.country).toLowerCase()); if (!f) return null;
        const [cxx, cyy] = (fc.at ? proj(fc.at as [number, number]) : path.centroid(f)) ?? [0, 0]; const [[x0, y0], [x1, y1]] = path.bounds(f); const sz = Math.max(30, Math.min(140, Math.min(x1 - x0, y1 - y0) * 0.22)) * (fc.scale ?? 1);
        const k = EASE.out(clamp((rt - 0.3) / 0.4)); const ang = fc.mood === "angry" ? 1 : fc.mood === "worried" ? -1 : 0; const blink = (rt % 3.2) > 3.05 ? 0.15 : 1;
        return <g key={`fc${i}`} transform={`translate(${cxx},${cyy}) scale(${k})`}>{[-1, 1].map((sd) => <g key={sd} transform={`translate(${sd * sz * 0.55},0)`}>
          <ellipse rx={sz * 0.38} ry={sz * 0.3 * blink} fill="#fff" stroke="#000" strokeWidth={sz * 0.06} /><circle cx={sd * -sz * 0.06} cy={sz * 0.04} r={sz * 0.14 * blink} fill={fc.mood === "angry" ? "#c00" : "#111"} />
          {ang ? <line x1={-sz * 0.42} y1={-sz * (0.42 + 0.14 * ang * -sd)} x2={sz * 0.42} y2={-sz * (0.42 - 0.14 * ang * -sd)} stroke="#000" strokeWidth={sz * 0.12} strokeLinecap="round" /> : null}
        </g>)}
          <path d={fc.mood === "happy" ? `M ${-sz * 0.3} ${sz * 0.55} Q 0 ${sz * 0.85} ${sz * 0.3} ${sz * 0.55}` : `M ${-sz * 0.3} ${sz * 0.7} Q 0 ${sz * 0.5} ${sz * 0.3} ${sz * 0.7}`} fill="none" stroke="#000" strokeWidth={sz * 0.09} strokeLinecap="round" />
        </g>; })}
      {((g.labels ?? []) as G[]).map((l, i) => { const p = proj([l.lon, l.lat]); return p ? <text key={`l${i}`} x={p[0]} y={p[1]} textAnchor="middle" style={FONT} fontSize={28 / z}
        fill="#7f8fa3" opacity={clamp((rt - 0.3) / 0.5)}>{String(l.text).toUpperCase()}</text> : null; })}
      {routes.map((r, i) => {
        const d = path({ type: "LineString", coordinates: r.coords } as never) ?? ""; if (!d) return null;
        const old = prevRoutes.includes(JSON.stringify(r.coords));
        const T = old ? rt + 10 : bt;
        const q = r.draw === false ? 1 : EASE.inOut(clamp((T - 0.15) / (r.seconds ?? 2.0)));
        const L = getLength(d); const c = tone(r.tone, "yellow");
        const at = Math.max(0.5, L * q); const p = getPointAtLength(d, at); const tg = getTangentAtLength(d, at);
        return <g key={`r${i}`}>
          <mask id={`${uid}-rm${i}`}><path d={d} fill="none" stroke="#fff" strokeWidth={30} strokeDasharray={`${L * q} ${L + 10}`} /></mask>
          <path d={d} fill="none" stroke={c} strokeWidth={(r.width ?? 7) / z} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={r.dashed ? `${16 / z} ${12 / z}` : undefined} mask={`url(#${uid}-rm${i})`}
            style={{ filter: `drop-shadow(0 0 ${6 / z}px ${c})` }} />
          {r.icon && r.icon !== "none" && q > 0.01 && p && tg ? <g transform={`translate(${p.x},${p.y}) rotate(${Math.atan2(tg.y, tg.x) * 180 / Math.PI}) scale(${1.5 / z})`}>
            {r.icon === "plane" ? <PlaneGlyph c={c} /> : <circle r={10} fill={c} stroke="#000" strokeWidth={2} />}</g> : null}
        </g>;
      })}
      {((g.arrows ?? []) as G[]).map((r, i) => {   // flechas curvas de ataque/ruta con punta
        const a = proj(r.from as [number, number]), b = proj(r.to as [number, number]); if (!a || !b) return null;
        const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1]; const bend = (r.bend ?? 0.35);
        const d = `M ${a[0]} ${a[1]} Q ${mx - dy * bend} ${my + dx * bend} ${b[0]} ${b[1]}`;
        const old = prev && prev.type === "map" && ((prev.arrows ?? []) as G[]).some((o) => JSON.stringify(o.from) === JSON.stringify(r.from) && JSON.stringify(o.to) === JSON.stringify(r.to));
        const q = old ? 1 : EASE.inOut(clamp((bt - 0.15 - (r.delay ?? 0)) / (r.seconds ?? 1.2))); if (q <= 0) return null;
        const L = getLength(d); const at = Math.max(0.5, L * q); const p = getPointAtLength(d, at); const tg = getTangentAtLength(d, at); const c = (r.color as string) ?? FILL[r.tone as string] ?? FILL.purple;
        const w = (r.width ?? 12) / z;
        return <g key={`a${i}`}>
          <path d={d} fill="none" stroke="#000" strokeOpacity={0.35} strokeWidth={w + 6 / z} strokeLinecap="round" strokeDasharray={`${L * q} ${L + 10}`} />
          <path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeDasharray={r.dashed ? `${w * 1.6} ${w * 1.3}` : `${L * q} ${L + 10}`} mask={r.dashed ? `url(#${uid}-am${i})` : undefined} />
          {r.dashed ? <mask id={`${uid}-am${i}`}><path d={d} fill="none" stroke="#fff" strokeWidth={w * 3} strokeDasharray={`${L * q} ${L + 10}`} /></mask> : null}
          {p && tg ? <path d={`M ${w * 2.2} 0 L ${-w * 1.4} ${-w * 1.9} L ${-w * 0.8} 0 L ${-w * 1.4} ${w * 1.9} Z`} fill={c} stroke="#000" strokeOpacity={0.5} strokeWidth={2 / z}
            transform={`translate(${p.x},${p.y}) rotate(${Math.atan2(tg.y, tg.x) * 180 / Math.PI})`} /> : null}
        </g>; })}
      {((g.blasts ?? []) as G[]).map((b, i) => { const p = proj([b.lon, b.lat]); if (!p) return null;
        const old = prev && prev.type === "map" && ((prev.blasts ?? []) as G[]).some((o) => o.lon === b.lon && o.lat === b.lat);
        return <Blast key={`b${i}`} x={p[0]} y={p[1]} a={old ? 9 + t : bt - 0.2 - (b.delay ?? i * 0.25)} drop={!!b.drop} z={z} big={b.big} />; })}
      {((g.tokens ?? []) as G[]).map((tk, i) => { const a = proj([tk.lon, tk.lat]); if (!a) return null; const b = tk.to ? proj(tk.to as [number, number]) : null;
        const u = b ? EASE.inOut(clamp((bt - 0.2) / (tk.seconds ?? 1.5))) : 0; const x = a[0] + ((b?.[0] ?? a[0]) - a[0]) * u, y = a[1] + ((b?.[1] ?? a[1]) - a[1]) * u;
        const k = EASE.out(clamp((rt - 0.15 - i * 0.15) / 0.3)); const c = (tk.color as string) ?? FILL[tk.tone as string] ?? FILL.blue;
        return <g key={`t${i}`} transform={`translate(${x},${y - 3 * Math.sin(t * 3 + i)}) scale(${k / z})`}>
          <circle r={38} fill={c} stroke="#fff" strokeWidth={6} /><circle r={38} fill="none" stroke="#000" strokeOpacity={0.4} strokeWidth={2} />
          <text y={11} textAnchor="middle" style={FONT} fontSize={String(tk.text ?? "").length > 2 ? 22 : 30} fill="#fff">{String(tk.text ?? "").toUpperCase()}</text>
        </g>; })}
      {((g.storms ?? []) as G[]).map((st, i) => { const p = proj([st.lon, st.lat]); if (!p) return null;   // ciclón visto desde arriba
        const R = (st.size ?? 160) / z; const k = EASE.out(clamp((rt - 0.2 - i * 0.2) / 0.6)); const to = st.to ? proj(st.to as [number, number]) : null;
        const u = to ? EASE.inOut(clamp(bt / (st.seconds ?? 4))) : 0; const x = p[0] + ((to?.[0] ?? p[0]) - p[0]) * u, y = p[1] + ((to?.[1] ?? p[1]) - p[1]) * u;
        return <g key={`st${i}`} transform={`translate(${x},${y}) scale(${k}) rotate(${-t * 40})`} opacity={0.9}>
          {[0, 1, 2, 3].map((j) => <path key={j} d={`M 0 0 C ${R * 0.3} ${-R * 0.2} ${R * 0.7} ${-R * 0.1} ${R} ${R * 0.35}`} fill="none" stroke="#eef3f7" strokeWidth={R * 0.22} strokeLinecap="round" opacity={0.55} transform={`rotate(${j * 90})`} />)}
          <circle r={R * 0.5} fill="#eef3f7" opacity={0.35} /><circle r={R * 0.1} fill="#1b5566" />
          {st.label ? <text y={R * 1.35} textAnchor="middle" style={FONT} fontSize={34 / Math.max(z, 0.5) * z} fill="#fff" stroke="#000" strokeWidth={6} paintOrder="stroke" transform={`rotate(${t * 40})`}>{String(st.label).toUpperCase()}</text> : null}
        </g>; })}
      {((g.points ?? []) as G[]).map((pt, i) => {
        const p = proj([pt.lon, pt.lat]); if (!p) return null;
        const wasThere = prev && prev.type === "map" && ((prev.points ?? []) as G[]).some((o) => o.lon === pt.lon && o.lat === pt.lat);
        const T = wasThere ? 9 : bt - 0.2 - i * 0.25; const k = EASE.out(clamp(T / 0.35));
        if (k <= 0) return null; const c = tone(pt.tone, "yellow");
        const sx = cx + ox + (p[0] - cx) * z; const est = String(pt.label ?? "").length * (pt.size ?? 34) * 0.72 + 30;   // posición real en pantalla
        let side = pt.side ?? "right";
        if (side === "right" && sx + est > SW - 40) side = sx - est > 40 ? "left" : "up";
        if (side === "left" && sx - est < 40) side = sx + est < SW - 40 ? "right" : "up";
        if ((side === "up" || side === "down") && (sx - est / 2 < 30 || sx + est / 2 > SW - 30)) side = sx < SW / 2 ? "right" : "left";
        const lx = side === "right" ? 22 : side === "left" ? -22 : 0, ly = side === "up" ? -26 : side === "down" ? 46 : 10;
        const ring = (T % 1.6) / 1.6;
        return <g key={`p${i}`} transform={`translate(${p[0]},${p[1]}) scale(${1 / z})`} opacity={k}>
          <circle r={12 + ring * 40} fill="none" stroke={c} strokeWidth={4 * (1 - ring)} opacity={1 - ring} />
          <circle r={11 * k} fill={c} stroke="#000" strokeWidth={3} />
          {pt.label ? <text x={lx} y={ly} textAnchor={side === "right" ? "start" : side === "left" ? "end" : "middle"} style={FONT} fontSize={pt.size ?? 34}
            fill={pt.label_tone ? tone(pt.label_tone) : "#fff"} stroke="#000" strokeWidth={6} paintOrder="stroke">{String(pt.label).toUpperCase()}</text> : null}
        </g>;
      })}
    </g></g>
  </g>;
};

const IconsG: React.FC<GP> = ({ g, prev, bt, rt, t }) => {
  const n = Math.max(1, Math.min(400, g.n ?? 1));
  const filled = g.filled ?? n; const lost = g.lost ?? 0;
  const pf = prev && prev.type === "icons" && prev.n === g.n ? (prev.filled ?? prev.n) : 0;
  const cols = n <= 10 ? n : Math.min(20, Math.ceil(Math.sqrt(n * 1.25)));
  const rows = Math.ceil(n / cols);
  const cell = Math.min(n <= 2 ? 400 : n <= 3 ? 250 : n <= 6 ? 190 : n <= 10 ? 150 : 120, 900 / cols, 640 / rows);
  const W = cols * cell, H = rows * cell;
  const x0 = SW / 2 - W / 2, y0 = (g.y ?? 0.58) * SH - H / 2;
  const fillNow = pf + (filled - pf) * EASE.inOut(clamp(bt / Math.max(0.6, Math.min(1.6, 0.12 * Math.abs(filled - pf) + 0.4))));
  const icon = ICON[g.icon ?? "person"] ?? ICON.person;
  const c = tone(g.tone);
  return <g>{[...Array(n)].map((_, i) => {
    const appear = n > 40 ? clamp((rt - (i / n) * 1.2) / 0.12) : EASE.out(clamp((rt - i * 0.06) / 0.3));
    const on = i < fillNow; const isLost = lost > 0 && i >= n - lost && bt > 0.5;
    const col = isLost ? "#4a525c" : on ? c : "#56606c";   // perdido: se apaga en gris y lleva el aspa roja encima
    const bob = n <= 40 ? 3 * Math.sin(t * 2.2 + i * 0.9) : 0; const breath = n <= 40 && on ? 1 + 0.03 * Math.sin(t * 3 + i) : 1;
    return <g key={i} transform={`translate(${x0 + (i % cols) * cell + cell * 0.08},${y0 + Math.floor(i / cols) * cell + cell * 0.08 + bob}) scale(${(cell * 0.84 / 100) * appear * breath})`} opacity={on || isLost ? 1 : 0.5}>
      {icon(col)}
      {isLost ? <path d="M 10 10 L 90 90 M 90 10 L 10 90" stroke="#ff3b30" strokeWidth={14} strokeLinecap="round" opacity={clamp((bt - 0.5) / 0.3)} /> : null}
    </g>;
  })}
    {g.label ? <text x={SW / 2} y={y0 + H + 70} textAnchor="middle" style={FONT} fontSize={40} fill="#fff" opacity={clamp((rt - 0.4) / 0.4)}>{String(g.label).toUpperCase()}</text> : null}
  </g>;
};

const CounterG: React.FC<GP> = ({ g, bt }) => {
  const from = g.from ?? 0, to = g.to ?? 0, dec = g.decimals ?? 0;
  const v = from + (to - from) * EASE.out(clamp(bt / (g.seconds ?? 1.6)));
  const s = v.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec });
  const fs = Math.min(230, 1500 / Math.max(3, s.length));
  const y = (g.y ?? 0.55) * SH;
  return <g transform={`translate(${SW / 2},${y + 6 * Math.sin(bt * 2)}) scale(${(0.85 + 0.15 * EASE.out(clamp(bt / 0.4))) * (1 + 0.015 * Math.sin(bt * 4))})`}>
    <text textAnchor="middle" style={FONT} fontSize={fs} fill={tone(g.tone)} y={0}>{s}</text>
    {g.unit ? <text textAnchor="middle" style={FONT} fontSize={52} y={80} fill={tone(g.unit_tone, "yellow")}>{String(g.unit).toUpperCase()}</text> : null}
  </g>;
};

const VersusG: React.FC<GP> = ({ g, bt, rt }) => {
  const a = EASE.out(clamp(rt / 0.4)); const b = g.reveal ? EASE.out(clamp((bt - 0.1) / 0.4)) : 0;
  const strike = g.reveal ? EASE.inOut(clamp((bt - 0.55) / 0.35)) : 0;
  const card = (y: number, h: number, fill: string, op: number) => <rect x={110} y={y} width={860} height={h} rx={26} fill={fill} opacity={op} />;
  const aw = wrap(String(g.a ?? "").toUpperCase(), 16), bw = wrap(String(g.b ?? "").toUpperCase(), 10);
  return <g>
    <g opacity={a} transform={`translate(0,${(1 - a) * 40 + 5 * Math.sin(rt * 1.7)})`}>
      {card(690, 260, "#2a3340", 1)}
      <text x={SW / 2} y={746} textAnchor="middle" style={FONT} fontSize={28} fill="#9aa6b2">{String(g.a_label ?? "Rumor").toUpperCase()}</text>
      {aw.map((s, i) => <text key={i} x={SW / 2} y={826 + i * 68 - (aw.length - 1) * 20} textAnchor="middle" style={FONT} fontSize={62} fill="#fff" opacity={1 - 0.5 * strike}>{s}</text>)}
      {strike > 0 ? <line x1={180} y1={850} x2={180 + 720 * strike} y2={810} stroke="#ff5a4a" strokeWidth={9} strokeLinecap="round" /> : null}
    </g>
    <g opacity={Math.max(0.35 * a, b)}>
      {card(1000, 300, "#3b3618", 0.95)}
      <text x={SW / 2} y={1058} textAnchor="middle" style={FONT} fontSize={30} fill="#ffcf3a">{String(g.b_label ?? "The truth").toUpperCase()}</text>
      {bw.map((s, i) => <text key={i} x={SW / 2} y={1200 + i * 100 - (bw.length - 1) * 40} textAnchor="middle" style={FONT} fontSize={Math.min(130, 1200 / Math.max(3, s.length))}
        fill={tone(g.b_tone, "ice")} opacity={b} transform={`translate(${SW / 2},1170) scale(${0.8 + 0.2 * b}) translate(${-SW / 2},-1170)`}>{s}</text>)}
    </g>
  </g>;
};

const TimelineG: React.FC<GP> = ({ g, prev, bt }) => {   // los puntos laten para que el plano no quede quieto
  const items = (g.items ?? []) as G[];
  const pc = prev && prev.type === "timeline" ? ((prev.items ?? []) as G[]).length : 0;
  const top = 700, gap = Math.min(170, 640 / Math.max(1, items.length - 1 || 1));
  return <g>{items.map((it, i) => {
    const k = i < pc ? 1 : EASE.out(clamp((bt - 0.1 - (i - pc) * 0.45) / 0.4)); const y = top + i * gap;
    const c = tone(it.tone, "yellow");
    return <g key={i} opacity={k} transform={`translate(${(1 - k) * 50},0)`}>
      {i ? <line x1={190} y1={y - gap + 24} x2={190} y2={y - 24} stroke="#ffcf3a" strokeWidth={5} opacity={0.6} /> : null}
      <circle cx={190} cy={y} r={17 + 3 * Math.sin(bt * 4 + i)} fill={c} /><circle cx={190} cy={y} r={17 + ((bt * 30 + i * 9) % 30)} fill="none" stroke={c} strokeWidth={3} opacity={1 - ((bt * 30 + i * 9) % 30) / 30} />
      <text x={240} y={y - 6} style={FONT} fontSize={46} fill={c}>{String(it.date ?? "").toUpperCase()}</text>
      <text x={240} y={y + 46} style={FONT} fontSize={40} fill="#fff">{String(it.label ?? "").toUpperCase()}</text>
    </g>;
  })}</g>;
};

const LAYER: Record<string, string> = { ice: "#c8d6e2", snow: "#e8eef3", rock: "#3a3230", earth: "#4a3b2e", sand: "#1f1f21", water: "#1d4f78", sea: "#173d5c", magma: "#3d2620", air: "transparent", mud: "#4d3d2a", coal: "#1a1a1a" };
const SectionG: React.FC<GP> = ({ g, prev, bt, rt, t }) => {
  const layers = (g.layers ?? []) as G[];
  const tot = layers.reduce((s, l) => s + (l.h ?? 1), 0);
  const y0 = 760, H = 1500 - y0; let y = y0;
  const ys = layers.map((l) => { const a = y; y += H * (l.h ?? 1) / tot; return [a, y]; });
  const m = g.marker as G | undefined; const pool = g.pool as G | undefined;
  const pp = pool && prev?.type === "section" && prev.pool ? (prev.pool as G).depth ?? 0 : 0;
  return <g>
    {layers.map((l, i) => { const k = EASE.out(clamp((rt - i * 0.12) / 0.4)); const [a, b] = ys[i];
      const ridge = i > 0 && g.ridge ? `M 0 ${a} L 300 ${a} L 420 ${a - 120} L 660 ${a - 120} L 780 ${a} L ${SW} ${a} L ${SW} ${b} L 0 ${b} Z` : `M 0 ${a} L ${SW} ${a} L ${SW} ${b} L 0 ${b} Z`;
      return <g key={i} opacity={k}><path d={ridge} fill={LAYER[l.material] ?? l.color ?? "#333"} />
        {l.label ? <text x={SW / 2} y={a + 60 + (i > 0 && g.ridge ? -120 : 0)} textAnchor="middle" style={FONT} fontSize={30} fill={l.material === "ice" || l.material === "snow" ? "#7d8c99" : "#9aa6b2"} opacity={0.9}>{String(l.label).toUpperCase()}</text> : null}</g>; })}
    {pool && ys[pool.layer ?? 0] ? (() => { const [a, b] = ys[pool.layer ?? 0]; const base = g.ridge ? a - 120 : b; const d = (pp + ((pool.depth ?? 0.4) - pp) * EASE.inOut(clamp(bt / 1.8))) * (b - a) * 0.9;
      return <g><path d={`M 420 ${base} L 660 ${base} L ${700 + d * 0.3} ${base - d} L ${380 - d * 0.3} ${base - d} Z`} fill="#2e7fc4" opacity={0.92} />
        {pool.label && d > 30 ? <text x={760} y={base - d / 2} style={FONT} fontSize={30} fill="#a9dcff" opacity={clamp(d / 80)}>{String(pool.label).toUpperCase()}</text> : null}</g>; })() : null}
    {m && ys[m.layer ?? layers.length - 1] ? (() => { const [a, b] = ys[m.layer ?? layers.length - 1]; const cy = (a + b) / 2; const k = EASE.out(clamp((rt - 0.3) / 0.5)); const c = tone(m.tone, "yellow");
      const top = ys[Math.max(0, (m.to_layer ?? (m.layer ?? 1) - 1))][1] - (g.ridge ? 120 : 0);
      return <g opacity={k}><line x1={SW / 2} y1={cy} x2={SW / 2} y2={top + 10} stroke="#ff8a2a" strokeWidth={10} opacity={0.85} />
        <circle cx={SW / 2} cy={cy} r={95 + 8 * Math.sin(t * 3)} fill="#ff8a2a" opacity={0.25} /><circle cx={SW / 2} cy={cy} r={62} fill="#ffa63a" />
        {m.label ? <text x={SW / 2} y={cy + 130} textAnchor="middle" style={FONT} fontSize={32} fill={c}>{String(m.label).toUpperCase()}</text> : null}</g>; })() : null}
  </g>;
};

/** Separador de capítulo en recopilatorios («#2 · FOG»): número enorme con contorno que entra con golpe. */
const ChapterG: React.FC<GP> = ({ g, bt, t }) => {
  const k = EASE.out(clamp(bt / 0.45)); const c = tone(g.tone, "yellow");
  return <g transform={`translate(${SW / 2},1010) scale(${1.3 - 0.3 * k})`} opacity={k}>
    <circle r={230 + 6 * Math.sin(t * 2)} fill="none" stroke={c} strokeWidth={6} opacity={0.35} strokeDasharray="14 18" transform={`rotate(${t * 12})`} />
    <text y={70} textAnchor="middle" style={FONT} fontSize={260} fill="none" stroke={c} strokeWidth={8}>{g.n ?? ""}</text>
    {g.of ? <text y={170} textAnchor="middle" style={FONT} fontSize={36} fill="#9aa6b2">{`OF ${g.of}`}</text> : null}
  </g>;
};

/** Radar con barrido y ecos que se mueven (choques en la niebla, contactos militares). */
const RadarG: React.FC<GP> = ({ g, rt, t, uid }) => {
  const cx = SW / 2, cy = 1010, R = 360; const k = EASE.out(clamp(rt / 0.5)); const sweep = (t * 90) % 360;
  const blips = (g.blips ?? []) as G[];
  return <g opacity={k}>
    <defs><radialGradient id={`${uid}-rd`}><stop offset="0" stopColor="#0f3a2a" /><stop offset="1" stopColor="#06170f" /></radialGradient>
      <linearGradient id={`${uid}-sw`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#5fe08a" stopOpacity="0" /><stop offset="1" stopColor="#5fe08a" stopOpacity="0.5" /></linearGradient></defs>
    <circle cx={cx} cy={cy} r={R} fill={`url(#${uid}-rd)`} stroke="#5fe08a" strokeWidth={4} />
    {[0.33, 0.66].map((f) => <circle key={f} cx={cx} cy={cy} r={R * f} fill="none" stroke="#5fe08a" strokeOpacity={0.3} strokeWidth={2} />)}
    <line x1={cx - R} y1={cy} x2={cx + R} y2={cy} stroke="#5fe08a" strokeOpacity={0.2} /><line x1={cx} y1={cy - R} x2={cx} y2={cy + R} stroke="#5fe08a" strokeOpacity={0.2} />
    <path d={`M ${cx} ${cy} L ${cx + R} ${cy} A ${R} ${R} 0 0 0 ${cx + R * Math.cos(-0.6)} ${cy + R * Math.sin(-0.6)} Z`} fill={`url(#${uid}-sw)`} transform={`rotate(${sweep} ${cx} ${cy})`} />
    {blips.map((b, i) => { const u = clamp(rt / Math.max(1, b.seconds ?? 5)); const bx = cx + R * ((b.x ?? 0) + (b.dx ?? 0) * u) * 0.9, by = cy + R * ((b.y ?? 0) + (b.dy ?? 0) * u) * 0.9;
      const ang = ((Math.atan2(by - cy, bx - cx) * 180 / Math.PI) + 360) % 360; const since = ((sweep - ang) + 360) % 360; const glow = 1 - since / 360;
      const c = tone(b.tone, "green");
      return <g key={i}><circle cx={bx} cy={by} r={12 + 6 * glow} fill={c} opacity={0.35 + 0.65 * glow} />
        {b.label ? <text x={bx + 24} y={by + 10} style={FONT} fontSize={30} fill={c} opacity={0.6 + 0.4 * glow}>{String(b.label).toUpperCase()}</text> : null}</g>; })}
  </g>;
};

/** Barras comparativas horizontales (18 min frente a 2 h 40 min, 1 frente a 259…). */
const BarsG: React.FC<GP> = ({ g, prev, bt }) => {
  const items = (g.items ?? []) as G[]; const max = Math.max(...items.map((i) => Number(i.value) || 0), 1e-9);
  const pc = prev && prev.type === "bars" ? ((prev.items ?? []) as G[]).length : 0;
  const top = 760, gap = Math.min(190, 620 / Math.max(1, items.length));
  return <g>{items.map((it, i) => {
    const k = i < pc ? 1 : EASE.out(clamp((bt - 0.15 - (i - pc) * 0.5) / 0.35)); const grow = i < pc ? 1 : EASE.inOut(clamp((bt - 0.2 - (i - pc) * 0.5) / 0.9));
    const w = 860 * (Number(it.value) || 0) / max * grow; const y = top + i * gap; const c = tone(it.tone, i === items.length - 1 ? "red" : "grey");
    return <g key={i} opacity={k}>
      <text x={110} y={y - 18} style={FONT} fontSize={38} fill="#fff">{String(it.label ?? "").toUpperCase()}</text>
      <rect x={110} y={y} width={860} height={46} rx={23} fill="#fff" opacity={0.08} />
      <rect x={110} y={y} width={Math.max(46 * grow, w)} height={46} rx={23} fill={c} />
      <text x={Math.min(950, 130 + w)} y={y + 100} textAnchor={w > 700 ? "end" : "start"} style={FONT} fontSize={40} fill={c}>{String(it.text ?? `${it.value}${g.unit ? " " + g.unit : ""}`).toUpperCase()}</text>
    </g>; })}</g>;
};

/** Reloj analógico: la aguja de minutos recorre `minutes` (se hundió en 14 minutos). */
const ClockG: React.FC<GP> = ({ g, bt }) => {
  const mins = Number(g.minutes ?? 15); const u = EASE.inOut(clamp(bt / (g.seconds ?? 2.4))); const cur = mins * u;
  const cx = SW / 2, cy = 1000, R = 290; const c = tone(g.tone, "red"); const a0 = -90 + (g.start_min ?? 0) * 6;
  const arc = (deg: number) => { const a = (a0 + deg) * Math.PI / 180; return [cx + R * 0.86 * Math.cos(a), cy + R * 0.86 * Math.sin(a)]; };
  const [ex, ey] = arc(cur * 6); const big = cur * 6 > 180 ? 1 : 0; const [sx, sy] = arc(0);
  return <g>
    <circle cx={cx} cy={cy} r={R} fill="#1b222c" stroke="#fff" strokeWidth={10} />
    {cur > 0.05 ? <path d={`M ${cx} ${cy} L ${sx} ${sy} A ${R * 0.86} ${R * 0.86} 0 ${big} 1 ${ex} ${ey} Z`} fill={c} opacity={0.45} /> : null}
    {[...Array(60)].map((_, i) => { const a = i * 6 * Math.PI / 180; const l = i % 5 ? 14 : 34;
      return <line key={i} x1={cx + (R - 22) * Math.sin(a)} y1={cy - (R - 22) * Math.cos(a)} x2={cx + (R - 22 - l) * Math.sin(a)} y2={cy - (R - 22 - l) * Math.cos(a)} stroke="#fff" strokeWidth={i % 5 ? 3 : 7} />; })}
    <line x1={cx} y1={cy} x2={ex} y2={ey} stroke="#fff" strokeWidth={12} strokeLinecap="round" />
    <circle cx={cx} cy={cy} r={18} fill={c} />
    <text x={cx} y={cy + R + 90} textAnchor="middle" style={FONT} fontSize={64} fill={c}>{`${Math.round(cur)} ${g.unit ?? "MIN"}`.toUpperCase()}</text>
  </g>;
};

/** Hoja de calendario de taco que cae y se asienta (APR · 1959). */
const CalendarG: React.FC<GP> = ({ g, bt }) => {
  const k = EASE.out(clamp(bt / 0.5)); const cx = SW / 2, cy = 1000;
  return <g transform={`translate(${cx},${cy - (1 - k) * 260}) rotate(${(1 - k) * -14 + 2 * Math.sin(bt * 1.5)})`} opacity={clamp(bt / 0.2)}>
    <rect x={-210} y={-230} width={420} height={460} rx={34} fill="#f3efe7" stroke="#000" strokeOpacity={0.2} strokeWidth={4} />
    <rect x={-210} y={-230} width={420} height={110} rx={34} fill={tone(g.tone, "red")} /><rect x={-210} y={-160} width={420} height={40} fill={tone(g.tone, "red")} />
    {[-120, 120].map((x) => <rect key={x} x={x - 14} y={-262} width={28} height={70} rx={14} fill="#333" />)}
    <text y={-152} textAnchor="middle" style={FONT} fontSize={56} fill="#fff">{String(g.year ?? "")}</text>
    <text y={g.day ? 20 : 70} textAnchor="middle" style={FONT} fontSize={g.day ? 110 : 150} fill="#2b2f36">{String(g.month ?? "").toUpperCase()}</text>
    {g.day ? <text y={170} textAnchor="middle" style={FONT} fontSize={150} fill="#2b2f36">{g.day}</text> : null}
  </g>;
};

/** Tarjetas clavadas en un tablero (teorías, sospechas, pruebas). Las nuevas entran de una en una; `pick` marca la confirmada y
 *  `drop` tacha las descartadas. */
const CardsG: React.FC<GP> = ({ g, prev, bt, rt }) => {
  const items = (g.items ?? []) as G[]; const pc = prev && prev.type === "cards" ? ((prev.items ?? []) as G[]).length : 0;
  const n = items.length; const W = n <= 2 ? 420 : 272, H = 330; const gap = 30; const x0 = SW / 2 - (n * W + (n - 1) * gap) / 2;
  const drop = new Set((g.drop ?? []) as number[]);
  return <g>
    <rect x={60} y={720} width={960} height={600} rx={24} fill="#6b4a2f" opacity={EASE.out(clamp(rt / 0.4))} />
    <rect x={60} y={720} width={960} height={600} rx={24} fill="none" stroke="#3d2a1a" strokeWidth={14} opacity={EASE.out(clamp(rt / 0.4))} />
    {items.map((it, i) => { const k = i < pc ? 1 : EASE.out(clamp((bt - 0.1 - (i - pc) * 0.45) / 0.35)); const x = x0 + i * (W + gap), y = 860;
      const rot = (rand(i + 5) - 0.5) * 7 + 1.5 * Math.sin(bt * 1.8 + i * 2); const picked = g.pick === i; const dropped = drop.has(i);
      return <g key={i} opacity={k * (dropped ? 0.55 : 1)} transform={`translate(${x + W / 2},${y + H / 2 - (1 - k) * 60}) rotate(${rot}) scale(${picked ? 1 + 0.05 * EASE.out(clamp(bt / 0.4)) : 1}) translate(${-W / 2},${-H / 2})`}>
        <rect width={W} height={H} rx={10} fill={picked ? "#fff3c4" : "#f3efe7"} stroke={picked ? "#ffcf3a" : "none"} strokeWidth={8} />
        <circle cx={W / 2} cy={22} r={13} fill="#d0392b" />
        <text x={W / 2} y={84} textAnchor="middle" style={FONT} fontSize={28} fill="#8a6d4b">{String(it.label ?? "").toUpperCase()}</text>
        {wrap(String(it.text ?? "").toUpperCase(), W > 350 ? 14 : 10).map((l, j) => <text key={j} x={W / 2} y={160 + j * 52} textAnchor="middle" style={FONT} fontSize={W > 350 ? 46 : 38} fill="#22262c">{l}</text>)}
        {dropped ? <line x1={20} y1={H - 40} x2={W - 20} y2={40} stroke="#ff5a4a" strokeWidth={10} strokeLinecap="round" opacity={clamp((bt - 0.2) / 0.3)} /> : null}
      </g>; })}
    {g.question ? <text x={SW / 2} y={1270} textAnchor="middle" style={FONT} fontSize={60} fill="#ffcf3a" opacity={clamp((rt - 0.8) / 0.4)}>{String(g.question).toUpperCase()}</text> : null}
  </g>;
};

/** Gráfico de línea en un caballete (economía que se hunde, víctimas por año…). La línea se dibuja con la voz. */
const ChartG: React.FC<GP> = ({ g, bt, rt }) => {
  const pts = ((g.points ?? []) as number[]).map(Number); const n = pts.length; if (n < 2) return null;
  const easel = g.easel !== false; const bx = 250, by = 700, bw = 580, bh = 470;
  const mn = Math.min(...pts, g.min ?? Infinity), mx = Math.max(...pts, g.max ?? -Infinity); const rng = mx - mn || 1;
  const P = pts.map((v, i) => [bx + 60 + (bw - 110) * i / (n - 1), by + 110 + (bh - 170) * (1 - (v - mn) / rng)]);
  const d = P.map((p, i) => `${i ? "L" : "M"} ${p[0]} ${p[1]}`).join(" ");
  const L = getLength(d); const q = EASE.inOut(clamp((bt - 0.3) / (g.seconds ?? 1.6))); const k = EASE.out(clamp(rt / 0.4));
  const tip = getPointAtLength(d, Math.max(0.5, L * q)); const c = tone(g.tone, pts[n - 1] < pts[0] ? "red" : "green");
  return <g opacity={k} transform={`translate(0,${(1 - k) * 40})`}>
    {easel ? <g stroke="#8a5a2b" strokeWidth={18} strokeLinecap="round"><line x1={bx + 90} y1={by + bh - 20} x2={bx + 10} y2={by + bh + 260} /><line x1={bx + bw - 90} y1={by + bh - 20} x2={bx + bw - 10} y2={by + bh + 260} />
      <line x1={bx + bw / 2} y1={by - 40} x2={bx + bw / 2} y2={by + bh + 230} /><line x1={bx + 30} y1={by + bh + 10} x2={bx + bw - 30} y2={by + bh + 10} /></g> : null}
    <rect x={bx} y={by} width={bw} height={bh} rx={8} fill="#fff" stroke="#2b2f36" strokeWidth={6} />
    {g.title ? <text x={bx + bw / 2} y={by + 58} textAnchor="middle" style={FONT} fontSize={30} fill="#2b2f36">{String(g.title).toUpperCase()}</text> : null}
    <line x1={bx + 50} y1={by + 90} x2={bx + 50} y2={by + bh - 50} stroke="#2b2f36" strokeWidth={4} /><line x1={bx + 50} y1={by + bh - 50} x2={bx + bw - 40} y2={by + bh - 50} stroke="#2b2f36" strokeWidth={4} />
    {((g.labels ?? []) as string[]).map((l, i) => <text key={i} x={P[Math.min(i, n - 1)][0]} y={by + bh - 18} textAnchor="middle" style={FONT} fontSize={20} fill="#555">{String(l).toUpperCase()}</text>)}
    <path d={d} fill="none" stroke={c} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${L * q} ${L + 10}`} />
    {q > 0.02 && tip ? <><circle cx={tip.x} cy={tip.y} r={12 + 10 * ((bt * 1.2) % 1)} fill="none" stroke={c} strokeWidth={3} opacity={1 - ((bt * 1.2) % 1)} /><circle cx={tip.x} cy={tip.y} r={12} fill={c} stroke="#fff" strokeWidth={4} /></> : null}
  </g>;
};

/** Descenso con contador: jaula/buzo/sumergible baja por un pozo mientras las capas suben y el contador corre (753 m → 4.000 m). */
const DescentG: React.FC<GP> = ({ g, bt, t, uid }) => {
  const from = Number(g.from ?? 0), to = Number(g.to ?? 1000); const u = EASE.inOut(clamp(bt / (g.seconds ?? 3)));
  const v = from + (to - from) * u; const scroll = (v / Math.max(1, Math.abs(to))) * 2400 + t * 4;
  const obj = String(g.object ?? "cage"); const water = obj === "diver" || obj === "sub";
  const cx = SW / 2, cy = 960; const W = 300;
  const strata = [...Array(16)].map((_, i) => { const y = ((i * 170 - scroll) % 2720 + 2720) % 2720 - 400; return y; });
  return <g clipPath={`url(#${uid}-dc)`}><clipPath id={`${uid}-dc`}><rect x={0} y={560} width={SW} height={900} /></clipPath>
    <rect x={0} y={560} width={SW} height={900} fill={water ? "#0d3550" : "#5a3220"} />
    {strata.map((y, i) => <path key={i} d={`M 0 ${y} Q 270 ${y + (i % 2 ? 26 : -20)} 540 ${y} T ${SW} ${y}`} fill="none" stroke={water ? "#1d5a80" : "#7a4a2e"} strokeWidth={water ? 3 : 10} opacity={0.7} />)}
    {water ? [...Array(18)].map((_, i) => <circle key={`bb${i}`} cx={rand(i + 3) * SW} cy={((rand(i + 4) * 900 - t * 60 - scroll * 0.3) % 900 + 900) % 900 + 560} r={4 + rand(i) * 6} fill="#8fd0ff" opacity={0.35} />) : null}
    {!water ? <><rect x={cx - W / 2} y={560} width={W} height={900} fill="#2a1710" /><rect x={cx - W / 2 - 10} y={560} width={10} height={900} fill="#1a0d08" /><rect x={cx + W / 2} y={560} width={10} height={900} fill="#1a0d08" />
      <line x1={cx} y1={560} x2={cx} y2={cy - 110} stroke="#bbb" strokeWidth={4} /></> : null}
    <g transform={`translate(${cx},${cy + 6 * Math.sin(t * 3)})`}>
      {obj === "cage" ? <g><rect x={-80} y={-100} width={160} height={190} rx={8} fill="none" stroke="#ddd" strokeWidth={8} />{[-40, 0, 40].map((x) => <g key={x}><circle cx={x} cy={-30} r={18} fill="#f1c27d" /><path d={`M ${x - 20} -36 Q ${x} -62 ${x + 20} -36 Z`} fill="#ffcf3a" /><rect x={x - 16} y={-10} width={32} height={60} rx={10} fill="#e8812b" /></g>)}
        {[-60, -20, 20, 60].map((x) => <line key={x} x1={x} y1={-100} x2={x} y2={90} stroke="#ddd" strokeWidth={3} opacity={0.6} />)}</g> : null}
      {obj === "diver" ? <g><ellipse rx={36} ry={80} fill="#1b1f25" /><circle cy={-92} r={34} fill="#f1c27d" stroke="#1b1f25" strokeWidth={10} /><rect x={-20} y={-108} width={40} height={20} rx={8} fill="#8fd0ff" /><rect x={26} y={-60} width={26} height={90} rx={12} fill="#ffcf3a" /></g> : null}
      {obj === "sub" ? <g><ellipse rx={150} ry={62} fill="#ffcf3a" stroke="#000" strokeWidth={5} /><rect x={-30} y={-100} width={70} height={50} rx={12} fill="#ffcf3a" stroke="#000" strokeWidth={5} />{[-70, 0, 70].map((x) => <circle key={x} cx={x} cy={0} r={18} fill="#8fd0ff" stroke="#000" strokeWidth={4} />)}</g> : null}
    </g>
    <g transform={`translate(${SW - 50},${cy})`}><rect x={-300} y={-58} width={300} height={116} rx={18} fill="rgba(0,0,0,.55)" stroke="#fff" strokeWidth={4} />
      <text x={-150} y={22} textAnchor="middle" style={FONT} fontSize={54} fill={tone(g.tone, "yellow")}>{`${Math.round(v).toLocaleString("en-US")} ${g.unit ?? "M"}`.toUpperCase()}</text></g>
  </g>;
};

/** Escala apilada: la medida (pozo, ola, altura) frente a N objetos de referencia apilados («casi 5 veces el edificio más alto»). */
const REF: Record<string, (h: number, c: string) => React.ReactNode> = {
  tower: (h, c) => <g fill={c}><rect x={-22} y={-h * 0.62} width={44} height={h * 0.62} /><rect x={-14} y={-h * 0.86} width={28} height={h * 0.24} /><rect x={-5} y={-h} width={10} height={h * 0.14} /></g>,
  building: (h, c) => <g fill={c}><rect x={-34} y={-h} width={68} height={h} />{[...Array(5)].map((_, i) => <rect key={i} x={-22} y={-h + 10 + i * h / 5.5} width={44} height={h / 12} fill="#00000040" />)}</g>,
  person: (h, c) => <g fill={c}><circle cy={-h * 0.85} r={h * 0.14} /><rect x={-h * 0.14} y={-h * 0.7} width={h * 0.28} height={h * 0.7} rx={h * 0.08} /></g>,
  bus: (h, c) => <g fill={c}><rect x={-60} y={-h} width={120} height={h * 0.85} rx={10} /><circle cx={-35} cy={-h * 0.12} r={h * 0.14} fill="#111" /><circle cx={35} cy={-h * 0.12} r={h * 0.14} fill="#111" /></g>,
};
const ScaleStackG: React.FC<GP> = ({ g, bt, uid }) => {
  const val = Number(g.value ?? 1); const ref = (g.ref ?? {}) as G; const rv = Number(ref.value ?? 1); const n = val / rv;
  const down = g.direction !== "up"; const top = 620, H = 760; const per = H / Math.max(n, 1);
  const k = EASE.inOut(clamp((bt - 0.1) / 1.0)); const c = tone(g.tone, "yellow");
  const draw = REF[ref.icon ?? "tower"] ?? REF.tower; const shown = Math.min(n, (bt - 0.9) / 0.35);
  return <g>
    <rect x={250} y={down ? top : top + H * (1 - k)} width={90} height={H * k} fill={down ? "#2a1710" : c} stroke="#000" strokeOpacity={0.3} />
    <text x={295} y={top + H + 70} textAnchor="middle" style={FONT} fontSize={44} fill="#fff" opacity={k}>{String(g.label ?? `${val} ${g.unit ?? ""}`).toUpperCase()}</text>
    {[...Array(Math.ceil(n))].map((_, i) => { const a = clamp(shown - i); if (a <= 0) return null; const part = Math.min(1, n - i);
      const y = down ? top + per * (i + 1) : top + H - per * i; return <g key={i} opacity={a} transform={`translate(720,${y - (down ? 0 : 0)}) scale(1.5,1)`}>
        <clipPath id={`${uid}-ss${i}`}><rect x={-80} y={-per} width={160} height={per * part} /></clipPath><g clipPath={`url(#${uid}-ss${i})`}>{draw(per * 0.96, "#d7dde3")}</g>
        <line x1={-60} y1={0} x2={60} y2={0} stroke="#fff" strokeOpacity={0.25} strokeWidth={2} /></g>; })}
    {shown >= n - 0.01 ? <text x={720} y={top + H + 70} textAnchor="middle" style={FONT} fontSize={48} fill={c}>{`≈ ${Math.round(n * 10) / 10} × ${String(ref.label ?? "").toUpperCase()}`}</text> : null}
  </g>;
};

/** Termómetro que sube (o baja) con la cifra; el color va del azul al rojo y salen ondas de calor si `waves`. */
const ThermoG: React.FC<GP> = ({ g, bt, t }) => {
  const from = Number(g.from ?? 20), to = Number(g.to ?? 60), lo = Number(g.min ?? Math.min(from, to, 0)), hi = Number(g.max ?? Math.max(from, to) * 1.15);
  const v = from + (to - from) * EASE.inOut(clamp((bt - 0.2) / (g.seconds ?? 1.8))); const f = clamp((v - lo) / (hi - lo || 1));
  const col = mix("#8fd0ff", "#ff3b30", clamp((v - lo) / (hi - lo || 1) * 1.2)); const x = 440, top = 640, H = 620;
  return <g>
    {g.waves ? [...Array(6)].map((_, i) => <path key={i} d={`M ${120 + i * 160} 1380 q 30 -60 0 -120 q -30 -60 0 -120 q 30 -60 0 -120`} fill="none" stroke="#ffb27a" strokeWidth={5} opacity={0.25 + 0.2 * Math.sin(t * 3 + i)} transform={`translate(0,${-((t * 40 + i * 30) % 60)})`} />) : null}
    <rect x={x - 38} y={top} width={76} height={H} rx={38} fill="#f3efe7" stroke="#2b2f36" strokeWidth={6} />
    <circle cx={x} cy={top + H + 50} r={80} fill={col} stroke="#2b2f36" strokeWidth={6} />
    <rect x={x - 22} y={top + H - (H - 30) * f} width={44} height={(H - 30) * f + 40} rx={22} fill={col} />
    {[...Array(9)].map((_, i) => <line key={i} x1={x + 46} y1={top + 40 + i * (H - 60) / 8} x2={x + 70} y2={top + 40 + i * (H - 60) / 8} stroke="#fff" strokeWidth={4} opacity={0.6} />)}
    <text x={x + 110} y={top + H - (H - 30) * f + 30} style={FONT} fontSize={96} fill={col} stroke="#000" strokeWidth={6} paintOrder="stroke">{`${Math.round(v)}${g.unit ?? "°C"}`}</text>
  </g>;
};

/** Estallido por presión: líneas que aprietan hacia el centro, grietas que se abren y la roca revienta en trozos y polvo. */
const BurstG: React.FC<GP> = ({ g, bt }) => {
  const cx = SW / 2, cy = 1000; const T = g.seconds ?? 2.2; const sq = clamp(bt / (T * 0.55)); const cr = clamp((bt - T * 0.45) / (T * 0.3)); const ex = clamp((bt - T * 0.75) / 0.9);
  const shake = sq > 0 && ex === 0 ? 6 * sq * Math.sin(bt * 70) : 0; const c = tone(g.tone, "red");
  return <g transform={`translate(${shake},0)`}>
    <circle cx={cx} cy={cy} r={300} fill="#3a2418" opacity={1 - ex} />
    {ex < 1 ? [...Array(12)].map((_, i) => { const a = i * 30 * Math.PI / 180; const r0 = 470 - 140 * EASE.in(sq), r1 = r0 - 80;
      return <line key={i} x1={cx + Math.cos(a) * r0} y1={cy + Math.sin(a) * r0} x2={cx + Math.cos(a) * r1} y2={cy + Math.sin(a) * r1} stroke="#fff" strokeWidth={10} strokeLinecap="round" opacity={1 - ex} />; }) : null}
    {cr > 0 && ex < 1 ? [...Array(7)].map((_, i) => { const a = (i / 7) * Math.PI * 2 + 0.4; const L = 260 * cr; const mx = cx + Math.cos(a + 0.25) * L * 0.5, my = cy + Math.sin(a + 0.25) * L * 0.5;
      return <path key={`c${i}`} d={`M ${cx} ${cy} L ${mx} ${my} L ${cx + Math.cos(a) * L} ${cy + Math.sin(a) * L}`} fill="none" stroke="#111" strokeWidth={8} strokeLinejoin="round" />; }) : null}
    {ex > 0 ? [...Array(16)].map((_, i) => { const a = rand(i + 9) * Math.PI * 2; const d = ex * (220 + rand(i) * 320);
      return <g key={`r${i}`} transform={`translate(${cx + Math.cos(a) * d},${cy + Math.sin(a) * d + ex * ex * 160}) rotate(${ex * 300 * (rand(i + 1) - 0.5)})`} opacity={1 - ex * 0.6}>
        <path d="M -26 -18 L 20 -24 L 30 10 L -8 26 L -30 6 Z" fill="#5a3a28" stroke="#2a170e" strokeWidth={4} /></g>; }) : null}
    {ex > 0 ? [...Array(9)].map((_, i) => <circle key={`d${i}`} cx={cx + (rand(i + 30) - 0.5) * 300 * ex} cy={cy + (rand(i + 31) - 0.5) * 200 * ex} r={60 + ex * 140} fill="#9b8574" opacity={0.45 * (1 - ex)} />) : null}
    {g.label ? <text x={cx} y={cy + 430} textAnchor="middle" style={FONT} fontSize={64} fill={c} opacity={clamp((bt - T * 0.75) / 0.3)}>{String(g.label).toUpperCase()}</text> : null}
  </g>;
};

/** Tuberías con flujo (agua helada, aire, gas) y ventilador girando. */
const FlowG: React.FC<GP> = ({ g, rt, t }) => {
  const n = Math.max(1, Math.min(3, Number(g.pipes ?? 2))); const c = tone(g.tone, "ice"); const k = EASE.out(clamp(rt / 0.5));
  const xs = n === 1 ? [SW / 2] : n === 2 ? [200, SW - 200] : [180, SW / 2, SW - 180]; const dir = g.direction === "up" ? -1 : 1;
  return <g opacity={k}>
    {xs.map((x, j) => <g key={j}><rect x={x - 34} y={600} width={68} height={820} rx={10} fill="#3a4450" stroke="#1b2128" strokeWidth={6} />
      {[...Array(14)].map((_, i) => { const y = 610 + (((i * 60 + dir * t * 260 + j * 30) % 800) + 800) % 800; return <rect key={i} x={x - 16} y={y} width={32} height={22} rx={6} fill={c} opacity={0.9} />; })}</g>)}
    {g.fan !== false ? <g transform={`translate(${SW / 2},${n === 3 ? 820 : 1000}) rotate(${t * 520})`}><circle r={150} fill="#1b2128" opacity={0.6} />
      {[0, 1, 2, 3].map((i) => <path key={i} d="M 0 0 C 40 -40 40 -120 0 -135 C -30 -110 -30 -40 0 0 Z" fill="#e9ecef" transform={`rotate(${i * 90})`} />)}<circle r={22} fill="#2b2f36" /></g> : null}
    {g.label ? <text x={SW / 2} y={1490} textAnchor="middle" style={FONT} fontSize={44} fill={c}>{String(g.label).toUpperCase()}</text> : null}
  </g>;
};

/** Lupa: un círculo que se abre y amplía algo diminuto (gusano, bacterias, grieta) o un texto. */
const LensG: React.FC<GP> = ({ g, bt, t, uid }) => {
  const k = EASE.out(clamp(bt / 0.6)); const cx = SW / 2, cy = 1000, R = 300 * k; const subj = String(g.subject ?? "worm"); const c = tone(g.tone, "green");
  return <g>
    <line x1={cx + R * 0.72} y1={cy + R * 0.72} x2={cx + R * 1.25} y2={cy + R * 1.25} stroke="#c9ced4" strokeWidth={40 * k} strokeLinecap="round" />
    <circle cx={cx} cy={cy} r={R} fill="#123e7a" stroke="#c9ced4" strokeWidth={22} />
    <clipPath id={`${uid}-lens`}><circle cx={cx} cy={cy} r={Math.max(1, R - 12)} /></clipPath>
    <g clipPath={`url(#${uid}-lens)`} opacity={clamp((bt - 0.3) / 0.4)}>
      {[...Array(20)].map((_, i) => <circle key={i} cx={cx + (rand(i) - 0.5) * 560} cy={cy + (rand(i + 50) - 0.5) * 560 + 10 * Math.sin(t + i)} r={3 + rand(i + 9) * 5} fill="#9fd0ff" opacity={0.35} />)}
      {subj === "worm" ? <path d={`M ${cx - 120} ${cy} ${[...Array(12)].map((_, i) => `L ${cx - 120 + i * 22} ${cy + 22 * Math.sin(i * 0.9 + t * 5)}`).join(" ")}`} fill="none" stroke={c} strokeWidth={34} strokeLinecap="round" strokeLinejoin="round" /> : null}
      {subj === "bacteria" ? [...Array(7)].map((_, i) => <ellipse key={i} cx={cx + (rand(i + 70) - 0.5) * 340} cy={cy + (rand(i + 71) - 0.5) * 340} rx={38} ry={18} fill={c} transform={`rotate(${rand(i + 72) * 180 + t * 20} ${cx + (rand(i + 70) - 0.5) * 340} ${cy + (rand(i + 71) - 0.5) * 340})`} />) : null}
      {subj === "crack" ? <path d={`M ${cx - 200} ${cy - 60} L ${cx - 60} ${cy + 10} L ${cx + 20} ${cy - 40} L ${cx + 200} ${cy + 50}`} fill="none" stroke="#111" strokeWidth={16} /> : null}
      {subj === "text" ? <text x={cx} y={cy + 30} textAnchor="middle" style={FONT} fontSize={90} fill={c}>{String(g.text ?? "").toUpperCase()}</text> : null}
    </g>
    {g.label ? <text x={cx} y={cy + 420} textAnchor="middle" style={FONT} fontSize={48} fill="#fff">{String(g.label).toUpperCase()}</text> : null}
  </g>;
};

/** Cabina por dentro: parabrisas con el horizonte (alabeo y cabeceo), panel de instrumentos, alarmas que parpadean y palancas de gases. */
const CockpitG: React.FC<GP> = ({ g, bt, t, uid }) => {
  const bank = Number(g.bank ?? 0) * EASE.inOut(clamp(bt / 1.2)) + 2 * Math.sin(t * 1.3); const pitch = Number(g.pitch ?? 0) * EASE.inOut(clamp(bt / 1.2));
  const view = String(g.view ?? "sky"); const sky = view === "night" ? ["#0b1430", "#1d2a4a"] : view === "storm" ? ["#3a4048", "#59606a"] : ["#4f8fd6", "#a9d1f5"];
  const ground = view === "night" ? "#0d1117" : view === "sea" ? "#1d4f78" : "#5b6b3a"; const shake = g.shake ? 6 * Math.sin(t * 50) : 0;
  const alarms = ((g.alarms ?? []) as string[]); const blink = Math.floor(t * 3) % 2 === 0; const thr = ((g.throttles ?? [0.8, 0.8]) as number[]);
  return <g transform={`translate(${shake},${shake * 0.5})`}>
    <clipPath id={`${uid}-ws`}><path d="M 70 640 L 1010 640 L 960 1010 L 120 1010 Z" /></clipPath>
    <g clipPath={`url(#${uid}-ws)`}><g transform={`translate(540,825) rotate(${-bank}) translate(0,${pitch * 8})`}>
      <rect x={-1200} y={-1400} width={2400} height={1400} fill={sky[0]} /><rect x={-1200} y={-500} width={2400} height={500} fill={sky[1]} />
      <rect x={-1200} y={0} width={2400} height={1400} fill={ground} />
      {view === "storm" ? [...Array(30)].map((_, i) => <line key={i} x1={-500 + i * 40} y1={-300 + ((t * 900 + i * 47) % 600)} x2={-510 + i * 40} y2={-260 + ((t * 900 + i * 47) % 600)} stroke="#c9d6e2" strokeWidth={3} opacity={0.5} />) : null}
    </g></g>
    <path d="M 70 640 L 1010 640 L 960 1010 L 120 1010 Z" fill="none" stroke="#1b1f25" strokeWidth={26} strokeLinejoin="round" /><line x1={540} y1={640} x2={540} y2={1010} stroke="#1b1f25" strokeWidth={22} />
    <rect x={40} y={1010} width={1000} height={470} rx={20} fill="#2b3038" />
    {[0, 1, 2].map((i) => { const cx = 210 + i * 330, cy = 1150; return <g key={i}><circle cx={cx} cy={cy} r={95} fill="#101317" stroke="#555d68" strokeWidth={8} />
      {i === 1 ? <g transform={`translate(${cx},${cy}) rotate(${-bank})`}><clipPath id={`${uid}-ai`}><circle r={86} /></clipPath><g clipPath={`url(#${uid}-ai)`}><rect x={-100} y={-100 + pitch * 3} width={200} height={100} fill="#4f8fd6" /><rect x={-100} y={pitch * 3} width={200} height={100} fill="#8a5a2b" /></g></g>
        : <line x1={cx} y1={cy} x2={cx + 70 * Math.cos(t * (i ? 0.7 : -1.1) + i)} y2={cy + 70 * Math.sin(t * (i ? 0.7 : -1.1) + i)} stroke="#fff" strokeWidth={8} strokeLinecap="round" />}
      <path d={`M ${cx - 30} ${cy} L ${cx + 30} ${cy}`} stroke="#ffcf3a" strokeWidth={6} /></g>; })}
    {alarms.slice(0, 3).map((a, i) => <g key={i} transform={`translate(${130 + i * 290},1290)`}><rect width={250} height={70} rx={10} fill={blink ? (i === 0 ? "#ff3b30" : "#ffb020") : "#3a2020"} />
      <text x={125} y={46} textAnchor="middle" style={FONT} fontSize={Math.min(30, 420 / Math.max(6, a.length))} fill={blink ? "#111" : "#6b4a4a"}>{a.toUpperCase()}</text></g>)}
    {thr.slice(0, 4).map((v, i) => { const x = 470 + i * 70 - (thr.length - 1) * 35; const y = 1460 - 90 * clamp(v); return <g key={`th${i}`}><rect x={x - 8} y={1370} width={16} height={100} rx={8} fill="#111" />
      <rect x={x - 26} y={y - 22} width={52} height={36} rx={8} fill="#d7dde3" stroke="#111" strokeWidth={4} /></g>; })}
  </g>;
};

/** Zoom desde el espacio: el globo gira hasta el lugar y la cámara baja en picado hasta verlo de cerca (recurso viral de los
 *  explicativos de mapas). Encadenado con un beat `map` del mismo sitio (o una escena con transición morph) parece un solo plano. */
const GlobeG: React.FC<GP> = ({ g, bt, t, uid }) => {
  const T = Number(g.seconds ?? 3.2); const to: [number, number] = [Number(g.lon), Number(g.lat)];
  const from = (g.from ?? [to[0] - 70, Math.max(-50, Math.min(50, to[1] - 15))]) as [number, number];
  const r = EASE.inOut(clamp(bt / (T * 0.6))); const z = EASE.in(clamp((bt - T * 0.45) / (T * 0.55)));
  const lon = from[0] + (to[0] - from[0]) * r, lat = from[1] + (to[1] - from[1]) * r;
  const R0 = 400, R = R0 * Math.pow(Number(g.zoom ?? 9), z); const cx = SW / 2, cy = 1000;
  const proj = geoOrthographic().rotate([-lon, -lat]).translate([cx, cy]).scale(R).clipAngle(90);
  const path = geoPath(proj); const pin = proj(to);
  const hl = new Set(((g.highlight ?? []) as string[]).map((x) => x.toLowerCase()));
  return <g>
    <defs><radialGradient id={`${uid}-gl`} cx="0.42" cy="0.38" r="0.7"><stop offset="0" stopColor="#2a7a96" /><stop offset="1" stopColor="#0c2b36" /></radialGradient>
      <radialGradient id={`${uid}-at`}><stop offset="0.86" stopColor="#7fd3ff" stopOpacity="0.35" /><stop offset="1" stopColor="#7fd3ff" stopOpacity="0" /></radialGradient></defs>
    {z < 0.6 ? <circle cx={cx} cy={cy} r={R * 1.08} fill={`url(#${uid}-at)`} opacity={1 - z / 0.6} /> : null}
    <path d={path({ type: "Sphere" } as never) ?? ""} fill={`url(#${uid}-gl)`} />
    <path d={path(geoGraticule10()) ?? ""} fill="none" stroke="#3f8fa8" strokeOpacity={0.25} strokeWidth={1.2} />
    {(R < 1600 ? COUNTRIES110 : COUNTRIES).map((f, i) => { const on = hl.has(String(f.properties?.name ?? "").toLowerCase());   // lejos basta 110m (5× más rápido)
      const d = path(f); if (!d) return null;
      return <path key={i} d={d} fill={on ? FILL[g.tone as string] ?? "#f2d02b" : "#6b7a5c"} stroke="#111" strokeOpacity={0.5} strokeWidth={1} />; })}
    {pin && r > 0.6 ? (() => { const k = EASE.out(clamp((bt - T * 0.6) / 0.4)); const ring = (t % 1.4) / 1.4;
      return <g transform={`translate(${pin[0]},${pin[1]})`} opacity={k}>
        <circle r={16 + ring * 60} fill="none" stroke="#ffcf3a" strokeWidth={5 * (1 - ring)} opacity={1 - ring} />
        <circle r={15 * k} fill="#ffcf3a" stroke="#000" strokeWidth={4} />
        {g.label ? <text y={-34} textAnchor="middle" style={FONT} fontSize={44} fill="#fff" stroke="#000" strokeWidth={8} paintOrder="stroke">{String(g.label).toUpperCase()}</text> : null}
      </g>; })() : null}
  </g>;
};

/** Foto real al final («así está hoy»): solo dominio público o licencia libre, con su crédito siempre visible.
 *  El render de Actions la descarga a public/photos/ (cutaway/engine/photos.py); sin descarga (vista previa) sale un marco de muestra. */
const PhotoG: React.FC<GP> = ({ g, bt, t }) => {
  const file = g.file as string | undefined; const src = file ? staticFile(`photos/${file}`) : null;
  const [handle] = useState(() => (src ? delayRender(`foto ${file}`) : null));
  useEffect(() => { if (!src || handle === null) return; const im = new Image(); im.onload = im.onerror = () => continueRender(handle); im.src = src; }, [src, handle]);
  const k = EASE.out(clamp(bt / 0.5)); const zoom = 1.04 + 0.08 * clamp(bt / 6); const W = 900, H = 640, x = (SW - W) / 2, y = 660;
  return <g opacity={k} transform={`translate(${SW / 2},${y + H / 2}) rotate(${-2 + 1.5 * (1 - k) + 0.4 * Math.sin(t)}) scale(${0.92 + 0.08 * k}) translate(${-SW / 2},${-(y + H / 2)})`}>
    <rect x={x - 18} y={y - 18} width={W + 36} height={H + 110} rx={10} fill="#f4f1ea" />
    <clipPath id={`ph-${file ?? "x"}`}><rect x={x} y={y} width={W} height={H} /></clipPath>
    {src ? <image href={src} x={x - W * (zoom - 1) / 2} y={y - H * (zoom - 1) / 2} width={W * zoom} height={H * zoom} preserveAspectRatio="xMidYMid slice" clipPath={`url(#ph-${file})`} />
      : <g><rect x={x} y={y} width={W} height={H} fill="#2b3038" /><text x={SW / 2} y={y + H / 2} textAnchor="middle" style={FONT} fontSize={40} fill="#9aa6b2">REAL PHOTO</text></g>}
    {g.caption ? <text x={SW / 2} y={y + H + 62} textAnchor="middle" style={FONT} fontSize={40} fill="#22262c">{String(g.caption).toUpperCase()}</text> : null}
    <text x={x + W - 14} y={y + H - 14} textAnchor="end" fontFamily="Montserrat" fontWeight={700} fontSize={20} fill="#fff" stroke="#000" strokeWidth={4} paintOrder="stroke">{`${g.credit ?? ""} · ${g.license ?? ""}`}</text>
  </g>;
};

const GRAPHICS: Record<string, React.FC<GP>> = {
  photo: PhotoG, globe: GlobeG, cockpit: CockpitG, descent: DescentG, scale_stack: ScaleStackG, thermo: ThermoG, burst: BurstG, flow: FlowG, lens: LensG,
  chart: ChartG, chapter: ChapterG, radar: RadarG, bars: BarsG, clock: ClockG, calendar: CalendarG, cards: CardsG,
  vehicle: VehicleG, map: MapG, icons: IconsG, counter: CounterG, versus: VersusG, timeline: TimelineG, section: SectionG,
  ...COMEDY_GRAPHICS,
};
export const INFO_GRAPHICS = Object.keys(GRAPHICS);
// para el test de sincronía con spec.json: case "vehicle": case "map": case "icons": case "counter": case "versus": case "timeline": case "section": case "chapter": case "radar": case "bars": case "clock": case "calendar": case "cards": case "chart": case "descent": case "scale_stack": case "thermo": case "burst": case "flow": case "lens": case "cockpit": case "globe": case "photo": case "mascot": case "shark": case "cross": case "gull": case "fire_river": case "rocket": case "maze": case "xray": case "sfx_words": case "mission": case "scan": case "boss": case "arcade":

const asList = (g: InfoGraphic | InfoGraphic[] | null | undefined): G[] => (g ? (Array.isArray(g) ? g : [g]) : []) as G[];

// --------------------------------------------------------------------------------- escena
export const CUT_LEAD = 0.1;
export const OPEN_LEAD = 0.4;   // s que se adelanta el gesto en el primer plano del vídeo
/** PANTALLA LIMPIA (`clean_frame`, 26-12-2026, Luis: «que se vean tan limpias… que parezca hecho por un estudio»): cuándo lleva titular un plano. En el gancho (lo que empieza en los primeros
 *  `HOOK_S` segundos del vídeo), que se lee sin sonido; donde el guion lo pide (`"title": true`), y donde dice algo que no se oye (`_adds`, lo apunta el motor). En lo demás repetía el subtítulo. */
export const HOOK_S = 2.2, STRIP_UP = 318, CHIP_S = 2.0;
export const titled = (b: InfoBeat, at: number, opener: boolean): boolean => { const o = b as { title?: boolean; _adds?: boolean }; return typeof o.title === "boolean" ? o.title : (opener && at < HOOK_S) || !!o._adds; };
/** Las tarjetas de videojuego («MISSION: …», la barra del jefe final) también (26-12-2026: con el encuadre más cerrado, la barra le tapaba los ojos). */
const PLATES = new Set(["mission", "boss"]);
/** Los rótulos de franja (reloj, mensajes, sello…) van donde iba el titular cuando no lo hay. */
const stripOnly = (b: unknown): boolean => { const o = (b ?? {}) as Record<string, unknown>; return overlay2d(b) && bandOnly({ ...o, stamp: undefined, receipt: undefined }) && !o.freeze && !o.panels; };
/** LA LLAMADA, SIN ENCOGERLO A ÉL (26-12-2026, noche): con «INCOMING CALL» el personaje salía a la mitad de tamaño y medio tapado por el móvil. Si es lo único que lleva el plano, él va a la izquierda, a su
 *  tamaño de siempre, y el móvil, algo mayor, a la derecha y a la altura de su cara. */
const callOnly = (b: unknown): boolean => { const o = (b ?? {}) as Record<string, unknown>; return !!o.call && !overlay2d({ ...o, call: undefined }); };
export const CALL_X = 0.33;
/** opener = primera escena del vídeo (14-12-2026): el fotograma 0 es la portada en TikTok/Reels y decide si la gente sigue. En su
 *  primer beat no hay latigazo de cámara (en el fotograma 0 miraba a un lado y Earl no salía), ni destello, y el titular ya está entero. */
export const InfoScene: React.FC<{ v: InfoVisual; t: number; dur: number; uid: string; opener?: boolean; closer?: boolean; action?: boolean; ready?: boolean; fps?: number; upperCaption?: boolean; tagBefore?: string }> = ({ v, t, dur, uid, opener, closer, action = false, ready = false, fps = 30, upperCaption = false, tagBefore }) => {
  const noTitles0 = useContext(NoTitlesCtx);
  const beats = v.beats;
  const timed = cutFix() && v.bg?.startsWith("toon_");
  // estado heredado por beat: etiqueta, fondo, suelo y gráfico persisten hasta que otro beat los cambia
  const st = useMemo(() => {
    let tag = v.tag, bg = v.bg ?? "navy", ground = !!v.ground, gr: G[] = [], runStart = 0, gAt = 0, gPrev: G[] = []; const used: Record<string, number> = {}, vs = varietySeed(beats[0]), held: Record<string, string> = {}, said = beats.map((b) => saysOf(b as Record<string, unknown>));
    const carry = (g: G, b: Record<string, unknown>) => { const who = isCast(g.who) ? castWho(g.who) : "él", own = typeof g.prop === "string" ? g.prop : undefined, p = own ? undefined : carried(String(g.pose), saysOf(b), held[who]); if (own ?? p) held[who] = (own ?? p)!; return p; };   // lo que lleva sin que el guion lo diga: lo que nombra la frase o, si dice «it», lo que ya llevaba
    return beats.map((b, k) => {
      const raw = k === 0 ? 0 : (b.at ?? (dur * k) / beats.length);
      const at = timed ? onFrame(raw, fps) : raw;
      if (b.tag !== undefined) tag = b.tag || undefined;
      if (b.bg) bg = b.bg; if (b.ground !== undefined) ground = b.ground;
      const prev = gr;
      const aside = has("clean_frame") && bg.startsWith("toon_") && callOnly(b) && !titled(b, at, !!opener) && asList(b.graphic).filter((g) => (g.type as string) === "mascot").length === 1;
      if (b.graphic !== undefined) { gPrev = gr; gr = asList(b.graphic).map((g) => (g.type as string) !== "mascot" ? g : { ...g, ...(aside && !g.path && !g.ride ? { x: CALL_X } : {}), _prop: carry(g, b as Record<string, unknown>), _mind: foodInMind(POSE_ALIAS[String(g.pose)] ?? String(g.pose), said, k), _vs: vs, _nth: (used[`${isCast(g.who)}|${g.pose}`] = (used[`${isCast(g.who)}|${g.pose}`] ?? -1) + 1) }); gAt = at; }   // un gráfico heredado sigue su animación, no la reinicia
      const sameType = gr.length && prev.length && gr[0].type === prev[0].type && !(gr[0] as G).fresh;
      if (!sameType && b.graphic !== undefined) runStart = at;
      return { b, at, tag, bg, ground, gr, prev: b.graphic !== undefined ? prev : gPrev, gAt, runStart, changed: b.graphic !== undefined && !sameType };
    });
  }, [beats, v.tag, v.bg, v.ground, dur, timed, fps]);
  let k = 0; for (let i = 0; i < st.length; i++) if (t >= st[i].at) k = i;
  const shotNow = v.shots?.length ? v.shots.reduce((active, candidate) => t >= (timed ? onFrame(candidate.at, fps) : candidate.at) ? candidate : active) : undefined;
  // `"nudge": false` en el beat: un solo plano, sin cerrarse a mitad (25-12-2026: en «your cat pushes a glass» el corte de cerca sacaba el vaso del cuadro justo al caer)
  const rolls = !!shotNow?.extra && has("clean_frame") && !!st[shotNow.beat]?.gr.some((g) => g.ride && g.path && g.pose === "run");   // montado y en marcha, un solo plano: el corte de relleno solo lo subía y lo bajaba (26-12-2026)
  const shot = shotNow?.extra && (rolls || (st[shotNow.beat]?.b as { nudge?: boolean } | undefined)?.nudge === false) ? v.shots!.find((q) => q.beat === shotNow.beat) ?? shotNow : shotNow;
  if (shot) k = shot.beat;
  const cur = st[k], prv = k > 0 ? st[k - 1] : null;
  const bt = Math.max(0, t - cur.at), rt = t - cur.runStart;
  // pantalla limpia: con titular, como siempre; con un rótulo de franja, el rótulo en su sitio; y si no, el dibujo solo
  const tidy = has("clean_frame") && cur.bg.startsWith("toon_"), head0 = !tidy || titled(cur.b, cur.at, !!opener), plate = tidy && !head0 && !overlay2d(cur.b) && cur.gr.some((g) => PLATES.has(String(g.type))), strip = plate || tidy && !head0 && stripOnly(cur.b), bare = tidy && !head0 && (!overlay2d(cur.b) || callOnly(cur.b)) && !plate, noTitles = noTitles0 || !head0;
  let tagAt = cur.at; for (let j = k; j > 0 && st[j - 1].tag === cur.tag; j--) tagAt = st[j - 1].at; const chip = tidy && !head0 && cur.tag && t - tagAt < CHIP_S && !(tagAt <= 0.001 && cur.tag === tagBefore) ? cur.tag : undefined;   // «DAY 5», al cambiar, y se va
  // el grupo sigue ahí entre beats con el mismo acto (antes cada beat lo volvía a hacer aparecer con un rebote) y, si está desde el
  // principio de la escena, ya estaba allí: no aparece (22-12-2026)
  const crowdOf = (j: number) => String((st[j].b as { crowd?: string }).crowd ?? "").split(":")[0];
  let crowdT = bt;
  if (crowdOf(k)) { let j = k; while (j > 0 && crowdOf(j - 1) === crowdOf(k) && st[j - 1].bg === cur.bg) j--; crowdT = st[j].at <= 0.001 ? 99 : Math.max(0, t - st[j].at) + (/^lift/.test(String(crowdOf(k))) ? 0 : 9); }   // cada beat es un corte: la gente ya estaba allí (24-12-2026: crecían desde enanos en pantalla)
  let seatSaid: string | undefined; for (let j = k; j >= 0 && !seatSaid && kin(st[j].bg, cur.bg); j--) seatSaid = seatNamed(saysOf(st[j].b as Record<string, unknown>));   // el sillón que trajo hace dos frases sigue siendo ese sillón
  let sameRun = 0; for (let j = k; j > 0 && kin(st[j - 1].bg, st[j].bg); j--) sameRun++;   // frases seguidas en este mismo sitio (o en el mismo, en otro momento: Kin.ts)
  const nextAt = k + 1 < st.length ? st[k + 1].at : dur;
  const xfade = worldMix(cur.bg, v.transition, cutFix(), bt);
  const open0 = !!opener && k === 0;
  // PRIMER PLANO DE REACCIÓN EN EL REMATE (23-12-2026): si el guion no puso ningún `cam: face` en todo el vídeo (el de la suegra no
  // llevaba ninguno), el último beat del vídeo lo lleva solo, cuando es un plano limpio del protagonista (autoFaceOk).
  const autoFace = !!closer && k === st.length - 1 && (cur.b as { nudge?: boolean }).nudge !== false && autoFaceOk(cur.b, cur.gr, cur.bg);   // con `nudge: false` el remate está al lado (el tornillo que cae), no en su cara
  const beatCam = shot?.extra ? undefined : ((cur.b as { cam?: string }).cam ?? (autoFace ? "face" : undefined));   // movimiento de cámara del beat (Toon3D.CAM_MOVES); con él, corte seco en vez de fundido
  const slowmo = !!(cur.b as { slowmo?: boolean }).slowmo && cur.bg.startsWith("toon_");   // cámara lenta (19-12-2026): la acción a 1/4 y la cámara gira
  // PLANO CORTO DEL OBJETO, SOLO (mejora 11): en un corte de relleno, si la frase nombra lo que lleva en la mano («cookies», «hot dog»), ese
  // corte se acerca al objeto en vez de repetir el plano medio. El guion también puede pedirlo con `cam: "prop"`.
  const bigProp = (Array.isArray(cur.b.graphic) ? cur.b.graphic : [cur.b.graphic]).some((g) => ["mic", "steering_wheel", "pie", "toaster", "gift", "turkey", "ham", "vacuum", "six_socks", "three_sweater", "sweater", "trash_bag", "pizza_box", "fruitcake"].includes(String((g as { prop?: string } | undefined)?.prop)));   // lo grande no se acerca (24-12-2026): el regalo llenaba la pantalla de rojo y tapaba la cara 2,5 s en el gancho
  const duoNow = cur.gr.filter((g) => g.type === "mascot").length > 1;   // con dos, el corte al objeto metía media cara de cada uno por los lados («the manager scans my card», 25-12-2026): van los dos de cerca
  const propCut = !!shot?.extra && !bigProp && !duoNow && !overlay2d(cur.b) && propNamed(cur.gr, cur.b as Record<string, unknown>);
  // PLANO CORTO DE UN OBJETO DEL DECORADO, SOLO (n.º 28): igual que el de la mano, pero con el objeto de detalle del sitio (el jamón de la mesa…)
  // …salvo que la frase de al lado ya lo enseñe de cerca: «SANTA IS ASLEEP / ON YOUR COUCH» eran dos segundos de la misma imagen (24-12-2026)
  const shownNear = [k - 1, k + 1].some((j) => !!st[j] && st[j].bg === cur.bg && !!(st[j].b as { insert?: string }).insert);
  const setCut = !!shot?.extra && !propCut && !shownNear && !overlay2d(cur.b) && !(cur.b as { insert?: string }).insert && cur.bg.startsWith("toon_") && namesAny(focusWords(cur.bg), cur.b as Record<string, unknown>);
  // LA REACCIÓN, DE CERCA (26-12-2026): en el segundo plano de una frase con `insert` él salía de cuerpo entero justo delante de lo que se acababa de enseñar (la botella de leche del ganador, cortada:
  // «NER»; el oso dormido, tapado con su cartel). Se corta a su cara, como en los dibujos: lo que hay detrás deja de importar.
  const reactCut = !!shot?.extra && !!(cur.b as { insert?: string }).insert && !duoNow && !overlay2d(cur.b) && cur.bg.startsWith("toon_");
  const camMove = propCut ? "prop" : reactCut ? "face" : open0 && beatCam === "whip" ? undefined : beatCam ?? (slowmo ? "orbit" : undefined);
  const punch = 1 + 0.025 * Math.exp(-bt * 5) * (k > 0 ? 1 : 0);
  const impact = has("impact_frame") && !open0 && cur.bg.startsWith("toon_") && k === (v.reveal ? 0 : st.length - 1);
  // Entrada action_open (18-12-2026, el primer segundo de TikTok): en el fotograma 0 el protagonista ya está en plena acción
  // (gesto entero, sin arranque desde quieto), líneas de impacto 0,1 s y una sacudida corta. La voz y el titular no cambian.
  const actionOpen = open0 && action && cur.bg.startsWith("toon_") && camMove === undefined;
  const shake = actionOpen && bt < 0.3 ? 10 * (1 - bt / 0.3) * Math.sin(bt * 60 + 1.2) : impact && bt < 0.1 ? [9, -6, 3][Math.floor(bt * 30)] : cur.b.shake && bt < 0.6 ? 12 * (1 - bt / 0.6) * Math.sin(bt * 70) : 0;
  const push = 1 + 0.07 * EASE.inOut(clamp(t / Math.max(1, dur)));
  const sway = `translate(${14 * Math.sin(t * 0.45 + uid.length)},${10 * Math.sin(t * 0.6)})`;   // deriva lenta: el plano nunca queda quieto
  const draw = (s: typeof cur, op: number, key: string) => <GroundCtx.Provider value={s.bg.startsWith("toon_") ? { name: s.bg, t, shot: s === cur ? k : k - 1 } : null}>{s.gr.map((g, i) => {
    const C = GRAPHICS[g.type]; if (!C) return null;
    const prevG = i < s.prev.length ? s.prev[i] : null;
    const gg = (g.type as string) === "arcade" ? { ...g, _head: `${(s.b as { head?: string }).head ?? ""} ${(s.b as { hi?: string }).hi ?? ""}` } : g;   // el marcador sabe qué dice el titular
    return <g key={`${key}${i}`} opacity={op}><C g={gg} prev={prevG} bt={t - s.gAt} rt={t - s.runStart} dur={(k + 1 < st.length ? st[k + 1].at : dur) - s.at} t={t} uid={`${uid}-${key}${i}`} /></g>;
  })}</GroundCtx.Provider>;
  // En escenario 3D la cámara la lleva el 3D: el personaje no se desliza ni crece por su cuenta (se quedaría flotando sobre el suelo).
  const in3d = cur.bg.startsWith("toon_");
  // Congelar solo el mundo. La voz, el karaoke y el reloj nunca se detienen.
  const freeze = open0 && in3d && has("hook_freeze");
  const cover = freeze && t < 0.4;
  const recover = clamp((t - 0.4) / Math.max(0.01, Math.min(1, nextAt) - 0.4));
  // «Ese soy yo» (19-12-2026): `"freeze": "YEP. THAT'S ME."` en un beat 3D congela el mundo a los 0,45 s (la voz sigue), con rótulo y flecha
  const fz = in3d ? (cur.b as { freeze?: string }).freeze : undefined;
  const worldT0 = freeze ? 2 / 15 + Math.max(0, t - 0.4) + (0.4 - 2 / 15) * recover : t;
  const tbc = in3d && !!(cur.b as { tbc?: boolean }).tbc;   // «TO BE CONTINUED» (19-12-2026): se congela a los 0,35 s en sepia con la flecha
  const snap = in3d ? (cur.b as { photo?: string }).photo : undefined;   // foto (26-12-2026): destello, la imagen se queda quieta y pasa a ser una foto con su marco y su pie
  const worldT = tbc ? Math.min(worldT0, cur.at + 0.35) : snap ? Math.min(worldT0, cur.at + PHOTO_AT) : fz ? Math.min(worldT0, cur.at + 0.45) : slowmo ? cur.at + Math.min(bt, 0.15) + Math.max(0, bt - 0.15) * 0.25 : worldT0;
  // Portada en plena acción (23-12-2026): en el primer plano del vídeo los gestos ya están enteros en el fotograma 0, el del
  // protagonista y el de quien le acompaña (antes solo con la entrada action_open y solo el protagonista; el resto de vídeos
  // abría con los dos de pie, quietos, y el gesto llegaba a los 0,3 s). OPEN_LEAD = lo que tarda el muelle en asentarse.
  const lead0 = open0 && (action || ready) && cur.bg.startsWith("toon_") && camMove === undefined ? OPEN_LEAD : 0;
  // CORTE EN ACCIÓN (24-12-2026): cada escena empezaba con los brazos caídos y el gesto tardaba 0,3 s en llegar. Ahora el corte entra con el
  // gesto ya en marcha (CUT_LEAD), como se monta en dibujos; en el resto de planos el gesto sale del anterior.
  const cutLead = !prv && in3d ? CUT_LEAD : 0;
  // de quien se cae hace falta saber cuánto dura su gesto (si da para verle correr en el sitio y para que se incorpore), también si sigue en el beat siguiente
  const lastOf = (j: number) => { while (j + 1 < st.length && st[j + 1].gAt === st[j].gAt) j++; return j + 1 < st.length ? st[j + 1].at : dur; }, leadIn = (gr: Record<string, unknown>[], two = false) => (lead0 ? coverLead((two ? person3d2(gr, 0) : person3d(gr, 0)) ?? {}) ?? lead0 : cutLead), fell = <P extends { pose?: string }>(q: P, j: number, lead: number): P => (q.pose === "fall" ? { ...q, bd: lastOf(j) - st[j].gAt + lead, cover: lead0 > 0 && j === k } : q);
  const hero0 = (() => { const l = leadIn(cur.gr), q = person3d(cur.gr, worldT - cur.gAt + l); return q && fell(q, k, l); })();   // action_open: el gesto ya está completo en el fotograma 0
  // movimiento de dibujos (19-12-2026): la pose nueva sale desde la del beat anterior (o desde estar de pie), con muelle
  // con qué ropa se le vio por última vez en la escena (26-12-2026: tras un plano de la madre y el jefe, él volvía con la misma camiseta y salía el «¡puf!» encima del titular)
  const prevKit = (() => { for (let i = k - 1; i >= 0; i--) { const h = person3d(st[i].gr, 0); if (h) return h.outfit?.kind ?? ""; } return undefined; })();
  const heldBefore = prv ? person3d(prv.gr, 0)?.prop : undefined;
  // De qué caída se levanta (28-12-2026): su clase, hacia dónde le quedaron los pies (si no, en el plano siguiente aparecía con la cabeza en el otro lado) y por dónde iba, con el adelanto con que entró
  type Fell = { pose?: string; spill?: string; side?: number; fx?: number; path?: [number, number][] };
  const openCam = (st[0]?.b as { cam?: string; slowmo?: boolean } | undefined), openLed = !!opener && (action || ready) && !!st[0]?.bg.startsWith("toon_") && (openCam?.cam === undefined || openCam.cam === "whip") && !openCam?.slowmo;
  const cameFrom = (q: Fell | null | undefined, j: number, other?: Fell | null) => { if (q?.pose !== "fall") return {}; const P = q.path, go = P ? P[P.length - 1][0] - P[0][0] : 0, first = j >= 0 && st[j].gAt <= 0.001, cov = first && openLed, lead = !first ? 0 : cov ? coverLead(q) ?? 0 : CUT_LEAD;
    return { fromSpill: q.spill, fromHand: !!q.side || undefined, fromSide: spillSide({ pose: "fall", spill: q.spill, side: q.side, fx: q.fx, bt: 0, ...(Math.abs(go) > 0.05 ? { heading: (Math.sign(go) * Math.PI) / 2 } : {}), ...(other ? { pair: Math.sign((other.fx ?? 0.5) - (q.fx ?? 0.5)) || 1 } : {}) }), fromBd: lastOf(j) - st[j].gAt + lead, fromCover: cov || undefined, fromLead: lead }; };
  const hero = hero0 ? { ...hero0, newProp: !!hero0.prop && (hero0.prop !== heldBefore || propNamed(cur.gr, cur.b as Record<string, unknown>)) || undefined, don: !!hero0.hat && !shot?.extra && DON.test(saysOf(cur.b as Record<string, unknown>)) || undefined, from: (prv ? person3d(prv.gr, 0)?.pose : undefined) ?? "stand", ...cameFrom(prv ? person3d(prv.gr, 0) : null, k - 1, prv ? person3d2(prv.gr, 0) : null), fromNth: prv ? person3d(prv.gr, 0)?.nth : undefined, fromMood: prv ? person3d(prv.gr, 0)?.mood : undefined, fromBt: prv && prv.bg === cur.bg ? worldT - prv.gAt : undefined,   // el gesto anterior, tal como iba (Body.blended)
    poof: prevKit !== undefined && (hero0.outfit?.kind ?? "") !== prevKit ? bt : undefined } : hero0;   // ¡puf! al cambiar de traje
  const anchor = cover && hero && camMove !== "face"
    ? personOnSet(cur.bg, worldT, cur.b.extras?.length ? 0.5 : hero.fx, personSize(cur.gr)) : null;
  const side = anchor && anchor.x > SW / 2 ? -1 : 1;
  // impact_particles (18-12-2026): ráfaga de 0,7 s cuando el protagonista CAMBIA a un gesto fuerte (o hay sacudida); nunca en la portada
  const prevPose = prv ? person3d(prv.gr, 0)?.pose : undefined;
  const burst = has("impact_particles") && in3d && hero && !open0 && camMove !== "face" && !(cur.b as { insert?: string }).insert && bt < BURST_S
    && (hero.pose !== prevPose || !!cur.b.shake) ? burstFor(hero.pose, !!cur.b.shake) : null;

  // al sacudirse, la imagen crece lo justo para que no asome el negro por el borde (26-12-2026: una raya negra a la derecha en cada golpe)
  const jolt = actionOpen && bt < 0.3 ? 10 * (1 - bt / 0.3) : impact && bt < 0.1 ? 9 : cur.b.shake && bt < 0.6 ? 12 * (1 - bt / 0.6) : 0;
  return <div style={{ position: "absolute", inset: 0, transform: `translate(${shake}px,${shake * 0.4}px)${jolt ? ` scale(${(1 + (2 * jolt + 1) / SW).toFixed(5)})` : ""}` }}>
    <svg width={SW} height={SH} style={{ position: "absolute", inset: 0 }}>
      {prv && prv.bg !== cur.bg && xfade < 1 ? <Background bg={prv.bg} ground={prv.ground} t={t} uid={`${uid}-b0`} /> : null}
      <g opacity={prv && prv.bg !== cur.bg ? xfade : 1}><Background bg={cur.bg} ground={cur.ground} t={t} uid={`${uid}-b1`} /></g>
    </svg>
    {/* escenarios 3D de dibujos: lienzo transparente entre el cielo (SVG de detrás) y los personajes (SVG de delante) */}
    {prv && prv.bg !== cur.bg && xfade < 1 && prv.bg.startsWith("toon_") && !camMove ? <Toon3D name={prv.bg} t={t} shot={k - 1} named={saysOf(prv.b as Record<string, unknown>)} size={personSize(prv.gr)} person={person3d(prv.gr, t - prv.gAt)} person2={person3d2(prv.gr, t - prv.gAt)} who2={who2Of(prv.gr)} /> : null}
    {cur.bg.startsWith("toon_") ? <Toon3D opening={open0 && bt < 0.7} seatSaid={seatSaid} clean={bare} titleRows={bare ? 0 : strip ? 2 : noTitles ? 0 : titleRows(cur.b)} phone={shot?.extra ? undefined : (cur.b as { phone?: PhoneSay }).phone} again={sameRun % 2 === 1 && (cur.b as { nudge?: boolean }).nudge !== false} known={k > 0 && seen(st[k - 1].bg, cur.bg)} wide={overlay2d(cur.b) && !strip && !bare} marks={(cur.b as { marks_at?: number[] }).marks_at} lapse={!!(cur.b as { timecard?: string }).timecard} vista={(cur.b as { vista?: number }).vista} punch={!!shot?.extra && (!overlay2d(cur.b) || bandOnly(cur.b))} lowTitle={cur.gr.some((g) => String(g.type) === "mission")} name={cur.bg} t={worldT} shot={shot?.k ?? k} named={saysOf(cur.b as Record<string, unknown>)} insert={shot?.extra ? (setCut ? "auto" : undefined) : (cur.b as { insert?: string }).insert} extras={(cur.b as { extras?: string[] }).extras} react={reactCut} move={camMove} bt={slowmo ? bt : Math.max(0, worldT - cur.at)} bd={nextAt - cur.at} size={personSize(cur.gr)} person={hero} person2={((q) => { if (!q) return q; const q0 = prv ? person3d2(prv.gr, worldT - prv.gAt) : undefined; return { ...fell(q, k, leadIn(cur.gr, true)), from: q0?.pose ?? "stand", ...cameFrom(q0, k - 1, prv ? person3d(prv.gr, 0) : null), fromNth: q0?.nth, fromMood: q0?.mood, fromBt: q0 && prv!.bg === cur.bg && (!has("clean_frame") || who2Of(prv!.gr) === who2Of(cur.gr)) /* otra persona no viene del gesto de la anterior */ ? q0.bt : undefined }; })(person3d2(cur.gr, worldT - cur.gAt + leadIn(cur.gr, true)))} who2={who2Of(cur.gr)} weather={(cur.b as { weather?: string }).weather} tod={(cur.b as { time_of_day?: string }).time_of_day} lights={(cur.b as { lights?: string }).lights} door={(cur.b as { door?: string }).door} egg={(v as { egg?: { kind: string; seed: number } }).egg} grade={tbc && bt >= 0.35 ? "sepia" : (cur.b as { grade?: string }).grade} smash={(cur.b as { smash?: string }).smash} fx={(cur.b as { fx?: string }).fx} crowd={(cur.b as { crowd?: string }).crowd} crowdCast={(cur.b as { crowd_cast?: string[] }).crowd_cast} castMark={castNamed(cur.b as Record<string, unknown>)} crowdT={crowdT} ball={(cur.b as { ball?: string }).ball} launch={(cur.b as { launch?: string }).launch} spotlight={!!(cur.b as { spotlight?: boolean }).spotlight} tv={(cur.b as { tv?: string }).tv} stage={(cur.b as { stage?: string }).stage ? { spec: (cur.b as { stage?: string }).stage!, bt: Math.max(0, worldT - cur.at), bd: nextAt - cur.at, partner: (cur.b as { stage_partner?: string }).stage_partner } : undefined} drop={(cur.b as { drop?: string }).drop ? { kind: (cur.b as { drop?: string }).drop!, bt, seed: k * 7 + uid.length } : undefined} burst={burst ? { kind: burst, bt, seed: k * 13 + uid.length } : undefined} opacity={prv && prv.bg !== cur.bg && !camMove ? xfade : 1} /> : null}
    <svg width={SW} height={SH} style={{ position: "absolute", inset: 0, transform: plate ? `translateY(${-STRIP_UP}px)` : undefined }}>
      <g transform={in3d ? undefined : `${sway} translate(${SW / 2},${SH / 2}) scale(${push * punch}) translate(${-SW / 2},${-SH / 2})`}>
        {prv && cur.changed && xfade < 1 ? <g transform={in3d ? undefined : `translate(${SW / 2},1000) scale(${1 + 0.12 * xfade}) translate(${-SW / 2},-1000)`}>{draw(prv, 1 - xfade, "o")}</g> : null}
        <g transform={cur.changed && xfade < 1 && !in3d ? `translate(${SW / 2},1000) scale(${0.86 + 0.14 * EASE.out(xfade)}) translate(${-SW / 2},-1000)` : undefined}>{draw(cur, cur.changed ? xfade : 1, "c")}</g>
      </g>
    </svg>
    {impact ? <Impact seconds={bt} /> : actionOpen ? <Impact seconds={bt} /> : null}
    {anchor ? <svg width={SW} height={SH} style={{ position: "absolute", inset: 0 }}>
      <g transform={`translate(${anchor.x + side * (0.32 * anchor.h + 12 * Math.sin(t * 18))},${anchor.y - anchor.h * 0.73}) scale(${side},1)`}>
        <path d="M 0 0 L 50 -100 L 67 -68 Q 155 -132 225 -74 Q 147 -86 95 -29 L 121 -2 Z"
          fill="#ff312d" stroke="#fff" strokeWidth={11} strokeLinejoin="round" />
      </g>
    </svg> : null}
    {snap && bt >= PHOTO_AT ? <SnapShot text={snap} bt={bt - PHOTO_AT} /> : null}
    {in3d && (cur.b as { crack_screen?: boolean }).crack_screen && bt >= 0.1 ? <ScreenCrack bt={bt - 0.1} /> : null}{/* el cristal roto, por debajo del titular: los radios cruzaban las letras (25-12-2026) */}
    {prv && !in3d && !noTitles && bt < 0.16 ? <Headline b={prv.b} tag={prv.tag} bt={9} out={1 - bt / 0.16} light={LIGHT.has(prv.bg)} /> : null}
    {noTitles ? null : in3d && has("clay_depth") ?
      <ClayTitles b={cur.b} tag={cur.tag} uid={uid} protect={protectTitle(cur.bg, true, camMove, (cur.b as { insert?: string }).insert)}
        compact={hasPlaque(cur.bg) || camMove === "face" || !!(cur.b as { insert?: string }).insert} upperCaption={upperCaption}
        frame={Math.round(t * fps)} fps={fps} opener={open0} elapsed={bt} /> :
      <Headline protect={protectTitle(cur.bg, cutFix(), camMove, (cur.b as { insert?: string }).insert)} cover={cover} b={cur.b} tag={cur.tag} bt={open0 ? bt + 1 : in3d ? bt + 0.16 : Math.max(0, bt - 0.12)} out={clamp((nextAt - t) / 0.12 + 0.0001)} light={LIGHT.has(cur.bg)} />}
    {chip ? <TagChip text={chip} age={t - tagAt} left={CHIP_S - (t - tagAt)} /> : null}
    {cur.b.pop ? <Pop s={cur.b.pop} bt={bt} /> : null}
    {in3d && (cur.b as { lines?: string }).lines ? <MangaLines kind={(cur.b as { lines?: string }).lines!} t={t} /> : null}
    {in3d && (cur.b as { dream?: boolean }).dream ? <DreamFrame t={t} /> : null}
    {in3d && (cur.b as { grade?: string }).grade === "oldfilm" ? <OldFilm t={t} /> : null}
    {tbc && bt >= 0.35 ? <ToBeContinued bt={bt - 0.35} at={hero ? personOnSet(cur.bg, worldT, hero.fx, personSize(cur.gr), shot?.k ?? k) : null} /> : null}
    <div style={{ position: "absolute", inset: 0, transform: strip ? `translateY(${-STRIP_UP}px)` : undefined }}>
    {in3d && (cur.b as { news?: string }).news ? <Newspaper text={(cur.b as { news?: string }).news!} bt={bt} /> : null}
    {in3d && (cur.b as { achievement?: string }).achievement ? <Achievement text={(cur.b as { achievement?: string }).achievement!} bt={bt} /> : null}
    {in3d && (cur.b as { receipt?: [string, string][] }).receipt ? <Receipt items={(cur.b as { receipt?: [string, string][] }).receipt!} bt={bt} /> : null}
    {in3d && (cur.b as { call?: string }).call ? <IncomingCall aside={bare} out={!!(cur.b as { call_out?: boolean }).call_out} take={!!(cur.b as { call_take?: boolean }).call_take} who={(cur.b as { call?: string }).call!} bt={bt} /> : null}
    {in3d && (cur.b as { typing?: string }).typing ? <Typing who={(cur.b as { typing?: string }).typing!} bt={bt} coon={isCoon()} /> : null}
    {in3d && (cur.b as { gps?: string }).gps ? <GpsCard text={(cur.b as { gps?: string }).gps!} bt={bt} /> : null}
    {in3d && (cur.b as { calendar?: string[] }).calendar ? <Calendar days={(cur.b as { calendar?: string[] }).calendar!} bt={bt} says={saysOf(cur.b as Record<string, unknown>)} /> : null}
    {in3d && (cur.b as { choice?: string[] }).choice ? <Choice a={(cur.b as { choice: string[] }).choice} bt={bt} /> : null}
    {in3d && (cur.b as { poll?: { q: string; a: string[]; win?: number } }).poll ? (() => { const pl = (cur.b as { poll: { q: string; a: string[]; win?: number } }).poll; return <Poll q={pl.q} a={pl.a} win={pl.win ?? 0} bt={bt} />; })() : null}
    {in3d && (cur.b as { chart?: string }).chart ? <StockChart kind={(cur.b as { chart?: string }).chart!} bt={bt} /> : null}
    {in3d && (cur.b as { vs?: string[] }).vs ? <VersusCard a={(cur.b as { vs: string[] }).vs[0]} b={(cur.b as { vs: string[] }).vs[1]} bt={bt} /> : null}
    {in3d && (cur.b as { timecard?: string }).timecard ? <TimeCard text={(cur.b as { timecard?: string }).timecard!} bt={bt} /> : null}
    {in3d && (cur.b as { stamp?: string }).stamp && bt >= 0.15 ? <Stamp text={(cur.b as { stamp?: string }).stamp!} bt={bt} at={hero ? personOnSet(cur.bg, worldT, hero.fx, personSize(cur.gr), shot?.k ?? k) : null} /> : null}
    {in3d && (cur.b as { rating?: { stars: number; text?: string } }).rating ? <Rating stars={(cur.b as { rating?: { stars: number } }).rating!.stars} text={(cur.b as { rating?: { text?: string } }).rating!.text} bt={bt} /> : null}
    {in3d && (cur.b as { chat?: string[] }).chat ? <LiveChat msgs={(cur.b as { chat?: string[] }).chat!} bt={bt} /> : null}
    {in3d && (cur.b as { loading?: string }).loading ? <Loading what={(cur.b as { loading?: string }).loading!} bt={bt} /> : null}
    {in3d && (cur.b as { count?: [number, number] }).count ? <CountUp c={(cur.b as { count: [number, number] }).count} bt={bt} dur={nextAt - (t - bt)} right={(hero?.fx ?? 0.3) < 0.5} /> : null}
    {in3d && (cur.b as { travel?: string[] }).travel ? <TravelMap stops={(cur.b as { travel?: string[] }).travel!} bt={bt} /> : null}
    {in3d && strip && (cur.b as { texts?: { from: string; msg: string }[] }).texts ? <Notifs items={(cur.b as { texts?: { from: string; msg: string }[] }).texts!} bt={bt} /> : null}
    </div>
    {in3d && hero && (cur.b as { panels?: number }).panels ? [1, 2].slice(0, Math.min(2, ((cur.b as { panels?: number }).panels ?? 1) - 1)).map((j) => {   // viñetas de cómic (19-12-2026)
      const bx = j === 1 ? { x: 36, r: -2.5 } : { x: 556, r: 2.5 }, w = 488, h = 520, kk = EASE.out(clamp((bt - 0.12 * j) / 0.22)), sc = 0.6;
      return <div key={`pnl${j}`} style={{ position: "absolute", left: bx.x, top: 905, width: w, height: h, overflow: "hidden", border: "10px solid #fff", outline: "6px solid #111",
        transform: `rotate(${bx.r}deg) scale(${kk})`, background: "#202028", boxShadow: "0 18px 40px rgba(0,0,0,.5)" }}>
        <div style={{ position: "absolute", left: w / 2 - 540 * sc, top: h / 2 - (j === 1 ? 1105 : 900) * sc, width: 1080, height: 1920, transform: `scale(${sc})`, transformOrigin: "0 0" }}>
          <Toon3D name={cur.bg} t={worldT} shot={k} size={personSize(cur.gr)} person={hero} person2={person3d2(cur.gr, worldT - cur.gAt + lead0)} who2={who2Of(cur.gr)}
            move={j === 1 ? "face" : "dutch"} bt={bt} bd={nextAt - cur.at} weather={(cur.b as { weather?: string }).weather} tod={(cur.b as { time_of_day?: string }).time_of_day} lights={(cur.b as { lights?: string }).lights} />
        </div></div>;
    }) : null}
    {in3d && !strip && (cur.b as { texts?: { from: string; msg: string }[] }).texts ? <Notifs items={(cur.b as { texts?: { from: string; msg: string }[] }).texts!} bt={bt} /> : null}
    {in3d && (cur.b as { film?: Film }).film ? <FilmTag f={(cur.b as { film: Film }).film} bt={bt} t={t} marks={(cur.b as { marks_at?: number[] }).marks_at} /> : null}
    {in3d && (cur.b as { ping?: Ping }).ping ? <PingCard p={(cur.b as { ping: Ping }).ping} bt={bt} marks={(cur.b as { marks_at?: number[] }).marks_at} /> : null}
    {fz && hero && bt >= 0.45 ? <FreezeTag text={fz} at={personOnSet(cur.bg, worldT, hero.fx, personSize(cur.gr))} bt={bt - 0.45} /> : null}
    {cur.b.flash && !open0 && !impact && bt < 0.25 ? <div style={{ position: "absolute", inset: 0, background: "#fff", opacity: 0.55 * (1 - bt / 0.25) }} /> : null}
  </div>;
};
