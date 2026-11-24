/**
 * Escena 3D procedural (Three.js vía @remotion/three).
 * Estilo: animación 3D estilizada, figuras humanas genéricas (maniquíes), violencia nunca mostrada.
 * Todo es determinista: mismo JSON → mismo vídeo (consistencia total de personajes entre escenas).
 */
import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer, Bloom, Vignette, Noise, HueSaturation, BrightnessContrast } from "@react-three/postprocessing";
import { BlendFunction } from "postprocessing";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig, Easing } from "remotion";
import * as THREE from "three";

/** Rasgos visibles documentados (sin rostro detallado: nunca se modela una cara reconocible). */
export type Traits = {
  skin?: "very_light" | "light" | "medium" | "olive" | "brown" | "dark";
  hair_color?: "black" | "dark_brown" | "brown" | "blond" | "red" | "grey" | "white";
  hair_style?: "short" | "medium" | "long" | "bald" | "receding" | "ponytail";
  facial_hair?: "none" | "stubble" | "mustache" | "beard" | "full_beard";
  facial_hair_color?: Traits["hair_color"];
  glasses?: boolean;
  build?: "slim" | "average" | "heavy";
  hat?: "none" | "fedora";
  presentation?: "male" | "female";   // solo cambia la ropa (falda/vestido) y el peinado por defecto
};

export type Figure = {
  id: string;
  color: string;           // color de ropa (identifica al personaje en todas las escenas)
  x: number;
  z: number;
  walk_to?: [number, number];
  height?: number;         // 0.9–1.1
  traits?: Traits;
  silhouette?: boolean;    // testigos/no condenados: figura negra sin rasgos
  pose?: "stand" | "sit" | "point" | "phone";
};

const SKIN_TONES: Record<NonNullable<Traits["skin"]>, string> = {
  very_light: "#f1d9c8", light: "#e3c0a4", medium: "#c99a76", olive: "#b58c62", brown: "#8d5b3c", dark: "#5a3825",
};
const HAIR_COLORS: Record<NonNullable<Traits["hair_color"]>, string> = {
  black: "#141212", dark_brown: "#3b2618", brown: "#6a4428", blond: "#c9a35c", red: "#8f3b1c", grey: "#8c8c8c", white: "#dddddd",
};

import {editorialScale} from "./EditorialCuts";

export type SceneProps = {
  editorial_cuts?: number[];
  duration_s: number;
  setting: "interior_night" | "street_night" | "forest_dusk" | "shop_day" | "insert"
    | "aircraft_cabin_1971" | "runway_dusk" | "sky_night" | "pharmacy_1982" | "nursery_exterior_1932"
    | "gas_station_1934" | "riverbank_1980" | "investigation_office_1980" | "ticket_counter_1971"
    | "courtroom" | "car_night" | "house_interior" | "prison_corridor" | "newsroom" | "police_station"
    | "museum_gallery_night" | "security_desk_night" | "generated";
  spec?: import("./Composer").GenSpec | null;
  mood?: string;               // tónica del caso: etalonaje y atmósfera
  hook_text?: string | null;   // titular de gancho (solo primer plano)
  animation?: import("./Living").Animation | null;
  ambience?: import("./Ambience2D").AmbFx[] | null;   // ambiente animado independiente (video_engine/ambience.py)
  stickman_profile?: import("./Stickman").StickmanProfile;
  stickman?: boolean;         // estilo stickman_2d (Stickman.tsx)
  lib_dir?: string | null;   // fondo por capas de la biblioteca ORYNAX (setting "lib:<id>")   // escena viva: cámara, acciones y ambiente   // escena compuesta por el director visual
  /** Objetos para el escenario "insert" (primer plano): folded_suit, telephone, desk_lamp */
  props?: string[];
  camera: "dolly_in" | "orbit" | "crane_down" | "static" | "close_up" | "pan_left" | "pan_right" | "wide";
  hook?: boolean;              // primer plano del vídeo: entrada más contundente
  lighting: "lamp" | "moonlight" | "police_lights" | "daylight";
  figures: Figure[];
  label?: string | null;        // p. ej. "Recreación hipotética"
  lower_third?: string | null;  // p. ej. "Madrid · 14 de marzo de 1998"
};

