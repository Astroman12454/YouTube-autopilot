/**
 * AV3 · Capa atmosférica WebGL (Three.js vía @remotion/three) para los planos ilustrados 2D.
 *
 * Dos lienzos por plano, ambos a media resolución (la atmósfera es suave: 4× menos píxeles que calcular):
 *  - AtmosBack  (entre el fondo y los personajes, mezcla normal): agua con oleaje y reflejo de luna, estelas,
 *    bancos de niebla con volumen, luces lejanas de la ciudad.
 *  - AtmosFront (sobre los personajes, mezcla "screen"): haces volumétricos (reflector, bombilla que oscila,
 *    luz de ventana) con polvo en suspensión, bruma cercana y lluvia con profundidad.
 * Todo es una función pura del tiempo del plano (sin estado ni azar): renderizado determinista por fotograma.
 * Coordenadas: píxeles del encuadre 1080×1920 (origen arriba a la izquierda), igual que el SVG del plano.
 */
import React, { useMemo } from "react";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";

export const AW = 1080;
export const AH = 1920;

export type AtmosEntry = {
  type: string;          // water_surface | fog_bank | city_lights | volumetric_beam | swing_light | dust_motes | near_mist | rain_depth | window_shafts
  at?: number;
  x?: number; y?: number;          // normalizados 0–1
  top?: number; bottom?: number;   // banda vertical normalizada (agua, niebla)
  angle?: number; sweep?: number; speed?: number; width?: number;
  strength?: number;
  color?: string;
  tower?: boolean;
};
export type Wake = { x: number; y: number; s: number; age: number };

const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const NOISE = `
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
  return mix(mix(h21(i), h21(i+vec2(1,0)), u.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), u.x), u.y); }
float fbm(vec2 p){ float a = 0.5, s = 0.0; for(int i=0;i<4;i++){ s += a*vnoise(p); p = p*2.03 + 17.1; a *= 0.5; } return s; }
`;

