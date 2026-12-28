import * as THREE from "three";

/** LA CALLE DE CINE (27-12-2026, en prueba: `upgrades: ["cine_look"]`, sitio `toon_neonstreet`). Luis pidió probar geometría detallada, texturas PBR, reflejos planos, resplandor, niebla con
 *  volumen y etalonaje con lluvia. Aquí están la geometría y los materiales; el pase de imagen, en `Cine.ts`. Los personajes siguen siendo de dibujo: solo el sitio cambia. Medidas en metros. */
export type CineLight = { p: THREE.Vector3; c: THREE.Color; k: number; cone?: number };
export type CineSet = { root: THREE.Group; ground: THREE.Mesh; lights: CineLight[]; update: (t: number, c?: THREE.Camera) => void; /** de día y a cubierto: sin lluvia ni charcos, con el sol entrando por la ventana (x0, x1, y0, y1 en la pared `z`) */ day?: { sun: THREE.Vector3; win: [number, number, number, number]; z: number }; back?: number; /** un sitio de los de siempre, sin rehacer (CineSet.ts) */ plain?: boolean; /** cuánto refleja el suelo (0–1) */ gloss?: number; /** color de la luz sobre los personajes */ tint?: THREE.Color };

/** 0 = la calle de noche con lluvia; 1 = de día y a cubierto. Lo comparten el sitio, los personajes y el pase de imagen. */
export const CINE_DAY = { value: 0 }; export const CINE_TINT = { value: new THREE.Color(1, 1, 1) };
const NOISE = `
  float h12(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h12(i), h12(i + vec2(1., 0.)), f.x), mix(h12(i + vec2(0., 1.)), h12(i + vec2(1., 1.)), f.x), f.y); }
  float fb(vec2 p){ return .5 * vn(p) + .25 * vn(p * 2.03 + 7.1) + .125 * vn(p * 4.1 + 3.7) + .0625 * vn(p * 8.3 + 1.3); }`;