export const defaultSceneProps: SceneProps = {
  duration_s: 8,
  setting: "interior_night",
  camera: "dolly_in",
  lighting: "lamp",
  figures: [
    { id: "a", color: "#3b5b7a", x: -0.9, z: 0.8, walk_to: [-0.3, 0.2],
      traits: { skin: "light", hair_color: "black", hair_style: "short", facial_hair: "full_beard", build: "average" } },
    { id: "b", color: "#7a3b3b", x: 1.0, z: 0.0,
      traits: { skin: "brown", hair_color: "grey", hair_style: "receding", glasses: true, build: "heavy" } },
  ],
  label: "Hypothetical reconstruction",
  lower_third: null,
};


const Hair: React.FC<{ tr: Traits; y: number }> = ({ tr, y }) => {
  const style = tr.hair_style ?? "short";
  const color = HAIR_COLORS[tr.hair_color ?? "dark_brown"];
  if (style === "bald") return null;
  const mat = <meshStandardMaterial color={color} roughness={0.9} />;
  return (
    <group position={[0, y, 0]}>
      {/* casquete: más bajo si hay entradas */}
      <mesh position={[0, style === "receding" ? 0.06 : 0.03, -0.01]} scale={[1.05, style === "receding" ? 0.55 : 0.75, 1.05]}>
        <sphereGeometry args={[0.155, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />{mat}
      </mesh>
      {(style === "medium" || style === "long") && (
        <mesh position={[0, style === "long" ? -0.12 : -0.05, -0.07]} scale={[1.05, style === "long" ? 1.6 : 1, 0.7]}>
          <sphereGeometry args={[0.15, 20, 16]} />{mat}
        </mesh>
      )}
      {style === "ponytail" && (
        <mesh position={[0, -0.08, -0.17]} rotation={[0.4, 0, 0]}>
          <capsuleGeometry args={[0.04, 0.18, 6, 10]} />{mat}
        </mesh>
      )}
    </group>
  );
};

const FacialHair: React.FC<{ tr: Traits; y: number }> = ({ tr, y }) => {
  const kind = tr.facial_hair ?? "none";
  if (kind === "none") return null;
  const color = HAIR_COLORS[tr.facial_hair_color ?? tr.hair_color ?? "dark_brown"];
  const mat = <meshStandardMaterial color={color} roughness={1} transparent opacity={kind === "stubble" ? 0.45 : 1} />;
  if (kind === "mustache") {
    return <mesh position={[0, y - 0.035, 0.135]} scale={[1, 0.35, 0.5]}><sphereGeometry args={[0.05, 12, 8]} />{mat}</mesh>;
  }
  const size = kind === "full_beard" ? 1.15 : 1;
  return (
    <mesh position={[0, y - 0.07, 0.04]} scale={[1.02 * size, 0.75 * size, 1.0]}>
      <sphereGeometry args={[0.135, 20, 12, 0, Math.PI * 2, Math.PI / 2.2, Math.PI / 2]} />{mat}
    </mesh>
  );
};

const Glasses: React.FC<{ y: number }> = ({ y }) => (
  <group position={[0, y + 0.015, 0.14]}>
    {[-0.055, 0.055].map((gx) => (
      <mesh key={gx} position={[gx, 0, 0]}>
        <torusGeometry args={[0.035, 0.006, 8, 20]} />
        <meshStandardMaterial color={"#111"} />
      </mesh>
    ))}
  </group>
);

const Mannequin: React.FC<{ f: Figure; t: number; total: number }> = ({ f, t, total }) => {
  const h = f.height ?? 1;
  const tr = f.traits ?? {};
  const skin = SKIN_TONES[tr.skin ?? "light"];
  const girth = tr.build === "heavy" ? 1.3 : tr.build === "slim" ? 0.85 : 1;
  const p = f.walk_to ? Math.min(t / (total * 0.75), 1) : 0;
  const eased = Easing.inOut(Easing.quad)(p);
  const x = f.walk_to ? f.x + (f.walk_to[0] - f.x) * eased : f.x;
  const z = f.walk_to ? f.z + (f.walk_to[1] - f.z) * eased : f.z;
  const walking = f.walk_to && p < 1;
  const swing = walking ? Math.sin(t * 7) * 0.45 : 0;
  const breathe = Math.sin(t * 1.6) * 0.01;
  const heading = f.walk_to ? Math.atan2(f.walk_to[0] - f.x, f.walk_to[1] - f.z) : 0;
  const cloth = new THREE.Color(f.color);
  return (
    <group position={[x, 0, z]} rotation={[0, heading, 0]} scale={[h, h, h]}>
      {/* piernas */}
      {[-0.11, 0.11].map((lx, i) => (
        <group key={i} position={[lx, 0.9, 0]} rotation={[(i ? -1 : 1) * swing, 0, 0]}>
          <mesh position={[0, -0.45, 0]} castShadow>
            <capsuleGeometry args={[0.075, 0.75, 6, 12]} />
            <meshStandardMaterial color={"#2b2b2e"} roughness={0.8} />
          </mesh>
        </group>
      ))}
      {/* torso */}
      <mesh position={[0, 1.3 + breathe, 0]} scale={[girth, 1, girth]} castShadow>
        <capsuleGeometry args={[0.2, 0.5, 8, 16]} />
        <meshStandardMaterial color={cloth} roughness={0.7} />
      </mesh>
      {/* brazos */}
      {[-0.29, 0.29].map((ax, i) => (
        <group key={i} position={[ax, 1.58, 0]} rotation={[(i ? 1 : -1) * swing * 0.8, 0, (i ? -1 : 1) * 0.08]}>
          <mesh position={[0, -0.33, 0]} castShadow>
            <capsuleGeometry args={[0.06, 0.55, 6, 12]} />
            <meshStandardMaterial color={cloth} roughness={0.7} />
          </mesh>
        </group>
      ))}
      {/* cabeza sin rostro detallado: solo rasgos visibles documentados */}
      <mesh position={[0, 1.88 + breathe, 0]} castShadow>
        <sphereGeometry args={[0.15, 24, 24]} />
        <meshStandardMaterial color={skin} roughness={0.6} />
      </mesh>
      <Hair tr={tr} y={1.88 + breathe} />
      <FacialHair tr={tr} y={1.88 + breathe} />
      {tr.glasses && <Glasses y={1.88 + breathe} />}
      {tr.hat === "fedora" && (
        <group position={[0, 1.88 + breathe + 0.11, 0]}>
          <mesh><cylinderGeometry args={[0.27, 0.27, 0.015, 32]} /><meshStandardMaterial color={"#2a2622"} roughness={0.8} /></mesh>
          <mesh position={[0, 0.07, 0]}><cylinderGeometry args={[0.13, 0.15, 0.14, 24]} /><meshStandardMaterial color={"#2a2622"} roughness={0.8} /></mesh>
          <mesh position={[0, 0.02, 0]}><cylinderGeometry args={[0.151, 0.151, 0.03, 24]} /><meshStandardMaterial color={"#111"} /></mesh>
        </group>
      )}
    </group>
  );
};

const Room: React.FC = () => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[12, 12]} />
      <meshStandardMaterial color={"#3a3430"} roughness={0.9} />
    </mesh>
    <mesh position={[0, 2, -3]} receiveShadow>
      <boxGeometry args={[12, 4, 0.1]} />
      <meshStandardMaterial color={"#5c5550"} roughness={0.95} />
    </mesh>
    <mesh position={[-3.5, 2, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
      <boxGeometry args={[12, 4, 0.1]} />
      <meshStandardMaterial color={"#544d48"} roughness={0.95} />
    </mesh>
    {/* ventana */}
    <mesh position={[1.2, 2.3, -2.94]}>
      <planeGeometry args={[1.4, 1.2]} />
      <meshStandardMaterial color={"#1a2a44"} emissive={"#1a2a44"} emissiveIntensity={0.6} />
    </mesh>
    {/* puerta entreabierta (violencia implícita: espacio, no acción) */}
    <mesh position={[-3.44, 1.05, -1.2]} rotation={[0, Math.PI / 2 - 0.5, 0]}>
      <boxGeometry args={[0.9, 2.1, 0.05]} />
      <meshStandardMaterial color={"#2e241d"} roughness={0.7} />
    </mesh>
    {/* mesa y lámpara */}
    <mesh position={[1.8, 0.4, -1.6]} castShadow receiveShadow>
      <boxGeometry args={[1.4, 0.8, 0.8]} />
      <meshStandardMaterial color={"#4a3526"} roughness={0.6} />
    </mesh>
    <mesh position={[2.1, 0.95, -1.6]}>
      <cylinderGeometry args={[0.12, 0.2, 0.3, 16]} />
      <meshStandardMaterial color={"#e8d8b0"} emissive={"#ffcf80"} emissiveIntensity={1.2} />
    </mesh>
  </group>
);

/** Tienda (p. ej. tintorería de los años 50): mostrador, barra con trajes colgados, escaparate. */
const Shop: React.FC = () => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[12, 12]} />
      <meshStandardMaterial color={"#6b5a48"} roughness={0.8} />
    </mesh>
    <mesh position={[0, 2, -3]} receiveShadow>
      <boxGeometry args={[12, 4, 0.1]} />
      <meshStandardMaterial color={"#8a7f6c"} roughness={0.95} />
    </mesh>
    {/* escaparate con luz de día */}
    <mesh position={[-2.2, 1.9, -2.94]}>
      <planeGeometry args={[2.2, 1.8]} />
      <meshStandardMaterial color={"#cfe0f0"} emissive={"#cfe0f0"} emissiveIntensity={0.9} />
    </mesh>
    {/* mostrador */}
    <mesh position={[1.1, 0.5, -0.9]} castShadow receiveShadow>
      <boxGeometry args={[2.6, 1.0, 0.7]} />
      <meshStandardMaterial color={"#5a3f2a"} roughness={0.5} />
    </mesh>
    {/* barra con trajes colgados */}
    <mesh position={[1.2, 2.3, -2.5]}>
      <cylinderGeometry args={[0.02, 0.02, 3, 8]} />
      <meshStandardMaterial color={"#333"} />
    </mesh>
    {[-0.1, 0.4, 0.9, 1.4, 1.9, 2.4].map((x, i) => (
      <mesh key={x} position={[x, 1.75, -2.5]} castShadow>
        <boxGeometry args={[0.42, 1.0, 0.08]} />
        <meshStandardMaterial color={["#4a4f5c", "#6b6d72", "#3c3a38", "#7c776c", "#2f3b4a", "#5d5348"][i]} roughness={0.9} />
      </mesh>
    ))}
    {/* traje gris claro doblado sobre el mostrador (sin manchas visibles: violencia nunca mostrada) */}
    <mesh position={[0.7, 1.03, -0.85]}>
      <boxGeometry args={[0.6, 0.06, 0.4]} />
      <meshStandardMaterial color={"#b9bcc0"} roughness={0.9} />
    </mesh>
  </group>
);