/* ------------------------------------------------------------------ fondo: agua, niebla, ciudad */
const BACK_FRAG = `
precision highp float;
varying vec2 vUv;
uniform float uT;
uniform vec4 uWater;     // top px, bottom px, moonX px, enabled
uniform vec3 uDeep; uniform vec3 uHorizon; uniform vec3 uMoonCol;
uniform vec4 uWakes[3];  // x, y, scale, age (s); age<0 = sin estela
uniform vec4 uFog;       // centerY px, halfHeight px, strength, enabled
uniform vec3 uFogCol;
uniform vec2 uCity;      // horizon y px, enabled
${NOISE}
void main(){
  vec2 p = vec2(vUv.x*${AW}.0, (1.0-vUv.y)*${AH}.0);
  vec3 col = vec3(0.0); float a = 0.0;
  if (uWater.w > 0.5 && p.y > uWater.x - 2.0 && p.y < uWater.y + 8.0) {
    float d = clamp((p.y - uWater.x)/(uWater.y - uWater.x), 0.0, 1.0);     // 0 horizonte → 1 orilla
    float s = mix(0.020, 0.0045, d);
    vec2 q = vec2(p.x*s*0.55 + uT*0.05, p.y*s*2.6 - uT*0.35*(0.3+d));
    float n = fbm(q);
    vec3 c = mix(uHorizon, uDeep, smoothstep(0.0, 0.7, d));
    c *= 0.85 + 0.35*n;
    float ridge = smoothstep(0.58, 0.78, n) * (0.25 + 0.75*d);
    c += uMoonCol*ridge*0.18;
    // reflejo de luna: columna de destellos que se ensancha hacia la orilla
    float dx = (p.x - uWater.z)/(30.0 + 230.0*d);
    float col0 = exp(-dx*dx*1.6);
    float spark = pow(vnoise(vec2(p.x*0.045, p.y*0.16 - uT*2.2)), 7.0)*7.0;
    c += uMoonCol*col0*(0.10 + spark*(0.25+0.6*d));
    // estelas: anillos que se abren detrás de la balsa
    for (int i=0;i<3;i++){
      vec4 w = uWakes[i];
      if (w.w < 0.0) continue;
      vec2 v = (p - w.xy)*vec2(1.0, 3.3);
      float r = length(v)/max(w.z, 0.2);
      float ring = sin(r*0.075 - w.w*5.0)*exp(-r/260.0)*smoothstep(0.0, 40.0, r);
      c += uMoonCol*max(ring, 0.0)*0.35;
      float foam = exp(-pow(r/120.0, 2.0))*0.5*(0.6+0.4*vnoise(p*0.08 + uT*3.0));
      c += vec3(0.75,0.8,0.85)*foam*0.35;
    }
    // espuma en la orilla y bruma sobre el horizonte
    float shore = exp(-pow((p.y - uWater.y)/7.0, 2.0))*(0.5+0.5*vnoise(vec2(p.x*0.03 + uT*0.6, 1.0)));
    c += vec3(0.7,0.74,0.78)*shore*0.6;
    c = mix(c, uFogCol, exp(-d*7.0)*0.75);
    a = smoothstep(uWater.x - 2.0, uWater.x + 3.0, p.y) * (1.0 - smoothstep(uWater.y + 2.0, uWater.y + 8.0, p.y)); col = c*a;
  }
  if (uCity.y > 0.5) {
    // luces lejanas: puntos que titilan sobre la línea del horizonte
    float cell = floor(p.x/14.0);
    float hx = h21(vec2(cell, 3.0)), hy = h21(vec2(cell, 7.0));
    vec2 c0 = vec2(cell*14.0 + 7.0 + (hx-0.5)*8.0, uCity.x - 4.0 - hy*16.0);
    float on = step(0.45, h21(vec2(cell, 11.0)));
    float tw = 0.6 + 0.4*sin(uT*(2.0+hx*5.0) + cell);
    float g = exp(-dot(p-c0, p-c0)/5.0)*on*tw;
    float glow = exp(-dot(p-c0, p-c0)/120.0)*on*0.25;
    vec3 lc = mix(vec3(1.0,0.82,0.55), vec3(0.85,0.9,1.0), hx);
    col += lc*(g+glow); a = max(a, clamp(g+glow, 0.0, 1.0));
  }
  if (uFog.w > 0.5) {
    float band = exp(-pow((p.y - uFog.x)/uFog.y, 2.0));
    float f1 = fbm(p*0.0023 + vec2(uT*0.045, 0.0));
    float f2 = fbm(p*0.0041 + vec2(-uT*0.07, 3.0));
    float dens = band*smoothstep(0.35, 0.85, 0.6*f1 + 0.5*f2)*uFog.z;
    col = col*(1.0-dens) + uFogCol*dens;
    a = a + dens*(1.0-a);
  }
  gl_FragColor = vec4(col, a);   // premultiplicado
}`;

