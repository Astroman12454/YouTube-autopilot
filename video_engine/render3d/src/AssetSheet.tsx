/** Fichas de la biblioteca ORYNAX renderizadas por el propio motor (comprueba que cada asset funciona en Remotion). */
import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { Actor, Look, standPose, walkPose, sitPose, kneelPose } from "./Actor";

export type SheetProps = {
  mode: "props" | "characters" | "background";
  items?: { file: string; w: number; h: number; id: string }[];
  looks?: { id: string; look: Look }[];
  bg?: string; floor?: number; title?: string;
};

export const AssetSheet: React.FC<SheetProps> = ({ mode, items = [], looks = [], bg, floor = 0.724, title }) => {
  if (mode === "background" && bg) {
    const y = floor * 1920;
    return (
      <AbsoluteFill style={{ background: "#000" }}>
        <Img src={staticFile(`orynax/${bg}/back.svg`)} style={{ position: "absolute", width: 1080, height: 1920 }} />
        <svg width={1080} height={1920} style={{ position: "absolute" }}>
          {looks.slice(0, 2).map((l, i) => <Actor key={l.id} pose={i ? standPose(1, [{ ang: [8, 30] }, { ik: [100, -470] }]) : walkPose(0.2)} look={l.look} t={1}
            seed={i * 7} x={i ? 700 : 330} y={y + i * 20} s={0.95} face={i ? -1 : 1} expr={i ? "focused" : "neutral"} gaze={[1, 0]} />)}
        </svg>
        <Img src={staticFile(`orynax/${bg}/front.svg`)} style={{ position: "absolute", width: 1080, height: 1920 }} />
      </AbsoluteFill>
    );
  }
  if (mode === "characters") {
    const cols = 4, cw = 1080 / cols, ch = 1920 / 4;
    const poses = [(t: number) => standPose(t), () => walkPose(0.3), () => standPose(1, [{ ang: [10, 40] }, { ik: [120, -460] }]),
                   () => sitPose([{ ang: [40, 40] }, { ang: [50, 40] }]), () => kneelPose([{ ang: [30, 30] }, { ik: [150, -140] }])];
    return (
      <AbsoluteFill style={{ background: "#d8d2c4" }}>
        <svg width={1080} height={1920}>
          {looks.slice(0, 16).map((l, i) => <g key={l.id}>
            <Actor pose={poses[i % poses.length](1)} look={l.look} t={1} seed={i} x={(i % cols) * cw + cw * 0.45} y={Math.floor(i / cols) * ch + ch * 0.93}
              s={0.62} expr={(["neutral", "focused", "nervous", "relieved", "surprised"] as const)[i % 5]} gaze={[1, 0]} />
            <text x={(i % cols) * cw + 8} y={Math.floor(i / cols) * ch + 22} fontSize={15} fontFamily="DejaVu Sans" fill="#333">{l.id.replace("chr_", "")}</text>
          </g>)}
        </svg>
      </AbsoluteFill>
    );
  }
  const cols = 4, cw = 1080 / cols, ch = 1920 / Math.ceil(Math.max(items.length, 1) / cols);
  return (
    <AbsoluteFill style={{ background: "#d8d2c4" }}>
      {title ? <div style={{ position: "absolute", top: 8, left: 12, fontFamily: "DejaVu Sans", fontSize: 26, color: "#333" }}>{title}</div> : null}
      {items.map((it, i) => {
        const k = Math.min((cw - 30) / it.w, (ch - 60) / it.h, 1.6);
        return (
          <div key={it.id} style={{ position: "absolute", left: (i % cols) * cw, top: Math.floor(i / cols) * ch + 30, width: cw, height: ch - 30, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
            <Img src={staticFile(`orynax/${it.file}`)} style={{ width: it.w * k, height: it.h * k }} />
            <div style={{ fontFamily: "DejaVu Sans", fontSize: 15, color: "#333", marginTop: 6 }}>{it.id}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