/** Primer plano de objetos sobre un mostrador/mesa, con profundidad y luz de lámpara. */
const InsertSet: React.FC<{ props: string[]; t: number }> = ({ props, t }) => (
  <group>
    <mesh position={[0, 0.45, 0]} receiveShadow>
      <boxGeometry args={[6, 0.9, 3]} />
      <meshStandardMaterial color={"#4b3424"} roughness={0.45} />
    </mesh>
    <mesh position={[0, 2, -2.5]}>
      <planeGeometry args={[10, 4]} />
      <meshStandardMaterial color={"#2b2420"} roughness={1} />
    </mesh>
    {props.includes("folded_suit") && (
      <group position={[0, 0.93, 0.1]} rotation={[0, 0.25, 0]}>
        <mesh castShadow><boxGeometry args={[1.0, 0.08, 0.7]} /><meshStandardMaterial color={"#b9bcc0"} roughness={0.95} /></mesh>
        {/* solapas */}
        <mesh position={[-0.12, 0.05, -0.05]} rotation={[0, 0, 0.12]}><boxGeometry args={[0.35, 0.02, 0.5]} /><meshStandardMaterial color={"#a9acb0"} roughness={0.95} /></mesh>
        <mesh position={[0.12, 0.05, -0.05]} rotation={[0, 0, -0.12]}><boxGeometry args={[0.35, 0.02, 0.5]} /><meshStandardMaterial color={"#a9acb0"} roughness={0.95} /></mesh>
        {/* mancha oscura discreta (violencia implícita, nunca explícita) */}
        <mesh position={[0.28, 0.045, 0.18]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.06, 20]} /><meshStandardMaterial color={"#3a2a26"} roughness={1} transparent opacity={0.75} /></mesh>
        {/* etiqueta de tintorería */}
        <mesh position={[-0.38, 0.05, 0.28]} rotation={[-Math.PI / 2, 0, 0.3]}><planeGeometry args={[0.14, 0.08]} /><meshStandardMaterial color={"#e9dfc6"} /></mesh>
      </group>
    )}
    {props.includes("telephone") && (
      <group position={props.includes("folded_suit") ? [1.4, 0.9, -0.3] : [0, 0.9, 0.1]} rotation={[0, -0.4, 0]}>
        <mesh position={[0, 0.12, 0]} castShadow><boxGeometry args={[0.55, 0.24, 0.45]} /><meshStandardMaterial color={"#141414"} roughness={0.25} metalness={0.2} /></mesh>
        <mesh position={[0, 0.25, 0.12]} rotation={[-0.5, 0, 0]}><torusGeometry args={[0.11, 0.025, 12, 28]} /><meshStandardMaterial color={"#d8d2c4"} roughness={0.4} /></mesh>
        {/* auricular: vibra como si sonara en los primeros segundos */}
        <group position={[0, 0.33 + (t < 2.5 ? Math.abs(Math.sin(t * 40)) * 0.015 : 0), -0.05]}>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow><capsuleGeometry args={[0.045, 0.45, 8, 16]} /><meshStandardMaterial color={"#141414"} roughness={0.25} /></mesh>
          {[-0.27, 0.27].map((x) => (
            <mesh key={x} position={[x, -0.03, 0]}><cylinderGeometry args={[0.07, 0.06, 0.07, 20]} /><meshStandardMaterial color={"#141414"} roughness={0.25} /></mesh>
          ))}
        </group>
      </group>
    )}
    {props.includes("desk_lamp") && (
      <group position={[-1.6, 0.9, -0.6]}>
        <mesh position={[0, 0.03, 0]}><cylinderGeometry args={[0.18, 0.2, 0.06, 24]} /><meshStandardMaterial color={"#2c3a2c"} metalness={0.5} roughness={0.4} /></mesh>
        <mesh position={[0, 0.35, 0]}><cylinderGeometry args={[0.02, 0.02, 0.6, 8]} /><meshStandardMaterial color={"#888"} metalness={0.8} /></mesh>
        <mesh position={[0.12, 0.65, 0]} rotation={[0, 0, -0.9]}><coneGeometry args={[0.16, 0.22, 24, 1, true]} /><meshStandardMaterial color={"#2c3a2c"} side={THREE.DoubleSide} /></mesh>
        <pointLight position={[0.2, 0.55, 0]} intensity={8} color={"#ffd9a0"} distance={5} castShadow />
      </group>
    )}
  </group>
);

