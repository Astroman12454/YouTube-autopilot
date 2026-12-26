/** CIELO DE SERIE (25-12-2026, Luis: «cómo se ven los fondos, el cielo, las nubes, el sol, la luna, todo eso; mejóralo»).
 *
 *  Mirado en una hoja con el mismo sitio a todas horas, el cielo era un color liso: el atardecer, una lámina naranja; la noche, azul rey sin luna; la lluvia y la tormenta,
 *  gris plano; y las nubes, tan grandes que en vertical solo asomaba un trozo. En una serie el cielo es medio decorado:
 *    · DEGRADADO PINTADO que cambia dentro del cuadro (en vertical solo se ven de 0 a 14 grados sobre el horizonte), con pinceladas anchas y nubes altas en jirones.
 *    · SOL con sus anillos de luz arriba a un lado; al atardecer, enorme y bajo, detrás de las casas. LUNA con cráteres (llena, o creciente según el sitio) y su halo.
 *    · ESTRELLAS de dos tamaños que titilan (las grandes, de cuatro puntas) y de vez en cuando una fugaz.
 *    · NUBES de tres tonos con seis siluetas, a tamaño de verse enteras, que se mueven despacio; con lluvia y tormenta, un techo de nubes colgando por capas y rayos en zigzag.
 *  Todo se dibuja en el infinito (profundidad 1): queda detrás de cualquier casa o loma y la bruma de la distancia no lo apaga. Es función pura del tiempo. */
import * as THREE from "three";
import { moonPhase, storyMoon } from "./Kin";
import { has } from "./upgrades";

export type SkyMode = "day" | "sunset" | "night" | "rain" | "storm" | "snow";
export type SkySpec = { top: string; bottom: string; seed: number; text?: string; astro?: boolean };
type Stops = [number, THREE.ColorRepresentation][];
const RAD = Math.PI / 180, rnd = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const lum = (c: THREE.Color) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b, col = (c: THREE.ColorRepresentation) => new THREE.Color(c), mix = (a: THREE.ColorRepresentation, b: THREE.ColorRepresentation, k: number) => col(a).lerp(col(b), k);

// ------------------------------------------------------------------ colores de cada hora (grados sobre el horizonte, color)
const STOPS: Record<Exclude<SkyMode, "day">, Stops> = {
  sunset: [[-1, "#ffe9b0"], [1.6, "#ffd08a"], [4.2, "#ffab7c"], [7.2, "#f2808c"], [10.2, "#c265a4"], [14, "#7f55b4"], [26, "#40388a"]],
  night: [[-1, "#5d84d6"], [1.6, "#456bc0"], [4.4, "#3050a0"], [7.6, "#213a82"], [11, "#172a68"], [15, "#101f52"], [30, "#0a1438"]],
  rain: [[-1, "#d8dee4"], [2, "#c3ccd4"], [5, "#a9b4bf"], [8, "#939fac"], [11, "#808d9b"], [15, "#6e7b8a"], [30, "#5c6877"]],
  storm: [[-1, "#b4bec8"], [1.8, "#97a3b0"], [4.4, "#7b8794"], [7.4, "#66717e"], [11, "#505b68"], [15, "#3c4652"], [30, "#262e39"]],
  snow: [[-1, "#f8fafd"], [2, "#ecf1f7"], [5, "#dde5ee"], [8, "#cdd8e4"], [11, "#bdcad8"], [15, "#aebdcd"], [30, "#9fafc1"]],
};
/** Tonos de las nubes: [panza, cuerpo, luz]. Al atardecer la luz viene de abajo: panza dorada y copa malva. */
const CLOUD: Record<SkyMode, [string, string, string]> = {
  day: ["#bcd8ee", "#e6f2fb", "#ffffff"], sunset: ["#ffd592", "#f59a8c", "#c27ab2"], night: ["#1d3274", "#2d4a94", "#5474be"], rain: ["#8d98a4", "#aab4bf", "#c9d1d9"], storm: ["#3d4651", "#57616d", "#7a8591"], snow: ["#c4d0dc", "#e2e9f1", "#ffffff"],
};
/** Techo de nubes por capas, de la más lejana (y más baja) a la más cercana: [cuerpo, borde de abajo]. */
const ROOF: Partial<Record<SkyMode, [string, string][]>> = {
  rain: [["#a2adb8", "#cad2d9"], ["#8995a2", "#aeb9c3"], ["#707d8b", "#95a1ae"]], storm: [["#59636f", "#8d99a6"], ["#414a56", "#6d7885"], ["#2a323c", "#525d6a"]], snow: [["#d3dce6", "#eef3f8"], ["#c2cddb", "#e0e8f0"], ["#b1bfcf", "#d0dbe6"]],
};
const NIGHT_ROOF: [string, string][] = [["#22376f", "#33508f"], ["#1a2c5e", "#29437e"], ["#13224c", "#20366b"]];

