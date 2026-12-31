import { buildSky, type Sky, type SkySpec } from "./Sky";
import { buildWet } from "./Wet";
import * as THREE from "three";
import { has } from "./upgrades";
import { landTint } from "./ClaySky";

/** Clima y hora del día en el humor 3D (18-12-2026, «sigamos mejorando el motor»). Campos del beat:
 *  - `weather`: rain | snow | storm | wind  → lluvia, nieve (el suelo se cubre), tormenta con relámpagos, hojas volando. Solo exteriores.
 *  - `time_of_day`: sunset | night          → luz, cielo y niebla de atardecer o de noche (con estrellas). También en interiores
 *    (se ve por las ventanas y la sala queda a luz de lámpara).
 *  Todo determinista (mismo t → misma imagen en cada trozo del render paralelo) y sin geometría nueva por fotograma.
 *  El escenario se comparte entre beats: cada fotograma se parte del estado original guardado y se aplica lo de ese beat. */
export const WEATHERS = ["rain", "snow", "storm", "wind"] as const;
export const TIMES = ["sunset", "night", "day"] as const;
export const NIGHT_OUT = { sun: 0.64, hemi: 0.8 };   // luz de luna en exteriores
export type Weather = (typeof WEATHERS)[number];
export type TimeOfDay = (typeof TIMES)[number];

const rnd = (n: number) => { const x = Math.sin(n * 91.3458 + 17.17) * 47453.5453; return x - Math.floor(x); };
const N_RAIN = 1600, N_SNOW = 1100, N_LEAF = 90, N_SPLASH = 220;
const BOX = { w: 20, h: 11, d: 18 };   // volumen de lluvia que acompaña a la cámara (m)

/** Cielo por alturas (24-12-2026): [grados sobre el horizonte, color]. Con dos colores mezclados de arriba abajo, lo que entra en el plano vertical
 *  (de 0 a 16°) era siempre el mismo tono liso: el atardecer, naranja plano, y la noche, azul rey. Ahora el cambio se ve dentro del cuadro. */