const Street: React.FC = () => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[30, 30]} />
      <meshStandardMaterial color={"#2a2c30"} roughness={0.3} metalness={0.25} />
    </mesh>
    {/* fachadas con ventanas iluminadas */}
    {[-3.2, 3.2].map((x) => (
      <group key={x}>
        <mesh position={[x, 3, -2]} castShadow receiveShadow>
          <boxGeometry args={[2.6, 6, 9]} />
          <meshStandardMaterial color={"#4a4440"} roughness={0.9} />
        </mesh>
        {[0.9, 2.2, 3.5].map((y) => [-4.5, -2.4, -0.3, 1.8].map((z, k) => (
          <mesh key={`${y}-${z}`} position={[x > 0 ? x - 1.31 : x + 1.31, y, z]} rotation={[0, x > 0 ? -Math.PI / 2 : Math.PI / 2, 0]}>
            <planeGeometry args={[0.7, 0.9]} />
            <meshStandardMaterial color={"#f2c879"} emissive={"#f2c879"} emissiveIntensity={(k + y) % 3 === 0 ? 0.9 : 0.05} />
          </mesh>
        )))}
      </group>
    ))}
    {/* farola */}
    <mesh position={[1.6, 1.8, 0.2]}>
      <cylinderGeometry args={[0.05, 0.06, 3.6, 8]} />
      <meshStandardMaterial color={"#111"} />
    </mesh>
    <mesh position={[1.6, 3.6, 0.2]}>
      <sphereGeometry args={[0.16, 16, 16]} />
      <meshStandardMaterial color={"#ffe2a8"} emissive={"#ffd28a"} emissiveIntensity={2} />
    </mesh>
    <pointLight position={[1.6, 3.4, 0.2]} color={"#ffd28a"} intensity={30} distance={10} castShadow />
    {/* coche patrulla genérico (sin logotipos) */}
    <group position={[-0.6, 0, -1.6]} rotation={[0, 0.35, 0]}>
      <mesh position={[0, 0.45, 0]} castShadow>
        <boxGeometry args={[1.6, 0.6, 3.4]} />
        <meshStandardMaterial color={"#1d1f24"} roughness={0.4} metalness={0.4} />
      </mesh>
      <mesh position={[0, 0.95, -0.2]} castShadow>
        <boxGeometry args={[1.4, 0.45, 1.8]} />
        <meshStandardMaterial color={"#24272d"} roughness={0.3} metalness={0.4} />
      </mesh>
      <mesh position={[-0.3, 1.22, -0.2]}><boxGeometry args={[0.35, 0.12, 0.25]} /><meshStandardMaterial color={"#ff3030"} emissive={"#ff2020"} emissiveIntensity={2} /></mesh>
      <mesh position={[0.3, 1.22, -0.2]}><boxGeometry args={[0.35, 0.12, 0.25]} /><meshStandardMaterial color={"#3060ff"} emissive={"#2050ff"} emissiveIntensity={2} /></mesh>
    </group>
  </group>
);

