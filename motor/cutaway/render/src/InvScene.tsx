// Estilo «investigación» (1-12-2026): decorado 3D (Inv3D) + titular rojo arriba + tarjeta de fecha/hora + pantallas de
// «prueba» (transcripción, periódico, informe oficial, ficha) que entran sobre el decorado desenfocado.
// Referencia: explicativos virales de casos reales en 3D low-poly. Campos en EPISODE_FORMAT.md («Tercer estilo»).
import React from "react";
import { AbsoluteFill } from "remotion";
import { Inv3D } from "./Inv3D";
import { InvBeat, InvScreen, InvVisual } from "./types";
import { EASE, clamp } from "./util";

const TONE: Record<string, string> = { white: "#ffffff", red: "#e8322b", yellow: "#ffd400", ice: "#9fd8ff", grey: "#9aa3ad" };
const FONT = "Montserrat";

/** Pantalla vigente en cada beat (hereda la anterior si no se define; null la quita) y cuándo apareció. */
function screenAt(beats: InvBeat[], k: number): { sc: InvScreen | null; from: number } {
  let sc: InvScreen | null = null, from = 0;
  for (let i = 0; i <= k; i++) { const b = beats[i]; if (b.screen !== undefined) { sc = b.screen; from = b.at ?? 0; } }
  return { sc, from };
}

const Headline: React.FC<{ b: InvBeat; lt: number }> = ({ b, lt }) => {
  const a = EASE.out(clamp(lt / 0.25));
  if (!b.head && !b.hi) return null;
  return <div style={{ position: "absolute", left: 70, right: 70, top: 200, transform: `translateY(${(1 - a) * -36}px)`, opacity: a, zIndex: 4 }}>
    {b.head ? <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 86, lineHeight: 1.02, color: TONE[b.tone ?? "white"], textShadow: "0 6px 18px rgba(0,0,0,.65)" }}>{b.head.toUpperCase()}</div> : null}
    {b.hi ? <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 86, lineHeight: 1.02, color: TONE[b.hi_tone ?? "red"], textShadow: "0 6px 18px rgba(0,0,0,.65)" }}>{b.hi.toUpperCase()}</div> : null}
  </div>;
};

const DateCard: React.FC<{ d: { big: string; small?: string }; lt: number; hasHi: boolean }> = ({ d, lt, hasHi }) => {
  const a = EASE.out(clamp((lt - 0.1) / 0.25));
  return <div style={{ position: "absolute", left: 70, top: hasHi ? 400 : 310, zIndex: 4, opacity: a, transform: `scale(${0.85 + 0.15 * a})`, transformOrigin: "0 0",
    border: "4px solid #d9a63a", background: "rgba(10,10,14,.85)", padding: "6px 24px 10px", borderRadius: 10 }}>
    <div style={{ fontFamily: FONT, fontWeight: 900, color: "#f2c14e", fontSize: 76, lineHeight: 1 }}>{d.big}</div>
    {d.small ? <div style={{ fontFamily: FONT, fontWeight: 700, color: "#ddd", fontSize: 26, letterSpacing: 4, marginTop: 4 }}>{d.small.toUpperCase()}</div> : null}
  </div>;
};

// ------------------------------------------------------------------ pantallas de prueba
const PANEL: React.CSSProperties = { position: "absolute", left: 80, right: 80, top: 520, boxShadow: "0 30px 80px rgba(0,0,0,.7)", boxSizing: "border-box" };
const MONO = "'DejaVu Sans Mono', 'Courier New', monospace";

const Transcript: React.FC<{ s: Extract<InvScreen, { type: "transcript" }>; lt: number }> = ({ s, lt }) => {
  const last = s.lines.length - 1; const full = s.lines[last]?.text ?? "";
  const n = Math.floor(clamp((lt - 0.35) / Math.max(0.8, full.length / 24)) * full.length);
  const enter = EASE.out(clamp(lt / 0.35));
  return <div style={{ ...PANEL, background: "#f3efe4", borderRadius: 10, padding: "44px 48px", transform: `translateY(${(1 - enter) * 120}px) rotate(-2deg) scale(${1 + lt * 0.035})`, opacity: enter }}>
    <div style={{ fontFamily: FONT, fontWeight: 800, letterSpacing: 3, fontSize: 30, color: "#555", borderBottom: "3px solid #222", paddingBottom: 14, marginBottom: 22 }}>{(s.title ?? "Transcript").toUpperCase()}</div>
    {s.lines.map((l, i) => {
      const isLast = i === last;
      return <div key={i} style={{ fontFamily: MONO, fontSize: 44, lineHeight: 1.4, color: "#222", margin: "14px 0",
        ...(isLast ? { background: "rgba(232,50,43,.15)", borderLeft: "8px solid #e8322b", padding: "8px 16px" } : { opacity: 0.85 }) }}>
        {l.time ? <b style={{ color: "#000" }}>{l.time} </b> : null}<b>{l.who}:</b> {isLast ? full.slice(0, n) : l.text}
        {isLast ? <span style={{ display: "inline-block", width: 20, height: 42, background: "#222", verticalAlign: -5, opacity: Math.floor(lt * 3) % 2 ? 0 : 1 }} /> : null}
      </div>;
    })}
    {s.after && lt > 0.5 + full.length / 24 ? <div style={{ fontFamily: MONO, fontSize: 38, color: "#e8322b", fontWeight: 700, marginTop: 10 }}>[ {s.after.toUpperCase()} ]</div> : null}
  </div>;
};