/* ------------------------------------------------- frente: luz volumétrica, polvo, bruma, lluvia */
const FRONT_FRAG = `
precision highp float;
varying vec2 vUv;
uniform float uT;
uniform vec4 uBeam[2];     // ox, oy, angle (rad, 0 = hacia abajo), halfWidth (rad)
uniform vec4 uBeamK[2];    // length px, intensity, enabled, groundY
uniform vec3 uBeamCol[2];
uniform vec2 uDust;        // amount, enabled
uniform vec2 uMist;        // strength, enabled
uniform vec3 uMistCol;
uniform vec2 uRain;        // strength, enabled
uniform vec4 uShafts;      // x px, angle, strength, enabled
${NOISE}
float beam(vec2 p, vec4 b, vec4 k){
  vec2 dir = vec2(sin(b.z), cos(b.z));
  vec2 v = p - b.xy;
  float along = dot(v, dir);
  if (along <= 0.0) return 0.0;
  float perp = v.x*dir.y - v.y*dir.x;
  float ang = abs(atan(perp, along));
  float inside = 1.0 - smoothstep(b.w*0.55, b.w, ang);
  float fall = exp(-along/k.x);
  float dust = 0.65 + 0.7*fbm(p*0.006 + vec2(0.0, -uT*0.15));
  float core = exp(-pow(ang/(b.w*0.35), 2.0))*0.6;
  float hot = exp(-dot(v, v)/900.0)*1.5;
  float pool = k.w > 0.0 ? exp(-pow((p.y - k.w)/40.0, 2.0) - pow(perp/(along*tan(b.w)+1.0), 2.0)*2.0)*0.6 : 0.0;
  return (inside*(0.55+core)*fall*dust + hot + pool*inside)*k.y;
}
void main(){
  vec2 p = vec2(vUv.x*${AW}.0, (1.0-vUv.y)*${AH}.0);
  vec3 col = vec3(0.0);
  float lightMask = 0.0;
  for (int i=0;i<2;i++){
    if (uBeamK[i].z < 0.5) continue;
    float b = beam(p, uBeam[i], uBeamK[i]);
    col += uBeamCol[i]*b*0.55; lightMask += b;
  }
  if (uShafts.w > 0.5) {
    // luz de ventana: bandas paralelas inclinadas con polvo
    vec2 d = vec2(sin(uShafts.y), cos(uShafts.y));
    float u = (p.x - uShafts.x)*d.y - p.y*d.x;
    float bands = smoothstep(0.35, 0.5, fract(u/90.0)) * (1.0 - smoothstep(0.75, 0.9, fract(u/90.0)));
    float env = exp(-pow(u/420.0, 2.0));
    float s = bands*env*(0.6 + 0.6*fbm(p*0.008 + vec2(uT*0.05, 0.0)))*uShafts.z;
    col += vec3(1.0, 0.86, 0.62)*s*0.35; lightMask += s;
  }
  if (uDust.y > 0.5) {
    // motas: una por celda, deriva lenta; brillan dentro de la luz
    vec2 g = p/46.0 + vec2(0.0, uT*0.35);
    vec2 id = floor(g), f = fract(g);
    float m = 0.0;
    for (int j=-1;j<=1;j++) for (int i=-1;i<=1;i++){
      vec2 o = vec2(float(i), float(j));
      vec2 c = o + vec2(h21(id+o), h21(id+o+9.1)) + 0.25*vec2(sin(uT*0.8 + h21(id+o)*6.0), cos(uT*0.6 + h21(id+o+2.0)*6.0));
      float r = length(f - c);
      m += smoothstep(0.09, 0.0, r)*step(0.55, h21(id+o+4.4));
    }
    col += vec3(1.0, 0.95, 0.85)*m*uDust.x*(0.12 + 1.6*clamp(lightMask, 0.0, 1.0));
  }
  if (uMist.y > 0.5) {
    float f = fbm(p*0.0016 + vec2(uT*0.06, uT*0.01));
    float lower = smoothstep(${AH}.0*0.35, ${AH}.0, p.y);
    col += uMistCol*smoothstep(0.4, 0.9, f)*lower*uMist.x*0.35;
  }
  if (uRain.y > 0.5) {
    // tres capas de lluvia: cerca (gruesa, rápida) → lejos (fina, lenta)
    for (int L=0; L<3; L++){
      float fl = float(L);
      float sc = 1.0 + fl*0.9;
      vec2 q = vec2(p.x*sc/14.0 + p.y*0.06, p.y*sc/220.0 + uT*(3.6 - fl*0.9));
      vec2 id = floor(q); vec2 f = fract(q);
      float on = step(0.82, h21(id + fl*13.0));
      float streak = smoothstep(0.08, 0.0, abs(f.x - 0.5)) * smoothstep(0.0, 0.3, f.y) * (1.0 - smoothstep(0.6, 1.0, f.y));
      col += vec3(0.72, 0.78, 0.9)*streak*on*uRain.x*(0.35 - fl*0.08)*(1.0 + 2.0*clamp(lightMask,0.0,1.0));
    }
  }
  gl_FragColor = vec4(col, 1.0);
}`;

const hex3 = (h?: string, d = "#a9c2ff") => {
  const c = new THREE.Color(/^#[0-9a-fA-F]{6}$/.test(h ?? "") ? h : d);
  return new THREE.Vector3(c.r, c.g, c.b);
};

const Quad: React.FC<{ frag: string; uniforms: Record<string, unknown> }> = ({ frag, uniforms }) => {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: frag, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
    uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, v]) => [k, { value: v }])),
  }), [frag]);   // eslint-disable-line react-hooks/exhaustive-deps
  for (const [k, v] of Object.entries(uniforms)) mat.uniforms[k].value = v;
  return <mesh frustumCulled={false} material={mat}><planeGeometry args={[2, 2]} /></mesh>;
};

/** Ángulo del reflector (rad) en t: barrido pendular alrededor de `angle`. */
export const beamAngle = (b: AtmosEntry, t: number) =>
  ((b.angle ?? 35) + (b.sweep ?? 40) * Math.sin((t - (b.at ?? 0)) * (b.speed ?? 0.9))) * Math.PI / 180;