const Forest: React.FC = () => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[30, 30]} />
      <meshStandardMaterial color={"#2a2f22"} roughness={1} />
    </mesh>
    {Array.from({ length: 18 }).map((_, i) => {
      const a = (i * 137.5 * Math.PI) / 180;
      const r = 2.5 + (i % 6);
      return (
        <mesh key={i} position={[Math.cos(a) * r, 2.5, Math.sin(a) * r - 2]} castShadow>
          <cylinderGeometry args={[0.15, 0.25, 5, 8]} />
          <meshStandardMaterial color={"#2b2219"} roughness={1} />
        </mesh>
      );
    })}
  </group>
);

const Lights: React.FC<{ mood: SceneProps["lighting"]; t: number }> = ({ mood, t }) => {
  if (mood === "police_lights") {
    const phase = Math.floor(t * 3) % 2 === 0;
    return (
      <>
        <ambientLight intensity={0.28} color={"#8090b0"} />
        <directionalLight position={[-3, 6, 4]} intensity={0.5} color={"#9fb4ff"} />
        <pointLight position={[-0.9, 1.6, -1.2]} color={"#ff2a2a"} intensity={phase ? 40 : 6} distance={9} />
        <pointLight position={[-0.3, 1.6, -1.2]} color={"#2a5bff"} intensity={phase ? 6 : 40} distance={9} />
      </>
    );
  }
  if (mood === "daylight") {
    return (
      <>
        <ambientLight intensity={0.45} color={"#fff4e0"} />
        <directionalLight position={[-3, 4, 4]} intensity={1.6} color={"#fff1d6"} castShadow />
        <pointLight position={[-2.2, 2, -2.2]} color={"#dfeaff"} intensity={12} distance={8} />
      </>
    );
  }
  if (mood === "moonlight") {
    return (
      <>
        <ambientLight intensity={0.12} color={"#8aa0c8"} />
        <directionalLight position={[-4, 8, 3]} intensity={1.2} color={"#a9c0ff"} castShadow />
      </>
    );
  }
  const flicker = 1 + Math.sin(t * 23) * 0.04 + Math.sin(t * 7.3) * 0.03;
  return (
    <>
      <ambientLight intensity={0.18} />
      <directionalLight position={[0.5, 2.2, 5]} intensity={0.9} color={"#ffe2c4"} />
      <pointLight position={[2.1, 1.4, -1.4]} color={"#ffcf80"} intensity={18 * flicker} distance={9} castShadow />
      <spotLight position={[1.2, 3, -2.5]} angle={0.5} penumbra={0.8} intensity={10} color={"#7fa0ff"} />
    </>
  );
};