/** Superficies: altura `H` (relieve), color y aspereza, todo sacado de la posición en el mundo: sin costuras y sin imágenes. */
const SURF: Record<string, string> = {
  brick: `vec2 b = q / vec2(.235, .078); float row = floor(b.y); b.x += .5 * mod(row, 2.); vec2 id = floor(b), f = fract(b), e = min(f, 1. - f) * vec2(.235, .078); float m = smoothstep(.0035, .0095, min(e.x, e.y)), r = h12(id), g = fb(q * 26.);
    H = m * (.0065 + .003 * r) + .0016 * g; col = mix(vec3(.34, .32, .31), col * (.62 + .62 * r) * mix(vec3(1.), vec3(.72, .8, .95), step(.88, h12(id + 9.))), m) * (.75 + .5 * g); rough = mix(.95, .62 + .25 * g, m);`,
  concrete: `float g = fb(q * 9.), c = abs(fb(q * 1.3 + 4.) - .47); H = .002 * fb(q * 40.) + .004 * smoothstep(.0, .012, c); col *= (.72 + .5 * g) * mix(.55, 1., smoothstep(0., .012, c)); rough = .6 + .3 * g;`,
  slab: `vec2 f = fract(q / 1.2), e = min(f, 1. - f) * 1.2; float j = smoothstep(.004, .014, min(e.x, e.y)), g = fb(q * 11.); H = .008 * j + .0015 * fb(q * 50.); col *= (.62 + .6 * g) * mix(.35, 1., j) * (.85 + .3 * h12(floor(q / 1.2))); rough = .34 + .4 * g;`,
  asphalt: `float g = fb(q * 60.), w = fb(q * .9 + 2.); H = .0035 * g; col *= .55 + .9 * g * g + .25 * w; rough = .42 + .35 * g;`,
  metal: `float g = fb(q * 14.), rust = smoothstep(.56, .72, fb(q * 3.1 + 11.)); H = .0009 * g + .0012 * rust; col = mix(col * (.8 + .3 * g), vec3(.26, .1, .045), rust * RUST); rough = mix(.3 + .25 * g, .9, rust * RUST);`,
  wood: `float g = fb(vec2(q.x * 60., q.y * 2.2)), k = fb(vec2(q.x * 9., q.y * .8)); H = .0022 * g; col *= .55 + .55 * g + .25 * k; rough = .4 + .35 * g;`,
  cloth: `float s = .5 + .5 * sin(q.x * 420.), u = .5 + .5 * sin(q.y * 420.); H = .0006 * max(s, u); col *= .78 + .3 * fb(q * 5.); rough = .85;`,
  tile: `vec2 b = q / .105, id = floor(b), f = fract(b), e = min(f, 1. - f) * .105; float m = smoothstep(.0016, .005, min(e.x, e.y)), r = h12(id), g = fb(q * 40.); H = m * (.003 + .0012 * r) + .0007 * m * fb(q * 17. + r * 9.); col = mix(vec3(.62, .58, .52), col * (.9 + .16 * r), m) * (.94 + .1 * g); rough = mix(.9, .13 + .1 * r, m);`,
  check: `vec2 b = q / .46, id = floor(b), f = fract(b), e = min(f, 1. - f) * .46; float m = smoothstep(.002, .006, min(e.x, e.y)), k = mod(id.x + id.y, 2.), r = h12(id), g = fb(q * 7. + r * 20.), s = fb(q * 38.); H = m * .0022 + .0003 * s; col = mix(vec3(.3, .25, .2), mix(vec3(.70, .62, .49), col * .8, k) * (.84 + .22 * g + .1 * r), m); rough = mix(.9, .24 + .22 * s, m);`,
  paint: `float g = fb(q * 5.), s = fb(q * 60.); H = .00025 * s; col *= .93 + .13 * g; rough = .38 + .12 * s;`,
  plaster: `float g = fb(q * 2.2), s = fb(q * 34.); H = .0007 * s; col *= .92 + .14 * g; rough = .88;`,
  block: `vec2 b = vec2(q.x / .62, q.y / .055); float row = floor(b.y); b.x += h12(vec2(row, 3.)) * 5.; float r = h12(vec2(floor(b.x), row)), g = fb(vec2(q.x * 7. + r * 30., q.y * 120.)); H = .0006 * g; col *= (.7 + .42 * r) * (.72 + .52 * g); rough = .34 + .2 * g;`,
  gingham: `vec2 f = step(.5, fract(q / .05)); float s = .5 + .5 * sin(q.x * 900.) * sin(q.y * 900.); H = .0004 * s; col = mix(vec3(.93, .9, .84), col, .5 * (f.x + f.y)) * (.86 + .2 * fb(q * 6.)); rough = .9;`,
  bag: `float g = fb(q * 13.), k = fb(q * 31. + 5.); H = .007 * abs(fb(q * 5.) - .47) + .002 * k; col *= .8 + .4 * g; rough = .26 + .2 * g;`,
};
let N = 0;
/** Material físico: color, aspereza y relieve de `kind`, mojado por la lluvia y con un entorno sencillo (cielo de noche y los dos neones) para que el metal y el cristal tengan qué reflejar. */
export function pbr(kind: string, color: number, o: { metal?: number; rust?: number; wet?: number; rough?: number } = {}): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 1, metalness: o.metal ?? 0 }); m.defines = { ...m.defines, CINE_PBR: "", CEL_SOFT: "" }; const id = `cine|${kind}|${o.rust ?? 0}|${o.wet ?? 0.6}|${o.rough ?? 1}`; m.name = `cine${N++}`;
  m.onBeforeCompile = (sh) => { sh.uniforms.cineDay = CINE_DAY;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 cW; varying vec3 cN;").replace("#include <project_vertex>", "#include <project_vertex>\n{ vec4 cw = vec4(transformed, 1.); vec3 cn = objectNormal;\n#ifdef USE_INSTANCING\ncw = instanceMatrix * cw; cn = mat3(instanceMatrix) * cn;\n#endif\ncW = (modelMatrix * cw).xyz; cN = normalize(mat3(modelMatrix) * cn); }");
    sh.fragmentShader = sh.fragmentShader.replace("void main() {", `uniform float cineDay; varying vec3 cW; varying vec3 cN; ${NOISE}\nvoid main() { float H = 0., rough = .6; `)
      .replace("#include <color_fragment>", `#include <color_fragment>
        { vec3 an = abs(cN), col = diffuseColor.rgb; vec2 q = an.y > .6 ? cW.xz : an.x > an.z ? cW.zy : cW.xy; ${SURF[kind].replace(/RUST/g, (o.rust ?? 0).toFixed(2))}
          float wet = ${(o.wet ?? 0.6).toFixed(2)} * (an.y > .6 ? 1. : smoothstep(.25, .75, fb(vec2(q.x * 5., q.y * .35 + 3.)) + .35 * smoothstep(1.2, 0., cW.y))); col *= mix(1., .55, wet); rough = mix(rough, .16, wet * .75); diffuseColor.rgb = col; }`)
      .replace("#include <roughnessmap_fragment>", `float roughnessFactor = clamp(rough * ${(o.rough ?? 1).toFixed(2)}, .06, 1.);`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); vec3 gr = sign(det) * (clamp(dFdx(H), -.02, .02) * r1 + clamp(dFdy(H), -.02, .02) * r2); normal = normalize(abs(det) * normal - gr * 1.6); }`)
      .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
        #ifdef CINE_PBR
        { vec3 wr = normalize(inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix)); float a = material.roughness, sh = mix(26., 2., a); vec3 env = mix(vec3(.012, .016, .03), vec3(.05, .07, .15), smoothstep(-.1, .7, wr.y));
          env += vec3(1.5, .18, .75) * pow(max(dot(wr, normalize(vec3(-.6, .35, -.35))), 0.), sh) + vec3(.1, .85, 1.3) * pow(max(dot(wr, normalize(vec3(.65, .4, -.3))), 0.), sh) + vec3(1.3, .75, .3) * pow(max(dot(wr, normalize(vec3(-.1, .75, .5))), 0.), sh);
          env = mix(env, mix(vec3(.2, .16, .12), vec3(.5, .52, .54), smoothstep(-.3, .6, wr.y)) + vec3(1.7, 1.75, 1.8) * smoothstep(.80, .93, dot(wr, normalize(vec3(-.12, .34, -.93)))) * smoothstep(.62, .2, a) + vec3(1.2, .95, .6) * pow(max(dot(wr, normalize(vec3(.25, .9, -.1))), 0.), sh), cineDay);
          float fr = pow(1. - max(dot(normal, geometryViewDir), 0.), 5.); reflectedLight.indirectSpecular += env * mix(1., .12, a) * (material.specularColor + (1. - material.specularColor) * fr * (1. - a)); }
        #endif`);
  };
  m.customProgramCacheKey = () => id; return m;
}
/** Lo que da luz: color por encima de 1, que es lo que recoge el resplandor. */
export const lit = (c: number, k: number) => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: false, fog: false }); m.defines = { CEL_SOFT: "" }; return m; };