/** Bombilla colgante que oscila: posición (px) y ángulo del cono. */
export const swingAt = (s: AtmosEntry, t: number) => {
  const th = ((s.sweep ?? 14) * Math.sin(t * (s.speed ?? 1.7))) * Math.PI / 180;
  const L = (s.y ?? 0.18) * AH;
  return { x: (s.x ?? 0.5) * AW + L * Math.sin(th), y: L * Math.cos(th), th };
};

const Layer: React.FC<{ scale: number; blend?: "screen"; children: React.ReactNode }> = ({ scale, blend, children }) => {
  const w = Math.round(AW * scale), h = Math.round(AH * scale);
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: w, height: h, transform: `scale(${1 / scale})`, transformOrigin: "0 0",
      mixBlendMode: blend ?? "normal", pointerEvents: "none" }}>
      <ThreeCanvas width={w} height={h} gl={{ antialias: false, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true }}
        style={{ background: "transparent" }}>
        {children}
      </ThreeCanvas>
    </div>
  );
};

const find = (a: AtmosEntry[], k: string) => a.find((e) => e.type === k);

export const hasBack = (a?: AtmosEntry[] | null) => !!a?.some((e) => ["water_surface", "fog_bank", "city_lights"].includes(e.type));
export const hasFront = (a?: AtmosEntry[] | null) => !!a?.some((e) => ["volumetric_beam", "swing_light", "dust_motes", "near_mist", "rain_depth", "window_shafts"].includes(e.type));

export const AtmosBack: React.FC<{ atmos: AtmosEntry[]; t: number; wakes?: Wake[]; scale?: number }> = ({ atmos, t, wakes = [], scale = 0.5 }) => {
  const w = find(atmos, "water_surface"), f = find(atmos, "fog_bank"), c = find(atmos, "city_lights");
  const wk = [0, 1, 2].map((i) => wakes[i] ? new THREE.Vector4(wakes[i].x, wakes[i].y, wakes[i].s, wakes[i].age) : new THREE.Vector4(0, 0, 1, -1));
  const u = {
    uT: t,
    uWater: new THREE.Vector4((w?.top ?? 0.54) * AH, (w?.bottom ?? 0.724) * AH, (w?.x ?? 0.7) * AW, w ? 1 : 0),
    uDeep: hex3("#0b141d"), uHorizon: hex3("#2a3a4a"), uMoonCol: hex3(w?.color, "#a9c8d8"),
    uWakes: wk,
    uFog: new THREE.Vector4((f?.y ?? 0.56) * AH, (f?.width ?? 0.09) * AH, f?.strength ?? 0.7, f ? 1 : 0),
    uFogCol: hex3(f?.color, "#8a96a6"),
    uCity: new THREE.Vector2((c?.y ?? w?.top ?? 0.54) * AH, c ? 1 : 0),
  };
  return <Layer scale={scale}><Quad frag={BACK_FRAG} uniforms={u} /></Layer>;
};

export const AtmosFront: React.FC<{ atmos: AtmosEntry[]; t: number; scale?: number }> = ({ atmos, t, scale = 0.5 }) => {
  const beams: { b: THREE.Vector4; k: THREE.Vector4; c: THREE.Vector3 }[] = [];
  for (const e of atmos) {
    if (e.type === "volumetric_beam" && beams.length < 2) {
      const on = Math.min(1, Math.max(0, (t - (e.at ?? 0)) * 3));
      beams.push({ b: new THREE.Vector4((e.x ?? 0.84) * AW, (e.y ?? 0.3) * AH, beamAngle(e, t), (e.width ?? 9) * Math.PI / 180),
        k: new THREE.Vector4(1500, (e.strength ?? 0.8) * on, on > 0 ? 1 : 0, -1), c: hex3(e.color, "#e9eefc") });
    }
    if (e.type === "swing_light" && beams.length < 2) {
      const s = swingAt(e, t);
      beams.push({ b: new THREE.Vector4(s.x, s.y, s.th, (e.width ?? 24) * Math.PI / 180),
        k: new THREE.Vector4(1300, e.strength ?? 0.6, 1, 1390), c: hex3(e.color, "#f3dca8") });
    }
  }
  while (beams.length < 2) beams.push({ b: new THREE.Vector4(), k: new THREE.Vector4(1, 0, 0, -1), c: new THREE.Vector3() });
  const d = find(atmos, "dust_motes"), m = find(atmos, "near_mist"), r = find(atmos, "rain_depth"), s = find(atmos, "window_shafts");
  const u = {
    uT: t,
    uBeam: beams.map((x) => x.b), uBeamK: beams.map((x) => x.k), uBeamCol: beams.map((x) => x.c),
    uDust: new THREE.Vector2(d?.strength ?? 0.8, d ? 1 : 0),
    uMist: new THREE.Vector2(m?.strength ?? 0.6, m ? 1 : 0), uMistCol: hex3(m?.color, "#9aa6b6"),
    uRain: new THREE.Vector2(r?.strength ?? 0.8, r ? 1 : 0),
    uShafts: new THREE.Vector4((s?.x ?? 0.2) * AW, ((s?.angle ?? -28) * Math.PI) / 180, s?.strength ?? 0.8, s ? 1 : 0),
  };
  return <Layer scale={scale} blend="screen"><Quad frag={FRONT_FRAG} uniforms={u} /></Layer>;
};