const CameraRig: React.FC<{ mode: SceneProps["camera"] | "insert"; p: number; lens?:number }> = ({ mode, p, lens=1 }) => {
  const { camera, size } = useThree();
  const e = Easing.inOut(Easing.cubic)(p);
  // Encuadre vertical 9:16: cámara baja y cercana, campo de visión amplio
  let pos: [number, number, number] = [0, 1.3, 4.6];
  if (mode === "dolly_in") pos = [interpolate(e, [0, 1], [0.5, 0.15]), 1.3, interpolate(e, [0, 1], [5.2, 3.4])];
  if (mode === "orbit") pos = [Math.sin(-0.5 + e) * 4.2, 1.4, Math.cos(-0.5 + e) * 4.2];
  if (mode === "crane_down") pos = [0.3, interpolate(e, [0, 1], [4.2, 1.4]), interpolate(e, [0, 1], [4.6, 3.8])];
  const cam = camera as THREE.PerspectiveCamera;
  if (mode === "insert") {
    // plano picado desde arriba, como un plano detalle de documental
    pos = [interpolate(e, [0, 1], [0.7, 0.35]), interpolate(e, [0, 1], [3.3, 2.8]), interpolate(e, [0, 1], [2.9, 2.2])];
    cam.fov = 44 / lens;
    cam.aspect = size.width / size.height;
    cam.position.set(...pos);
    cam.lookAt(0.15, 0.9, -0.05);
    cam.updateProjectionMatrix();
    return null;
  }
  cam.fov = 68 / lens;
  cam.aspect = size.width / size.height;
  cam.position.set(...pos);
  cam.lookAt(0, 1.05, -0.8);
  cam.updateProjectionMatrix();
  return null;
};

