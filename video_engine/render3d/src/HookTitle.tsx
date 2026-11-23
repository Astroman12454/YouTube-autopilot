/**
 * Titular de gancho del primer plano (0–2,8 s). Retención: se lee en el PRIMER fotograma (sin fundido de entrada),
 * tamaño adaptado a la longitud para que nunca se corte, y la palabra clave marcada con *asteriscos* va resaltada.
 */
import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { fitText } from "@remotion/layout-utils";

/** Tamaño de letra que garantiza que la palabra más larga cabe en 900 px (DejaVu Sans Bold ≈ 0,66 em por carácter). */
export function hookFontSize(text: string): number {
  const clean = text.replace(/\*/g, "");
  const longest = Math.max(...clean.split(/\s+/).map((w) => w.length), 1);
  const byWord = Math.floor(900 / (longest * 0.66));
  const byLen = clean.length <= 26 ? 96 : clean.length <= 44 ? 84 : clean.length <= 64 ? 72 : 62;
  return Math.max(44, Math.min(byWord, byLen));
}

/** Igual que hookFontSize, pero midiendo la palabra más larga con la fuente real (@remotion/layout-utils).
 *  Si la medición falla, se usa la estimación por caracteres. */
export function measuredHookFontSize(text: string): number {
  const estimate = hookFontSize(text);
  const clean = text.replace(/\*/g, "").toUpperCase();
  const longest = clean.split(/\s+/).reduce((a, b) => (b.length > a.length ? b : a), "");
  if (!longest) return estimate;
  try {
    const { fontSize } = fitText({ text: longest, withinWidth: 880, fontFamily: "DejaVu Sans",
      fontWeight: "800", letterSpacing: "1px" });
    const byLen = clean.length <= 26 ? 96 : clean.length <= 44 ? 84 : clean.length <= 64 ? 72 : 62;
    return Math.max(44, Math.min(Math.floor(fontSize), byLen));
  } catch {
    return estimate;
  }
}

export const HookTitle: React.FC<{ text?: string | null }> = ({ text }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (!text) return null;
  const inS = spring({ frame, fps, config: { damping: 12, stiffness: 190 } });
  const out = interpolate(frame, [fps * 2.6, fps * 3.0], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  if (out <= 0) return null;
  const size = measuredHookFontSize(text);
  const words = text.toUpperCase().split(/\s+/);
  const bar = interpolate(frame, [2, 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 300, opacity: out }}>
      {/* banda oscura detrás del titular: legible sobre cualquier ilustración */}
      <div style={{ position: "absolute", top: 250, left: 0, right: 0, height: size * 3.6 + 90,
        background: "linear-gradient(rgba(0,0,0,0), rgba(0,0,0,.55) 22%, rgba(0,0,0,.55) 78%, rgba(0,0,0,0))" }} />
      <div style={{ transform: `scale(${0.9 + 0.1 * inS})`, maxWidth: 940, padding: "0 20px", textAlign: "center", position: "relative" }}>
        <div style={{ fontFamily: "DejaVu Sans, sans-serif", fontWeight: 800, fontSize: size, lineHeight: 1.08, color: "#fff",
          letterSpacing: 1, textShadow: "0 6px 26px rgba(0,0,0,.95), 0 2px 0 #000" }}>
          {words.map((w, i) => {
            const hot = /^\*.*\*[.,!?]*$/.test(w);
            // las dos primeras palabras ya están en el fotograma 0; el resto entra en ~0,3 s
            const op = i < 2 ? 1 : Math.min(1, Math.max(0, (frame - (i - 1) * 1.2) / 3));
            return (
              <span key={i} style={{ opacity: op, color: hot ? "#ffcf4a" : "#fff" }}>{w.replace(/\*/g, "")} </span>
            );
          })}
        </div>
        <div style={{ height: 10, background: "#c8372d", margin: "22px auto 0", width: `${Math.round(bar * 60)}%`, boxShadow: "0 0 18px rgba(200,55,45,.7)" }} />
      </div>
    </AbsoluteFill>
  );
};