/** Elementos SVG que acompañan a la atmósfera (en el plano del fondo): torre del reflector y bombilla. */
export const AtmosProps: React.FC<{ atmos: AtmosEntry[]; t: number }> = ({ atmos, t }) => (
  <g>
    {atmos.filter((e) => e.type === "volumetric_beam" && e.tower).map((e, i) => {
      const x = (e.x ?? 0.84) * AW, y = (e.y ?? 0.3) * AH;
      return (
        <g key={`tw${i}`} fill="#0d1014" stroke="#1d1a17" strokeWidth={5}>
          <polygon points={`${x - 46},${y + 30} ${x + 46},${y + 30} ${x + 80},${1390} ${x - 80},${1390}`} />
          <rect x={x - 70} y={y - 40} width={140} height={70} />
          <polygon points={`${x - 86},${y - 40} ${x + 86},${y - 40} ${x},${y - 110}`} />
          {[0.25, 0.5, 0.75].map((k) => <line key={k} x1={x - 46 - 34 * k} y1={y + 30 + (1360 - y) * k} x2={x + 46 + 34 * k} y2={y + 30 + (1360 - y) * k} stroke="#2a2f36" strokeWidth={6} />)}
          <circle cx={x} cy={y} r={16} fill="#f4f1e0" stroke="none" opacity={Math.min(1, Math.max(0.25, (t - (e.at ?? 0)) * 3))} />
        </g>
      );
    })}
    {atmos.filter((e) => e.type === "swing_light").map((e, i) => {
      const s = swingAt(e, t);
      const x0 = (e.x ?? 0.5) * AW;
      return (
        <g key={`sw${i}`}>
          <line x1={x0} y1={0} x2={s.x} y2={s.y} stroke="#111" strokeWidth={4} />
          <path d={`M ${s.x - 34} ${s.y + 6} Q ${s.x} ${s.y - 30} ${s.x + 34} ${s.y + 6} Z`} fill="#22262b" stroke="#111" strokeWidth={3} transform={`rotate(${-s.th * 180 / Math.PI} ${s.x} ${s.y})`} />
          <circle cx={s.x} cy={s.y + 12} r={11} fill="#fff1c8" />
        </g>
      );
    })}
  </g>
);

/** Sombra que acompaña a la bombilla oscilante: lo que queda fuera de su luz cae a negro (iluminación dinámica). */
export const SwingShade: React.FC<{ atmos: AtmosEntry[]; t: number }> = ({ atmos, t }) => {
  const e = find(atmos, "swing_light");
  if (!e) return null;
  const s = swingAt(e, t);
  const gx = s.x + Math.tan(s.th) * (1390 - s.y);
  return (
    <svg width={AW} height={AH} style={{ position: "absolute", inset: 0, mixBlendMode: "multiply", pointerEvents: "none" }}>
      <defs><radialGradient id="swsh" gradientUnits="userSpaceOnUse" cx={gx} cy={1150} r={900}>
        <stop offset="0.25" stopColor="#fff" /><stop offset="1" stopColor="#3a3f48" /></radialGradient></defs>
      <rect width={AW} height={AH} fill="url(#swsh)" />
    </svg>
  );
};

export const ATMOS_TYPES = ["water_surface", "fog_bank", "city_lights", "volumetric_beam", "swing_light", "dust_motes", "near_mist", "rain_depth", "window_shafts"];