/** Letras de neón: tubo de cristal doblado. Cada trazo, en una caja de 1 × 1,5. */
const STROKES: Record<string, number[][][]> = {
  B: [[[0, 0], [0, 1.5], [0.55, 1.5], [0.8, 1.3], [0.8, 1.02], [0.55, 0.8], [0.05, 0.8]], [[0.55, 0.8], [0.9, 0.58], [0.9, 0.22], [0.6, 0], [0, 0]]], A: [[[0, 0], [0.45, 1.5], [0.9, 0]], [[0.17, 0.52], [0.73, 0.52]]], R: [[[0, 0], [0, 1.5], [0.6, 1.5], [0.85, 1.28], [0.85, 0.98], [0.6, 0.74], [0, 0.74]], [[0.45, 0.74], [0.9, 0]]],
  O: [[[0.45, 0], [0.1, 0.22], [0, 0.75], [0.1, 1.28], [0.45, 1.5], [0.8, 1.28], [0.9, 0.75], [0.8, 0.22], [0.45, 0]]], P: [[[0, 0], [0, 1.5], [0.6, 1.5], [0.85, 1.28], [0.85, 0.95], [0.6, 0.7], [0, 0.7]]], E: [[[0.8, 1.5], [0, 1.5], [0, 0], [0.8, 0]], [[0, 0.78], [0.65, 0.78]]], N: [[[0, 0], [0, 1.5], [0.85, 0], [0.85, 1.5]]],
  I: [[[0.1, 0], [0.1, 1.5]]], Z: [[[0, 1.5], [0.85, 1.5], [0, 0], [0.85, 0]]], "~": [[[-0.1, 1.45], [1.1, 1.45], [0.5, 0.75], [-0.1, 1.45]], [[0.5, 0.75], [0.5, 0.05]], [[0.15, 0], [0.85, 0]], [[0.75, 1.45], [1.05, 1.85]]],
};