function gradient(stops: [number, string][]) {
  const H = 512, cv = document.createElement("canvas"); cv.width = 4; cv.height = H; const c = cv.getContext("2d")!, S = stops.map(([e, col]) => [e, new THREE.Color(col)] as [number, THREE.Color]);
  for (let y = 0; y < H; y++) { const e = (0.5 - (y + 0.5) / H) * 180, i = Math.max(0, S.findIndex(([q]) => q >= e)), a = S[Math.max(0, i - 1)], b = e >= S[S.length - 1][0] ? S[S.length - 1] : S[i], u = b[0] === a[0] ? 0 : THREE.MathUtils.clamp((e - a[0]) / (b[0] - a[0]), 0, 1);
    c.fillStyle = `#${a[1].clone().lerp(b[1], u).getHexString()}`; c.fillRect(0, y, 4, 1); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
let SKIES: Record<string, THREE.Texture> | null = null;
const skies = () => (SKIES ??= {
  sunset: gradient([[0, "#ffb974"], [5, "#ff9f6e"], [11, "#ee8184"], [20, "#b468a6"], [38, "#6a4fa3"], [90, "#3b357f"]]),
  night: gradient([[0, "#4b6cba"], [5, "#35549f"], [12, "#22397f"], [24, "#14245f"], [90, "#0a1338"]]),
  rain: gradient([[0, "#c3ccd6"], [18, "#98a4b1"], [60, "#6f7c8c"]]), storm: gradient([[0, "#7b8592"], [10, "#5d6671"], [38, "#3a414b"]]), snow: gradient([[0, "#f2f6fa"], [16, "#d3dde8"], [60, "#a9b7c6"]]),
});

type Saved = {
  lights: { l: THREE.Light; i: number; c: THREE.Color; g?: THREE.Color; p?: THREE.Vector3 }[];
  domes: { m: THREE.Object3D }[];
  clouds: THREE.Object3D[];
  land: THREE.Object3D[]; day: { o: THREE.Object3D; m: THREE.MeshBasicMaterial; c: THREE.Color; k: number }[]; hours: THREE.Object3D[]; falls: { o: THREE.Object3D; m: THREE.MeshBasicMaterial }[]; dusk: THREE.Object3D[];
  grounds: { m: THREE.MeshToonMaterial | THREE.MeshStandardMaterial; c: THREE.Color }[];
  fog: THREE.Color | null;
  glass: { m: THREE.MeshBasicMaterial; c: THREE.Color; o: number }[];
  lit: { m: THREE.MeshStandardMaterial; e: THREE.Color; k: number }[];
};
/** CONO DE LUZ DE FAROLA (25-12-2026): de noche, dos conos planos uno dentro de otro, como en una serie, y su charco en el suelo (lo pinta Paint.nightRoom donde dice `luz`). Lo pide la pieza con
 *  `userData.farola` = { x: hacia dónde sale el brazo, y: altura de la bombilla, r: radio del charco }. Se pone aquí, con el sitio ya montado: dentro de la farola contaría como bulto y nada cabría a su lado.
 *  EL HAZ, SIEMPRE ENTERO DETRÁS O DELANTE DE CADA UNO (31-12-2026): era la pared de delante del cono, y a quien estaba debajo lo cortaba en diagonal (media cara lavada, un parche azul en la falda). Se dibuja en el mismo sitio
 *  de la imagen, pero a la profundidad del poste (y, por delante de él, a ras de suelo): quien está más cerca que la farola lo tapa entero. */
export const fanDepth = (y0: number) => `#include <project_vertex>
  { vec3 c = ( inverse( modelMatrix ) * vec4( cameraPosition, 1. ) ).xyz, d = position - c; vec2 n = normalize( c.xz + vec2( 0., 1e-5 ) ); float a = dot( d.xz, n ), t = a < -1e-4 ? - dot( c.xz, n ) / a : 1.;
    if ( d.y < -1e-4 ) t = min( t, ( ${y0.toFixed(4)} - c.y ) / d.y ); vec4 q = projectionMatrix * modelViewMatrix * vec4( c + d * max( t, 0.02 ), 1. ); gl_Position.z = q.z / q.w * gl_Position.w; }`;
let CONE: Map<string, THREE.Material> | null = null;
function lampCone(g: THREE.Object3D): THREE.Object3D[] {
  const f = g.userData.farola as { x: number; y: number; r: number }; CONE ??= new Map();
  const beam = (o: number) => { const y0 = 0.02 - f.y / 2, key = `${o}|${y0.toFixed(4)}`, was = CONE!.get(key); if (was) return was; const m = new THREE.MeshBasicMaterial({ color: 0xffe39a, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace("#include <project_vertex>", fanDepth(y0)); }; m.customProgramCacheKey = () => `haz${y0.toFixed(4)}`; CONE!.set(key, m); return m; };
  return [1, 0.56].map((q, i) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(i ? 0.12 : 0.16, f.r * q, f.y, 40, 24, true), beam(i ? 0.12 : 0.1)); m.position.set(f.x, f.y / 2, 0); m.visible = false; m.renderOrder = 3 + i; Object.assign(m.userData, { air: true, decor: true, noInk: true, plane: true }); g.add(m); return m; });
}
function save(s: THREE.Scene): Saved {
  if (s.userData.atmos) return s.userData.atmos as Saved;
  const sv: Saved = { lights: [], domes: [], clouds: [], land: [], day: [], hours: [], falls: [], dusk: [], grounds: [], glass: [], lit: [], fog: s.fog ? (s.fog as THREE.Fog).color.clone() : null };
  s.children.forEach((o) => {
    if (o instanceof THREE.HemisphereLight) sv.lights.push({ l: o, i: o.intensity, c: o.color.clone(), g: o.groundColor.clone() });
    else if (o instanceof THREE.DirectionalLight || o instanceof THREE.AmbientLight) sv.lights.push({ l: o, i: o.intensity, c: o.color.clone(), p: o.position.clone() });
    if (o.userData.dome) sv.domes.push({ m: o });
    if (o.userData.clouds) sv.clouds.push(o);
    if (o.userData.paisaje) sv.land.push(o);
    if (o.userData.deDia) { const m = (o as THREE.Mesh).material as THREE.MeshBasicMaterial; sv.day.push({ o, m, c: m.color.clone(), k: m.opacity }); }   // sol de la ventana en el suelo (24-12-2026)
    if (o.userData.deHora) sv.hours.push(o);   // lo que se ve por la ventana de noche, al atardecer o lloviendo (WallLife.hourPanes)
    if (o.userData.deTiempo) sv.falls.push({ o, m: (o as THREE.Mesh).material as THREE.MeshBasicMaterial });
    if (o.userData.ground !== undefined) { const m = (o as THREE.Mesh).material as THREE.MeshToonMaterial; if (m?.color) sv.grounds.push({ m, c: m.color.clone() }); }
  });
  s.traverse((o) => { if (o.userData.deHora && o.parent !== s) sv.hours.push(o); });   // y lo que va dentro de una pieza (el cristal encendido de las casas de detrás, 30-12-2026)
  if (has("cel_look")) { const L: THREE.Object3D[] = []; s.traverse((o) => { if (o.userData.farola) L.push(o); }); L.forEach((o) => sv.dusk.push(...lampCone(o))); }
  s.traverse((o) => { if (o.userData.glass) { const m = (o as THREE.Mesh).material as THREE.MeshBasicMaterial; if (m?.color && !sv.glass.some((g) => g.m === m)) sv.glass.push({ m, c: m.color.clone(), o: m.opacity }); } });
  s.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    if (m && !Array.isArray(m) && m.userData?.nightLit && m.emissive && !sv.lit.some((x) => x.m === m)) sv.lit.push({ m, e: m.emissive.clone(), k: m.emissiveIntensity }); });
  if (has("cel_look")) s.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined; if (m && !Array.isArray(m) && m.isMeshBasicMaterial && m.toneMapped === false && !m.transparent && !Object.keys(m.defines ?? {}).some((q) => q.startsWith("CEL_"))) { m.defines = { ...(m.defines ?? {}), CEL_LAMP: "" }; m.needsUpdate = true; } });   // una pantalla encendida no se queda en penumbra (Paint.nightRoom)
  s.userData.atmos = sv; return sv;
}

