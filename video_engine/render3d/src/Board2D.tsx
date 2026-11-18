/**
 * Planos 2D de investigación (inspirados en la guía MIT "cartoon-explainer-by-kaz", reimplementados):
 * - evidence_board: tablón de corcho con notas, sellos e hilo rojo.
 * - title_card: fondo negro con una línea en cursiva que se escribe letra a letra.
 * Todo texto en pantalla debe estar respaldado por un claim_id del storyboard (lo valida el motor).
 */
import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

export type BoardItem = { type: "note" | "document" | "stamp" | "photo_placeholder"; text: string };
export type Board2DProps = {
  duration_s: number;
  shot_type: "evidence_board" | "title_card";
  title?: string | null;
  items?: BoardItem[];
  links?: [number, number][];
  text?: string | null;
  lower_third?: string | null;
};

export const defaultBoardProps: Board2DProps = {
  duration_s: 8,
  shot_type: "evidence_board",
  title: "19–21 de julio de 1958",
  items: [
    { type: "note", text: "4 víctimas" },
    { type: "document", text: "Calle Lope de Rueda" },
    { type: "photo_placeholder", text: "Tienda" },
    { type: "stamp", text: "EMPEÑADO" },
  ],
  links: [[0, 1], [1, 2], [2, 3]],
  lower_third: "Madrid",
};

const HAND = "'DejaVu Sans', sans-serif";
const POS = [ [120, 520], [560, 640], [160, 1050], [300, 1500], [300, 1450], [560, 900] ];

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

export const Board2D: React.FC<Board2DProps> = (props) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const p = frame / Math.max(durationInFrames - 1, 1);
  const zoom = 1 + 0.05 * p;

  if (props.shot_type === "title_card") {
    const text = props.text ?? "";
    const n = Math.floor(interpolate(frame, [6, Math.min(durationInFrames * 0.6, 6 + text.length * 2)], [0, text.length],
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