/** El interior del local visto por el escaparate: estantes, botellas, lámparas y gente, desenfocados. */
function inside(k: number, seed: number) { const cv = document.createElement("canvas"); cv.width = 512; cv.height = 384; const x = cv.getContext("2d")!, rnd = (i: number) => { const s = Math.sin((i + seed) * 91.7) * 9731.3; return s - Math.floor(s); };
  const g = x.createLinearGradient(0, 0, 0, 384); g.addColorStop(0, "#ffcf8a"); g.addColorStop(0.45, "#e08a3c"); g.addColorStop(1, "#5a2410"); x.fillStyle = g; x.fillRect(0, 0, 512, 384); x.filter = "blur(5px)";
  for (const y of [110, 175]) { x.fillStyle = "#4a1e0c"; x.fillRect(0, y, 512, 9); for (let i = 0; i < 26; i++) { x.fillStyle = ["#2f6a3a", "#8a2a1a", "#d8a040", "#f0d8a0", "#3a2a6a"][Math.floor(rnd(i + y) * 5)]; const h = 26 + 26 * rnd(i * 3 + y); x.fillRect(i * 20 + 4 * rnd(i), y - h, 11, h); } } x.fillStyle = "#3a160a"; x.fillRect(0, 262, 512, 122);
  for (let i = 0; i < 4; i++) { const X = 60 + i * 125 + 40 * rnd(i + 50); x.fillStyle = "#1e0c08"; x.beginPath(); x.arc(X, 205, 25, 0, 7); x.fill(); x.fillRect(X - 38, 228, 76, 90); } x.filter = "blur(9px)"; for (let i = 0; i < 5; i++) { x.fillStyle = "#fff2c8"; x.beginPath(); x.arc(50 + i * 104, 38, 21, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(k, k, k), toneMapped: false, fog: false }); m.defines = { CEL_SOFT: "" }; return m; }