export const Scene3D: React.FC<SceneProps> = (props) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames, width, height } = useVideoConfig();
  const t = frame / fps;
  const total = durationInFrames / fps;
  const p = frame / Math.max(durationInFrames - 1, 1);
  const fog = props.setting === "forest_dusk" ? "#1d2420" : props.setting === "street_night" ? "#0d1016"
    : props.setting === "shop_day" ? "#3a342c" : props.setting === "insert" ? "#1a1512" : "#14110f";
  const fadeIn = interpolate(frame, [0, 12], [0, 1], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ backgroundColor: fog }}>
      <ThreeCanvas width={width} height={height} shadows gl={{ antialias: true }}>
        <color attach="background" args={[fog]} />
        <fog attach="fog" args={[fog, 4, 16]} />
        <CameraRig mode={props.setting === "insert" ? "insert" : props.camera} p={p} lens={editorialScale(frame,props.editorial_cuts)} />
        <Lights mood={props.lighting} t={t} />
        {props.setting === "interior_night" && <Room />}
        {props.setting === "street_night" && <Street />}
        {props.setting === "forest_dusk" && <Forest />}
        {props.setting === "shop_day" && <Shop />}
        {props.setting === "insert" && <InsertSet props={props.props ?? []} t={t} />}
        {props.figures.map((f) => (
          <Mannequin key={f.id} f={f} t={t} total={total} />
        ))}
        <EffectComposer multisampling={0}>
          <Bloom intensity={0.55} luminanceThreshold={0.62} luminanceSmoothing={0.2} mipmapBlur />
          <HueSaturation saturation={-0.18} />
          <BrightnessContrast contrast={0.12} brightness={-0.02} />
          <Vignette offset={0.28} darkness={0.75} />
          <Noise premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={0.35} />
        </EffectComposer>
      </ThreeCanvas>
      {/* viñeta cinematográfica */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 45%, rgba(0,0,0,0.75) 100%)" }} />
      {props.label ? (
        <div style={{ position: "absolute", top: 140, left: 0, right: 0, textAlign: "center", opacity: fadeIn,
          fontFamily: "DejaVu Sans, sans-serif", fontSize: 38, letterSpacing: 4, color: "#f2e6c9",
          textTransform: "uppercase", textShadow: "0 2px 8px #000" }}>{props.label}</div>
      ) : null}
      {props.lower_third ? (
        <div style={{ position: "absolute", top: 230, left: 80, opacity: fadeIn, fontFamily: "DejaVu Sans, sans-serif",
          fontSize: 34, color: "#ffffff", borderLeft: "6px solid #c8372d", paddingLeft: 18,
          textShadow: "0 2px 6px #000" }}>{props.lower_third}</div>
      ) : null}
    </AbsoluteFill>
  );
};
