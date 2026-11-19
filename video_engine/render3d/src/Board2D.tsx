/**
 * Planos 2D de investigación (inspirados en la guía MIT "cartoon-explainer-by-kaz", reimplementados):
 * - evidence_board: tablón de corcho con notas, sellos e hilo rojo.
 * - title_card: fondo negro con una línea en cursiva que se escribe letra a letra.
 * Todo texto en pantalla debe estar respaldado por un claim_id del storyboard (lo valida el motor).
 */
import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { GradeOverlay, gradeFilter } from "./Grade";
import { HookTitle } from "./HookTitle";

export type BoardItem = { type: "note" | "document" | "stamp" | "photo_placeholder"; text: string };
export type Board2DProps = {
  duration_s: number;
  shot_type: "evidence_board" | "title_card" | "document" | "calendar" | "map" | "timeline";
  points?: { label: string; x: number; y: number }[];   // map: posiciones normalizadas 0–1
  route?: number[];                                     // map: orden de los puntos a unir
  events?: { date: string; text: string }[];            // timeline
  lines?: string[];          // document: líneas mecanografiadas
  stamp?: string | null;     // document: sello
  date?: { month: string; day: string; year: string } | null;  // calendar
  title?: string | null;
  items?: BoardItem[];
  links?: [number, number][];
  text?: string | null;
  lower_third?: string | null;
  hook?: boolean;
  mood?: string;
  hook_text?: string | null;
};

export const defaultBoardProps: Board2DProps = {
  duration_s: 8,
  shot_type: "evidence_board",
  title: "July 19–21, 1958",
  items: [
    { type: "note", text: "4 victims" },
    { type: "document", text: "Lope de Rueda St." },
    { type: "photo_placeholder", text: "Shop" },
    { type: "stamp", text: "PAWNED" },
  ],
  links: [[0, 1], [1, 2], [2, 3]],
  lower_third: "Madrid",
};

const HAND = "'DejaVu Sans', sans-serif";
const POS = [ [120, 470], [560, 600], [150, 860], [300, 1560], [560, 1180], [560, 860] ];

const Item: React.FC<{ it: BoardItem; i: number; appear: number }> = ({ it, i, appear }) => {
  const [x, y] = POS[i % POS.length];
  const rot = ((i * 37) % 9) - 4;
  const base: React.CSSProperties = {
    position: "absolute", left: x, top: y, transform: `rotate(${rot}deg) scale(${appear})`, opacity: Math.min(1, appear * 1.3),
    fontFamily: HAND, fontStyle: "italic", boxShadow: "0 10px 24px rgba(0,0,0,.45)",
  };
  if (it.type === "stamp") {
    return <div style={{ ...base, left: Math.min(x, 380), border: "8px solid #b3261e", color: "#b3261e", padding: "12px 26px", fontSize: 50, whiteSpace: "nowrap",
      fontWeight: 800, fontStyle: "normal", letterSpacing: 6, boxShadow: "none", background: "rgba(255,255,255,.06)" }}>{it.text}</div>;
  }
  if (it.type === "photo_placeholder") {
    return <div style={{ ...base, background: "#f4f1ea", padding: "18px 18px 70px", width: 300 }}>
      <div style={{ height: 220, background: "linear-gradient(160deg,#5a5f66,#2b2e33)" }} />
      <div style={{ position: "absolute", bottom: 16, left: 0, right: 0, textAlign: "center", fontSize: 26, color: "#222", padding: "0 8px" }}>{it.text}</div>
    </div>;
  }
  const bg = it.type === "note" ? "#f3d36b" : "#efe9dc";
  return <div style={{ ...base, background: bg, padding: "26px 30px", maxWidth: 380, fontSize: 48, color: "#1b1b1b" }}>{it.text}</div>;
};