export function buildCineStreet(scene: THREE.Object3D): CineSet {
  const root = new THREE.Group(); root.name = "cine"; Object.assign(root.userData, { air: true, decor: true, cine: true }); scene.add(root);
  const add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, p: THREE.Object3D = root) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = !(m as THREE.MeshBasicMaterial).isMeshBasicMaterial; p.add(o); return o; };
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, p?: THREE.Object3D) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z, p), cyl = (r: number, h: number, m: THREE.Material, x: number, y: number, z: number, p?: THREE.Object3D, r2 = r, n = 20) => add(new THREE.CylinderGeometry(r2, r, h, n), m, x, y, z, p);
  const pipe = (pts: number[][], r: number, m: THREE.Material, p?: THREE.Object3D, n = 40, tight = false) => { const v = pts.map(([x, y, z]) => new THREE.Vector3(x, y, z ?? 0)); let c: THREE.Curve<THREE.Vector3>; if (tight) { const q = new THREE.CurvePath<THREE.Vector3>(); for (let i = 1; i < v.length; i++) q.add(new THREE.LineCurve3(v[i - 1], v[i])); c = q; } else c = new THREE.CatmullRomCurve3(v, false, "catmullrom", 0.12); return add(new THREE.TubeGeometry(c, n, r, 8, false), m, 0, 0, 0, p); };
  const rnd = (i: number) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  const red = pbr("brick", 0x8a3b2c), dark = pbr("brick", 0x5c4a4a), trim = pbr("concrete", 0x9a948a), steel = pbr("metal", 0x4a5058, { metal: 0.85, rust: 0.55 }), black = pbr("metal", 0x16181c, { metal: 0.6, rust: 0.12 }), galv = pbr("metal", 0x8e979f, { metal: 0.8, rust: 0.3 }), door = pbr("wood", 0x24503a, { wet: 0.2 }), door2 = pbr("wood", 0x6a2a22, { wet: 0.2 }), frame = pbr("wood", 0x2a2622, { wet: 0.2 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x0a0f18, roughness: 0.05, metalness: 0.9 }); void glass; const pane = pbr("metal", 0x0c121d, { metal: 0.9, wet: 0.9, rough: 0.3 }), warm = lit(0xffb45e, 1.15), dimW = lit(0xff9a4a, 0.55), pink = lit(0xff2f9a, 3.4), cyan = lit(0x28d8ff, 2.9), bulb = lit(0xffd9a0, 5), redL = lit(0xff3020, 3);
  const back = pbr("concrete", 0x0c0d12, { wet: 0 }); const F = -4.6, lights: CineLight[] = [], L = (x: number, y: number, z: number, c: number, k: number, fog = k, cone?: number) => { const l = new THREE.PointLight(c, k * 5, 14, 1.8); l.position.set(x, y, z); l.userData.cine = true; root.add(l); lights.push({ p: l.position.clone(), c: new THREE.Color(c), k: fog, cone }); return l; };

  // suelo: la calzada mojada (la refleja Cine.ts), bordillo de piedra y acera de losas
  const ground = add(new THREE.PlaneGeometry(60, 40, 1, 1), pbr("asphalt", 0x3a3d45, { wet: 0.8 }), 0, 0, 12.6); ground.rotation.x = -Math.PI / 2; ground.castShadow = false; ground.position.z = 12.6 + (F + 1.75);
  box(60, 0.13, 1.6, pbr("slab", 0x74757c, { wet: 0.8 }), 0, 0.065, F + 0.8); for (let i = -14; i < 14; i++) box(0.985, 0.15, 0.16, trim, i * 1 + 0.5, 0.072, F + 1.68);

  // dos edificios con su callejón en medio
  const house = (x0: number, x1: number, h: number, wall: THREE.Material, seed: number) => { const w = x1 - x0, cx = (x0 + x1) / 2; box(w, h, 3, wall, cx, h / 2, F - 1.5);
    box(w + 0.12, 0.5, 0.14, trim, cx, 0.37, F + 0.05); box(w + 0.2, 0.16, 0.3, trim, cx, 3.62, F + 0.1); box(w + 0.1, 0.09, 0.2, trim, cx, 3.48, F + 0.07); box(w + 0.35, 0.3, 0.5, trim, cx, h + 0.05, F + 0.1); box(w + 0.2, 0.14, 0.34, trim, cx, h - 0.2, F + 0.08);
    for (let i = 0; i < w / 0.34; i++) box(0.13, 0.17, 0.2, trim, x0 + 0.2 + i * 0.34, h - 0.36, F + 0.1);   // canecillos
    for (const x of [x0 + 0.18, x1 - 0.18]) box(0.36, h, 0.12, wall, x, h / 2, F + 0.05);
    const cols = Math.max(2, Math.floor(w / 1.5)); for (let f = 0; f < 3; f++) for (let c = 0; c < cols; c++) { const x = x0 + (w * (c + 0.5)) / cols, y = 4.75 + f * 2.15; if (y > h - 0.9) continue; const on = rnd(seed + f * 7 + c * 3);
      box(0.86, 1.42, 0.03, on > 0.55 ? (on > 0.8 ? warm : dimW) : pane, x, y, F + 0.012); if (on > 0.55) { box(0.3, 1.3, 0.02, pbr("cloth", 0xb89a78, { wet: 0 }), x - 0.24, y, F + 0.035); }
      box(1.12, 0.17, 0.16, trim, x, y + 0.82, F + 0.06); box(1.16, 0.1, 0.24, trim, x, y - 0.78, F + 0.1); for (const s of [-1, 1]) box(0.08, 1.5, 0.09, frame, x + 0.45 * s, y, F + 0.045); box(0.92, 0.07, 0.1, frame, x, y, F + 0.05); box(0.05, 1.42, 0.08, frame, x, y, F + 0.045); box(0.92, 0.08, 0.09, frame, x, y + 0.72, F + 0.045); } };
  house(-9.5, -0.72, 10.2, red, 3); house(0.72, 9.5, 11.6, dark, 40);
  // el callejón: fondo con vapor y una bombilla roja
  box(1.5, 12, 0.2, dark, 0, 6, F - 7); for (const s of [-1, 1]) box(0.1, 12, 6, s < 0 ? red : dark, 0.77 * s, 6, F - 4); box(0.22, 0.12, 0.08, redL, 0, 2.62, F - 6.8); box(0.95, 2.1, 0.08, steel, 0, 1.05, F - 6.85); for (const y of [0.55, 1.45]) box(0.7, 0.7, 0.05, black, 0, y, F - 6.8); box(1.2, 0.12, 0.5, trim, 0, 2.32, F - 6.7); pipe([[0.55, 0, F - 6.75], [0.55, 9, F - 6.75]], 0.06, galv); pipe([[-0.55, 3.2, F - 3], [-0.55, 3.0, F - 5], [-0.55, 3.2, F - 6.8]], 0.05, galv); box(0.7, 1.0, 0.7, pbr("metal", 0x274a3a, { metal: 0.5, rust: 0.8 }), 0.36, 0.5, F - 2.6); box(0.76, 0.06, 0.78, black, 0.36, 1.03, F - 2.6); add(new THREE.SphereGeometry(0.08, 16, 12), bulb, 0, 2.12, F - 6.55);

  // locales: escaparate, puerta con sus cuarterones, tirador, y toldo con flecos
  const shop = (x: number, w: number, aw: number, dm: THREE.Material, side: number) => { const g = new THREE.Group(); g.position.set(x, 0, F); root.add(g); const dx = side * (w / 2 - 0.55), sx = -side * 0.62, sw = w - 1.55;
    box(w, 2.95, 0.1, frame, 0, 1.6, 0.06, g); box(sw, 1.6, 0.03, inside(1.05, x), sx, 1.72, 0.12, g); for (let i = 0; i <= 3; i++) box(0.055, 1.7, 0.09, frame, sx - sw / 2 + (sw * i) / 3, 1.72, 0.15, g); box(sw + 0.1, 0.09, 0.2, frame, sx, 0.88, 0.17, g); box(sw + 0.1, 0.08, 0.12, frame, sx, 2.55, 0.15, g);
    for (let i = 0; i < 3; i++) box(sw / 3 - 0.16, 0.42, 0.05, dm, sx - sw / 3 + (sw * i) / 3, 0.58, 0.13, g);
    for (let i = 0; i < 7; i++) { const b = cyl(0.035, 0.26 + 0.08 * rnd(i + x), i % 3 ? black : door, sx - sw / 2 + 0.22 + i * (sw - 0.4) / 6, 1.05, 0.155, g, 0.035); cyl(0.013, 0.1, black, b.position.x, 1.24, 0.155, g); }   // botellas a contraluz
    box(0.98, 2.2, 0.08, dm, dx, 1.24, 0.13, g); box(0.62, 0.85, 0.03, inside(1.05, x + 7), dx, 1.72, 0.175, g); for (const s of [-1, 1]) box(0.05, 0.95, 0.05, frame, dx + 0.33 * s, 1.72, 0.185, g); for (const y of [1.25, 2.19]) box(0.7, 0.05, 0.05, frame, dx, y, 0.185, g); box(0.62, 0.5, 0.03, frame, dx, 0.68, 0.18, g); box(0.54, 0.42, 0.04, dm, dx, 0.68, 0.185, g); cyl(0.022, 0.34, galv, dx - side * 0.4, 1.2, 0.22, g); box(0.7, 0.04, 0.3, black, dx, 0.15, 0.4, g);
    const A = new THREE.Group(); A.position.set(0, 3.32, 0.12); A.rotation.x = 0.62; g.add(A); const n = Math.round(w / 0.3), c1 = pbr("cloth", aw, { wet: 0.7 }), c2 = pbr("cloth", 0xcfc6b4, { wet: 0.7 }); for (let i = 0; i < n; i++) { const X = -w / 2 + (w * (i + 0.5)) / n; box(w / n - 0.002, 0.025, 1.0, i % 2 ? c1 : c2, X, 0, 0.5, A); box(w / n - 0.004, 0.09, 0.022, i % 2 ? c1 : c2, X, -0.03, 0.995, A); } for (const s of [-1, 1]) { const r = pipe([[s * (w / 2 - 0.05), 2.55, 0.1], [s * (w / 2 - 0.05), 2.72, 0.85]], 0.014, galv, g, 2, true); r.castShadow = false; } };
  shop(-3.95, 3.7, 0x1f4a34, door, -1); shop(3.95, 3.7, 0x8a1f22, door2, 1);

  // neones: soporte, tubos doblados, casquillos y cable
  const neon = (txt: string, x: number, y: number, s: number, m: THREE.Material, c: number) => { const g = new THREE.Group(); g.position.set(x, y, F + 0.42); g.scale.setScalar(s); root.add(g); const adv = [...txt].map((q) => (q === "I" ? 0.5 : q === "~" ? 1.5 : 1.22)), W = adv.reduce((a, b) => a + b, 0) - 0.3; let u = -W / 2;
    box(W + 0.7, 2.2, 0.1, back, 0, 0.78, -0.24, g); for (const v of [-0.32, 1.88]) box(W + 0.78, 0.06, 0.16, galv, 0, v, -0.2, g); for (const v of [-1, 1]) box(0.06, 2.2, 0.16, galv, v * (W / 2 + 0.36), 0.78, -0.2, g);
    [...txt].forEach((q, i) => { for (const st of STROKES[q] ?? []) { pipe(st.map(([a, b]) => [u + a, b, 0]), 0.047, m, g, st.length * 12, st.length < 6 || "AENZ~".includes(q)); for (const e of [st[0], st[st.length - 1]]) { const k = cyl(0.062, 0.12, black, u + e[0], e[1], -0.08, g); k.rotation.x = Math.PI / 2; } } u += adv[i]; }); void c; };
  neon("BAR", -1.2, 2.36, 0.2, pink, 0xff2f9a); neon("OPEN", 1.2, 2.36, 0.152, cyan, 0x28d8ff);
  { const g = new THREE.Group(); g.position.set(-1.29, 1.5, F + 0.2); g.scale.setScalar(0.34); root.add(g); for (const st of STROKES["~"]) pipe(st.map(([a, b]) => [a - 0.5, b, 0]), 0.035, cyan, g, 24, true); const o = add(new THREE.TorusGeometry(0.12, 0.03, 10, 24), redL, 0.16, 1.22, 0.02, g); void o; }
  L(-1.36, 2.45, F + 1.05, 0xff3aa0, 3.3, 0.7); L(1.4, 2.45, F + 1.05, 0x2ad4ff, 3.1, 0.62); L(-3.0, 1.8, F + 0.9, 0xff9c4a, 2.6, 0.3); L(3.0, 1.8, F + 0.9, 0xff9c4a, 2.6, 0.3); L(0, 2.35, F - 5.9, 0xff3a28, 2.4, 0.7);

  // bajantes, contadores, aires acondicionados y escalera de incendios
  for (const x of [-0.86, 2.2, -5.9]) { pipe([[x, 10, F + 0.16], [x, 3.95, F + 0.16], [x, 3.7, F + 0.3], [x, 3.3, F + 0.3], [x, 3.1, F + 0.16], [x, 0.5, F + 0.16], [x, 0.24, F + 0.34]], 0.052, galv, undefined, 80); for (let y = 0.9; y < 10; y += 1.5) box(0.16, 0.05, 0.1, black, x, y, F + 0.13); }
  const ac = (x: number, y: number) => { const g = new THREE.Group(); g.position.set(x, y, F + 0.36); root.add(g); box(0.86, 0.6, 0.5, galv, 0, 0, 0, g); const r = add(new THREE.TorusGeometry(0.21, 0.016, 8, 30), black, -0.14, 0, 0.26, g); void r; add(new THREE.CircleGeometry(0.21, 30), black, -0.14, 0, 0.252, g); for (let i = 0; i < 5; i++) add(new THREE.TorusGeometry(0.04 + i * 0.037, 0.005, 6, 24), steel, -0.14, 0, 0.268, g); for (let i = 0; i < 7; i++) box(0.2, 0.012, 0.02, black, 0.27, -0.2 + i * 0.065, 0.255, g); for (const s of [-1, 1]) pipe([[0.35 * s, -0.3, -0.25], [0.35 * s, -0.55, -0.34], [0.35 * s, -0.3, 0.2]], 0.014, black, g, 10, true); };
  ac(-4.75, 6.05); ac(1.55, 6.3); ac(4.6, 8.3);
  const fe = (y: number) => { for (let i = 0; i < 9; i++) box(2.3, 0.022, 0.05, steel, 5.0 - 0.1, y, F + 0.2 + i * 0.11); for (const h of [0.45, 0.9]) pipe([[3.75, y + h, F + 0.15], [3.75, y + h, F + 1.12], [6.05, y + h, F + 1.12], [6.05, y + h, F + 0.15]], 0.017, steel, undefined, 12, true); for (let i = 0; i <= 14; i++) box(0.013, 0.9, 0.013, steel, 3.75 + i * 0.164, y + 0.45, F + 1.12); };
  fe(5.6); fe(7.75); for (const s of [0, 0.5]) pipe([[4.2 + s, 5.6, F + 0.95], [5.4 + s, 7.75, F + 0.4]], 0.02, steel, undefined, 4, true); for (let i = 1; i < 9; i++) box(0.5, 0.02, 0.14, steel, 4.2 + 0.25 + 1.2 * i / 9, 5.6 + 2.15 * i / 9, F + 0.95 - 0.55 * i / 9);
  // cables que cruzan la calle
  for (const [y0, y1, s, z] of [[6.6, 7.1, 0.7, F + 0.5], [7.4, 6.9, 0.9, F + 0.8], [8.3, 8.6, 0.6, F + 0.6]]) pipe([[-6.5, y0, z], [-2, y0 - s, z], [2, y1 - s, z], [6.5, y1, z]], 0.013, black, undefined, 60);
  // farola de fundición con su luz hacia abajo
  const lamp = (x: number, z: number) => { cyl(0.13, 0.32, black, x, 0.29, z, undefined, 0.1, 12); cyl(0.055, 4.0, black, x, 2.2, z, undefined, 0.04); for (const y of [0.55, 1.1, 3.6]) add(new THREE.TorusGeometry(0.062, 0.018, 8, 20), black, x, y, z).rotation.x = Math.PI / 2; pipe([[x, 4.1, z], [x, 4.45, z], [x + 0.25, 4.62, z + 0.1], [x + 0.55, 4.55, z + 0.25]], 0.028, black, undefined, 20); const h = cyl(0.24, 0.2, black, x + 0.58, 4.42, z + 0.27, undefined, 0.08, 24); void h; add(new THREE.SphereGeometry(0.09, 20, 14), bulb, x + 0.58, 4.3, z + 0.27);
    const s = new THREE.SpotLight(0xffc27a, 95, 11, 0.78, 0.55, 1.7); s.position.set(x + 0.58, 4.28, z + 0.27); s.target.position.set(x + 1.0, 0, z + 1.4); s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -0.002; s.shadow.normalBias = 0.03; s.userData.cine = true; root.add(s, s.target); lights.push({ p: s.position.clone(), c: new THREE.Color(0xffb868), k: 2.4, cone: 0.7 }); };
  lamp(-2.25, F + 1.3);
  // a pie de calle: cubo, bolsas, cajas, boca de riego, alcantarilla y papeles
  const bagG = (r: number, i: number) => { const g = new THREE.SphereGeometry(r, 40, 30), p = g.attributes.position, v = new THREE.Vector3(); for (let j = 0; j < p.count; j++) { v.fromBufferAttribute(p, j); const a = Math.atan2(v.z, v.x), k = 1 + 0.07 * Math.sin(a * 9 + i) * (0.4 + v.y / r) + 0.05 * Math.sin(v.y * 34 + a * 3 + i * 2); v.x *= k; v.z *= k; v.y = v.y > r * 0.55 ? v.y + (v.y - r * 0.55) * 0.25 : v.y * 0.82; if (v.y > r * 0.95) { v.x *= 0.7; v.z *= 0.7; } p.setXYZ(j, v.x, Math.max(v.y, -r * 0.72), v.z); } g.computeVertexNormals(); return g; };
  const bagM = pbr("bag", 0x1a1b20, { wet: 0.25, rough: 1.5 }); [[1.25, 0.3, 0.32], [1.75, 0.38, 0.27], [1.5, 0.62, 0.24]].forEach(([x, z, r], i) => add(bagG(r, i), bagM, x, 0.13 + r * 0.72, F + z));
  { const g = new THREE.Group(); g.position.set(-1.28 + 0.2, 0.13, F + 0.42); root.add(g); cyl(0.25, 0.82, galv, 0, 0.41, 0, g, 0.29, 36); for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, b = box(0.02, 0.78, 0.02, galv, Math.sin(a) * 0.275, 0.41, Math.cos(a) * 0.275, g); b.rotation.y = a; } const lid = cyl(0.32, 0.05, galv, 0.05, 0.87, 0.02, g, 0.3, 36); lid.rotation.z = 0.12; }
  { const c = pbr("metal", 0xa8281c, { metal: 0.35, rust: 0.3 }), g = new THREE.Group(); g.position.set(2.2, 0.13, F + 1.2); root.add(g); cyl(0.17, 0.06, c, 0, 0.03, 0, g, 0.17, 8); cyl(0.11, 0.5, c, 0, 0.3, 0, g, 0.1); add(new THREE.SphereGeometry(0.115, 24, 14, 0, 7, 0, 1.6), c, 0, 0.55, 0, g); cyl(0.03, 0.06, c, 0, 0.69, 0, g, 0.03, 6); for (const [a, r] of [[0, 0.065], [Math.PI / 2, 0.048], [-Math.PI / 2, 0.048]]) { const q = cyl(r, 0.1, c, Math.sin(a) * 0.14, 0.4, Math.cos(a) * 0.14, g, r, 8); q.rotation.set(Math.PI / 2, 0, -a); if (a) q.rotation.set(0, 0, Math.PI / 2); } }
  for (const [x, y, z, r] of [[4.9, 0.28, 0.45, 0.1], [4.86, 0.58, 0.44, -0.14], [5.36, 0.28, 0.5, 0.3]]) { const g = new THREE.Group(); g.position.set(x, y, F + z); g.rotation.y = r; root.add(g); const w = pbr("wood", 0x9a6c3c); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { box(0.46, 0.075, 0.02, w, 0, -0.1 + i * 0.1, 0.19 * s, g); box(0.02, 0.075, 0.36, w, 0.23 * s, -0.1 + i * 0.1, 0, g); } for (const a of [-1, 1]) for (const b of [-1, 1]) box(0.04, 0.29, 0.04, w, 0.2 * a, 0, 0.16 * b, g); }
  { const g = new THREE.Group(); g.position.set(1.15, 0.006, F + 3.3); root.add(g); cyl(0.36, 0.008, steel, 0, 0, 0, g, 0.36, 40); for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) if (i * i + j * j < 15) box(0.045, 0.012, 0.045, steel, i * 0.076, 0.008, j * 0.076, g); add(new THREE.TorusGeometry(0.37, 0.012, 8, 48), black, 0, -0.004, 0, g).rotation.x = Math.PI / 2; }
  // parpadeo del neón rosa
  const pk = pink.color.clone(); return { root, ground, lights, update(t: number) { const f = Math.sin(t * 2.3) > 0.93 && Math.sin(t * 61) > 0 ? 0.35 : 1; pink.color.copy(pk).multiplyScalar(f); } };
}