// ------------------------------------------------------------------ cúpula: degradado, jirones, estrellas y astro
const FAR = "gl_Position = projectionMatrix * viewMatrix * w; gl_Position = gl_Position.xyww;";
const DOME_VS = `varying vec3 vD; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vD = w.xyz - cameraPosition; ${FAR} }`;
const DOME_FS = `precision highp float; varying vec3 vD;
  uniform vec3 cs[7]; uniform float es[7]; uniform float uT; uniform float uSeed; uniform float uFlash; uniform float uStars; uniform float uCir; uniform vec3 cCir; uniform float uAz; uniform float uTidy;
  uniform float oK; uniform vec3 oD; uniform vec3 oX; uniform vec3 oY; uniform float oR; uniform float oPh; uniform vec3 oC; uniform vec3 oE; uniform vec3 oG;
  float h1(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1., 0.)), f.x), mix(h1(i + vec2(0., 1.)), h1(i + vec2(1., 1.)), f.x), f.y); }
  float in1(float r, float R, float s){ return 1. - smoothstep(R, R + s, r); }
  void main(){
    vec3 d = normalize(vD); float el = asin(clamp(d.y, -1., 1.)) * 57.2958, az = atan(d.x, -d.z) * 57.2958;
    // brocha ancha: el paso de un tono a otro ondula y lleva trazos tumbados
    float b1 = vn(vec2(az * 0.13 + uSeed, el * 0.8)) - 0.5, b2 = vn(vec2(az * 0.42 + uSeed * 3.1, el * 2.4 + 9.)) - 0.5, e = el + (b1 * 2.4 + b2 * 0.9) * (1. - uTidy);
    vec3 c = cs[0]; for (int i = 1; i < 7; i++) c = mix(c, cs[i], smoothstep(es[i - 1], es[i], e));
    c *= 1. + b2 * 0.055 * (1. - uTidy);
    if (uCir > 0. && uTidy < 0.5) {   // en pantalla limpia (26-12-2026), ni jirones ni brochazos: el cielo, liso, con sus nubes dibujadas; borrosos, parecían un cielo de foto
 float x = az + uT * 0.05, q = vn(vec2(x * 0.1 + uSeed * 7., el * 0.75 + x * 0.045)) * 0.62 + vn(vec2(x * 0.31 + uSeed * 5., el * 2.6 + x * 0.09)) * 0.38; c = mix(c, cCir, uCir * smoothstep(0.55, 0.72, q) * smoothstep(3.5, 8., el) * (1. - smoothstep(18., 34., el))); }
    if (uStars > 0.) {
      float m = vn(vec2(az * 0.05 + 3., el * 0.09 + az * 0.02)); c += vec3(0.05, 0.06, 0.13) * smoothstep(0.5, 0.85, m) * uStars * smoothstep(4., 12., el);   // vía láctea, un velo
      for (int k = 0; k < 2; k++) { float cell = k == 0 ? 0.78 : 2.6; vec2 q = vec2(az, el) / cell + float(k) * 17.3, id = floor(q), f = fract(q) - 0.5; float a = h1(id + uSeed), s = h1(id * 1.7 + 5.);
        if (a > (k == 0 ? 0.6 : 0.7)) { vec2 p = f - (vec2(h1(id + 11.), h1(id + 29.)) - 0.5) * 0.62; float tw = 0.72 + 0.28 * sin(uT * (1.6 + 2.6 * s) + s * 40.), v;
          if (k == 0) v = in1(length(p), 0.028 + 0.03 * s, 0.022) * (0.5 + 0.5 * tw);
          else { p = abs(p); float R = (0.055 + 0.045 * s) * (0.72 + 0.4 * tw); v = max(in1(sqrt(p.x) + sqrt(p.y), sqrt(R), 0.03), in1(length(p), R * 0.26, 0.008)); }
          c = mix(c, mix(vec3(1.), vec3(1., 0.9, 0.66), step(0.72, s)), v * uStars * smoothstep(0.5, 3., el)); } }
      // estrella fugaz: cada siete segundos cruza media décima de cielo
      float n = floor(uT / 7. + uSeed), u = (fract(uT / 7. + uSeed) * 7. - 1.2) / 0.55; if (u > 0. && u < 1.4) { vec2 A = vec2(uAz - 6. + 5. * h1(vec2(n, 2.)), 12.4 - 1.5 * h1(vec2(n, 5.))), V = vec2(7.5, -2.6), H = A + V * min(u, 1.), T = A + V * max(0., u - 0.42), P = vec2(az, el), L = H - T; float k = clamp(dot(P - T, L) / max(dot(L, L), 1e-4), 0., 1.), w = length(P - T - L * k); c = mix(c, vec3(1.), in1(w, 0.055 * k, 0.03) * k * uStars); }
    }
    float z = dot(d, oD);
    if (oK > 0.5 && z > 0.5) { vec2 p = vec2(dot(d, oX), dot(d, oY)) / (z * oR); float r = length(p);
      if (oK < 2.5) {   // sol: disco, su borde y anillos planos de luz; rayos anchos muy suaves
        float low = step(1.5, oK), ray = smoothstep(-0.1, 0.1, sin(atan(p.y, p.x) * 9. + uT * 0.1)); c = mix(c, oG, ray * mix(0.12, 0.15, low) * (1. - smoothstep(1.6, mix(7.5, 5.6, low), r)));
        c = mix(c, oG, 0.2 * in1(r, 2.5, 0.03)); c = mix(c, oG, 0.36 * in1(r, 1.62, 0.025)); c = mix(c, oE, in1(r, 1., 0.02)); c = mix(c, oC, in1(length(p - vec2(-0.05, 0.05)), 0.85, 0.02));
      } else {   // luna: halo en dos anillos, cráteres, el lado en sombra y, si toca, creciente
        c = mix(c, oG, 0.13 * in1(r, 2.35, 0.04)); c = mix(c, oG, 0.22 * in1(r, 1.55, 0.03)); float disc = in1(r, 1., 0.02); vec3 m = oC;
        vec3 K[7]; K[0] = vec3(-0.34, 0.36, 0.25); K[1] = vec3(0.28, 0.02, 0.19); K[2] = vec3(-0.22, -0.36, 0.17); K[3] = vec3(0.42, 0.52, 0.12); K[4] = vec3(0.24, -0.58, 0.13); K[5] = vec3(-0.68, -0.06, 0.1); K[6] = vec3(0.04, 0.7, 0.08);
        for (int i = 0; i < 7; i++) { vec2 q = p - K[i].xy; m = mix(m, oE, in1(length(q), K[i].z, 0.02)); m = mix(m, mix(oC, oE, 0.42), in1(length(q - vec2(0.2, -0.22) * K[i].z), K[i].z * 0.78, 0.02)); }
        m = mix(m, m * vec3(0.74, 0.78, 0.92), smoothstep(1.06, 1.09, length(p - vec2(-0.3, 0.26))));
        if (oPh > 0.) disc *= smoothstep(0.93, 0.95, length(p - vec2(0.46, 0.2) * oPh)); c = mix(c, m, disc); } }
    c *= 1. + uFlash * 1.1; gl_FragColor = vec4(c, 0.75);
  }`;