const News: React.FC<{ s: Extract<InvScreen, { type: "news" }>; lt: number }> = ({ s, lt }) => {
  const k = EASE.out(clamp(lt * 2.2));
  return <div style={{ ...PANEL, background: "#ece5d3", padding: "36px 44px", color: "#1a1a1a", transform: `translateY(${(1 - k) * 1300}px) rotate(${-8 + k * 5}deg) scale(${1.04 + lt * 0.035})` }}>
    <div style={{ fontFamily: "Bitter, Georgia, serif", fontWeight: 900, textAlign: "center", fontSize: 58, borderBottom: "4px double #1a1a1a", paddingBottom: 8 }}>{s.paper ?? "The Evening Ledger"}</div>
    <div style={{ display: "flex", justifyContent: "space-between", fontFamily: FONT, fontWeight: 700, fontSize: 19, letterSpacing: 2, borderBottom: "2px solid #1a1a1a", padding: "8px 0", marginBottom: 20 }}>
      <span>{(s.date ?? "").toUpperCase()}</span><span>FINAL EDITION</span></div>
    <div style={{ fontFamily: "Anton, Impact, sans-serif", fontSize: 104, lineHeight: 1, textTransform: "uppercase", marginBottom: 18 }}>{s.headline}</div>
    {s.body ? <div style={{ columns: 2, columnGap: 28, fontFamily: "'Crimson Text', Georgia, serif", fontSize: 30, lineHeight: 1.35, color: "#333" }}>{s.body}</div> : null}
  </div>;
};

const Report: React.FC<{ s: Extract<InvScreen, { type: "report" }>; lt: number }> = ({ s, lt }) => {
  const enter = EASE.out(clamp(lt / 0.35)); const hl = new Set(s.hl ?? []);
  return <div style={{ ...PANEL, background: "#fbfbf8", padding: "40px 46px", transform: `translateY(${(1 - enter) * 100}px) rotate(1.5deg) scale(${1 + lt * 0.035})`, opacity: enter }}>
    <div style={{ display: "flex", alignItems: "center", gap: 18, borderBottom: "3px solid #1c2b4a", paddingBottom: 14, marginBottom: 22 }}>
      <div style={{ width: 70, height: 70, borderRadius: 35, background: "#1c2b4a", color: "#fff", fontFamily: FONT, fontWeight: 900, fontSize: 20, display: "flex", alignItems: "center", justifyContent: "center" }}>{s.agency.slice(0, 4)}</div>
      <div><div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 36, color: "#1c2b4a" }}>{s.agency.toUpperCase()}</div>
        <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 28, color: "#555" }}>{s.title}</div></div>
    </div>
    {s.lines.map((l, i) => {
      const order = [...hl].indexOf(i); const w = hl.has(i) ? clamp((lt - 0.6 - order * 0.5) / 0.5) * 100 : 0;
      return <div key={i} style={{ position: "relative", fontFamily: "'Crimson Text', Georgia, serif", fontSize: 46, lineHeight: 1.3, color: "#222", margin: "10px 0" }}>
        {hl.has(i) ? <div style={{ position: "absolute", left: -6, top: 4, bottom: 2, width: `calc(${w}% + 12px)`, background: "rgba(255,212,0,.55)", zIndex: 0 }} /> : null}
        <span style={{ position: "relative" }}>{l}</span></div>;
    })}
  </div>;
};

const ICON: Record<string, string> = {
  plane: "M20 55 L300 48 L380 50 L300 56 L20 60 Z M140 50 L210 15 L235 15 L190 52 Z M140 58 L210 92 L235 92 L190 56 Z M30 55 L10 35 L25 35 L60 54Z",
  ship: "M40 60 L360 60 L330 88 L70 88 Z M120 60 L120 36 L250 36 L250 60 Z M160 36 L160 18 L190 18 L190 36Z",
  train: "M60 30 L330 30 Q360 30 360 60 L360 80 L60 80 Z M90 40 L130 40 L130 58 L90 58Z M160 40 L200 40 L200 58 L160 58Z M230 40 L270 40 L270 58 L230 58Z",
  person: "M200 14 A16 16 0 1 1 199.9 14 Z M180 40 L220 40 L228 90 L172 90 Z",
};