const UP = new THREE.Vector3(0, 1, 0), LAPSE_SKY = 78;   // salto de tiempo (`timecard`): segundos de nubes que pasan mientras giran las agujas (`lapse`, de 1 a 0) y vuelta que da el sol
const WET = new THREE.Color(0.8, 0.83, 0.9);
const SHOP = new THREE.Color(1, 0.86, 0.66);   // luz de tienda de noche
/** Salpicadura i en el tiempo t: cada una vive 0,3–0,55 s en un sitio nuevo del suelo (determinista), se abre de 2 a 17 cm y desaparece. */
export function splashAt(i: number, t: number): { x: number; z: number; r: number } {
  const per = 0.3 + 0.25 * rnd(i + 900), u0 = (t + per * rnd(i + 1700)) / per, k = Math.floor(u0), u = u0 - k;
  return { x: rnd(i * 13.1 + k * 7.7), z: rnd(i * 5.3 + k * 3.1 + 40), r: u < 0.8 ? 0.02 + 0.15 * Math.sqrt(u / 0.8) : 0 };
}
/** Luz de cara de noche (Luis, 22-12-2026, revisión del vídeo del Super Bowl: «de noche las caras quedan casi negras»). De noche el
 *  escenario baja a la mitad y los personajes se quedaban en silueta. Un foco suave desde el lado de la cámara, apuntando a los
 *  protagonistas y con alcance corto, les devuelve la cara sin aclarar el resto del sitio (sigue siendo de noche). Solo está en la
 *  escena mientras es de noche: de día no cuesta nada. */
