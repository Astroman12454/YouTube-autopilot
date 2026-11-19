/** Titular de gancho del primer plano: aparece de golpe, aguanta ~2,3 s y se va (patrón de los Shorts que retienen). */
import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

export const HookTitle: React.FC<{ text?: string | null }> = ({ text }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (!text) return null;
  const inS = spring({ frame: frame - 4, fps, config: { damping: 11, stiffness: 160 } });
  const out = interpolate(frame, [fps * 2.4, fps * 2.8], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  if (out <= 0) return null;
  const words = text.toUpperCase().split(/\s+/);
  const bar = interpolate(frame, [8, 22], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 290, opacity: out }}>
      <div style={{ transform: `scale(${0.85 + 0.15 * inS})`, maxWidth: 900, textAlign: "center" }}>
        <div style={{ fontFamily: "DejaVu Sans, sans-serif", fontWeight: 800, fontSize: 76, lineHeight: 1.08, color: "#fff",
          letterSpacing: 1, textShadow: "0 6px 26px rgba(0,0,0,.9), 0 2px 0 #000" }}>
          {words.map((w, i) => (
            <span key={i} style={{ opacity: Math.min(1, Math.max(0, (frame - 4 - i * 1.5) / 4)) }}>{w} </span>
          ))}
        </div>
        <div style={{ height: 10, background: "#c8372d", margin: "22px auto 0", width: `${Math.round(bar * 60)}%`, boxShadow: "0 0 18px rgba(200,55,45,.7)" }} />
      </div>
    </AbsoluteFill>
  );
};
