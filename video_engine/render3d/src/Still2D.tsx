/**
 * Plano con ilustración IA animada: movimiento de cámara tipo documental (Ken Burns), golpe de entrada,
 * cámara en mano sutil, etalonaje y atmósfera por tónica, titular de gancho y rótulo inferior.
 */
import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { GradeOverlay, gradeFilter } from "./Grade";
import { HookTitle } from "./HookTitle";
import { Animation, ScreenActions, WorldActions, cameraAt, W as LW, H as LH } from "./Living";
import { noise2D } from "@remotion/noise";
import { DepthPlane } from "./DepthPlane";
import {editorialScale} from "./EditorialCuts";

export type Still2DProps = {
  duration_s: number;
  editorial_cuts?: number[];
  image: string;                 // ruta dentro de public/
  depth?: string | null;         // mapa de profundidad (public/) → parallax 2.5D; sin él, Ken Burns plano
  camera?: string;
  mood?: string;
  hook?: boolean;
  hook_text?: string | null;
  lower_third?: string | null;
  animation?: Animation | null;
};

export const Still2D: React.FC<Still2DProps> = (props) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const p = Easing.inOut(Easing.sin)(frame / Math.max(durationInFrames - 1, 1));
  const cam = props.camera ?? "dolly_in";
  let z0 = 1.08, z1 = 1.2, x0 = 0, x1 = 0, y0 = 0, y1 = -20;
  if (cam === "wide") { z0 = 1.2; z1 = 1.06; y1 = 10; }
  if (cam === "close_up") { z0 = 1.18; z1 = 1.42; y0 = -40; y1 = -90; }
  if (cam === "pan_left") { z0 = 1.22; z1 = 1.24; x0 = 70; x1 = -70; }
  if (cam === "pan_right") { z0 = 1.22; z1 = 1.24; x0 = -70; x1 = 70; }
  if (cam === "static") { z0 = 1.1; z1 = 1.13; }
  if (cam === "orbit") { z0 = 1.14; z1 = 1.2; x0 = -40; x1 = 40; }
  const tense = ["dread", "psycho", "mystery", "noir"].includes(props.mood ?? "dread");
  const hand = (tense ? 2.2 : 1.2);
  // cámara en mano orgánica y determinista (ruido suave en lugar de senos periódicos)
  const hx = hand * 1.6 * (noise2D("hand-x", frame * 0.035, 0) + 0.35 * noise2D("hand-x2", frame * 0.11, 0));
  const hy = hand * 1.6 * (noise2D("hand-y", 0, frame * 0.03) + 0.35 * noise2D("hand-y2", 0, frame * 0.1));
  const kick = props.hook ? 0.18 : 0.06;
  const punch = 1 + kick * (1 - Easing.out(Easing.cubic)(Math.min(1, frame / (props.hook ? 10 : 7))));
  const shake = props.hook && frame < 12 ? Math.sin(frame * 2.7) * (12 - frame) * 1.4 : 0;
  const ck = cameraAt(props.animation?.camera, frame / 30);
  const depthOn = Boolean(props.depth);
  // Con parallax hay margen extra para que el desplazamiento lateral de lo cercano no destape bordes
  const z = (ck ? ck.zoom : z0 + (z1 - z0) * p) * punch * (depthOn ? 1.04 : 1) * editorialScale(frame,props.editorial_cuts,.65);
  const x = (ck ? -ck.x * (ck.zoom) : x0 + (x1 - x0) * p) + hx + shake;
  const y = (ck ? -ck.y * (ck.zoom) : y0 + (y1 - y0) * p) + hy;
  const flash = interpolate(frame, [0, props.hook ? 6 : 3], [props.hook ? 0.55 : 0.16, 0], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      {depthOn ? (
        <AbsoluteFill style={{ filter: gradeFilter(props.mood, frame) }}>
          <DepthPlane image={props.image} depth={props.depth as string} zoom={z} x={x} y={y} />
          <AbsoluteFill style={{ transform: `translate(${x}px, ${y}px) scale(${z})` }}>
            <svg width={LW} height={LH} style={{ position: "absolute", inset: 0 }}><WorldActions anim={props.animation} t={frame / 30} /></svg>
          </AbsoluteFill>
        </AbsoluteFill>
      ) : (
      <AbsoluteFill style={{ transform: `translate(${x}px, ${y}px) scale(${z})`, filter: gradeFilter(props.mood, frame) }}>
        <Img src={staticFile(props.image)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        <svg width={LW} height={LH} style={{ position: "absolute", inset: 0 }}><WorldActions anim={props.animation} t={frame / 30} /></svg>
      </AbsoluteFill>
      )}
      <ScreenActions anim={props.animation} t={frame / 30} />
      <GradeOverlay mood={props.mood} strength={0.75} />
      <HookTitle text={props.hook ? props.hook_text : null} />
      {props.lower_third ? (
        <div style={{ position: "absolute", top: 220, left: 80, fontFamily: "DejaVu Sans, sans-serif", fontSize: 36, color: "#fff",
          borderLeft: "6px solid #c8372d", paddingLeft: 18, textShadow: "0 2px 6px #000",
          opacity: interpolate(frame, [props.hook ? 70 : 6, props.hook ? 82 : 16], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>{props.lower_third}</div>
      ) : null}
      <AbsoluteFill style={{ background: "#fff", opacity: flash }} />
    </AbsoluteFill>
  );
};