const Board2DInner: React.FC<Board2DProps> = (props) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const p = frame / Math.max(durationInFrames - 1, 1);
  const zoom = 1 + 0.05 * p;

  if (props.shot_type === "map") {
    const pts = (props.points ?? []).slice(0, 6);
    const route = (props.route && props.route.length > 1 ? props.route : pts.map((_, i) => i)).filter((i) => i < pts.length);
    const MX = (x: number) => 110 + x * 860;
    const MY = (y: number) => 420 + y * 1000;
    const prog = interpolate(frame, [durationInFrames * 0.12, durationInFrames * 0.8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    const segs = route.slice(1).map((b, k) => [route[k], b]);
    const lens = segs.map(([a, b]) => Math.hypot(MX(pts[b].x) - MX(pts[a].x), MY(pts[b].y) - MY(pts[a].y)));
    const totalLen = lens.reduce((x, y) => x + y, 0) || 1;
    let left = prog * totalLen;
    const rng = (i: number) => ((Math.sin(i * 91.7) * 43758.5) % 1 + 1) % 1;
    return (
      <AbsoluteFill style={{ background: "#e9dfc6" }}>
        <svg width={1080} height={1920} style={{ transform: `scale(${zoom})` }}>
          <defs><filter id="mg"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={3} /><feColorMatrix type="saturate" values="0" /></filter></defs>
          {/* agua y tierra genéricas, sin pretender ser un mapa real */}
          <path d="M 0 1500 Q 300 1380 520 1460 T 1080 1400 L 1080 1920 L 0 1920 Z" fill="#b9cdd0" />
          {Array.from({ length: 16 }).map((_, i) => <line key={`h${i}`} x1={0} y1={300 + i * 80 + rng(i) * 30} x2={1080} y2={290 + i * 80 + rng(i + 50) * 40} stroke="#cdbf9f" strokeWidth={i % 4 ? 3 : 7} />)}
          {Array.from({ length: 12 }).map((_, i) => <line key={`v${i}`} x1={60 + i * 90 + rng(i + 9) * 20} y1={250} x2={40 + i * 90 + rng(i + 19) * 40} y2={1480} stroke="#cdbf9f" strokeWidth={i % 3 ? 3 : 7} />)}
          {Array.from({ length: 9 }).map((_, i) => <rect key={`b${i}`} x={80 + rng(i + 3) * 850} y={350 + rng(i + 7) * 1000} width={70 + rng(i) * 90} height={50 + rng(i + 1) * 70} fill="#bfd0a5" opacity={0.6} />)}
          {/* ruta */}
          {segs.map(([a, b], k) => {
            const take = Math.max(0, Math.min(1, left / (lens[k] || 1)));
            left -= lens[k];
            const x1 = MX(pts[a].x), y1 = MY(pts[a].y), x2 = MX(pts[b].x), y2 = MY(pts[b].y);
            return <line key={k} x1={x1} y1={y1} x2={x1 + (x2 - x1) * take} y2={y1 + (y2 - y1) * take} stroke="#b3261e" strokeWidth={10} strokeDasharray="26 16" strokeLinecap="round" />;
          })}
          {pts.map((pt, i) => {
            const a = spring({ frame: frame - 6 - i * 10, fps, config: { damping: 12 } });
            return (
              <g key={i} transform={`translate(${MX(pt.x)} ${MY(pt.y)}) scale(${a})`}>
                <path d="M 0 0 C -30 -40 -36 -70 0 -90 C 36 -70 30 -40 0 0 Z" fill="#b3261e" stroke="#1d1a17" strokeWidth={5} />
                <circle cx={0} cy={-62} r={13} fill="#f4f1ea" />
                <g transform={`translate(${pt.x > 0.6 ? -24 : 24} -40)`}>
                  <rect x={pt.x > 0.6 ? -330 : 0} y={-34} width={330} height={60} rx={8} fill="#f4f1ea" stroke="#1d1a17" strokeWidth={4} />
                  <text x={pt.x > 0.6 ? -165 : 165} y={6} textAnchor="middle" fontFamily={HAND} fontSize={32} fill="#1b1b1b">{pt.label}</text>
                </g>
              </g>
            );
          })}
          <rect width={1080} height={1920} filter="url(#mg)" opacity={0.12} />
        </svg>
        {props.title ? <div style={{ position: "absolute", top: 230, left: 0, right: 0, textAlign: "center", fontFamily: HAND, fontSize: 54,
          fontWeight: 700, color: "#1b1b1b", letterSpacing: 2 }}>{props.title}</div> : null}
        <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(40,25,10,.55) 100%)" }} />
      </AbsoluteFill>
    );
  }

  if (props.shot_type === "timeline") {
    const evs = (props.events ?? []).slice(0, 6);
    const step = 1060 / Math.max(evs.length, 1);
    const active = Math.min(evs.length - 1, Math.floor(interpolate(frame, [0, durationInFrames * 0.85], [0, evs.length], { extrapolateRight: "clamp" })));
    return (
      <AbsoluteFill style={{ background: "linear-gradient(#1b1a1f, #0e0d10)" }}>
        <div style={{ position: "absolute", left: 200, top: 380, width: 8, height: 1060 * interpolate(frame, [0, durationInFrames * 0.85], [0, 1], { extrapolateRight: "clamp" }), background: "#c8372d" }} />
        {props.title ? <div style={{ position: "absolute", top: 230, left: 0, right: 0, textAlign: "center", fontFamily: HAND, fontSize: 50, color: "#f2e6c9", letterSpacing: 4, textTransform: "uppercase" }}>{props.title}</div> : null}
        {evs.map((e, i) => {
          const a = spring({ frame: frame - (i * durationInFrames * 0.85) / Math.max(evs.length, 1), fps, config: { damping: 14 } });
          const on = i === active;
          return (
            <div key={i} style={{ position: "absolute", left: 160, top: 380 + i * step - 10, opacity: a, transform: `translateX(${(1 - a) * 60}px)` }}>
              <div style={{ position: "absolute", left: 22, top: 6, width: 40, height: 40, borderRadius: 20, background: on ? "#c8372d" : "#f2e6c9", border: "5px solid #0e0d10" }} />
              <div style={{ position: "absolute", left: 110, top: -8, fontFamily: "'DejaVu Sans Mono', monospace", fontSize: 40, color: on ? "#ff6a5c" : "#c9bfa8", whiteSpace: "nowrap" }}>{e.date}</div>
              <div style={{ position: "absolute", left: 110, top: 46, width: 760, fontFamily: HAND, fontSize: 42, color: "#f2e6c9", opacity: on ? 1 : 0.65 }}>{e.text}</div>
            </div>
          );
        })}
      </AbsoluteFill>
    );
  }

  if (props.shot_type === "document") {
    const lines = props.lines ?? [];
    const chars = Math.floor(interpolate(frame, [6, Math.max(7, durationInFrames * 0.7)], [0, lines.join("").length],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
    let left = chars;
    const stampIn = spring({ frame: frame - Math.floor(durationInFrames * 0.72), fps, config: { damping: 9 } });
    return (
      <AbsoluteFill style={{ background: "#2a211b", justifyContent: "center", alignItems: "center" }}>
        <div style={{ transform: `rotate(-2deg) scale(${zoom})`, width: 820, minHeight: 1050, background: "#efe6d2",
          boxShadow: "0 30px 60px rgba(0,0,0,.6)", padding: "90px 80px", position: "relative",
          backgroundImage: "repeating-linear-gradient(0deg, rgba(0,0,0,0.03) 0 2px, transparent 2px 46px)" }}>
          {props.title ? <div style={{ fontFamily: "'DejaVu Sans Mono', monospace", fontSize: 44, fontWeight: 700,
            color: "#2b2b2b", letterSpacing: 4, marginBottom: 50, textAlign: "center" }}>{props.title}</div> : null}
          {lines.map((ln, i) => {
            const shown = ln.slice(0, Math.max(0, left)); left -= ln.length;
            return <div key={i} style={{ fontFamily: "'DejaVu Sans Mono', monospace", fontSize: 40, color: "#262626",
              lineHeight: 1.6 }}>{shown}</div>;
          })}
          {props.stamp ? <div style={{ position: "absolute", right: 60, bottom: 110, transform: `rotate(-12deg) scale(${1.6 - 0.6 * stampIn})`,
            opacity: stampIn, border: "8px solid #b3261e", color: "#b3261e", padding: "10px 24px", fontSize: 58, fontWeight: 800,
            fontFamily: HAND, letterSpacing: 4 }}>{props.stamp}</div> : null}
        </div>
        <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 45%, rgba(0,0,0,.75) 100%)" }} />
        {props.lower_third ? <div style={{ position: "absolute", top: 140, left: 80, fontFamily: HAND, fontSize: 34, color: "#fff",
          borderLeft: "6px solid #c8372d", paddingLeft: 18 }}>{props.lower_third}</div> : null}
      </AbsoluteFill>
    );
  }

  if (props.shot_type === "calendar") {
    const d = props.date ?? { month: "JULY", day: "4", year: "1959" };
    const flip = spring({ frame: frame - 6, fps, config: { damping: 14 } });
    const circle = interpolate(frame, [durationInFrames * 0.4, durationInFrames * 0.75], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    return (
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 40%, #3b332c, #15110e)", justifyContent: "center", alignItems: "center" }}>
        <div style={{ width: 640, background: "#f1ece2", boxShadow: "0 30px 70px rgba(0,0,0,.7)", transform: `scale(${zoom}) rotateX(${(1 - flip) * 80}deg)`,
          transformOrigin: "top center", borderRadius: 10, overflow: "hidden" }}>
          <div style={{ background: "#9c2a22", color: "#fff", fontFamily: HAND, fontSize: 64, fontWeight: 700, textAlign: "center",
            padding: "26px 0", letterSpacing: 8 }}>{d.month}</div>
          <div style={{ position: "relative", textAlign: "center", fontFamily: HAND, fontSize: 300, fontWeight: 800, color: "#1d1d1d", padding: "20px 0 0" }}>
            {d.day}
            <svg width={420} height={330} style={{ position: "absolute", left: 110, top: 0 }}>
              <ellipse cx={210} cy={170} rx={180} ry={140} fill="none" stroke="#b3261e" strokeWidth={10}
                strokeDasharray={1010} strokeDashoffset={1010 * (1 - circle)} />
            </svg>
          </div>
          <div style={{ textAlign: "center", fontFamily: HAND, fontSize: 64, color: "#444", padding: "0 0 34px" }}>{d.year}</div>
        </div>
        {props.title ? <div style={{ position: "absolute", top: 260, left: 0, right: 0, textAlign: "center", fontFamily: HAND,
          fontStyle: "italic", fontSize: 58, color: "#fff", textShadow: "0 3px 10px #000" }}>{props.title}</div> : null}
      </AbsoluteFill>
    );
  }

  if (props.shot_type === "title_card") {
    // tarjeta sin "text" (p. ej. con title/lines): se usa el título; el rango nunca puede quedar plano
    const text = props.text ?? props.title ?? "";
    const n = Math.floor(interpolate(frame, [6, Math.max(7, Math.min(durationInFrames * 0.6, 6 + text.length * 2))], [0, Math.max(1, text.length)],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
    return (
      <AbsoluteFill style={{ background: "#000", justifyContent: "center", alignItems: "center", padding: 90 }}>
        <div style={{ color: "#fff", fontFamily: HAND, fontStyle: "italic", fontSize: 76, textAlign: "center", lineHeight: 1.25 }}>
          {text.slice(0, n)}<span style={{ opacity: frame % 20 < 10 ? 1 : 0 }}>|</span>
        </div>
      </AbsoluteFill>
    );
  }

  const items = props.items ?? [];
  const appearAt = (i: number) => spring({ frame: frame - 8 - i * 14, fps, config: { damping: 12 } });
  const center = (i: number) => { const [x, y] = POS[i % POS.length]; return [x + 170, y + 70]; };
  return (
    <AbsoluteFill style={{ background: "#7a5a3a" }}>
      <AbsoluteFill style={{ transform: `scale(${zoom})`,
        background: "radial-gradient(circle at 30% 20%, #b0895c, #8a6640 60%, #6b4c2f)" }}>
        <svg width={1080} height={1920} style={{ position: "absolute" }}>
          {(props.links ?? []).map(([a, b], k) => {
            const t = Math.min(1, Math.max(0, appearAt(Math.max(a, b)) ));
            const [x1, y1] = center(a); const [x2, y2] = center(b);
            return <line key={k} x1={x1} y1={y1} x2={x1 + (x2 - x1) * t} y2={y1 + (y2 - y1) * t} stroke="#c0221b" strokeWidth={6} />;
          })}
        </svg>
        {items.map((it, i) => <Item key={i} it={it} i={i} appear={appearAt(i)} />)}
        {props.title ? <div style={{ position: "absolute", top: 230, left: 0, right: 0, textAlign: "center", fontFamily: HAND,
          fontStyle: "italic", fontSize: 64, color: "#fff", textShadow: "0 3px 10px #000" }}>{props.title}</div> : null}
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 50%, rgba(0,0,0,.7) 100%)" }} />
      {props.lower_third ? <div style={{ position: "absolute", top: 140, left: 80, fontFamily: HAND, fontSize: 34, color: "#fff",
        borderLeft: "6px solid #c8372d", paddingLeft: 18, textShadow: "0 2px 6px #000" }}>{props.lower_third}</div> : null}
    </AbsoluteFill>
  );
};


/** Entrada con golpe de zoom y destello (sin fundido a negro); más fuerte si es el primer plano del vídeo. */
export const Board2D: React.FC<Board2DProps> = (props) => {
  const frame = useCurrentFrame();
  const kick = props.hook ? 0.2 : 0.07;
  const punch = 1 + kick * (1 - Math.min(1, frame / (props.hook ? 10 : 7)) ** 0.5);
  const flash = interpolate(frame, [0, props.hook ? 6 : 3], [props.hook ? 0.5 : 0.15, 0], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ transform: `scale(${punch})`, filter: gradeFilter(props.mood, frame).replace(/saturate\(([\d.]+)\)/, (_, v) => `saturate(${Math.min(1, Number(v) + 0.25)})`) }}><Board2DInner {...props} /></AbsoluteFill>
      <GradeOverlay mood={props.mood} strength={0.6} />
      <HookTitle text={props.hook ? props.hook_text : null} />
      <AbsoluteFill style={{ background: "#fff", opacity: flash }} />
    </AbsoluteFill>
  );
};