export function buildNightKey() {
  const l = new THREE.SpotLight(0xcfdcff, 0, 8.5, 0.62, 0.95, 1.2); l.castShadow = false; l.userData.nightKey = true;
  const update = (s: THREE.Scene, on: boolean, cx: number, cz: number, cam: THREE.Camera, indoor: boolean, dark = false) => {
    if (!on) { if (l.parent) { l.parent.remove(l); l.target.parent?.remove(l.target); } return; }
    if (!l.parent) { s.add(l); s.add(l.target); }
    const dx = cam.position.x - cx, dz = cam.position.z - cz, d = Math.hypot(dx, dz) || 1;
    l.position.set(cx + (dx / d) * 3.4, 2.9, cz + (dz / d) * 3.4); l.target.position.set(cx, 1.15, cz); l.target.updateMatrixWorld();
    l.color.setHex(indoor && !dark ? 0xffe6c4 : 0xcfdcff); l.intensity = indoor ? has("cel_look") ? NIGHT_CEL.key : NIGHT_KEY.indoor : NIGHT_KEY.outdoor;
  };
  return { update };
}
/** Noche dentro de casa: la misma de siempre; bajó de 0,5 y 0,7 el 24-12-2026 al quitarse la rebaja de luz de los interiores (ClayInterior). */
export const NIGHT_IN = { sun: 0.42, hemi: 0.56 };
export const NIGHT_KEY = { outdoor: 9, indoor: 3.4 };
export const NIGHT_CEL = { sun: 0.86, hemi: 0.9, key: 1.1 };   // de noche en casa, con el acabado de serie
/** ¿Se ve el cielo en esa dirección o lo tapa una pieza del sitio? (para poner el sol y la luna donde se vean). */
function clearOf(s: THREE.Scene, aim: THREE.Camera) { const list = (s.userData.piezas as { obj: THREE.Object3D; box: THREE.Box3 }[] | undefined) ?? [], eye = aim.getWorldPosition(new THREE.Vector3()), R = new THREE.Ray(eye.clone()), H = new THREE.Vector3(); return (d: THREE.Vector3) => { R.origin.copy(eye); R.direction.copy(d); return !list.some((q) => q.obj.visible && !q.box.containsPoint(eye) && R.intersectBox(q.box, H)); }; }
export function buildAtmos(onMat?: (m: THREE.Material) => void) {
  const root = new THREE.Group(); root.userData.air = true; root.userData.atmos = true; root.visible = false; let sky2: Sky | null = null, wet: ReturnType<typeof buildWet> | null = null;
  const mk = (c: number, op: number) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide });
  const CEL = has("cel_look"), rainM = mk(0xd6e4ff, 0.38), snowM = mk(0xffffff, 0.92), leafM = new THREE.MeshBasicMaterial({ vertexColors: false, color: 0xffffff, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false });
  const rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.014, 0.55, 0.014), rainM, N_RAIN);
  const snow = new THREE.InstancedMesh(CEL ? new THREE.CircleGeometry(0.036, 14) : new THREE.SphereGeometry(0.035, 6, 4), snowM, N_SNOW);   // con el acabado de serie, redondos: de cerca se les veían las esquinas
  const leafShape = new THREE.Shape(); leafShape.moveTo(0, -0.06); leafShape.quadraticCurveTo(0.05, 0, 0, 0.06); leafShape.quadraticCurveTo(-0.05, 0, 0, -0.06);
  const leaves = new THREE.InstancedMesh(new THREE.ShapeGeometry(leafShape), leafM, N_LEAF);
  const LEAF_C = [0xd8762a, 0xe6a33a, 0xb5482a, 0x8fb84a, 0xf0c64a].map((c) => new THREE.Color(c));
  for (let i = 0; i < N_LEAF; i++) leaves.setColorAt(i, LEAF_C[i % LEAF_C.length]);
  // salpicaduras de la lluvia (20-12-2026, Luis: «el tiempo… mucho más detallado»): anillos planos que se abren en el suelo y se apagan
  const splashM = mk(0xe6eefa, 0.42);
  const splash = new THREE.InstancedMesh(new THREE.RingGeometry(0.7, 1, 18).rotateX(-Math.PI / 2), splashM, N_SPLASH);
  [rain, snow, leaves, splash].forEach((m) => { m.frustumCulled = false; m.renderOrder = 4; root.add(m); });
  // estrellas: puntos en la cúpula (solo de noche, encima del horizonte)
  const sp = new Float32Array(420 * 3);
  for (let i = 0; i < 420; i++) { const a = rnd(i) * Math.PI * 2, e = 0.12 + 0.85 * rnd(i + 500), r = 250;
    sp.set([Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  const starM = new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.85 });
  // cúpula propia (dentro de la del escenario, r 265 > colinas del horizonte ~200): tapa también el cielo SVG de los escenarios viejos
  const domeM = new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, toneMapped: false });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(265, 24, 12), domeM); dome.userData.air = true; dome.userData.decor = true; dome.visible = false;
  const stars = new THREE.Points(sg, starM); stars.frustumCulled = false; stars.userData.air = true; stars.visible = false;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1), P = new THREE.Vector3(), E = new THREE.Euler();
  /** Materiales que no deben entrar en la pasada de normales (cavity): se esconden como los contornos. */
  const mats: THREE.Material[] = [rainM, snowM, leafM, starM, domeM, splashM];

  /** Relámpago de la tormenta: destellos de 0,12 s cada ~2,6 s (deterministas). */
  const flash = (t: number) => { const k = Math.floor(t / 2.6), at = k * 2.6 + 0.6 + 1.2 * rnd(k + 77), d = t - at; return d >= 0 && d < 0.12 ? 1 - d / 0.12 : d >= 0.2 && d < 0.27 ? 0.6 : 0; };

  const update = (s: THREE.Scene, weather: string | undefined, tod: string | undefined, indoor: boolean, cam: THREE.Camera, t: number, aim?: THREE.Camera, dark = false, lapse = 0) => {
    const sv = save(s), spec = CEL && !indoor ? (s.userData.skyC as SkySpec | undefined) : undefined;
    if (spec && !sky2) { sky2 = buildSky(spec); sky2.mats.forEach((m) => { mats.push(m); onMat?.(m); }); s.add(sky2.root); }
    // 1) volver al estado original del escenario
    sv.lights.forEach(({ l, i, c, g, p }) => { l.intensity = i; l.color.copy(c); if (g) (l as THREE.HemisphereLight).groundColor.copy(g); if (p) l.position.copy(p); });
    sv.clouds.forEach((o) => (o.visible = true)); sv.land.forEach((o) => landTint(o, o.userData.noche ? "night" : "day")); sv.day.forEach(({ o, m, c, k }) => { const moon = CEL && dark, dusk = CEL && tod === "sunset"; o.visible = moon || !(tod === "night" || weather === "rain" || weather === "storm" || weather === "snow"); m.color.copy(c); m.opacity = k; if (moon) { m.color.setHex(0x8fb2ff); m.opacity = 0.3; } else if (dusk) { m.color.setHex(0xff9450); m.opacity = k * 1.5; } });   // a oscuras entra la luna; al atardecer, el sol naranja
    const wi = indoor && CEL && weather && weather !== "wind" ? weather : undefined, view = wi ? `${tod === "night" ? "murky" : "gray"}${wi === "snow" ? "_snow" : ""}` : tod, bolt = wi === "storm" ? flash(t) : 0, ownNight = CEL && !indoor && !tod && sky2?.own === "night";   // el tiempo que hace fuera, por la ventana; `ownNight`: el sitio ya es de noche sin que lo diga el beat
    sv.hours.forEach((o) => { o.visible = o.userData.deHora === (ownNight ? "night" : view); if (o.visible) ((o as THREE.Mesh).material as THREE.MeshBasicMaterial).color.setScalar((tod === "night" && wi ? 0.8 : 1) * (1 + 1.6 * bolt)); });
    sv.falls.forEach(({ o, m }) => { o.visible = !!wi && o.userData.deTiempo === (wi === "snow" ? "snow" : "rain"); if (o.visible && m.map) { if (wi === "snow") m.map.offset.set(0.05 * Math.sin(t * 0.9), (t * 0.34) % 1); else m.map.offset.set((t * 0.42) % 1, (t * 2.1) % 1); } });
    sv.dusk.forEach((o) => (o.visible = CEL && !indoor && (tod === "night" || sky2?.own === "night" && !tod)));
    /** Ventanas encendidas. */
    const homeLights = () => { sv.glass.forEach(({ m }) => { m.color.setHex(0xffcf6e); m.opacity = 0.85; }); sv.lit.forEach(({ m }) => { const how = m.userData.nightLit as true | "own" | number; if (how === "own") { m.emissive.copy(m.color).multiply(SHOP); m.emissiveIntensity = 0.62; } else if (typeof how === "number") { m.emissive.setHex(how); m.emissiveIntensity = 0.7; } else { m.emissive.setHex(0xffc25a); m.emissiveIntensity = 1.1; } }); };
    sv.grounds.forEach(({ m, c }) => m.color.copy(c));
    sv.glass.forEach(({ m, c, o }) => { m.color.copy(c); m.opacity = o; });
    sv.lit.forEach(({ m, e, k }) => { m.emissive.copy(e); m.emissiveIntensity = k; });
    if (ownNight) homeLights();   // las casas del barrio, con luz dentro (30-12-2026: la fiesta de noche tenía detrás una casa con las ventanas de día)
    if (s.fog && sv.fog) (s.fog as THREE.Fog).color.copy(sv.fog);
    if (!stars.parent) s.add(stars);
    if (!dome.parent) s.add(dome);
    dome.visible = false; sv.domes.forEach(({ m }) => (m.visible = true));
    if (!root.parent) s.add(root);
    stars.visible = false; root.visible = false;
    const w = indoor ? undefined : weather;
    // cielo de serie (Sky.ts, 25-12-2026): sustituye a la cúpula, las nubes y las estrellas de antes
    const drawn = sky2 && aim ? sky2.update(w, tod, aim, t + LAPSE_SKY * (1 - lapse), w === "storm" ? flash(t) : 0, clearOf(s, aim), lapse) : null; if (drawn && !wet) { wet = buildWet(s); wet.mats.forEach((m) => { mats.push(m); onMat?.(m); }); } if (drawn) wet!.update(w, drawn, t, sky2!.astro(), aim!.getWorldPosition(new THREE.Vector3()));
    if (drawn) { sv.domes.forEach(({ m }) => (m.visible = false)); sv.clouds.forEach((o) => (o.visible = false)); }
    if (lapse > 0) sv.lights.forEach(({ l }) => { if (l instanceof THREE.DirectionalLight && l.castShadow) l.position.applyAxisAngle(UP, -1.5 * lapse); });
    if (!w && !tod && !wi) return null;
    // 2) luz y cielo
    const scale = (k: number) => sv.lights.forEach(({ l }) => (l.intensity *= k));
    const tint = (sky: number, gnd: number, sun: number, sunK: number, hemiK: number) => sv.lights.forEach(({ l }) => {
      if (l instanceof THREE.HemisphereLight) { l.color.setHex(sky); l.groundColor.setHex(gnd); l.intensity *= hemiK; }
      else if (l instanceof THREE.DirectionalLight) { l.color.setHex(sun); l.intensity *= sunK; }
      else if (l instanceof THREE.AmbientLight) l.intensity *= hemiK;
    });
    let sky: string | undefined, fog: number | undefined;
    if (wi && !tod) tint(0xdbe4f2, 0x8a8ba0, 0xeef2fa, 0.7, 0.92);   // día de lluvia dentro de casa: la misma sala, más fría y sin sol
    if (bolt > 0) scale(1 + 0.8 * bolt);
    if (w === "rain") { tint(0xaab6c4, 0x4a5246, 0xdfe6ee, 0.55, 0.85); sky = "rain"; fog = 0xaeb8c3; }
    if (w === "storm") { tint(0x8a94a2, 0x3a4038, 0xc8d0dc, 0.35, 0.7); sky = "storm"; fog = 0x6d7681; }
    if (w === "rain" || w === "storm") sv.grounds.forEach(({ m, c }) => m.color.copy(c).multiply(WET));   // suelo mojado: más oscuro y frío
    if (w === "snow") { tint(0xdfe8f4, 0xe8eef6, 0xf4f6fa, 0.7, 1.0); sky = "snow"; fog = 0xdfe6ee; sv.grounds.forEach(({ m }) => m.color.setHex(0xeef3f8)); }
    // atardecer (24-12-2026): el cielo, el sol y el suelo eran del mismo naranja y salía todo de un color —la nieve, el mapache, el árbol—. Sol cálido
    // y sombra lila: lo que da la luz, dorado; lo que no, violeta. Cada cosa conserva su color
    if (tod === "sunset") { if (CEL) tint(0xdccbf2, 0x9580a8, 0xffdcb2, 0.95, 0.95); else tint(0xe2c6ee, 0x6c5a86, 0xffc07e, 0.95, 0.9); sv.lights.forEach(({ l, p }) => { if (l instanceof THREE.DirectionalLight && p) l.position.set(p.x * 1.6, p.y * 0.4, p.z * 1.6); });
      if (!w || w === "wind") { sky = "sunset"; fog = CEL ? 0xeeb29c : 0xf2b38c; } }
    // Noche de dibujos (23-12-2026): en los vídeos reales de noche (timbre, apagón) todo salía azul marino casi negro, sin contraste;
    // «la casa más iluminada de América» no se veía iluminada y la miniatura quedaba apagada. La noche sigue siendo azul y con
    // estrellas, pero con luz de luna de verdad: exteriores con el sol al NIGHT_OUT.sun (antes 0,42) y el ambiente al NIGHT_OUT.hemi (antes 0,5).
    // Noche dentro de casa (25-12-2026): se apagaba todo a la vez y quedaba marrón barro. Ahora la sala se dibuja con su luz y la penumbra azul, con el charco cálido de la
    // lámpara a su alrededor, se pinta al final (Paint.nightRoom); a oscuras (`lights: off`), solo luna.
    if (tod === "night" && indoor && CEL) { tint(dark ? 0xc4ccff : 0xfff3e2, dark ? 0x5a5f9a : 0x8f8794, dark ? 0xd4dcff : 0xffe9c8, NIGHT_CEL.sun, NIGHT_CEL.hemi); sky = "night"; fog = 0x27376c; }
    else if (tod === "night") { tint(indoor ? 0xffe2b8 : 0x8296dc, indoor ? 0x1c2030 : 0x2e3757, indoor ? 0xffd9a0 : 0xb4c6ff, indoor ? NIGHT_IN.sun : NIGHT_OUT.sun, indoor ? NIGHT_IN.hemi : NIGHT_OUT.hemi);
      sky = "night"; fog = 0x27376c;
      if (!indoor) homeLights();
      stars.visible = !indoor && w !== "storm" && w !== "rain"; }
    if (w === "storm") { const f = flash(t); if (f > 0) scale(1 + 1.6 * f); }
    if (drawn) { stars.visible = false; const lt = tod === "night" ? "night" : sky as "rain" | undefined; if (lt) sv.land.forEach((o) => landTint(o, o.userData.noche ? "night" : lt)); }
    else if (sky) { domeM.map = skies()[sky]; domeM.needsUpdate = true; dome.visible = true; sv.clouds.forEach((o) => (o.visible = sky === "sunset")); sv.land.forEach((o) => landTint(o, tod === "night" || o.userData.noche ? "night" : sky as "rain")); }   // el paisaje sigue ahí con la luz de la hora
    if (fog !== undefined && s.fog) (s.fog as THREE.Fog).color.setHex(fog);
    // 3) lo que cae o vuela, en un volumen que sigue a la cámara (por delante de ella)
    rain.visible = snow.visible = leaves.visible = splash.visible = false;
    if (w) {
      root.visible = true;
      const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion).setY(0).normalize();
      const cx = cam.position.x + fwd.x * (BOX.d / 2 + 3), cz = cam.position.z + fwd.z * (BOX.d / 2 + 3);   // nada a menos de 3 m de la cámara (las gotas cercanas se veían como palos)
      const lane = (i: number, sp: number, h = BOX.h) => ({ x: cx + (rnd(i) - 0.5) * BOX.w, z: cz + (rnd(i + 3000) - 0.5) * BOX.d, y: ((rnd(i + 6000) * h - t * sp) % h + h) % h });
      const away = (q: THREE.Vector3) => (q.x - cam.position.x) * fwd.x + (q.z - cam.position.z) * fwd.z;   // metros por delante de la cámara: el copo o la hoja que pasa cerca no crece hasta taparle la cara (25-12-2026, «It starts snowing»)
      if (w === "rain" || w === "storm") {
        const tilt = w === "storm" ? 0.28 : 0.1, n = w === "storm" ? N_RAIN : Math.round(N_RAIN * 0.7); rain.visible = true; rain.count = n;
        rainM.opacity = w === "storm" ? 0.45 : 0.36;
        Q.setFromEuler(E.set(0, 0, tilt));
        for (let i = 0; i < n; i++) { const L = lane(i, 11); P.set(L.x + L.y * tilt, L.y + 0.2, L.z); if (CEL) { const k = Math.min(1, 0.13 * away(P)); S.set(k, 0.4 + 0.6 * k, k); } M.compose(P, Q, S); rain.setMatrixAt(i, M); } S.setScalar(1);
        rain.instanceMatrix.needsUpdate = true;
        splash.visible = true; splash.count = w === "storm" ? N_SPLASH : Math.round(N_SPLASH * 0.7);
        const lawn = has("clean_frame") && sv.grounds.some(({ c }) => c.g > 1.15 * c.r && c.g > 1.3 * c.b) ? 0.34 : 1;   // en el césped el agua no hace aros: los que caían cerca de la cámara eran unas ruedas blancas tiradas en la hierba (31-12-2026)
        for (let i = 0; i < splash.count; i++) { const sp = splashAt(i, t);
          P.set(cx + (sp.x - 0.5) * BOX.w, 0.025, cz + (sp.z - 0.5) * BOX.d); S.setScalar(sp.r * lawn); M.compose(P, Q.identity(), S); splash.setMatrixAt(i, M); }
        S.setScalar(1); splash.instanceMatrix.needsUpdate = true;
      } else if (w === "snow") {
        snow.visible = true;
        for (let i = 0; i < N_SNOW; i++) { const L = lane(i, 0.9); P.set(L.x + 0.35 * Math.sin(t * 0.9 + i), L.y + 0.05, L.z + 0.25 * Math.cos(t * 0.7 + i * 1.3)); if (CEL) S.setScalar(Math.min(0.6 + 0.9 * rnd(i + 9000), 0.1 * away(P))); M.compose(P, CEL ? cam.quaternion : Q.identity(), S); snow.setMatrixAt(i, M); }
        S.setScalar(1); snow.instanceMatrix.needsUpdate = true;
      } else if (w === "wind") {
        leaves.visible = true;
        for (let i = 0; i < N_LEAF; i++) {   // cruzan de izquierda a derecha dando vueltas, a 0,3–4 m de altura
          const sx = 5 + 4 * rnd(i + 11), x = cx - BOX.w / 2 + (((rnd(i) * BOX.w + t * sx) % BOX.w) + BOX.w) % BOX.w;
          const y = 0.3 + 3.7 * rnd(i + 21) + 0.4 * Math.sin(t * 2.3 + i), z = cz + (rnd(i + 31) - 0.5) * BOX.d;
          Q.setFromEuler(E.set(t * (3 + 4 * rnd(i + 41)) + i, t * 2.1 + i, t * 1.7));
          P.set(x, y, z); S.setScalar(CEL ? Math.min(1.4, 0.2 * away(P)) : 1.4); M.compose(P, Q, S); leaves.setMatrixAt(i, M);
        }
        S.setScalar(1); leaves.instanceMatrix.needsUpdate = true;
      }
    }
    return fog ?? null;   // color de la bruma para el acabado clay (setStudio)
  };
  return { root, stars, dome, mats, update, flash, drop: () => { sky2?.root.removeFromParent(); wet?.dispose(); } };
}