const FileCard: React.FC<{ s: Extract<InvScreen, { type: "file" }>; lt: number }> = ({ s, lt }) => {
  const enter = EASE.out(clamp(lt / 0.35)); const st = EASE.out(clamp((lt - 0.7) / 0.18));
  return <div style={{ ...PANEL, background: "#f4f1ea", borderTop: "18px solid #c62828", padding: "32px 44px", transform: `translateY(${(1 - enter) * 120}px) rotate(-1.5deg) scale(${1 + lt * 0.035})`, opacity: enter }}>
    <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 40, color: "#c62828", marginBottom: 18 }}>{s.title.toUpperCase()}</div>
    <div style={{ display: "flex", gap: 30 }}>
      <div style={{ width: 300, height: 300, background: "linear-gradient(#3b4a5e,#6c7d93)", flex: "none", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <svg viewBox="0 0 400 100" style={{ width: "86%" }}><path d={ICON[s.icon ?? "plane"]} fill="#e9eef4" /></svg></div>
      <div style={{ flex: 1 }}>{s.fields.map((f, i) => <div key={i} style={{ marginBottom: 14 }}>
        <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 20, letterSpacing: 2, color: "#888" }}>{f.k.toUpperCase()}</div>
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 32, color: "#1a1a1a" }}>{f.v}</div></div>)}</div>
    </div>
    {s.stamp && lt > 0.7 ? <div style={{ position: "absolute", right: 50, bottom: 40, border: "9px solid #e8322b", color: "#e8322b", fontFamily: FONT, fontWeight: 900, fontSize: 74,
      padding: "2px 26px", borderRadius: 12, transform: `rotate(-12deg) scale(${2 - st})`, opacity: st }}>{s.stamp.toUpperCase()}</div> : null}
  </div>;
};

const Screen: React.FC<{ s: InvScreen; lt: number }> = ({ s, lt }) =>
  s.type === "transcript" ? <Transcript s={s} lt={lt} /> : s.type === "news" ? <News s={s} lt={lt} /> : s.type === "report" ? <Report s={s} lt={lt} /> : <FileCard s={s} lt={lt} />;

/** opener = primera escena del vídeo (5-12-2026): el fotograma 0 decide si la gente se queda. El titular del primer beat ya está
 *  entero en el fotograma 0 (sin animación de entrada) y su `flash` no blanquea la imagen de apertura. */
export const InvScene: React.FC<{ v: InvVisual; t: number; dur: number; uid: string; opener?: boolean }> = ({ v, t, dur, uid, opener }) => {
  const beats = v.beats ?? [];
  let k = 0; for (let i = 0; i < beats.length; i++) if (t >= (beats[i].at ?? 0)) k = i;
  const b = beats[k] ?? {}; const lt = t - (b.at ?? 0);
  const { sc, from } = screenAt(beats, k);
  // desenfoque del decorado cuando hay pantalla (entra y sale en 0,3 s)
  const prev = k > 0 ? screenAt(beats, k - 1).sc : null;
  const dim = sc ? clamp((t - from) / 0.3) : prev ? 1 - clamp(lt / 0.3) : 0;
  const open0 = !!opener && k === 0;
  const flash = b.flash && !open0 ? Math.max(0, 0.6 - lt * 3) : 0;
  return <AbsoluteFill style={{ background: "#05070d" }}>
    <Inv3D shots={v.shots} set={v.set} sky={v.sky} cam={v.cam} alert={v.alert} lost={v.lost} level={v.level} air={v.air} breach={v.breach} capsule={v.capsule} landing={v.landing} rescue={v.rescue} t={t} dur={dur} uid={uid} dim={dim} />
    <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 720, background: "linear-gradient(rgba(0,0,0,.6), rgba(0,0,0,.35) 55%, rgba(0,0,0,0))" }} />
    {sc ? <Screen s={sc} lt={t - from} /> : null}
    <Headline b={b} lt={open0 ? Math.max(lt, 1) : lt} />
    {b.date ? <DateCard d={b.date} lt={open0 ? Math.max(lt, 1) : lt} hasHi={!!(b.head && b.hi)} /> : null}
    {flash > 0 ? <AbsoluteFill style={{ background: "#fff", opacity: flash }} /> : null}
  </AbsoluteFill>;
};
