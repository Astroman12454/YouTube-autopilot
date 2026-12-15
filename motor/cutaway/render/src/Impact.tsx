import React from "react";

/** Dejar libre el centro. Los tres fotogramas del golpe se calculan sin azar ni estado. */
export const Impact: React.FC<{ seconds: number }> = ({ seconds }) => {
  const phase = Math.floor(seconds * 30 + 1e-5);
  if (phase < 0 || phase >= 3) return null;
  const power = 1 - phase / 3;
  return <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
    <rect width="100%" height="100%" fill="white" opacity={0.22 * power} />
    <g transform={`translate(540 1050) scale(1 1.65) rotate(${phase * 2})`} opacity={power}>
      {Array.from({ length: 42 }, (_, i) =>
        <path key={i} transform={`rotate(${i * 360 / 42})`} fill={i % 3 ? "#fff" : "#ffd33c"}
          d={`M${330 + (i * 63) % 147 + phase * 35},0 L980,-32 L980,32 Z`} />)}
    </g>
  </svg>;
};