// ------------------------------------------------------------------ nubes
/** Seis siluetas de nube planas, de 2 de ancho. `tono`: 0 panza, 1 cuerpo, 2 luz. Cada tono es un montón de discos del mismo color: el contorno sale solo, a bultos. */
function cloudGeo(j: number): THREE.BufferGeometry {
  const P: number[] = [], K: number[] = [], I: number[] = [], R = (i: number) => rnd(j * 57.3 + i * 3.7 + 1), D: [number, number, number][] = [];
  const row = (n: number, w: number, r0: number, r1: number, y = 0) => { for (let i = 0; i < n; i++) { const u = n === 1 ? 0 : (i / (n - 1)) * 2 - 1, k = Math.sqrt(1 - u * u * 0.82); D.push([u * w + 0.05 * (R(i + 40) - 0.5), y + 0.04 * k, r0 + (r1 - r0) * k + 0.04 * R(i)]); } };
  if (j === 0) { row(6, 0.86, 0.13, 0.27); D.push([-0.42, 0.24, 0.22], [-0.06, 0.4, 0.3], [0.34, 0.3, 0.25], [0.12, 0.55, 0.2]); }                 // montón
  else if (j === 1) { row(8, 1.05, 0.09, 0.17); D.push([-0.5, 0.12, 0.17], [-0.1, 0.19, 0.2], [0.42, 0.14, 0.17]); }                                       // larga y baja
  else if (j === 2) { row(4, 0.5, 0.13, 0.2); D.push([-0.12, 0.2, 0.2], [0.2, 0.18, 0.16]); }                                                             // pequeña
  else if (j === 3) { row(6, 0.8, 0.13, 0.26); D.push([-0.34, 0.34, 0.29], [-0.44, 0.66, 0.24], [-0.12, 0.58, 0.24], [0.18, 0.26, 0.24], [0.5, 0.14, 0.18]); }   // torre a un lado
  else if (j === 4) { row(5, 0.62, 0.12, 0.22); D.push([-0.2, 0.26, 0.24], [0.16, 0.3, 0.22], [0.86, -0.02, 0.13], [1.06, -0.03, 0.09], [-0.96, -0.02, 0.1]); }        // con un cachito suelto
  else { row(7, 0.96, 0.11, 0.22); D.push([-0.6, 0.2, 0.2], [-0.24, 0.3, 0.23], [0.5, 0.36, 0.27], [0.22, 0.22, 0.2], [0.74, 0.18, 0.18]); }                      // dos jorobas
  const disc = (x: number, y: number, r: number, floor: number, k: number) => { const n = 22, at = P.length / 3; P.push(x, Math.max(floor, y), 0); K.push(k); for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; P.push(x + r * Math.cos(a), Math.max(floor, y + r * Math.sin(a)), 0); K.push(k); if (i < n) I.push(at, at + 1 + i, at + 2 + i); } };
  // tres copias del mismo montón, cada una un poco más arriba y hacia la luz: la sombra queda como una franja a bultos por debajo y por la derecha
  D.forEach(([x, y, r]) => disc(x, y, r, -0.12, 0)); D.forEach(([x, y, r]) => disc(x * 0.985 - 0.012, y + 0.052, r * 0.95, -0.055, 1)); D.forEach(([x, y, r]) => disc(x * 0.95 - 0.035, y + 0.105 + 0.02 * r, r * 0.84, 0.02, 2));
  // un par de trazos de pincel dentro de la luz: donde un bulto monta sobre otro
  D.filter(([, y, r]) => r > 0.19 && y > 0.18).slice(0, 3).forEach(([x, y, r], q) => { const a0 = -0.5 + 0.3 * R(q + 70), a1 = a0 - 1.5, n = 9, at = P.length / 3; for (let i = 0; i <= n; i++) { const u = i / n, a = a0 + (a1 - a0) * u, w = 0.014 * Math.sin(u * Math.PI); for (const s of [-1, 1]) { P.push(x * 0.95 - 0.035 + (r * 0.8 + s * w) * Math.cos(a), y + 0.11 + (r * 0.8 + s * w) * Math.sin(a), 0); K.push(1); } if (i < n) { const k = at + 2 * i; I.push(k, k + 1, k + 3, k, k + 3, k + 2); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("tono", new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I); return g;
}
/** Techo de nubes: una franja de 360° con el borde de abajo a bultos. `el`: por dónde cuelga, en grados. */
function roofGeo(layer: number, el: number, big: number): THREE.BufferGeometry {
  const P: number[] = [], K: number[] = [], I: number[] = [], at = (a: number, e: number) => { P.push(Math.sin(a * RAD) * Math.cos(e * RAD) * 240, Math.sin(e * RAD) * 240, -Math.cos(a * RAD) * Math.cos(e * RAD) * 240); };
  const step = big * 1.12, N = Math.round(360 / step), L = [...Array(N)].map((_, i) => ({ a: (i * 360) / N + (rnd(i + layer * 91) - 0.5) * step * 0.5, e: el + (rnd(i * 1.3 + layer * 37) - 0.5) * big * 0.9, r: big * (0.72 + 0.55 * rnd(i * 2.1 + layer * 13)) }));
  for (const k of [1, 0]) {   // borde claro por debajo y, encima, el cuerpo
    const up = k ? 0 : 0.16 * big, sh = k ? 1 : 0.95, n0 = P.length / 3; for (let i = 0; i <= 72; i++) { at(i * 5, el + up); K.push(k); at(i * 5, 60); K.push(k); if (i < 72) { const q = n0 + 2 * i; I.push(q, q + 1, q + 3, q, q + 3, q + 2); } }
    for (const c of L) { const n = 20, m = P.length / 3; at(c.a, c.e + up); K.push(k); for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; at(c.a + (c.r * sh * Math.cos(a)) / Math.cos(c.e * RAD), c.e + up + c.r * sh * 0.82 * Math.sin(a)); K.push(k); if (i < n) I.push(m, m + 1 + i, m + 2 + i); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("tono", new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I); return g;
}
/** Rayo en zigzag de dibujo, de 1 de alto (de y = 0 a y = −1), con una rama. `tono`: 0 borde amarillo, 1 blanco. */
function boltGeo(j: number): THREE.BufferGeometry {
  const P: number[] = [], K: number[] = [], I: number[] = [], path: [number, number][] = [[0, 0]]; let x = 0; for (let i = 1; i <= 6; i++) { x += (i % 2 ? 1 : -1) * (0.07 + 0.06 * rnd(j * 9 + i)) + (rnd(j * 5 + i * 3) - 0.5) * 0.05; path.push([x, -i / 6]); }
  const line = (p: [number, number][], w0: number, k: number) => { const at = P.length / 3; p.forEach(([a, b], i) => { const w = w0 * (1 - (0.82 * i) / (p.length - 1)); P.push(a - w, b + w * 0.3, 0, a + w, b - w * 0.3, 0); K.push(k, k); if (i < p.length - 1) { const q = at + 2 * i; I.push(q, q + 1, q + 3, q, q + 3, q + 2); } }); };
  const br: [number, number][] = [path[3], [path[3][0] + 0.13, path[3][1] - 0.12], [path[3][0] + 0.09, path[3][1] - 0.2], [path[3][0] + 0.2, path[3][1] - 0.33]];
  line(path, 0.05, 0); line(br, 0.028, 0); line(path, 0.026, 1); line(br, 0.012, 1);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("tono", new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I); return g;
}
/** Pájaro lejano: dos alas en arco. `tono` = cuánto bate esa punta. */
function birdGeo(): THREE.BufferGeometry { const P: number[] = [], K: number[] = [], I: number[] = []; for (const s of [-1, 1]) { const n = 7, at = P.length / 3; for (let i = 0; i <= n; i++) { const u = i / n, y = 0.34 * Math.sin(u * Math.PI * 0.72), w = 0.075 * (1 - u) + 0.012; P.push(s * u, y + w, 0, s * u, y - w, 0); K.push(u, u); if (i < n) { const q = at + 2 * i; I.push(q, q + 1, q + 3, q, q + 3, q + 2); } } } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("tono", new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I); return g; }

const FLAT_VS = `attribute float tono; varying float vK; uniform float uFlap; void main(){ vK = tono; vec4 w = vec4(position, 1.);
  #ifdef USE_INSTANCING
  if (uFlap != 0.) w.y += tono * 0.42 * sin(uFlap * 8. + instanceMatrix[3].x * 0.9 + instanceMatrix[3].y * 2.3); w = instanceMatrix * w;
  #endif
  w = modelMatrix * w; ${FAR} }`;
const FLAT_FS = "varying float vK; uniform vec3 t0; uniform vec3 t1; uniform vec3 t2; uniform float uFlash; void main(){ vec3 c = vK < 0.5 ? t0 : vK < 1.5 ? t1 : t2; gl_FragColor = vec4(c * (1. + uFlash * 1.3), 0.75); }";
const flat = () => new THREE.ShaderMaterial({ vertexShader: FLAT_VS, fragmentShader: FLAT_FS, side: THREE.DoubleSide, depthWrite: false, uniforms: { t0: { value: new THREE.Color() }, t1: { value: new THREE.Color() }, t2: { value: new THREE.Color() }, uFlash: { value: 0 }, uFlap: { value: 0 } } });
const paint = (m: THREE.ShaderMaterial, c: THREE.ColorRepresentation[]) => c.forEach((q, i) => (m.uniforms[`t${i}`].value as THREE.Color).set(q));

// las figuras son las mismas en todos los sitios: se hacen una vez
let CLOUDS: THREE.BufferGeometry[] | null = null, ROOFS: THREE.BufferGeometry[] | null = null, BOLTS: THREE.BufferGeometry[] | null = null, BIRD: THREE.BufferGeometry | null = null, DOME: THREE.BufferGeometry | null = null;

/** Qué cielo es el de este sitio cuando nadie dice la hora: por sus colores (los nocturnos y los de atardecer llevan los suyos propios). */
export function ownMode(top: string, bottom: string): "day" | "sunset" | "night" {
  const A = col(top), B = col(bottom); if (A.r + A.g + A.b < 0.26 && B.r + B.g + B.b < 0.62) return "night"; return B.r > 1.5 * B.b && (lum(A) < 0.15 || A.r > A.b) ? "sunset" : "day";
}
const SPACE = /surface of the moon|from space|outer space|\bin space\b|\borbit\b|underwater|pixelworld|video game/i, NO_ASTRO = /\bmoon\b|\bsun (comes|rises|coming|rising)|sunrise|launch|heaven/i;

export function buildSky(spec: SkySpec) {
  const root = new THREE.Group(); root.name = "cielo"; root.userData.decor = root.userData.air = root.userData.sky = true; const odd = SPACE.test(spec.text ?? ""), own = ownMode(spec.top, spec.bottom), seed = spec.seed, r = (i: number) => rnd(seed % 9973 + i * 1.618);
  const U = { cs: { value: [...Array(7)].map(() => new THREE.Color()) }, es: { value: [0, 1, 2, 3, 4, 5, 6] }, uT: { value: 0 }, uSeed: { value: (seed % 89) / 7 }, uFlash: { value: 0 }, uStars: { value: 0 }, uCir: { value: 0 }, cCir: { value: new THREE.Color() }, uAz: { value: 0 }, uTidy: { value: has("clean_frame") ? 1 : 0 },
    oK: { value: 0 }, oD: { value: new THREE.Vector3(0, 1, 0) }, oX: { value: new THREE.Vector3(1, 0, 0) }, oY: { value: new THREE.Vector3(0, 1, 0) }, oR: { value: 0.022 }, oPh: { value: 0 }, oC: { value: new THREE.Color() }, oE: { value: new THREE.Color() }, oG: { value: new THREE.Color() } };
  const domeM = new THREE.ShaderMaterial({ vertexShader: DOME_VS, fragmentShader: DOME_FS, uniforms: U, side: THREE.BackSide, depthWrite: false }), dome = new THREE.Mesh((DOME ??= new THREE.SphereGeometry(280, 32, 20)), domeM);
  // se pinta DESPUÉS del sitio (renderOrder alto): donde ya hay una casa no se calcula ni un píxel de cielo
  const add = <T extends THREE.Object3D>(o: T, order: number, into: THREE.Object3D = root): T => { o.frustumCulled = false; o.renderOrder = order; o.castShadow = o.receiveShadow = false; o.userData.decor = o.userData.air = o.userData.plane = true; into.add(o); return o; }; add(dome, 40);
  const M = new THREE.Matrix4(), S = new THREE.Vector3(), cloudM = flat(), smallM = flat(), roofM = [flat(), flat(), flat()], boltM = flat(), birdM = flat();
  // nubes: las grandes, de 4 a 8 grados de ancho y entre 6 y 13 de alto; las chicas, bajas y lejanas
  const place = (n: number, m: THREE.Material, order: number, el: (i: number) => number, size: (i: number) => number, kinds: number[], off: number) => { const g = new THREE.Group(); root.add(g); CLOUDS ??= [0, 1, 2, 3, 4, 5].map(cloudGeo);
    const all = [...Array(n)].map((_, i) => ({ i, k: kinds[Math.floor(r(i + off) * kinds.length)] })); kinds.forEach((k) => { const mine = all.filter((q) => q.k === k); if (!mine.length) return; const im = new THREE.InstancedMesh(CLOUDS![k], m, mine.length);
      mine.forEach(({ i }, j) => { const a = ((i + 0.72 * (r(i + off + 200) - 0.5)) * 360) / n, e = el(i), s = size(i) * RAD * 250; M.makeRotationY(-a * RAD).scale(S.set(r(i + off + 400) < 0.5 ? -s : s, s * (0.86 + 0.24 * r(i + off + 500)), 1)); M.setPosition(Math.sin(a * RAD) * 250, Math.tan(e * RAD) * 250, -Math.cos(a * RAD) * 250); im.setMatrixAt(j, M); }); add(im, order, g); }); return g; };
  const small = place(34, smallM, 41, (i) => 2.6 + 2.2 * r(i + 610), (i) => 1.0 + 0.9 * r(i + 640), [1, 2, 4], 600), big = place(26, cloudM, 42, (i) => 5.4 + 4.6 * r(i + 710), (i) => 2.0 + 1.7 * r(i + 740), [0, 1, 3, 4, 5], 700);
  let roofs: THREE.Mesh[] = []; const roof = () => { if (!roofs.length) { ROOFS ??= [roofGeo(0, 9.6, 2.1), roofGeo(1, 11.2, 2.7), roofGeo(2, 13.2, 3.4)]; roofs = ROOFS.map((g, i) => add(new THREE.Mesh(g, roofM[i]), 43 + i)); } return roofs; };
  let bolts: THREE.Mesh[] = []; const bolt = () => { if (!bolts.length) { BOLTS ??= [0, 1, 2].map(boltGeo); bolts = BOLTS.map((g) => add(new THREE.Mesh(g, boltM), 42.5)); paint(boltM, ["#ffd23c", "#fffbe2", "#ffffff"]); } return bolts; };
  const flock = add(new THREE.InstancedMesh((BIRD ??= birdGeo()), birdM, 6), 47), nBirds = 3 + Math.floor(r(9) * 4);
  const mats: THREE.Material[] = [domeM, cloudM, smallM, ...roofM, boltM, birdM], dir = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);

  /** `aim`: la cámara al empezar el plano (de ahí sale dónde van el sol y la luna, para que se vean y no bailen con la cámara). `clear`: ¿hay algo del sitio delante en esa dirección? */
  const update = (weather: string | undefined, tod: string | undefined, aim: THREE.Camera, t: number, flash: number, clear?: (d: THREE.Vector3) => boolean, lapse = 0): SkyMode => {
    const w = weather === "rain" || weather === "storm" || weather === "snow" ? weather : undefined, night = tod === "night" || !tod && own === "night", mode: SkyMode = night ? "night" : w ?? (tod === "sunset" ? "sunset" : own), mine = !tod && !w && mode === own;
    // degradado
    const A = col(spec.top), B = col(spec.bottom), st: Stops = mode === "day" ? [[-1, mix(B, "#fff8ea", 0.35)], [1.4, B], [4.2, mix(B, A, 0.34)], [7.4, mix(B, A, 0.68)], [11, A], [15, mix(A, "#2f7fd8", 0.22)], [30, mix(A, "#2a6cc4", 0.42)]]
      : mine && mode === "sunset" ? [[-1, mix(B, "#fff0c0", 0.4)], [1.6, B], [4.6, mix(mix(B, A, 0.3), "#f2808c", 0.22)], [7.6, mix(mix(B, A, 0.62), "#d0688c", 0.26)], [11, mix(A, "#a05aa0", 0.16)], [15, A], [30, mix(A, "#1a1848", 0.35)]]
      : mine && mode === "night" ? [[-1, mix(B, "#6a8ade", 0.42)], [1.6, mix(B, "#5072c8", 0.24)], [4.6, B], [8, mix(B, A, 0.5)], [11.5, A], [16, A], [30, mix(A, "#000008", 0.35)]] : STOPS[mode];
    st.forEach(([e, c], i) => { U.es.value[i] = e; U.cs.value[i].set(c); }); if (night && w) U.cs.value.forEach((c) => c.multiplyScalar(0.72));
    U.uT.value = t; U.uFlash.value = flash; U.uStars.value = night && !w ? 1 : mode === "sunset" && !w ? 0.0 : 0; U.uCir.value = odd || w ? 0 : mode === "day" ? 0.5 : mode === "sunset" ? 0.55 : 0.2; U.cCir.value.set(mode === "day" ? "#ffffff" : mode === "sunset" ? "#ffc9a8" : "#3a559f");
    // sol y luna
    const f = new THREE.Vector3(); aim.getWorldDirection(f); U.uAz.value = Math.atan2(f.x, -f.z) / RAD; const astro = spec.astro !== false && !odd && !w && !NO_ASTRO.test(spec.text ?? "") && !(mode === "night" && storyMoon()), low = mode === "sunset", at = (x: number, y: number) => dir.set(x, y, 0.5).unproject(aim).sub(aim.getWorldPosition(new THREE.Vector3())).normalize();
    U.oK.value = !astro ? 0 : night ? 3 : low ? 2 : mode === "day" && r(3) < 0.72 ? 1 : 0;
    if (U.oK.value) {
      if (low) { const az = U.uAz.value, side = r(4) < 0.5 ? -1 : 1, put = (s: number) => dir.set(Math.sin((az + s * 5.4) * RAD), Math.tan(2.1 * RAD), -Math.cos((az + s * 5.4) * RAD)).normalize(); put(side); if (clear && !clear(dir)) { put(-side); if (!clear(dir)) put(side); } }
      else { const spots: [number, number][] = night ? [[-0.68, 0.83], [0.34, 0.9], [-0.16, 0.92]] : [[-0.76, 0.87], [0.36, 0.93], [-0.2, 0.94]]; let spot = spots[0]; if (clear) spot = spots.find((q) => clear(at(...q))) ?? spot; const sd = spot[0] < 0 ? 1 : -1; at(spot[0] + sd * 1.5 * lapse, spot[1] - 0.62 * lapse * lapse); }   // en un salto de tiempo cruza el cielo en arco hasta su sitio
      U.oD.value.copy(dir); U.oX.value.crossVectors(dir, up).normalize(); U.oY.value.crossVectors(U.oX.value, dir).normalize(); U.oR.value = (night ? 1.32 : low ? 2.3 : 1.15) * RAD; U.oPh.value = night ? moonPhase() : 0;
      if (night) { U.oC.value.set("#fbf6dd"); U.oE.value.set("#dcd3ae"); U.oG.value.set("#a9c0ff"); } else if (low) { U.oC.value.set("#fff6cf"); U.oE.value.set("#ffd777"); U.oG.value.set("#ffd486"); } else { U.oC.value.set("#fffbdc"); U.oE.value.set("#ffe27a"); U.oG.value.set("#fff3c4"); }
    }
    root.userData.sun = U.oK.value ? U.oD.value : null;   // para que lo que cruza el cielo no se le ponga delante (SkyGuests.ts)
    // nubes: con el color de la hora y, en los cielos propios de un sitio, tirando al suyo
    const T = CLOUD[night ? "night" : mode], sky = U.cs.value[3]; paint(cloudM, T.map((c, i) => (mode === "day" ? mix(c, sky, [0.3, 0.1, 0][i]) : mine ? mix(c, sky, 0.22) : col(c)))); paint(smallM, T.map((c, i) => mix(c, U.cs.value[1], 0.34 + 0.1 * (2 - i))));
    [cloudM, smallM, ...roofM].forEach((m) => { m.uniforms.uFlash.value = flash; }); big.visible = small.visible = !odd && !(w && w !== "snow"); big.rotation.y = -t * 0.17 * RAD; small.rotation.y = -t * 0.07 * RAD; if (night && w) small.visible = big.visible = false;
    const RF = odd || !w ? undefined : night ? NIGHT_ROOF : ROOF[w]; if (RF) roof().forEach((m, i) => { m.visible = true; m.rotation.y = -t * [0.12, 0.26, 0.44][i] * RAD * (w === "storm" ? 1.9 : 1); paint(roofM[i], [RF[i][0], RF[i][1], RF[i][1]]); }); else roofs.forEach((m) => { m.visible = false; });
    // rayo: dura lo que el destello, en un lado del titular
    const k = Math.floor(t / 2.6), on = w === "storm" && flash > 0; if (on || bolts.length) bolt().forEach((m, i) => { m.visible = on && i === k % 3; if (!m.visible) return; const s = rnd(k + 31) < 0.5 ? -1 : 1, a = U.uAz.value + s * (5.2 + 1.6 * rnd(k + 57)), h = 9.5; m.scale.setScalar(h * RAD * 240); m.scale.x *= s; m.rotation.y = -a * RAD; m.position.set(Math.sin(a * RAD) * 240, Math.tan(11.4 * RAD) * 240, -Math.cos(a * RAD) * 240); });
    // bandada: cruza despacio por encima del horizonte (de día y al atardecer)
    flock.visible = !odd && !w && !night && r(8) < 0.6; if (flock.visible) { birdM.uniforms.uFlap.value = t + 0.01; paint(birdM, [mode === "sunset" ? "#5a3a6e" : "#4d6178", mode === "sunset" ? "#5a3a6e" : "#4d6178", "#4d6178"]); const s = r(12) < 0.5 ? -1 : 1, a0 = U.uAz.value - s * (3.5 + 6 * r(13)) + s * 0.55 * t, e0 = 8.6 + 2.6 * r(14);
      for (let i = 0; i < 6; i++) { const row = Math.ceil(i / 2), sd = i % 2 ? 1 : -1, a = a0 - s * row * 0.62, e = e0 + sd * row * 0.34 + 0.08 * Math.sin(t * 1.3 + i), z = i < nBirds ? 0.2 * RAD * 250 * (1 - 0.08 * row) : 0; M.makeRotationY(-a * RAD).scale(S.set(z, z, z)); M.setPosition(Math.sin(a * RAD) * 250, Math.tan(e * RAD) * 250, -Math.cos(a * RAD) * 250); flock.setMatrixAt(i, M); } flock.instanceMatrix.needsUpdate = true; }
    return mode;
  };
  return { root, mats, update, own, odd, /** hacia dónde está el sol o la luna en este plano (si los hay) */ astro: () => (U.oK.value ? U.oD.value : null) };
}
export type Sky = ReturnType<typeof buildSky>;
