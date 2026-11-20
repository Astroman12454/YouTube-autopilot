/** Laboratorio visual del Actor (solo desarrollo y pruebas de regresión por fotograma). */
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Actor, LOOKS, kneelPose, standPose, walkPose } from "./Actor";

export const ActorLab: React.FC = () => {
  const f = useCurrentFrame(), t = f / 30;
  const look = LOOKS.worker_smock;
  const target: [number, number] = [150, -560];
  return (
    <AbsoluteFill style={{ background: "#d8d2c4" }}>
      <svg width={1080} height={1920}>
        <line x1={0} y1={700} x2={1080} y2={700} stroke="#999" /><line x1={0} y1={1500} x2={1080} y2={1500} stroke="#999" />
        {[0, 0.125, 0.25, 0.375].map((ph, i) => <Actor key={i} pose={walkPose(ph)} look={look} t={t} x={150 + i * 250} y={700} s={0.62} expr="neutral" />)}
        <Actor pose={standPose(t)} look={look} t={t} x={170} y={1500} s={0.9} expr="nervous" gaze={[1, -0.3]} />
        <Actor pose={standPose(t, [{ ik: [120, -540] }, { ik: target }])} look={look} t={t} x={480} y={1500} s={0.9} expr="focused" gaze={[1, -1]} />
        <circle cx={480 + 150 * 0.9} cy={1500 - 560 * 0.9} r={8} fill="red" />
        <Actor pose={kneelPose([{ ang: [40, 30] }, { ik: [160, -150] }])} look={look} t={t} x={820} y={1500} s={0.9} expr="relieved" />
        <Actor pose={walkPose(0.3, { carry: true })} look={LOOKS.inspector} t={t} x={300} y={1880} s={0.5} expr="surprised" />
      </svg>
    </AbsoluteFill>
  );
};
