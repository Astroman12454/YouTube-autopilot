/* ============================================================================================
 * Kit de escenarios (Luis, 14-12-2026: «añadir una base de escenarios muy amplia al motor»; eligió «kit + catálogo», 60 sitios o más).
 * Los sitios se describen como DATOS en kit_places.json (sala o exterior, medidas, colores, suelo, carteles y dónde va cada objeto) y
 * aquí se construyen con piezas a escala real. Pasan por camera() de Toon3D igual que los escenarios hechos a mano: nada flota, nada
 * atraviesa nada, nada delante del personaje, escala real; las salas salen completas (4 paredes, techo y exterior por las ventanas,
 * completeRoom) y los exteriores con cúpula de cielo, colinas y suelo con detalle en 360°.
 * Todo objeto es un grupo apoyado en el suelo (y = 0) con su `kind` (control de choques); los conjuntos que se tocan por naturaleza
 * (mesa con sillas, escritorio con su silla) son UNA pieza.
 * ========================================================================================== */
import { onBenches, onTables, oneCloth, pairUp, openLegs, shoulders, standOn, tuckBeds, underRoof } from "./Footing"; import { haulPass, layDown, type Down } from "./Lying"; import { tugPairs, tugPass } from "./Tugs";
import { flatSign, plainBox } from "./Framing";
import { asSpill, spillKind } from "./Spills";
import { padPiece } from "./CineSet";
import { BEAT, when } from "./Beat";
import { axisX, lookFrom, seen, VIEW } from "./View";
import { hourOf, stage, turnCamera } from "./Stage";
import { RIDE, rideSeat, rideShell } from "./Cabin";
import { dressGround } from "./Turf";
import { pinChest } from "./Worn";
import placesData from "./kit_places.json";
import { withFaceLife, turnsTo } from "./FaceLife";
import { lettered } from "./Letters";
import { scoreFace } from "./Digits";
import * as THREE from "three";
import { has } from "./upgrades";
import { fine } from "./Hd";
import { hangClock, nightWindow, nowhere, roomKind, roomText, wallView } from "./WallLife";
import { buffet, pyramid, radius, rolls, servings } from "./ClayDisplays";
import { shopSign, signHeight, signLayout, signWidth, twoLines } from "./ClaySigns";
import { packaging } from "./ClayPackaging";
import { finishRoom, roomFinish, type RoomFinish } from "./KitSurfaces";
import { clayFigure } from "./ClayFigures";
import { billGeo } from "./Hair";
import { dress, surfaceOf } from "./Dressing";
import { broadLeaves } from "./Garden";
import { finishPlainRoom, finishWall, deckFloor, floorKind, softGreen } from "./Ground";
import { frondGeo, leafShape, puff, puffGeo, rockGeo } from "./FxShapes";
import { anyCar, buildCar } from "./Cars";
import { snowCaps } from "./Snow";
import { ownMode } from "./Sky";
import { stroll } from "./Gait";
import { BUZZ } from "./Tipsy";
import * as PC from "./Pieces";
import * as PS from "./Pieces2";
import * as PZ from "./Pieces3";
import * as PO from "./Pieces7";
import * as PM from "./Pieces8";
import * as P9 from "./Pieces9";
import * as PX from "./Pieces10";
import * as P11 from "./Pieces11";
import * as P12 from "./Pieces12";
import * as PM13 from "./Pieces13";
import * as PM14 from "./Pieces14";
import * as PM15 from "./Pieces15";
import * as PM16 from "./Pieces16";
import * as PM17 from "./Pieces17";
import * as PM18 from "./Pieces18";
import * as PM19 from "./Pieces19";
import * as PM20 from "./Pieces20";
import * as PM21 from "./Pieces21";
import * as PM22 from "./Pieces22";
import * as PM23 from "./Pieces23";
import * as PM24 from "./Pieces24";
import * as PM25 from "./Pieces25";
import * as PM26 from "./Pieces26";
import * as PM27 from "./Pieces27";
import * as PM28 from "./Pieces28";
import * as CUTE from "./Cute";
import * as PM29 from "./Pieces29";
import * as PM30 from "./Pieces30";
import * as PM31 from "./Pieces31";
import * as PM32 from "./Pieces32";
import * as PM33 from "./Pieces33";
import * as PM34 from "./Pieces34";
import * as PM35 from "./Pieces35";
import * as PM36 from "./Pieces36";
import * as PM37 from "./Pieces37";
import * as PM38 from "./Pieces38";
import * as PM39 from "./Pieces39";
import * as PM42 from "./Pieces42";
import * as PM43 from "./Pieces43";
import * as PM44 from "./Pieces44";
import * as PM45 from "./Pieces45";
import * as PM46 from "./Pieces46";
import * as PM47 from "./Pieces47";
import * as PM41 from "./Pieces41";
import * as PM40 from "./Pieces40";
import { buildSeat } from "./Seats";
import { stunt } from "./Stunts";
import { menuBoard, menuFor, menuSize } from "./Boards";
import { streetLife } from "./StreetLife";
import * as WT from "./Water";
import { goodsOf, lightCone, screenArt, signDoodle } from "./Shops";
import { shopOf } from "./Town";
import { common, sameSpot, saysOf, spotSeed, type Spot } from "./Same";
import { farKind } from "./ClaySky";
import * as PV from "./Pieces4";
import * as P5 from "./Pieces5";
import * as PW from "./Pieces6";
import { cartoonCrowd } from "./Audience";
import { screenShow, showBehind, showFor, type Show } from "./ScreenShows";
import { paintPlate, freshPosters } from "./Art";
import { noise, VOICE } from "./Natural";
import { heap } from "./Heaps";
import { heldPaper, paperMesh, PAPERS, type Paper } from "./Papers";
import { sceneOf } from "./Outlook";
import { phoneInHand } from "./PhoneHand";
import { sharpen } from "./Sharp";
import { backdrops } from "./Tidy";
import { still } from "./Beast";
import { lowerSeats, seatedSteps, SEAT_IN } from "./SitFit"; import { faceFree, already, clutch, looseIn, unheldIn } from "./Clutch"; import { armShot } from "./Gestures"; import { bendTo, senseArms, type ArmMem, type Sense } from "./Clear";

/* eslint-disable @typescript-eslint/no-explicit-any */
type O = Record<string, any>;
/** Hacia dónde mira la gente del escenario (lo rellena Toon3D en cada fotograma, antes de llamar a las ups marcadas `crowd`). */
/** Segundos desde que empezó el beat con `fx: chirp` (24-12-2026): el detector de humo pita a la vez que su sonido. */
export const ALARM = { bt: 99 };
/** Beat en curso (24-12-2026): segundos desde que empezó y dónde está el protagonista (o quien salga solo). Una pieza con `near` se coloca a
 *  esa distancia de él en cada beat, así nunca se queda fuera del plano cuando la cámara cambia de lado. */
export { BEAT };
/** Lo macizo que se pone justo donde está él va DETRÁS de él: «he stands in front of the TV» y salía metido en el mueble, con las piernas por detrás (26-12-2026). */
const SOLID_AT_HIM = new Set(["tv", "sofa", "bed", "table", "desk", "counter", "shelf", "fridge", "car", "cabinet"]);
const nearHim = (k: O, g: O, o0: O, x: number, z: number) => { if (o0.near === undefined) return; const o = o0.near === 0 && o0.nz === undefined && SOLID_AT_HIM.has(String(g.userData.kind)) ? { ...o0, nz: -0.95 } : o0; g.userData.near = true; g.userData.nearX = o.near; k.ups.push(Object.assign(() => { g.position.z = BEAT.on && o.nz !== undefined ? BEAT.z + o.nz : BEAT.on && o.near === 0 ? BEAT.z : z; g.position.x = BEAT.on ? BEAT.x + o.near * BEAT.close + sideways(BEAT.z - g.position.z, g.position.z < ((k.s?.userData.wallZ as number | undefined) ?? -99) + 0.5) : x; behindTwo(g); }, { near: true })); };
/** Con otro al lado, la mesa que iba junto a él cae justo donde está el otro, y se le metían los brazos en el mantel (26-12-2026, C-76, medido con el ensayo: 15 planos de un vídeo). Entonces va detrás de los dos. */
const FOOT = new WeakMap<object, { front: number; half: number }>();
const behindTwo = (g: O) => { if (!BEAT.on || BEAT.two === null || !SOLID_AT_HIM.has(String(g.userData.kind)) || !has("cel_look")) return; let f = FOOT.get(g);
  if (!f) { const b = new THREE.Box3().setFromObject(g as THREE.Object3D), at = (g as THREE.Object3D).getWorldPosition(new THREE.Vector3()); if (b.isEmpty()) return; f = { front: b.max.z - at.z, half: (b.max.x - b.min.x) / 2 }; FOOT.set(g, f); }
  if (f.half > 1.4 || Math.abs(g.position.x - BEAT.two) > f.half + 0.5) return; g.position.z = Math.min(g.position.z, BEAT.z - 0.5 - f.front); };
/** A SU LADO EN TODOS LOS PLANOS (26-12-2026: «YOU PULL IT OUT» y el enchufe a metro y medio de sus manos; «THREE GRANDMAS» y una detrás de él). Lo que lleva pegado (`near`) suele estar uno o dos
 *  metros más atrás que él: de frente quedan juntos, pero con la cámara de lado se separaban medio metro largo hacia un lado y se tapaban por el otro. Se corre lo que se desvía la mirada, y se ve igual que de frente. Lo que está en la pared del fondo (una puerta) no: se montaría en la ventana. */
const sideways = (back: number, onWall: boolean) => (onWall ? 0 : BEAT.skew * back * Math.max(0, Math.min(1, 6.5 - Math.abs(back))));   // `near`: Toon3D lo repite cuando ya sabe dónde está él, y stackedBehind no lo oculta
export const CROWD = { on: false, x: 0, z: 0, since: 0, strong: false, stink: false, act: "" };   // act: el acto del campo «crowd» del beat (22-12-2026)   // stink: se apartan tapándose la nariz (21-12-2026)
/** Clima del beat en un exterior (lo pone Toon3D antes de animar el sitio): la gente de fondo reacciona a la lluvia, la nieve y el viento. */
export const WEATHER = { w: "" };
/** Sin nadie delante: un sitio se monta siempre igual, lo pinte la pestaña que lo pinte. Si quedaba puesto el protagonista de la escena anterior, los animales
 *  nacían mirándole a él, y el plano que enseña al reno salía distinto según qué fotograma se hubiera hecho antes (24-12-2026, visto en el vídeo entero). */
export const freshBeat = () => { Object.assign(BEAT, { on: false, x: 0, z: 0, bt: 0, bd: 0, close: 1, skew: 0, insert: false, two: null, mouth: null }); BEAT.open = 0; BEAT.who = "main"; BEAT.marks = []; Object.assign(CROWD, { on: false, x: 0, z: 0, since: 0, strong: false, stink: false, act: "" }); WEATHER.w = ""; ALARM.bt = 99; };
export type CrowdUp = ((t: number) => void) & { crowd?: boolean };

export type KitPlace = {
  name: string; desc: string; indoor: boolean; /** sustituye a uno hecho a mano con el mismo nombre */ remake?: boolean; deep?: boolean; /** medio ancho de la sala (m), si es estrecha (un vagón) */ hx?: number; size?: "arena";
  finish?: RoomFinish | "plain";
  wall?: string; side?: string; ceil?: string; floor?: string; floorTex?: [string, string, string]; ground?: string;
  sky?: [string, string]; horizon?: string; light?: [string, string, string, number]; windows?: boolean; ceilH?: number;
  sign?: [string, string, string]; signY?: number; signX?: number; bare?: boolean; fore?: boolean; shots?: [number, number, number][]; props: [string, number, number, number?, O?][];
};
export const KIT_PLACES: KitPlace[] = (placesData as unknown as { places: KitPlace[] }).places;
const hex = (s: string | undefined, d: number) => (s ? parseInt(s.replace("#", ""), 16) : d);

/** Instala los sitios del kit en los registros de Toon3D (SETS, CAMS, ROOMS, INDOOR, SUN, HORIZON). */
let KA: O | null = null;
/** Una pieza del kit fuera de un sitio (acciones narradas, Stage3D). */
export function kitPiece(kind: string, k: O, x: number, z: number, ry: number, o: O) {
  const f = PROPS[kind]; if (!f || !KA) throw new Error(`kitPiece: «${kind}» no existe en el kit`); withFaceLife(k, Math.round(x * 7 + z * 13), () => lettered(kind, o, () => f(KA as O, k, x, z, ry, o)), BEAT);
}
/** NIEVA DE VERDAD (25-12-2026): con `weather: snow` el sitio entero se monta nevado (suelo, tejados, coches, bancos, árboles y lomas del fondo), no solo copos cayendo sobre un
 *  suelo seco. Lo enciende Toon3D al construir el sitio de ese plano. */
let SNOWFALL = false; export const setSnowfall = (v: boolean) => { SNOWFALL = v; };
const snowed = <P extends { ground?: string; floor?: string }>(p: P): P => ({ ...p, ground: "#f3f7fc", ...(p.floor ? { floor: "#eaf0f7" } : {}) });
export function installKitSets(A: O) { KA = A; for (const p of KIT_PLACES) place(A, p); }
/** Un sitio más, escrito como los de kit_places.json: los que inventan las pruebas. */
export const addPlace = (p: KitPlace) => { KIT_PLACES.push(p); place(KA as O, p); };
function place(A: O, p: KitPlace) {
  const name = `toon_${p.name}`;
  // «toon_<sitio>_<variante>» toma la cámara del sitio base (toonBase): un interior con guion bajo se vería con cámara de exterior
  if (p.indoor && p.name.includes("_")) throw new Error(`kit_places: el interior ${p.name} no puede llevar «_» en el nombre`);
  const own = !!A.SETS[name]; if (own && !p.remake) throw new Error(`kit_places: ${name} ya existe como escenario hecho a mano`);   // `remake`: sustituye al de diciembre, que se quedó soso; conserva su cámara (la usan sus variantes)
  const cam0 = own ? A.CAMS[name] : undefined, sun0 = own ? A.SUN[name] : undefined;
  const huge = p.size === "arena";   // pabellón/estadio cubierto: sala enorme (30 × 35 m, techo alto) para gradas profesionales
  const deep = !!p.deep || huge, z0 = huge ? -26 : deep ? -12.2 : -3.2, hx = p.hx ?? (huge ? 15 : deep ? 6.5 : 5.5);
  if (p.indoor) {
    A.ROOMS[name] = { hx, z0, z1: 9.4, ceil: p.ceilH ?? (above(p) ? 14 : huge ? 17 : deep ? 4.6 : 4.0), side: hex(p.side ?? p.wall, 0xe8e0cc), ceilC: p.ceil ? hex(p.ceil, 0xf4f2ec) : undefined /* sin decirlo, lo pone la sala: el de una pared oscura también es oscuro (salía crema en las 306 hechas a mano; 31-12-2026) */, home: !above(p) && HOME_CEIL.test(p.desc ?? "") && !NOT_HOME.test(p.desc ?? "") };
    A.INDOOR.add(name);
    A.CAMS[name] = huge ? { pos: [0, 2.6, 8.5], look: [0, 3.2, -8], fov: 48, stand: 0.8, orbit: 0.9 } : deep ? { pos: [0, 2.6, 8.5], look: [0, 1.5, -5], fov: 46, stand: 0.8, orbit: 0.9 } : { pos: [0, 2.6, 8.5], look: [0, 1.6, -1.5], fov: 44, stand: 0.6, orbit: 0.9 };
    A.SUN[name] = [4, 9, 6];
  } else {
    A.CAMS[name] = { pos: [0, 3.0, 11], look: [0, 2.1, -2], fov: 42, stand: 1.0 };
    A.SUN[name] = [6, 10, 6];
    A.HORIZON[name] = hex(p.horizon ?? p.sky?.[1], 0xe2f3ff);
    if (p.bare) A.BARE.add(name);
  }
  if (cam0) A.CAMS[name] = cam0; if (sun0) A.SUN[name] = sun0;
  if (p.shots) A.CAMS[name].shots = p.shots;   // de qué lados mira la cámara en cada plano (25-12-2026): desde la izquierda, la cabeza tapaba el PULL de la puerta
  A.SETS[name] = () => { freshBeat(); if (SNOWFALL && !p.indoor && !/\bmoon\b|from space|underwater/i.test(p.desc ?? "")) try { return build(A, snowed(p), name, z0, hx); } catch { /* si con la nieve algo se toca, el sitio de siempre */ freshBeat(); } return build(A, p, name, z0, hx); };
}

/** Luz de las salas oscuras (19-12-2026, Luis: «mejora la luz de los escenarios»; la sala de servidores, el bar o el casino salían
 *  casi negros en el móvil). Cuanto más oscuras son la pared y el suelo, más relleno: luz ambiente cálida y lámparas colgadas del techo
 *  sobre la pared del fondo que la iluminan (con su bombilla que brilla). El color y el ambiente del sitio se mantienen; solo se ve.
 *  `"mood": "dark"` en el sitio lo deja como está (para un sótano de miedo a propósito). */
/** Halo de las lámparas de techo en la pared de detrás (24-12-2026): un resplandor cálido, ancho y sin borde alrededor de cada una, pintado en un
 *  solo plano (donde se juntan dos manda la más clara, no se suman): no cuesta otra luz. El abanico con curva marcada que hubo unas horas se
 *  leía como unas montañas de color salmón detrás del titular (vídeo del pavo). */
const FANS = new Map<string, O | null>();
function lampFan(THREE: O, xs: number[], hx: number): O | null {
  const key = `${hx}|${xs.join()}`; if (FANS.has(key)) return FANS.get(key)!; FANS.set(key, null); if (typeof document === "undefined") return null;
  const w = 512, n = 160, cv = document.createElement("canvas"); cv.width = w; cv.height = n; const c = cv.getContext("2d") as CanvasRenderingContext2D | null, im = c?.createImageData?.(w, n); if (!c || !im?.data) return null;
  for (let j = 0; j < n; j++) for (let i = 0; i < w; i++) { const X = ((i + 0.5) / w - 0.5) * 2 * hx, h = ((j + 0.5) / n) * 3.4; let a = 0;
    for (const lx of xs) { const x = X - lx, d = Math.sqrt(x * x + 0.55 * h * h) / 2.3, u = Math.max(0, 1 - d); a = Math.max(a, u * u * (3 - 2 * u)); }
    const v = Math.round(255 * Math.min(1, a)), q = (j * w + i) * 4; im.data[q] = im.data[q + 1] = im.data[q + 2] = v; im.data[q + 3] = 255; }
  c.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(cv); FANS.set(key, t); return t;
}
function lightDarkRoom(A: O, k: O, p: KitPlace, z0: number, hx: number) {
  const { THREE } = A;
  if ((p as O).mood === "dark") return 0;
  const lum = (h: number) => { const c = new THREE.Color(h); return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; };
  const L = 0.6 * lum(hex(p.wall, 0xe8e0cc)) + 0.4 * lum(hex(p.floor, 0xd8c8a8));
  const dark = Math.min(1, Math.max(0, (0.42 - L) / 0.32));
  if (dark <= 0) return 0;
  k.s.add(new THREE.AmbientLight(0xfff0dc, 0.8 * dark));
  const ceil = p.ceilH ?? (p.size === "arena" ? 17 : p.deep ? 4.6 : 4.0), y = Math.min(ceil - 0.35, 3.6);
  const xs = [-hx * 0.55, 0, hx * 0.55], fan = lampFan(THREE, xs, hx);
  if (fan) { const c = new THREE.Color(hex(p.wall, 0xe8e0cc)), m = Math.max(c.r, c.g, c.b, 0.02); c.multiplyScalar(1 / m).lerp(new THREE.Color(0xffd9a0), 0.45);
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2 * hx, 3.4), new THREE.MeshBasicMaterial({ map: fan, color: c, transparent: true, opacity: 0.06 + 0.04 * dark, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    q.position.set(0, y - 0.1 - 1.7, z0 + 0.155); q.userData.air = true; q.userData.decor = true; k.s.add(q); }
  for (const x of xs) {
    const calm = has("clean_frame"), pl = new THREE.PointLight(0xffd9a0, (calm ? 4.4 : 5) * dark, 10, 1.4); pl.position.set(x, y - (calm ? 1.25 : 0.3), z0 + 1.6); k.s.add(pl);   // a treinta centímetros del techo, en un sitio oscuro el techo salía quemado (27-12-2026)
    if (above(p) || has("cel_look") && HOME_CEIL.test(p.desc ?? "") && !NOT_HOME.test(p.desc ?? "")) continue;   // en una casa cuelga su plafón (homeCeiling), no tres lámparas de taller; la luz, igual
    const g = k.group(x, y, z0 + 1.6); g.userData.air = true; g.userData.loose = true; g.name = "lámpara";
    k.cyl(0.012, 0.012, Math.max(0.05, ceil - y), 0x2a2a30, 0, (ceil - y) / 2, 0, g, 6);
    k.cyl(0.05, 0.26, 0.2, 0x2a2a30, 0, -0.05, 0, g, 16);
    const bulb = k.ball(0.07, 0xfff2c8, 0, -0.16, 0, g); bulb.material = A.T(0xfff2c8, 1.0);
  }
  return dark;
}

/** Pared con carácter (24-12-2026): las salas claras eran casi todas del mismo beige. Una pared pálida toma algo del color del cartel del sitio
 *  (la peluquería tira a rosa, la clínica a azul, la pizzería a rojo) sin dejar de ser clara; las que ya tienen color propio no se tocan. */
function wallTint(A: O, wall: number, sign: number | null): number {
  if (sign === null) return wall; const w = new A.THREE.Color(wall), c = new A.THREE.Color(sign), a = { h: 0, s: 0, l: 0 }, b = { h: 0, s: 0, l: 0 }; w.getHSL(a); c.getHSL(b);
  if (a.l < 0.62 || a.s > 0.62 || b.s < 0.25 || b.l > 0.93) return wall;
  return w.lerp(new A.THREE.Color().setHSL(b.h, Math.min(0.75, b.s), 0.62), a.s < 0.3 ? 0.42 : 0.28).getHex();
}
/** Cortinas de las casas: una por habitación (pared y suelo), para que sea la misma en todos los sitios de la historia. */
const UNDER_SILL = /^(plant|heart|mega_gift|figure|actor|balloon|trash_can|bench|chair|stool|armchair|sofa|table|desk_pc|rug|coat_rack|suitcase|candle_table|water_cooler|crib|bed|presents|family_table|holiday_table|date_table|school_desk)$/;   // más bajo que el alféizar (o tan fino que no tapa)
/** Con los brazos por dentro de la tela (la cortina de vestido, la colcha): a quien está quieto y de pie le salían las manos a través (30-12-2026). Se busca al dibujar: la pieza puede ir antes o después que él. */
const tuckArms = (k: O, near: (q: O) => boolean) => { let who: O[] | null = null; const hide = () => who!.forEach((r) => ((r.userData.arms ?? []) as O[]).forEach((a) => { if (a?.sh) a.sh.visible = false; })); k.ups.push(() => { if (who) return; who = []; ((k.s?.children ?? []) as O[]).forEach((q) => { if (near(q)) q.traverse((r: O) => { if (r.userData.quieto) who!.push(r); }); }); hide(); k.ups.push(hide); /* al final de la cola: después de que cada uno se coloque */ }); };
/** La cama vista desde arriba (`bed_top`): ni techo ni lámparas, que salían por encima del cabecero (30-12-2026). */
const above = (p: KitPlace) => p.props.some((q) => q[0] === "bed_top");
const HOME_CEIL = /living ?room|bedroom|kitchen|\bden\b|hotel room|nursery|dining room|front door|apartment|foyer|\bhome\b/i, NOT_HOME = /basement|garage|attic|warehouse|restaurant|bakery|office|school|nightclub|aisle|church|911|server|submarine|\bboat\b|\bbus\b|\bvan\b/i;
/** Quien va sentado dentro de un coche, con el coche detrás (Cabin.ts). Si en otro plano de ese mismo coche el guion cuelga algo en la pared («BOMB SQUAD»), en ninguno. */
function rideIn(k: O, p: KitPlace): void {
  const z = rideSeat(p); if (z === null || !k.s || KIT_PLACES.some((q) => q !== p && q.indoor && roomOf(q) === roomOf(p) && rideSeat(q) === null && RIDE.test(q.desc ?? ""))) return;
  const t = p.desc ?? "", g = k.group(0, 0, z); Object.assign(g.userData, { pieza: "fondo", fondo: true, decor: true, air: true }); rideShell(k, g, { wall: hex(p.wall, 0x5a5f70), hour: hourOf(p), scene: sceneOf(`${p.name} ${t}`, ""), seed: Math.abs(hex(p.wall, 0) * 7 + hex(p.floor, 0)) % 97, still: /parked|stopped|pulled over|waiting/i.test(t), police: /police|cop/i.test(t) });
}
/** VENTANAS ALTAS de la habitación (1-1-2027): con el techo a cuatro metros, por encima de la ventana y de las cabezas quedaba la pared lisa. Llegan a 2,87 m con el mismo alféizar si en ningún plano de esa habitación, en esa historia, hay
 *  un cuadro, un cartel o un mueble donde irían: todas altas o todas como estaban. */
const WIN = { low: 0.97, top: 2.27, high: 2.87 }, TALLS = new Map<string, boolean>(), roomOf = (p: KitPlace) => `${p.name.slice(0, 2)}|${p.wall}|${p.floor}`;
const unitsAt = (p: KitPlace, z0: number) => p.props.filter(([kind, x, z]) => z < z0 + 0.9 && Math.abs(x) < 3.2 && !(has("cel_look") && UNDER_SILL.test(kind))).map(([, x]) => x);
const windowsAt = (units: number[], v: number) => [-1, 1].flatMap((sd) => { const x = [v, ...(has("cel_look") && v < 1.6 ? [1.6] : []), 1.9].map((q) => q * sd).find((q) => !units.some((w) => Math.abs(w - q) < 1.1)); return x === undefined ? [] : [x]; });
function tallWindows(p: KitPlace): boolean {
  const shot = (q: KitPlace) => q.props.some((w) => w[0] === "plano"); if (!has("clean_frame") || !shot(p) || p.deep || p.size === "arena" || (p.ceilH ?? 4) < 3.4) return false;
  const busy = (q: KitPlace) => !!q.sign || windowsAt(unitsAt(q, -3.2), 1.28).some((x) => q.props.some(([kind, X, z, , o]) => kind === "wall_art" ? ((o as O)?.items ?? []).some((i: O) => Math.abs(X + i[1] - x) < 0.98 + i[3] / 2 && i[2] + i[4] / 2 > WIN.top && i[2] - i[4] / 2 < WIN.high + 0.28) : /panel|board|banner|sign|neon|_tv|screen|shelf|kitchen|cabinet|hood|marquee|loft|plates/.test(kind) /* lo ancho que va arriba */ && z < -1.2 && Math.abs(X - x) < 1.9)), key = roomOf(p);
  let ok = TALLS.get(key); if (ok === undefined) { ok = !KIT_PLACES.some((q) => q.indoor && roomOf(q) === key && shot(q) && homeWindows(q) && busy(q)); TALLS.set(key, ok); } return ok && !busy(p);
}
/** Casas que no pedían ventanas: ahora llevan las suyas (25-12-2026), que es por donde se ve si es de día, de noche o nieva. Los sitios hechos a medida (`dress: false`) se quedan como los pensó el guion. */
const homeWindows = (p: KitPlace) => p.windows ?? (has("cel_look") && !!p.indoor && !p.deep && (p as O).dress !== false && /living ?room|bedroom|nursery|home kitchen|dining room|hotel room|apartment|foyer/i.test(p.desc ?? "") && !NOT_HOME.test(p.desc ?? "") && !/haze|rgb|neon|split/i.test(p.desc ?? "") && !p.props.some((q) => q[0] === "night_window" || q[0] === "window"));
const HOME_ROOM = /living ?room|bedroom|kitchen|\bden\b|hotel room|nursery|attic|basement|hallway|front door|apartment|\bhome\b|\bhouse\b/i, NIGHT_ROOM = /\bnight\b|midnight|moonlit|\b(?:1[12]|[1-5]) ?a\.?m\b|\bdark\b/i;
const CURTAINS = [0xd8584a, 0x3f7fb8, 0xe0a83a, 0x4f9a68, 0x8a5fb0];
function build(A: O, p: KitPlace, name: string, z0: number, hx: number) {
  const { Kit, THREE } = A;
  freshPosters(); const k = new Kit(), deep = !!p.deep, winAt: number[] = []; let winTop = WIN.top; const glazed = homeWindows(p); if (glazed) k.s.userData.glazed = true;
  const L = p.light;
  if (p.indoor) {
    k.light(hex(L?.[0], 0xfff4e0), hex(L?.[1], 0xe8eef6), hex(L?.[2], 0x8a8478), 4, 9, 6, L?.[3] ?? 1.8);
    lightDarkRoom(A, k, p, z0, hx);
    const floorSize = [40, 30 + (-z0 - 3.2)] as const;
    const fl = A.flat(k, hex(p.floor, 0xd8c8a8), ...floorSize, 0, 0, -6 + (z0 + 3.2) / 2);
    if (p.floorTex) fl.material = A.tiles(p.floorTex[0], p.floorTex[1], p.floorTex[2], 16);
    const wall = wallTint(A, hex(p.wall, 0xe8e0cc), p.sign ? hex(p.sign[1], 0xe8e0cc) : null);
    // composición (pantalla vertical): de la pared del fondo solo se ven ±2,5 m; el centro lo tapa el personaje
    // lo bajo no quita la ventana (25-12-2026): una planta o un sofá delante dejaban el recibidor y la oficina abierta sin ninguna, con el sol en el suelo
    const wallUnits = unitsAt(p, z0);
    const free = (x: number) => !wallUnits.some((w) => Math.abs(w - x) < 1.1);
    // 24-12-2026: ventanas y cuadros iban a ±1,9 m, y de la pared del fondo solo se ven ±1,75 m con el protagonista en el centro: salía la mitad
    // de cada uno, cortada por el borde. Más adentro si hay sitio; en las salas hondas, a ±2,5 m (estaban a ±3,6: ni se veían).
    const near = (v: number) => windowsAt(wallUnits, v), high = !!glazed && tallWindows(p), winH = high ? WIN.high - WIN.low : 1.3, winY = high ? (WIN.high + WIN.low) / 2 : has("cel_look") && !deep ? 1.62 : 1.75; if (high) winTop = WIN.high;
    const winX = deep ? [-2.5, 2.5] : near(has("cel_look") ? 1.28 : 1.6);   // de la pared del fondo se ven ±1,55 m con el plano lleno: a ±1,6 salía menos de media ventana
    if (glazed) winAt.push(...winX);
    const wh = p.size === "arena" ? 18 : 10;   // sala enorme: la pared del fondo llega al techo alto
    const view = { scene: sceneOf(`${p.name} ${p.desc ?? ""}`, /office|clinic|hospital|store|shop|gym|bank|hotel|motel|station|court|school|class|lobby|\bbar\b|diner|restaurant|airport|studio|salon|police|firehouse/i.test(`${p.name} ${p.desc ?? ""}`) ? "office" : ""), seed: Math.abs(hex(p.wall, 0) * 7 + hex(p.floor, 0)) % 97 };   // qué se ve fuera: lo mismo siempre en la misma habitación
    if (glazed && winX.length) { const back = A.wallWithHoles(k, 2 * hx + 3, wh, z0, wall, winX.map((x) => [x, winY, deep ? 1.5 : 1.3, winH]), undefined,
      /\b(living ?room|bedroom|den|nursery|dining ?room|hotel|home|house|grandma|apartment|lounge)\b/i.test(p.desc ?? "") && !/office|kitchen|firehouse|white house/i.test(p.desc ?? "") ? CURTAINS[Math.abs(Math.round(hex(p.wall, 0) * 7 + hex(p.floor, 0))) % CURTAINS.length] : undefined, /christmas|snow|santa|winter/i.test(p.desc ?? ""), view);
      // de noche, por la ventana se ve la noche (25-12-2026: «dark kitchen at midnight, moonlit window» con sol y césped)
      if (has("cel_look") && /\bnight\b|midnight|moonlit|\b(1[12]|[1-5]) ?a\.?m\b/i.test(p.desc ?? "") && !p.props.some((q) => q[0] === "night_window")) winX.forEach((x, i) => { const g = k.group(x, 0, z0 + 0.08); g.userData.air = true; nightWindow(k, g, { hole: true, ...(high ? { tall: [winY, winH] as [number, number] } : {}), snow: /christmas|snow|santa|winter/i.test(p.desc ?? ""), scene: view.scene, seed: view.seed + i }); });
      // 24-12-2026: las salas CON ventanas se quedaban sin acabado y su suelo llevaba la textura de la calle (tierra con manchas de dos metros, losas de hormigón con grietas)
      if (has("clay_depth") && !p.floorTex && (fl.material as O).isMeshStandardMaterial && back && (back.material as O).isMeshStandardMaterial) finishPlainRoom(back, fl, hex(p.floor, 0xd8c8a8), 2 * hx + 3, wh, floorSize[0], floorSize[1], `${p.name} ${p.desc ?? ""}`);
      else if (has("cel_look") && p.floorTex && back && (back.material as O).isMeshStandardMaterial) finishWall(back, 2 * hx + 3, wh, `${p.name} ${p.desc ?? ""}`);
    } else {
      const back = k.box(2 * hx + 3, wh, 0.3, wall, 0, wh / 2, z0, 0.05);
      const finish = has("clay_depth") ? roomFinish(p) : undefined;
      if (finish) {
        finishRoom(finish, back, fl, 2 * hx + 3, wh, A.ROOMS[name].ceil, floorSize);
      } else if (has("clay_depth") && !p.floorTex && p.size !== "arena" && (fl.material as O).isMeshStandardMaterial && (back.material as O).isMeshStandardMaterial) {
        // sin acabado propio: suelo de madera/baldosa/linóleo/moqueta y pared con matices y friso (Ground.ts, 20-12-2026)
        finishPlainRoom(back, fl, hex(p.floor, 0xd8c8a8), 2 * hx + 3, wh, floorSize[0], floorSize[1], `${p.name} ${p.desc ?? ""}`);
      } else if (has("cel_look") && p.floorTex && p.size !== "arena" && p.finish !== "plain" && (back.material as O).isMeshStandardMaterial) finishWall(back, 2 * hx + 3, wh, `${p.name} ${p.desc ?? ""}`);
    }
    k.box(2 * hx, 0.14, 0.04, A.shade(wall, 0.7), 0, 0.07, z0 + 0.17, 0.005);   // rodapié
    if (k.s) k.s.userData.wallZ = z0;   // para `nearHim`
    if (!deep) {   // la pared nunca lisa: cuadros y un reloj donde no hay ventana ni mueble alto
      const lived = has("cel_look") && (!!roomKind(roomText(p)) || nowhere(`${p.name} ${p.desc ?? ""}`));   // la cuelga WallLife después de los muebles (25-12-2026)
      const seen = wallView({ z0, stand: (A.CAMS[name] as { stand?: number } | undefined)?.stand ?? 0.8 }), pics = lived || (p as { life?: boolean }).life === false ? [] : near(has("cel_look") ? 0.67 * seen.half : 1.45).filter((x) => !(glazed && winX.some((q) => Math.sign(q) === Math.sign(x))));
      const art = ["#8ac0e0", "#f2c84a", "#e88a6a", "#9ad08a"];
      pics.forEach((x, i) => { const f = k.group(x, has("cel_look") ? seen.top - 0.385 : 1.8, z0 + 0.17); f.name = "cuadro"; f.userData.air = true; f.userData.wallSign = true; k.box(1.0, 0.75, 0.05, 0x5a3a24, 0, 0, 0, 0.01, f); const pc = A.label(k, [""], 0.86, 0.6, art[(i + p.name.length) % 4], "#000", 0, 0, 0); pc.removeFromParent(); pc.position.set(0, 0, 0.03); f.add(pc); if (has("clay_depth")) paintPlate(pc, art[(i + p.name.length) % 4], p.name.length * 3 + i, `${p.name} ${p.desc ?? ""}`); });
      if (!lived && free(0) && !p.sign && (p as { life?: boolean }).life !== false) { const ck = k.group(0, 2.35, z0 + 0.17); ck.name = "reloj"; ck.userData.air = true; ck.userData.wallSign = true; if (has("cel_look")) hangClock(k, ck, p.name.length); else { k.cyl(0.22, 0.22, 0.05, 0xffffff, 0, 0, 0, ck, 20).rotation.x = Math.PI / 2; k.box(0.02, 0.14, 0.01, 0x1d1d22, 0, 0.05, 0.03, 0.002, ck); k.box(0.1, 0.02, 0.01, 0x1d1d22, 0.04, 0, 0.03, 0.002, ck); } }
    }
    if (p.sign) {
      const x = p.signX ?? 0, y = p.signY ?? (deep ? 3.1 : 2.55);
      const w = Math.min(4, 0.6 + p.sign[0].length * 0.3);
      if (has("clay_depth")) {
        const panel = shopSign(p.sign, signWidth(w, x, y, glazed ? winX : []), signLayout(p.props));
        panel.position.set(x, y, z0 + 0.16);
        k.s.add(panel);
        k.focus = k.solid(panel, "sign"); panel.userData.wallSign = true;   // Toon3D lo quita cuando cae detrás del titular
        Object.assign(panel.userData, { placeSign: true, texto: p.sign[0], tw: panel.geometry.boundingBox?.max?.x ? 2 * panel.geometry.boundingBox.max.x : w, th: 0.6 });
      } else k.focus = A.label(k, [p.sign[0]], w, 0.6, p.sign[1], p.sign[2], x, y, z0 + 0.16);
    }
  } else {
    // la calle descrita de noche tenía el cielo oscuro y la luz del mediodía (25-12-2026): ahora lleva la luz de la noche, y su suelo, que ya venía pintado de oscuro, sube para no quedarse en negro
    const dusky = has("cel_look") && !!p.sky && /\bnight\b/i.test(p.desc ?? "") && ownMode(p.sky[0], p.sky[1]) === "night", up = (c: number) => { if (!dusky) return c; const q = new THREE.Color(c), h = { h: 0, s: 0, l: 0 }; q.getHSL(h); return h.l < 0.46 ? q.setHSL(h.h, h.s * 0.7, 0.46 - (0.46 - h.l) * 0.22).getHex() : c; };
    if (dusky) k.s.userData.noche = "sky"; const gnd = up(softGreen(hex(p.ground, 0x7cc95a))); k.light(); k.ground(gnd);
    const says = (q: Spot) => `${saysOf(q)}${BARRIO(q) ? " neighborhood" : ""}`, mates = sameSpot(p.name, p.desc), lands = mates.map((q) => farKind(says(q))), land = common(lands), own = says(p as Spot);   // el paisaje y las nubes, los mismos en todos los planos de este sitio
    A.skyDome(k, p.sky?.[0] ?? "#5aa8e8", p.sky?.[1] ?? "#dff1ff", true, { text: farKind(own) === land ? own : says(mates[lands.indexOf(land)]), ground: gnd, seed: spotSeed(p.name) });
    if (p.floor) { const fl = A.flat(k, up(hex(p.floor, 0x9a9a9e)), 90, 60, 0, 0.008, -12);   // explanada (plaza, pista…) hasta detrás de la cámara
      if (/cruise ?ship|\b(deck|dock|pier|boardwalk)\b/i.test(`${name} ${String(p.desc ?? "").split(/[,:]/)[0]}`) && floorKind(hex(p.floor, 0x9a9a9e)) === "wood") deckFloor(fl, 90, 60); }
    // cartel del sitio: Toon3D.fitPole lo mete en plano (a x −4,6 no salía casi nunca en el central)
    if (p.sign) { const sx = p.signX ?? -4.6; const g = k.solid(k.group(sx, 0, -5.4), "pole"); if (p.signX === undefined || p.name === "motel") g.userData.poleSign = true; [-0.9, 0.9].forEach((xx) => k.box(0.16, 2.8, 0.1, 0x6a6e76, xx, 1.4, 0, 0.02, g));
      k.box(2.8, 0.85, 0.12, 0x3a3a40, 0, 3.1, 0, 0.02, g); k.focus = A.label(k, [p.sign[0]], 2.6, 0.7, p.sign[1], p.sign[2], sx, 3.1, -5.33); g.userData.placeSign = true; k.focus!.removeFromParent(); k.focus!.position.set(0, 3.1, 0.07); g.add(k.focus!); }
  }
  // la casa que el guion describe de noche («dark kitchen at 3 AM», «living room at night») se ve de noche sin pedirlo (25-12-2026): salía con la luz de las cuatro de la tarde
  if (p.indoor && has("cel_look") && HOME_ROOM.test(p.desc ?? "") && NIGHT_ROOM.test(p.desc ?? "") && !/party|neon|rgb|purple|haze|studio|infomercial|swat|cops/i.test(p.desc ?? "")) k.s.userData.noche = /\bdark\b|moonlit|asleep|lights? (?:off|out)/i.test(p.desc ?? "") ? "dark" : "lamp";
  ROOM = p.indoor ? { z0, hx, win: winAt, cloth: CURTAINS[Math.abs(Math.round(hex(p.wall, 0) * 3 + hex(p.floor, 0))) % CURTAINS.length], snow: /christmas|snow|santa|winter|blizzard/i.test(p.desc ?? ""), seed: [...`${String(p.name).slice(0, 2)}|${p.wall}|${p.floor}`].reduce((q, c) => (q * 31 + c.charCodeAt(0)) >>> 0, 7), desc: String(p.desc ?? "") } : null; SNOWY = !p.indoor && surfaceOf(`${p.name} ${p.desc ?? ""}`, false, hex(p.ground, 0x7cc95a), p.floor ? hex(p.floor, 0x9a9a9e) : undefined) === "snow";
  PLACE = `${p.name} ${p.desc ?? ""}`;   // las pantallas echan lo que toca en este sitio
  lookFrom(p.props);   // desde dónde se mira (View.ts)
  const byHand = p.props.some((q) => q[0] === "plano"), tuck = !byHand && !!p.indoor && !deep && !p.size && hx > 2.8;
  // la cámara y cada cosa, colocadas a mano (`plano`): ni se aparta a nadie de delante de un cartel, ni se arrima, ni se corre el cartel (26-12-2026: el parquímetro y él, fuera de cuadro)
  const fixed = ASIDE.get(name), made: Placed[] = [], acts: ((t: number) => void)[] = [], late: ((t: number) => void)[] = [] /* lo que va cogido a alguien (la correa) se mueve después que él: iba donde estaba en el fotograma dibujado antes, y cada pestaña del navegador dibuja uno de cada tantos (1-1-2027) */, sight = !byHand && !fixed && k.s?.children && A.baseCam ? sightOf(A, name) : undefined;
  // en una sala honda (gimnasio, museo, vestíbulo…) la mitad de lo suyo estaba a ±4–6 m y el plano vertical enseña ±2,3 en medio y ±3,5 al fondo: se veía la pared y un banco del
  // relleno. Lo que cae fuera entra hasta que se ve entero (25-12-2026); lo pegado a las paredes de los lados se queda en su pared.
  const stand0 = (A.CAMS[name]?.stand as number | undefined) ?? 0.8, pull = !byHand && !!p.indoor && deep && !p.size && hx > 2.8 && has("cel_look") && (p as O).dress !== false, seenAt = (z: number) => (1.6 * (8.45 + stand0 - z)) / 8.45;
  for (const pr of tuck || pull ? [...p.props].sort((a, b) => Math.abs(a[1]) - Math.abs(b[1])) : byHand && has("clean_frame") ? (pairUp(oneCloth(onTables(onBenches(tuckBeds(p.props as never))))) as typeof p.props) /* en la cama, tapado (Footing.ts) */ : p.props) {   // primero lo del centro, luego los lados
    const [kind, x, z, ry, o1] = pr;
    const f = PROPS[kind];
    if (!f) throw new Error(`${name}: objeto «${kind}» no existe en el kit (KitSets.ts → PROPS)`);
    const o = kind === "plant" ? { v: Math.abs(Math.round(x * 7 + z * 3)) % 3, ...(o1 ?? {}) } : o1;   // la misma planta aunque se arrime (su tamaño ya está medido)
    const X = fixed ? fixed.get(pr) ?? x : tuck && Math.abs(x) >= 2.2 && z > z0 && z < -0.9 && !o?.stay ? tuckIn(A, k, f, x, z, ry ?? 0, o ?? {}, z0, sight) : pull && Math.abs(x) >= 1.8 && z > z0 && z < -0.9 && Math.abs(ry ?? 0) < 1.2 && !o?.stay ? tuckIn(A, k, f, x, z, ry ?? 0, o ?? {}, z0, sight, seenAt(z)) : x;   // en vertical solo se ven ±2 m: lo propio del sitio, arrimado al centro
    const Z = kind === "neon" && p.indoor && !ry && z - z0 < 0.32 ? z0 + 0.3 : z;   // colgado de la pared, no dentro de ella (salía a rayas)
    const n0 = k.s?.children?.length ?? 0;
    const up0 = k.ups?.length ?? 0; withFaceLife(k, Math.round(x * 7 + z * 13), () => lettered(kind, o, () => f(A, k, X, Z, ry ?? 0, o ?? {})) /* lo que escriba, con su letra (Letters.ts) */, BEAT); if (byHand && kind !== "actor") (k.ups.slice(up0) as O[]).forEach((u) => { u.pieza = true; }); /* lo que mueve una pieza, no alguien (Toon3D.mergeStatic) */ if (kind === "actor") acts.push(...k.ups.slice(up0)); else if (has("clean_frame") && (typeof o?.hold === "string" || typeof o?.collar === "string")) late.push(...k.ups.splice(up0));
    if (k.s?.children) { const objs = k.s.children.slice(n0); (objs as O[]).forEach((q) => { q.userData.pieza = kind; if (has("cine_look")) padPiece(kind, q as never); const po = pr[4] as O | undefined; if (kind === "actor" && po?.who) q.userData.quien = String(po.who); /* solo para el ensayo */ if (po?.free) q.userData.free = true; /* flota porque sí (Clutch.ts) */ if (po?.near !== undefined) { q.userData.of = po.of; q.userData.who = po.who; }
        if (byHand && kind !== "actor" && kind !== "plano" && !q.userData.loose) { const B = plainBox(q as never), w = B.isEmpty() ? 99 : B.max.x - B.min.x, d = B.max.z - B.min.z; if (w < 0.9 && d < 0.9 || d < 0.16 && w < 3 && B.max.y - B.min.y < 0.95) { q.userData.loose = true; flatSign(q as never); /* medido aquí, antes de fundir: después, la cuerda va en la misma malla que las chinchetas */ } } });   /* `loose`: lo pequeño y los letreros planos se funden cada uno por su lado; con el resto del sitio, al bajar el rótulo de una boca se quedaba atrás el bloque rojo (Framing.chinsFree) */   /* con lo que es, para los cortes (Named.starsOf) */ made.push({ pr, x: X, objs }); }
  }
  k.ups?.push(...late);
  if (sight) {   // nada delante de un cartel: si algo lo tapa, se monta otra vez con esa pieza a un lado
    const xs = new Map<unknown, number>(made.map((m) => [m.pr, m.x])), moved = stepAside(A, name, made, p.indoor ? hx - 0.2 : 9);
    ASIDE.set(name, xs); if (moved.size) { moved.forEach((x, pr) => xs.set(pr, x)); return build(A, p, name, z0, hx); }
  }
  if (k.s) k.s.userData.wallWins = p.indoor ? winAt : [];   // para correr los letreros sin pisarlas (Tidy.wholeSigns)
  if (!byHand && has("tight_frame") && k.s?.children && A.baseCam) seatSigns(A, k, name, made, { z0, hx, indoor: !!p.indoor, win: winAt, top: winTop }, p.indoor && p.sign && has("clay_depth") ? { text: p.sign[0], make: (w) => shopSign(p.sign!, w, signLayout(p.props), 2) } : undefined);
  // relleno automático si la franja que se ve detrás del protagonista está pobre (19-12-2026)
  const cam = A.CAMS[name] as { stand: number; pos?: [number, number, number] };
  if (p.indoor && p.sign && k.focus?.userData.kind === "sign") clearSign(A, k, k.focus, cam?.pos ?? [0, 1.5, (cam?.stand ?? 0.8) + 7]);
  if (p.indoor) hideBehind(A, k, z0, cam?.pos ?? [0, 1.5, 8.5]);
  if (byHand && has("clean_frame")) { turnCamera(k, p, made); rideIn(k, p); stage(A, k, PROPS, p, made, winAt, winTop); dressGround(k, p, made); /* el suelo de fuera (Turf.ts) */ }   // lo de detrás de los sitios puestos a mano (30-12-2026): antes de colgar los cuadros, para que no caigan detrás de un mueble
  dress(A, k, PROPS, p as unknown as { name: string; desc: string; dress?: boolean; props: unknown[]; windows?: boolean }, { indoor: !!p.indoor, hx, z0, stand: cam?.stand ?? 0.8 });
  if (p.indoor && k.s) for (const o of [...k.s.children] as O[]) if (o.name === "cuadro") clearSign(A, k, o, cam?.pos ?? [0, 1.5, 8.5]);   // ni un cuadro asomando por debajo del menú
  if (p.indoor) hideBehind(A, k, z0, cam?.pos ?? [0, 1.5, 8.5]);
  if (!p.indoor && k.s && has("cel_look")) { const text = `${p.name} ${p.desc ?? ""}`; k.s.userData.vida = streetLife(A, k, p as unknown as { name: string; desc?: string; life?: boolean }, text, surfaceOf(text, false, hex(p.ground, 0x7cc95a), p.floor ? hex(p.floor, 0x9a9a9e) : undefined), spotSeed(p.name) % 9973, { pos: cam?.pos, stand: cam?.stand ?? 0.8 }, A.baseCam ? A.baseCam(name) : undefined); }   // coches al fondo, mariposas, ardilla, luciérnagas y globo (25-12-2026)
  if (SNOWY && k.s) snowCaps(k);   // coches, bancos, vallas, letreros y árboles también con nieve
  if (byHand && has("clean_frame") && k.s) { const keep = { ...BEAT }, say = { ...VOICE }; lowerSeats(k.s, (u) => { Object.assign(BEAT, { bt: u, on: false, marks: [], open: 0 }); Object.assign(VOICE, { now: u, start: 0, list: null, turns: null }) /* sin voz: el mismo mueble lo monte la máquina que lo monte */; k.ups.forEach((f: (t: number) => void) => f(u)); }); Object.assign(BEAT, keep); Object.assign(VOICE, say); }   // el sofá, a la altura de quien se sienta (SitFit.ts)
  if (byHand && has("clean_frame") && k.s) { const keep = { ...BEAT }, say = { ...VOICE }; Object.assign(BEAT, { bt: 0.3, on: false, marks: [], open: 0 }); Object.assign(VOICE, { now: 0.3, start: 0, list: null, turns: null }); k.ups.forEach((f: (t: number) => void) => f(0.3)); standOn(k.s); layDown(k.s); if (k.s.userData.tirones) k.ups.push(() => haulPass(k.s)); if (tugPairs(k.s).length) k.ups.push(() => tugPass(k.s)); underRoof(k.s); { const v = VIEW.at[0]; if (v) shoulders(k.s, new A.THREE.Vector3(v.x + v.d * Math.cos(v.pitch) * Math.sin(v.ry), v.y + v.d * Math.sin(v.pitch), v.z + v.d * Math.cos(v.pitch) * Math.cos(v.ry))); } openLegs(k.s); pinChest(k.s); /* la chapa, cosida a la camisa (Worn.ts) */ Object.assign(BEAT, keep); Object.assign(VOICE, say); }   // sobre la tarima y bajo el techo del coche (Footing.ts)
  if (byHand && has("clean_frame") && k.s) { const n1 = k.ups.length; inHands(k);   // lo que alguien tiene delante, en sus manos (Clutch.ts)
    if (VIEW.on && VIEW.at.length && VIEW.at.every((v) => Math.abs(v.ry - VIEW.at[0].ry) < 0.3 && Math.abs(v.pitch) < 0.6)) { const v = VIEW.at[0]; k.s.userData.ojo = new THREE.Vector3(v.x + v.d * Math.cos(v.pitch) * Math.sin(v.ry), v.y + v.d * Math.sin(v.pitch), v.z + v.d * Math.cos(v.pitch) * Math.cos(v.ry)); }   // desde dónde se mira: ninguna mano delante de la cara de otro (Clear.offFace)
    armSense(k, [...acts, ...k.ups.slice(n1)]); const P = atMouths(k.s); if (P) k.ups.push(P); }
  if (byHand && k.s && has("clean_frame")) backdrops(k.s, VIEW.at[0], !VIEW.cast.length);   // la fachada, la pared del banco o la calle, con línea de fondo y no de personaje (Tidy.ts)
  if (p.indoor && k.s && has("clean_frame")) { const B = new A.THREE.Box3(); if (made.some((m) => m.objs.some((q: O) => { B.setFromObject(q); return !B.isEmpty() && B.max.z < z0 - 0.2 && B.max.y > 0.9 && B.min.z > -40; }))) (k.s.children as O[]).forEach((q) => { if (q.name === "cristal_day") q.visible = false; }); }   // algo de la historia, al otro lado del cristal: se tiene que ver
  if (k.s && has("clean_frame")) sharpen(k.s);   // cada dibujo, con los puntos que ocupa en pantalla (Sharp.ts)
  if (k.s?.children) listPieces(A, k);
  if (k.s) k.s.userData.desc = p.desc ?? "";   // para lo que asoma por delante (Fore.ts)
  if (k.s && byHand) k.s.userData.guion = (JSON.stringify(p.props).match(/"[^"]*[A-Z][^"]*"/g) ?? []).join(" ").toUpperCase();   // lo que ha escrito el guion en sus carteles: eso no se quita (Words.ts)
  SENSE.off = true; try { return A.camera(k, name); } finally { SENSE.off = false; }   // al montar se mira el sitio en momentos sueltos, para saber qué no se mueve
}

const faceOf = (A: O, o: O) => { let h = o.userData.cara as O | undefined; const at = new A.THREE.Vector3(); if (!h) o.traverse((q: O) => { if (!h && q.userData.head) { h = q; at.set(0, 0.32, 0.15); } }); return h?.localToWorld(at); };
/** Qué hay en el sitio y dónde, antes de fundir las mallas: para colocar la cámara según lo que nombra el titular (Named.ts). */
function listPieces(A: O, k: O) {
  k.s.updateMatrixWorld(true); const out: O[] = [];
  for (const o of k.s.children as O[]) { const kind = o.userData.pieza ?? o.userData.kind; if (!kind || o.userData.near || o.userData.onlyInsert || o.userData.plane || o.userData.dome) continue; const box = new A.THREE.Box3().setFromObject(o); if (!box.isEmpty()) out.push({ kind: String(kind), box, own: !!o.userData.pieza, obj: o, face: faceOf(A, o) }); }
  k.s.userData.piezas = out;
}
/** NADA DELANTE DE UN CARTEL (24-12-2026, repaso entero del motor). Medido con rayos en los 546 sitios (`tools/sign_view.mjs`): en 90 algo
 *  tapaba un texto —el carrito de maletas se comía el «ONE» de «ALASKA ONE WAY», la mesa media cara del póster—, y el texto suele ser el chiste.
 *  Con la cámara del plano base, la pieza que tapa más de un 6 % de un cartel de verdad se aparta hacia fuera lo justo, si allí cabe y se
 *  sigue viendo. Se mide una vez por sitio; el sitio se vuelve a montar con la pieza ya en su lugar (lo que se mueve se mueve desde ahí). */
type Placed = { pr: unknown; x: number; objs: O[] };
type Rect = { u0: number; u1: number; v0: number; v1: number; d: number };
type Part = { b: O; r: Rect };
export const ASIDE = new Map<string, Map<unknown, number>>();
/** Lo que se ve de una pieza desde el plano base: sus trozos y sus carteles como rectángulos de pantalla (de −1 a 1) con su distancia. */
function sightOf(A: O, name: string) {
  const { THREE } = A, cam = A.baseCam(name), eye = cam.position, half = Math.tan((cam.fov * Math.PI) / 360) * cam.aspect;
  const rect = (pts: O[]): Rect => { const q = pts.map((v) => { const d = v.distanceTo(eye), n = v.clone().project(cam); return { u: n.x, v: n.y, d }; }); return { u0: Math.min(...q.map((e) => e.u)), u1: Math.max(...q.map((e) => e.u)), v0: Math.min(...q.map((e) => e.v)), v1: Math.max(...q.map((e) => e.v)), d: Math.min(...q.map((e) => e.d)) }; };
  const corners = (b: O, dx = 0) => [b.min.x + dx, b.max.x + dx].flatMap((x: number) => [b.min.y, b.max.y].flatMap((y: number) => [b.min.z, b.max.z].map((z: number) => new THREE.Vector3(x, y, z))));
  const parts = (objs: O[]): Part[] => { const out: Part[] = []; objs.forEach((o) => { o.updateMatrixWorld(true); o.traverse((q: O) => { if (!q.isMesh || q.userData.plane || !q.visible || (q.parent?.isMesh && q.geometry === q.parent.geometry) || (q.material?.transparent && (q.material.opacity ?? 1) < 0.5)) return; const b = new THREE.Box3().setFromObject(q); if (!b.isEmpty()) out.push({ b, r: rect(corners(b)) }); }); }); return out; };
  /** carteles de verdad (0,85 m o más, de cara y casi enteros en el cuadro) */
  const signs = (objs: O[]): Rect[] => { const out: Rect[] = []; objs.forEach((o) => { o.updateMatrixWorld(true); o.traverse((q: O) => { if (typeof q.userData.texto !== "string" || q.userData.texto.trim().length < 3 || q.userData.noInk) return; const [gw, gh] = plate(q), sc = q.getWorldScale(new THREE.Vector3()); if (gw * sc.x < 0.85) return;
    const nrm = new THREE.Vector3(0, 0, 1).transformDirection(q.matrixWorld), c = q.getWorldPosition(new THREE.Vector3()); if (nrm.dot(eye.clone().sub(c).normalize()) < 0.6) return;
    const r = rect([[-1, -1], [1, 1], [-1, 1], [1, -1]].map(([a, b]) => q.localToWorld(new THREE.Vector3(a * gw * 0.47, b * gh * 0.42, 0)))); if (Math.min(r.u1, 1) - Math.max(r.u0, -1) > 0.6 * (r.u1 - r.u0) && r.v1 < 1.02) out.push(r); }); }); return out; };
  /** trozos que quedan por delante de un cartel y, de 65 puntos del cartel, cuántos tapan (más de 3 = un 6 %) */
  const before = (r: Rect, ps: Rect[]) => ps.filter((q) => q.d < r.d - 0.1 && q.u1 > r.u0 && q.u0 < r.u1 && q.v1 > r.v0 && q.v0 < r.v1);
  const covers = (r: Rect, ps: Rect[]) => { const f = before(r, ps); let hit = 0; if (f.length) for (let a = 0; a < 13; a++) for (let b = 0; b < 5; b++) { const u = r.u0 + ((a + 0.5) / 13) * (r.u1 - r.u0), v = r.v0 + ((b + 0.5) / 5) * (r.v1 - r.v0); if (f.some((q) => u > q.u0 && u < q.u1 && v > q.v0 && v < q.v1)) hit++; } return hit; };
  return { rect, corners, parts, signs, before, covers, eye, half };
}
function stepAside(A: O, name: string, made: Placed[], xMax: number): Map<unknown, number> {
  const { THREE } = A, S = sightOf(A, name), out = new Map<unknown, number>();
  const all = made.map((m) => { const parts = S.parts(m.objs), box = new THREE.Box3(); parts.forEach((q) => box.union(q.b)); return { ...m, box, parts }; }), signs = all.flatMap((m, i) => S.signs(m.objs).map((r) => ({ i, r })));
  for (const { i, r } of signs) all.forEach((m, j) => { if (j === i || out.has(m.pr) || m.box.isEmpty()) return; const rs = m.parts.map((q) => q.r); if (S.covers(r, rs) < 4) return;
    const front = S.before(r, rs), lo = Math.min(...front.map((q) => q.u0)), hi = Math.max(...front.map((q) => q.u1)), D = S.eye.z - (m.box.min.z + m.box.max.z) / 2, right = (lo + hi) / 2 > (r.u0 + r.u1) / 2, dx = (right ? r.u1 + 0.03 - lo : r.u0 - 0.03 - hi) * S.half * D;
    if (Math.abs(dx) > 1.5 || Math.abs(m.x + dx) < Math.abs(m.x) - 0.05) return;   // hacia fuera; más de metro y medio sería otro sitio
    const nb = m.box.clone().translate(new THREE.Vector3(dx, 0, 0)); if (nb.max.x > xMax || nb.min.x < -xMax) return;
    const w = S.rect(S.corners(nb)), seen = Math.min(w.u1, 1) - Math.max(w.u0, -1); if (seen < Math.min(0.3 * (w.u1 - w.u0), 0.35)) return;   // que se siga viendo
    if (all.some((o, q) => q !== j && !o.box.isEmpty() && o.box.intersectsBox(nb.clone().expandByScalar(-0.02)) && !o.box.intersectsBox(m.box))) return;
    const moved = m.parts.map((q) => S.rect(S.corners(q.b, dx))); if (signs.some((g) => g.i !== j && g.i !== i && S.covers(g.r, moved) >= 4)) return;   // ni que tape otro cartel
    out.set(m.pr, +(m.x + dx).toFixed(2)); });
  return out;
}

/** Ancho y alto de la chapa de un letrero. */
const plate = (q: O): [number, number] => [q.userData.tw ?? q.geometry.parameters?.width ?? 1, q.userData.th ?? q.geometry.parameters?.height ?? 0.5];
/** CADA CARTEL, DONDE SE LEE (24-12-2026, repaso entero del motor). El cartel del sitio colgaba a 2,55 m (3,1 en las salas hondas y en los postes de la
 *  calle): en el plano cae justo detrás del titular, así que en 153 sitios no se leía nunca, y el nombre del sitio suele ser medio chiste. Ahora
 *  cada cartel colgado (el del sitio, un neón, un póster) prueba alturas, lados y, si es ancho, tamaños, y se queda donde más se lee: debajo del
 *  titular, dentro del cuadro, sin una pieza delante, sin pisar una ventana ni un mueble, y fuera de los sitios donde se pone él (casi
 *  siempre a la izquierda del centro). Si ya se lee, no se mueve. Se calcula una vez por sitio y siempre sale lo mismo. */
const STANDS: [number, number][] = [[0.3, 0.5], [0.45, 0.35], [0.7, 0.15]];   // dónde se coloca él (x en pantalla) y cuántas veces
type Seat = [number, number, number, number?];   // de lado, de alto, tamaño y, si va en dos renglones, el ancho de la placa nueva
const SEATS = new Map<string, Map<number, Seat>>();
export const signSeats = (name: string) => SEATS.get(name);
function seatSigns(A: O, k: O, name: string, made: Placed[], room: { z0: number; hx: number; indoor: boolean; win: number[]; /** hasta dónde llegan las ventanas */ top?: number }, two?: { text: string; make: (w: number) => O }) {
  const { THREE } = A; let main = (k.s.children as O[]).find((o) => o.userData.placeSign) ?? null;
  const put = (objs: O[], [dx, dy, sc, w2]: Seat, isMain: boolean) => objs.forEach((o) => {
    if (isMain && w2 && two) { const n = two.make(w2); n.position.copy(o.position); n.userData = { ...o.userData, tw: w2, th: signHeight(2) }; k.s.remove(o); k.s.add(n); if (k.focus === o) k.focus = n; main = n; o = n; }
    if (isMain) { o.position.x += dx; o.position.y += dy; o.scale.multiplyScalar(sc); return; }
    const w = new THREE.Group(); if (sc !== 1) { const m = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()); w.scale.set(sc, sc, 1); dx += m.x * (1 - sc); dy += m.y * (1 - sc); } w.position.set(dx, dy, 0); w.userData = { ...o.userData }; ["texto", "tw", "th", "sign"].forEach((q) => delete w.userData[q]); ["kind", "wallSign"].forEach((q) => delete o.userData[q]); w.name = o.name; k.s.remove(o); w.add(o); k.s.add(w); });   // envuelta: si la pieza se mueve sola, sigue moviéndose desde aquí
  const known = SEATS.get(name), seat = known ?? new Map<number, Seat>(); if (!known) SEATS.set(name, seat);
  if (!known) {
    k.s.updateMatrixWorld(true);
    const S = sightOf(A, name), cam = A.baseCam(name), me = A.personWorld(name, 0.5, 0.33, 0, 0), at = (y: number) => new THREE.Vector3(me.X, y, me.Z).project(cam), hd = at(1.36), rv = at(1.74).y - hd.y, ru = rv * 1.12 * 16 / 9, feet = at(0).y;
    const hid = (u: number, v: number) => STANDS.reduce((a, [fx, w]) => { const du = u - hd.x - (fx - 0.5) * 2; return a + (Math.hypot(du / ru, (v - hd.y) / rv) < 1 || (v < hd.y && v > feet && Math.abs(du) < 0.95 * ru) ? w : 0); }, 0);
    const hull = (ps: Part[]) => { const b = new THREE.Box3(); ps.forEach((q) => b.union(q.b)); return b; };
    const airy = has("clean_frame"), TOP = 1 - 2 * (airy ? 500 : 672) / 1920 /* pantalla limpia: sin titular, el cartel puede ir por encima de las cabezas */, pieces = made.map((m) => ({ objs: m.objs, parts: S.parts(m.objs) }));
    const wins = room.win.map((x) => { const b = new THREE.Box3(new THREE.Vector3(x - 0.86, 0.95, room.z0), new THREE.Vector3(x + 0.86, (room.top ?? WIN.top) + 0.28, room.z0 + 0.35)); return { b, r: { ...S.rect(S.corners(b)), d: 1e9 } }; });
    const text = (objs: O[]) => { const out: O[] = []; objs.forEach((o) => o.traverse((q: O) => { if (q.isMesh && typeof q.userData.texto === "string" && q.userData.texto.trim().length > 1 && !q.userData.noInk) out.push(q); })); return out; };
    const jobs = [...(main ? [{ i: -1, objs: [main], parts: S.parts([main]) }] : []), ...pieces.map((q, i) => ({ i, ...q }))].filter((j) => { if (!text(j.objs).length) return false; if (j.i < 0) return true;
      const b = hull(j.parts); return room.indoor && !b.isEmpty() && b.min.y > 0.6 && b.min.z < room.z0 + 0.7; });
    let whole: O[] | undefined;   // cada pieza entera: un poste no se mete en el hueco de un puesto
    for (const j of jobs) {
      const pole = j.i < 0 && !room.indoor, box = hull(j.parts), o0 = j.objs[0], c = pole ? new THREE.Vector3(o0.position.x, 0, o0.position.z) : box.getCenter(new THREE.Vector3());
      const pts = text(j.objs).filter((q) => new THREE.Vector3(0, 0, 1).transformDirection(q.matrixWorld).z > 0.5).flatMap((q) => { const [w, h] = plate(q); return [...Array(11)].flatMap((_, a) => [-0.36, 0, 0.36].map((b) => q.localToWorld(new THREE.Vector3(((a + 0.5) / 11 - 0.5) * 0.92 * w, b * h, 0)))); }); if (!pts.length) continue;
      const rest = [...pieces.filter((_, i) => i !== j.i).flatMap((q) => q.parts), ...wins, ...jobs.filter((q) => q.i < 0 && q !== j).flatMap((q) => q.parts)], mv = (v: O, dx: number, dy: number, sc: number) => new THREE.Vector3(c.x + (v.x - c.x) * sc + dx, c.y + (v.y - c.y) * sc + dy, v.z);
      const alive = made.filter((m) => m.objs.some((o) => ["animal", "person", "vehicle", "crowd"].includes(o.userData.kind))).map((m) => hull(S.parts(m.objs)).expandByVector(new THREE.Vector3(1.6, 0, 0.5)));   // lo que se mueve, con sitio para moverse
      const zc = pts[0].z, dl = S.eye.distanceTo(new THREE.Vector3(c.x, 1.6, zc)), front = rest.filter((q) => q.r.d < dl - 0.1).map((q) => q.r);
      // formas de la placa: como es y, si el nombre tiene dos palabras o más, en dos renglones (la mitad de ancha con la letra igual de grande)
      const forms: { w2?: number; pts: O[]; box: O }[] = [{ pts, box }], L2 = j.i < 0 && room.indoor && two ? twoLines(two.text) : null;
      if (L2) { const w2 = +Math.min(3, 0.5 + 0.29 * Math.max(L2[0].length, L2[1].length)).toFixed(2), H2 = signHeight(2), dz = (box.max.z - box.min.z) / 2;
        forms.push({ w2, pts: [...Array(9)].flatMap((_, a) => [-0.36, -0.12, 0.12, 0.36].map((b) => new THREE.Vector3(c.x + ((a + 0.5) / 9 - 0.5) * 0.9 * w2, c.y + b * H2, pts[0].z))), box: new THREE.Box3(new THREE.Vector3(c.x - w2 / 2, c.y - H2 / 2, c.z - dz), new THREE.Vector3(c.x + w2 / 2, c.y + H2 / 2, c.z + dz)) }); }
      const score = (f: O, dx: number, dy: number, sc: number) => { let ok = 0, cut = 0; const lim = 0.1 * f.pts.length; for (const q of f.pts) { const n = mv(q, dx, dy, sc).project(cam); if (Math.abs(n.x) > 0.95) { if (++cut > lim) return -1; continue; } if (n.y > TOP) continue; if (front.some((r) => n.x > r.u0 && n.x < r.u1 && n.y > r.v0 && n.y < r.v1)) { if (++cut > lim) return -1; continue; } ok += 1 - hid(n.x, n.y); } return ok / f.pts.length; };   // a medias detrás de un mueble queda peor que detrás del titular
      const fits = (f: O, dx: number, dy: number, sc: number) => { if (mv(new THREE.Vector3(c.x, f.box.max.y, zc), dx, dy, sc).project(cam).y > (airy ? 0.5 : 0.316)) return false; const b = new THREE.Box3(mv(f.box.min, dx, dy, sc), mv(f.box.max, dx, dy, sc)); if (room.indoor && (b.min.y < 1.0 || b.max.x > room.hx - 0.1 || b.min.x < 0.1 - room.hx)) return false; if (pole) { b.expandByScalar(0.06); if (alive.some((q) => q.intersectsBox(b)) || (whole ??= pieces.map((q) => hull(q.parts))).some((q) => !q.isEmpty() && q.intersectsBox(b))) return false; } else b.expandByScalar(-0.012); return !rest.some((q) => q.b.intersectsBox(b)); };
      const now = Math.max(0, score(forms[0], 0, 0, 1)); let best: Seat | null = null, form = forms[0], top = now + 0.14; if (now > 0.86) continue;
      for (const f of forms) for (const sc of j.i < 0 ? [1, 0.85, 0.72, 0.6, 0.5] : j.objs[0].userData.carta ? [1, 0.88, 0.76] : [1]) for (let a = -15; a <= 15; a++) for (let b = airy && !pole ? -12 : 0 /* el de postes no sube: se quedaría en el aire */; b <= 16; b++) { const dx = pole ? 0.25 * a - c.x : 0.2 * a, dy = -0.1 * b, r = score(f, dx, dy, sc) - 0.035 * Math.abs(pole ? 0 : dx) - 0.03 * Math.abs(dy) - 0.35 * (1 - sc) - (f.w2 ? 0.03 : 0); if (r > top && fits(f, dx, dy, sc)) { top = r; form = f; best = f.w2 ? [+dx.toFixed(2), +dy.toFixed(2), sc, f.w2] : [+dx.toFixed(2), +dy.toFixed(2), sc]; } }
      if (best) { seat.set(j.i, best); const [bx, by, bs] = best; j.parts = (form.w2 ? [{ b: form.box, r: j.parts[0].r }] : j.parts).map((q) => { const b = new THREE.Box3(mv(q.b.min, bx, by, bs), mv(q.b.max, bx, by, bs)); return { b, r: S.rect(S.corners(b)) }; }); if (j.i >= 0) pieces[j.i].parts = j.parts; }
    }
  }
  seat.forEach((d, i) => put(i < 0 ? [main as O] : made[i].objs, d, i < 0)); if (!seat.size && !main) return; k.s.updateMatrixWorld(true);
  if (main && seat.has(-1)) { main.userData.poleSign = false; }
  if (!room.indoor) return; const taken = [...(main ? [main] : []), ...[...seat.keys()].flatMap((i) => (i < 0 ? [] : made[i].objs.map((o) => o.parent as O)))].map((o) => new THREE.Box3().setFromObject(o).expandByScalar(0.05));
  for (const o of [...k.s.children] as O[]) if (o.name === "cuadro" || o.name === "reloj") { const b = new THREE.Box3().setFromObject(o); if (taken.some((q) => q.intersectsBox(b))) o.removeFromParent(); }
}

/** LO PROPIO DEL SITIO, A LA VISTA (24-12-2026, repaso de los 468 escenarios): en unas 60 salas las piezas que dicen dónde estamos (el horno de la
 *  pizzería, los espejos de la peluquería, el piano de la casa encantada) estaban a ±3,5 m y el plano vertical solo enseña ±2 m en la pared
 *  del fondo: se veía una planta y una pared. Cada pieza de los lados se arrima al centro todo lo que puede sin tocar a las demás. */
function tuckIn(A: O, k: O, f: PropFn, x: number, z: number, ry: number, o: O, z0: number, sight?: ReturnType<typeof sightOf>, /** sala honda: hasta dónde se ve a esa distancia; solo entra lo que haga falta para verse entero */ lim?: number): number {
  const { THREE } = A, sg = Math.sign(x), n0 = k.s.children.length, u0 = k.ups.length, foc = k.focus;
  try { f(A, k, x, z, ry, o); } catch { return x; }
  const fresh = k.s.children.slice(n0) as O[], me = new THREE.Box3(); fresh.forEach((c) => { c.updateMatrixWorld(true); me.union(new THREE.Box3().setFromObject(c)); });
  const mine = sight ? sight.parts(fresh) : []; fresh.forEach((c) => c.removeFromParent()); k.ups.length = u0; k.focus = foc; if (me.isEmpty() || lim !== undefined && fresh.some((c) => ["mascot", "crowd", "person", "animal"].includes(c.userData.kind))) return x;   // lo que baila o salta se queda donde se probó
  const signs = sight ? sight.signs(k.s.children as O[]) : [], clearOf = (d: number) => !signs.length || (() => { const rs = mine.map((q) => sight!.rect(sight!.corners(q.b, d))); return !signs.some((r) => sight!.covers(r, rs) >= 4); })();   // ni por delante de un cartel (el carrito de maletas del aeropuerto, 24-12-2026)
  const others: O[] = []; for (const c of k.s.children as O[]) { if (!c.userData.kind) continue; c.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(c); if (!b.isEmpty()) others.push(b); }
  const inner = sg > 0 ? me.min.x : -me.max.x, wide = me.max.x - me.min.x, least = lim !== undefined ? Math.max(z < -4 ? 0.7 : 1.25, lim - Math.min(wide, 2.6)) : z < -1.7 ? 0.35 : 1.1; if (lim !== undefined && inner < lim - 0.75 * Math.min(wide, 1.3)) return x;   // la fila de delante no se mete detrás del protagonista
  for (let to = least; to < inner - 0.05; to += 0.1) { const d = -sg * (inner - to), b = me.clone().translate(new THREE.Vector3(d, 0, 0)).expandByScalar(0.07); if (b.min.z < z0 + 0.1) b.min.z = z0 + 0.1; if (!others.some((q) => q.intersectsBox(b)) && clearOf(d)) return x + d; }
  return x;
}
/** DOS RÓTULOS NUNCA UNO ENCIMA DE OTRO (24-12-2026, repaso entero del motor): en 19 sitios el cartel del local quedaba detrás de una pizarra,
 *  un menú, un neón o una pantalla y asomaba cortado («PI… CE» detrás del menú de la pizzería, «ACME CORP» detrás de «Q3 GOALS»). Si desde el
 *  plano de base algo con texto tapa más de un 12 % del cartel, sobra el cartel de detrás. */
function clearSign(A: O, k: O, panel: O, eye: [number, number, number]) {
  const { THREE } = A, sg = new THREE.Box3().setFromObject(panel), zs = sg.max.z; let cover = 0;
  for (const o of k.s.children as O[]) { if (o === panel || !(o.userData.wallSign || ["board", "screen"].includes(o.userData.kind))) continue;
    const b = new THREE.Box3().setFromObject(o); if (b.isEmpty() || b.max.z <= zs) continue;
    const q = (eye[2] - b.max.z) / (eye[2] - zs), X = (x: number) => eye[0] + (x - eye[0]) * q, Y = (y: number) => eye[1] + (y - eye[1]) * q;   // el cartel, visto a la altura de lo que tiene delante
    const w = Math.min(X(sg.max.x), b.max.x) - Math.max(X(sg.min.x), b.min.x), h = Math.min(Y(sg.max.y), b.max.y) - Math.max(Y(sg.min.y), b.min.y);
    if (w > 0 && h > 0) cover = Math.max(cover, (w * h) / ((X(sg.max.x) - X(sg.min.x)) * (Y(sg.max.y) - Y(sg.min.y)))); }
  if (cover > 0.12) panel.removeFromParent();
}
/** Nadie cuelga un cuadro detrás de un mueble (24-12-2026): en la cocina asomaba medio cuadro por encima de los muebles altos y en la sala de
 *  servidores, por detrás de los racks. Desde el plano de base, si un mueble pegado a la pared tapa más del 12 % de un cuadro o del reloj, se
 *  quita (el relleno, `Dressing.wallDecor`, vuelve a colgar donde sí hay hueco). La gente y las plantas no cuentan: se mueven o son finas. */
function hideBehind(A: O, k: O, z0: number, eye: [number, number, number]) {
  if (!k.s) return; const { THREE } = A, pics = (k.s.children as O[]).filter((o) => o.name === "cuadro" || o.name === "reloj"); if (!pics.length) return;
  k.s.updateMatrixWorld(true); const front: O[] = [];
  for (const o of k.s.children as O[]) { if (pics.includes(o) || o.userData.plane || ["person", "plant", "animal"].includes(o.userData.kind)) continue;
    o.traverse((q: O) => { if (!q.isMesh) return; const b = new THREE.Box3().setFromObject(q), s = b.getSize(new THREE.Vector3()); if (b.isEmpty() || s.x > 5 || s.y > 5 || b.max.z < z0 + 0.24 || b.min.z > z0 + (z0 < -5 ? 4 : 1.6)) return; front.push(b); }); }
  // ni encima de otra cosa colgada (25-12-2026: un cuadro en medio del espejo de la peluquería)
  const flat: O[] = []; if (has("cel_look")) for (const o of k.s.children as O[]) { if (pics.includes(o) || o.userData.plane || !(o.userData.pieza || o.userData.kind)) continue; o.traverse((q: O) => { if (!q.isMesh) return; const b = new THREE.Box3().setFromObject(q), s = b.getSize(new THREE.Vector3()); if (!b.isEmpty() && s.x < 5 && s.y < 3 && b.min.z < z0 + 0.4 && b.max.z > z0 + 0.1 && b.max.z < z0 + 0.6 && b.max.y > 1.2) flat.push(b); }); }
  for (const o of pics) { const p = new THREE.Box3().setFromObject(o); if (Math.abs(p.max.z - z0) > 0.5) continue; let hit = 0; const n = 7;   // solo los de la pared del fondo
    if (flat.some((b) => Math.min(b.max.x, p.max.x) - Math.max(b.min.x, p.min.x) > 0.08 && Math.min(b.max.y, p.max.y) - Math.max(b.min.y, p.min.y) > 0.08)) { o.removeFromParent(); continue; }
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const X = p.min.x + ((i + 0.5) / n) * (p.max.x - p.min.x), Y = p.min.y + ((j + 0.5) / n) * (p.max.y - p.min.y);
      if (front.some((b) => { if (b.max.z <= p.max.z + 0.02) return false; const u = (b.max.z - eye[2]) / (p.max.z - eye[2]), x = eye[0] + (X - eye[0]) * u, y = eye[1] + (Y - eye[1]) * u; return x > b.min.x && x < b.max.x && y > b.min.y && y < b.max.y; })) hit++; }
    if (hit > 0.12 * n * n) o.removeFromParent(); }
}
// ------------------------------------------------------------------ biblioteca de objetos (metros, persona = 1,8 m)
type PropFn = (A: O, k: O, x: number, z: number, ry: number, o: O) => void;
let PLACE = "";
/** Sala que se está montando (pared del fondo y medio ancho) y si el sitio está nevado: lo leen las piezas que cambian según dónde estén. */
/** Calle de casas (sin tiendas ni rascacielos): su paisaje son lomas con casitas, aunque el texto diga «street». */
const BARRIO = (p: { props?: unknown[][] }) => { const ks = (p.props ?? []).map((q) => String(q[0])); return ks.some((q) => /^(house|igloo|cabin|barn|pine|snowman|fence)$/.test(q)) && !ks.some((q) => /^(storefront|skyscraper|building|tower|cityhall|billboard|shop)/.test(q)); };
let ROOM: { z0: number; hx: number; win?: number[]; cloth?: number; snow?: boolean; /** de esta casa en esta historia */ seed?: number; desc?: string } | null = null, SNOWY = false;
/** MESA QUE CRUZA EL PLANO (31-12-2026): si va de lado a lado y no se le ve ninguna pata, es un tablón en el aire con las piernas de alguien por debajo. Las patas se arriman hasta entrar en el cuadro; devuelve a qué distancia del centro van, o nada si ya se ven. */
export function legsIn(x: number, z: number, ry: number, w: number, d: number): number | undefined {
  if (!VIEW.on || !has("clean_frame") || w < 1 || Math.abs(ry) > 0.6) return undefined; const e = w / 2 - 0.09, f = d / 2 - 0.09, u = (v: (typeof VIEW.at)[number], q: number) => seen(v, x + q * Math.cos(ry) + f * Math.sin(ry), 0.3, z - q * Math.sin(ry) + f * Math.cos(ry)).u; let q = e;
  for (const v of VIEW.at) { const a = u(v, -e), b = u(v, e); if (a > -0.86 || b < 0.86) continue; while (q > 0.34 && (u(v, -q) < -0.78 || u(v, q) > 0.78)) q -= 0.03; } return q < e ? q : undefined;
}
/** UNA PUERTA VA EN LA PARED (31-12-2026): suelta en medio de la habitación, con la ventana por detrás, parecía un mueble cerrado. Se lleva a la del fondo, al mismo sitio de la pantalla; si alguien está pegado a ella, o es un primer plano de la puerta, se queda. */
export function toWall(x: number, z: number, ry: number): [number, number] {
  if (!ROOM || !VIEW.on || !has("clean_frame") || Math.abs(ry) > 0.2 || z < ROOM.z0 + 0.3 || z > -1.2 || ROOM.z0 < -4.6 || VIEW.cast.some(([X, Z]) => Math.abs(X - x) < 0.7 && Math.abs(Z - z) < 0.75)) return [x, z];
  const v = VIEW.at[0], to = ROOM.z0 + 0.25, k = seen(v, x, 1, to).far / Math.max(0.5, seen(v, x, 1, z).far); return [axisX(v, to) + (x - axisX(v, z)) * k, to];
}
const C = (o: O, key: string, d: number) => hex(o[key], d);
/** PALABRAS DEL OBJETO DE DETALLE de un sitio (30 mejoras, n.º 28): los objetos marcados `focus: true` en kit_places.json, con cómo se les
 *  suele llamar. InfoScene las compara con la frase para acercarse solo al objeto en un corte de relleno. */
const FOCUS_ALIAS: Record<string, string[]> = { family_table: ["ham"], holiday_table: ["ham"], ice_hole: ["hole", "ice"], snow_missile: ["missile", "snowball"], tree_kid: ["tree"], tree_grad: ["tree"] };
const PAPER_WORDS: Record<string, string[]> = { note: ["note"], receipt: ["receipt", "bill"], letter: ["letter", "notice", "mail"], fine: ["fine", "ticket"], list: ["list"] };
export function focusWords(bg: string): string[] {
  const name = bg.replace(/^toon_/, ""), pl = (placesData as { places: { name: string; props?: unknown[][] }[] }).places.find((q) => q.name === name); if (!pl) return [];
  const out: string[] = [];
  for (const pr of pl.props ?? []) { const o = pr[pr.length - 1] as { focus?: unknown; item?: unknown } | undefined, kind = String(pr[0]);
    if (!o || typeof o !== "object" || o.focus !== true || kind === "figure") continue;
    out.push(...(kind === "paper" ? PAPER_WORDS[String((o as { of?: unknown }).of ?? "note")] ?? [] : FOCUS_ALIAS[kind] ?? kind.split("_").filter((w) => w.length >= 4))); if (typeof o.item === "string") out.push(o.item); }
  return out;
}
const G = (k: O, x: number, z: number, ry: number, kind: string) => { const g = k.solid(k.group(x, 0, z), kind); g.rotation.y = ry; return g; };
/** Pieza que alumbra de noche en casa (Paint.nightLamps): hasta dónde (m), a qué altura, cuánto por delante; `cool`, luz fría (nevera, tele); `lamp`, se apaga con las luces. */
const glows = <T extends O>(g: T, r: number, y: number, z = 0.3, kind: "" | "cool" | "lamp" = ""): T => { g.userData.luz = { r, y, z, cool: kind === "cool", lamp: kind === "lamp" }; return g; };
/** Número fijo por el sitio que ocupa: dos piezas iguales de un mismo escenario salen distintas, y siempre igual en cada fotograma. */
const seedAt = (x: number, z: number) => Math.abs(Math.round(x * 3 + z * 7));
const legs4 = (k: O, g: O, w: number, d: number, h: number, c: number, t = 0.05) =>
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => k.box(t, h, t, c, a * (w / 2 - t), h / 2, b * (d / 2 - t), 0.01, g));
/** Imagen en movimiento pegada delante de una pantalla ya hecha (caras de caja no: la imagen saldría repetida en los cantos). */
const onScreen = (A: O, k: O, g: O, w: number, h: number, x: number, y: number, z: number, show: Show, seed = 0) => { const pic = k.mesh(new A.THREE.PlaneGeometry(w, h), 0x5ab0f0, x, y, z, 0, g); pic.castShadow = false; if (!screenShow(A, k, pic, w, h, show, seed)) pic.visible = false; return pic; };
const chairIn = (k: O, g: O, x: number, z: number, ry: number, c: number) => { const ch = k.group(x, 0, z, g); ch.rotation.y = ry; PM.chair(k, ch, c); };
const glow = (A: O, m: O, c: number, e = 0.85) => { m.material = A.T(c, e); return m; };
/** Fotograma de una peli de dibujos inventada en una pantalla (autocine): cielo, luna, montañas y un platillo volante con su rayo sobre
 *  un coche. Sin texto ni personajes de nadie. Con canvas de verdad; sin él (comprobaciones en Node), la pantalla se queda lisa. */
function moviePicture(A: O, scr: O, w: number, h: number, seed: number) {
  if (typeof document === "undefined") return;
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = Math.round(512 * h / w); fine(cv); const c = cv.getContext("2d") as CanvasRenderingContext2D | null;
  if (!c || !c.createLinearGradient) return;
  const H = Math.round(512 * h / w), sky = c.createLinearGradient(0, 0, 0, H); if (!sky?.addColorStop) return; sky.addColorStop(0, ["#3a1a6a", "#0e2a5a", "#5a1a3a"][seed % 3]); sky.addColorStop(1, "#ff8a4a"); c.fillStyle = sky; c.fillRect(0, 0, 512, H);
  c.fillStyle = "#fff4c8"; c.beginPath(); c.arc(410, H * 0.22, 26, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#2a1a3a"; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= 512; x += 64) c.lineTo(x, H * (0.62 + 0.12 * Math.sin(x * 0.02 + seed))); c.lineTo(512, H); c.fill();
  c.fillStyle = "#1a0e26"; c.fillRect(0, H * 0.86, 512, H * 0.14);
  c.fillStyle = "rgba(160,255,170,.35)"; c.beginPath(); c.moveTo(232, H * 0.34); c.lineTo(282, H * 0.34); c.lineTo(330, H * 0.86); c.lineTo(184, H * 0.86); c.fill();   // rayo
  c.fillStyle = "#b8c4d4"; c.beginPath(); c.ellipse(257, H * 0.3, 70, 16, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = "#7ad8ff"; c.beginPath(); c.ellipse(257, H * 0.25, 30, 18, 0, Math.PI, 0); c.fill();
  ["#ffd23a", "#ff4ab4", "#3ad06a"].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(207 + i * 50, H * 0.31, 5, 0, Math.PI * 2); c.fill(); });
  c.fillStyle = "#d6262e"; c.fillRect(224, H * 0.74, 66, 20); c.fillRect(236, H * 0.68, 40, 10); c.fillStyle = "#111"; [238, 276].forEach((x) => { c.beginPath(); c.arc(x, H * 0.85, 7, 0, Math.PI * 2); c.fill(); });   // coche abducido
  const tex = new A.THREE.CanvasTexture(cv); tex.colorSpace = A.THREE.SRGBColorSpace;
  scr.material = new A.THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
}


// ------------------------------------------------------------------ público (Luis, 14-12-2026: sátira de EE. UU. → estadios, festivales, colas)
// Cientos de personas a bajo coste: cada parte del cuerpo es UN InstancedMesh (torso, piernas, cabeza, pelo, 2 brazos, móvil) y se mueven
// cambiando sus matrices en cada fotograma. anim: cheer (saltan y levantan los brazos), wave (la ola), boo (brazos al frente, abucheo),
// idle (se balancean), phones (graban con el móvil en alto), clap. colors: colores de los bandos (parodia, nunca escudos oficiales).
type Fan = { x: number; y: number; z: number; ry: number; ph: number; sit: boolean; c: number; skin: number; hair: number; legs: number };
const SKINS = [0xf2c8a0, 0xe0a878, 0xc68a5a, 0x8a5a3a, 0x5a3a24, 0xf6d6b8];
const HAIRS = [0x2a1a10, 0x5a3a1a, 0xc8a060, 0x1d1d22, 0x8a4a2a, 0xd8d8d8];
const rnd1 = (i: number) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
function crowdMesh(A: O, k: O, parent: O, fans: Fan[], anim0: string, phones: boolean, gear = false) {
  if (has("cel_look")) { cartoonCrowd(A.T, k.ups, parent as never, fans, anim0, phones, gear, CROWD); return; }   // público de dibujo (Audience.ts)
  const { THREE } = A; const n = fans.length; if (!n) return;
  const mk = (geo: O, col: (f: Fan) => number, cnt = n, emis = 0) => { const m = new THREE.InstancedMesh(geo, A.T(0xffffff, emis), cnt); m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false;
    const cc = new THREE.Color(); for (let i = 0; i < cnt; i++) m.setColorAt(i, cc.setHex(col(fans[i % n]))); parent.add(m); return m; };
  const arm = new THREE.BoxGeometry(0.11, 0.55, 0.11); arm.translate(0, -0.27, 0);
  const torso = mk(new THREE.BoxGeometry(0.42, 0.55, 0.26), (f) => f.c), legs = mk(new THREE.BoxGeometry(0.36, 0.8, 0.22), (f) => f.legs),
    head = mk(new THREE.SphereGeometry(0.17, 12, 9), (f) => f.skin), hair = mk(new THREE.SphereGeometry(0.175, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), (f) => f.hair),
    armL = mk(arm, (f) => f.c), armR = mk(arm, (f) => f.c), phone = phones ? mk(new THREE.BoxGeometry(0.09, 0.16, 0.02), () => 0xdff4ff, n, 0.9) : null;
  // gear (backlog S8 fan_props, 18-12-2026): uno de cada 4 con mano de espuma gigante del color de su equipo, uno de cada 5 con vaso y
  // uno de cada 7 con cubo de palomitas, en la mano derecha (sigue al brazo: suben al animar)
  const kind = (i: number) => !gear ? 0 : i % 4 === 1 ? 1 : i % 5 === 2 ? 2 : i % 7 === 3 ? 3 : 0;
  const foamG = new THREE.BoxGeometry(0.24, 0.26, 0.07); foamG.translate(0, 0.13, 0);
  const fingG = new THREE.BoxGeometry(0.07, 0.24, 0.07); fingG.translate(0.04, 0.38, 0);
  const foam = gear ? mk(foamG, (f) => f.c) : null, finger = gear ? mk(fingG, (f) => f.c) : null;
  const cupG = new THREE.CylinderGeometry(0.055, 0.045, 0.15, 10); cupG.translate(0, 0.08, 0);
  const cup = gear ? mk(cupG, () => 0xd6262e) : null;
  const popG = new THREE.CylinderGeometry(0.1, 0.075, 0.2, 10); popG.translate(0, 0.1, 0);
  const pop = gear ? mk(popG, () => 0xf2f2ee) : null, popTop = gear ? mk(new THREE.SphereGeometry(0.1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), () => 0xffe08a) : null;
  const M = new THREE.Matrix4(), P = new THREE.Matrix4(), Q = new THREE.Matrix4(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), R = new THREE.Quaternion();
  const put = (m: O, i: number, x: number, y: number, z: number, rx = 0, rz = 0) => { Q.compose(V.set(x, y, z), R.setFromEuler(E.set(rx, 0, rz)), S); M.multiplyMatrices(P, Q); m.setMatrixAt(i, M); };
  const HL = new THREE.Vector3();
  const pose = (t: number) => {
    // el público reacciona al protagonista (19-12-2026): se gira a mirarle y, si es gordo (caída, susto, lluvia de objetos), manos a la cabeza
    const look = CROWD.on; if (look) { HL.set(CROWD.x, 0, CROWD.z); parent.updateWorldMatrix(true, false); parent.worldToLocal(HL); }
    for (let i = 0; i < n; i++) {
      const f = fans[i], ph = f.ph; let lift = 0, a = 0.12, fx = 0, sh = 0, ry = f.ry, lean = 0;
      const ac = CROWD.on ? CROWD.act : "", anim = ["dance", "cheer", "chant", "panic", "lift", "follow"].includes(ac) ? "cheer" : ac === "clap" ? "clap" : ac === "laugh" || ac === "point" ? "boo" : anim0;
      if (anim === "cheer") { lift = 0.13 * Math.max(0, Math.sin(t * 6.5 + ph)); a = 2.5 + 0.35 * Math.sin(t * 9 + ph); }
      else if (anim === "wave") { const v = Math.pow(Math.max(0, Math.sin(t * 2.4 - f.x * 0.32)), 4); lift = v * (f.sit ? 0.42 : 0.25); a = 0.15 + v * 2.6; }
      else if (anim === "boo") { fx = -1.25 - 0.15 * Math.sin(t * 5 + ph); sh = 0.08 * Math.sin(t * 7 + ph); }
      else if (anim === "clap") { fx = -1.0; a = 0.25 + 0.2 * Math.abs(Math.sin(t * 9 + ph)); }
      else if (anim === "phones") { lift = 0.02 * Math.sin(t * 2 + ph); }
      else { lift = 0.02 * Math.sin(t * 1.6 + ph); sh = 0.04 * Math.sin(t * 1.1 + ph); }
      if (f.sit && anim !== "wave") lift *= 0.4;
      if (look) {
        const dx = HL.x - f.x, dz = HL.z - f.z, d = Math.hypot(dx, dz);
        const lag = 0.15 + (ph % 1) * 0.3 + Math.min(d, 20) * 0.02, e0 = Math.min(1, Math.max(0, (t - CROWD.since - lag) / 0.3)), e = e0 * e0 * (3 - 2 * e0);
        let w = Math.atan2(dx, dz) - f.ry; w = Math.atan2(Math.sin(w), Math.cos(w)); w = Math.max(-1.1, Math.min(1.1, w));   // como mucho de lado
        ry = f.ry + w * e;
        if (CROWD.strong) { a = a + (2.75 + 0.08 * Math.sin(t * 7 + ph) - a) * e; fx = fx * (1 - e); lift *= 1 - e; lean = -0.14 * e; }
        if (CROWD.stink && d < 10) { ry = f.ry + (w - Math.sign(w || 1) * 1.6) * e; lift *= 1 - e; fx = -2.2 * e; a = 0.3 * e + a * (1 - e); }   // sin inclinarse: el grupo no crece y no choca con lo de al lado   // peste: se giran y se tapan la nariz
      }
      P.compose(V.set(f.x, f.y + lift, f.z), R.setFromEuler(E.set(lean, ry, sh)), S);
      const base = f.sit ? 0.12 : 0.8;   // sentado: sin piernas (las tapa la fila de delante)
      if (f.sit) put(legs, i, 0, -50, 0); else put(legs, i, 0, 0.4, 0);
      put(torso, i, 0, base + 0.275, 0); put(head, i, 0, base + 0.73, 0); put(hair, i, 0, base + 0.75, -0.01);
      const sy = base + 0.5;
      if (anim === "phones") { put(armL, i, -0.27, sy, 0, 0, -0.1); put(armR, i, 0.27, sy, 0, 0, Math.PI - 0.25); if (phone) put(phone, i, 0.27 + 0.55 * Math.sin(Math.PI - 0.25), sy + 0.62, 0.03); }
      else { put(armL, i, -0.27, sy, 0, fx, -a); put(armR, i, 0.27, sy, 0, fx, a); if (phone) put(phone, i, 0, -50, 0); }
      if (gear) { const kd = kind(i), ra = anim === "phones" ? Math.PI - 0.25 : a, hx = 0.27 + 0.55 * Math.sin(ra), hy = sy - 0.55 * Math.cos(ra);
        const up = Math.cos(ra) < 0;   // con el brazo en alto el objeto mira hacia arriba
        put(foam!, i, kd === 1 ? hx : 0, kd === 1 ? hy : -50, 0.02, 0, up ? ra - Math.PI : 0); put(finger!, i, kd === 1 ? hx : 0, kd === 1 ? hy : -50, 0.02, 0, up ? ra - Math.PI : 0);
        put(cup!, i, kd === 2 ? hx : 0, kd === 2 ? hy : -50, 0.04); put(pop!, i, kd === 3 ? hx : 0, kd === 3 ? hy : -50, 0.05); put(popTop!, i, kd === 3 ? hx : 0, kd === 3 ? hy + 0.2 : -50, 0.05); }
    }
    for (const m of [torso, legs, head, hair, armL, armR, phone, foam, finger, cup, pop, popTop]) if (m) { m.instanceMatrix.needsUpdate = true; m.computeBoundingBox(); m.computeBoundingSphere(); }
  };
  (pose as CrowdUp).crowd = true; pose(0); k.ups.push(pose);
}
const fanColors = (o: O) => ((o.colors as string[] | undefined) ?? ["#2e8b3a", "#f4f4f2", "#5a2a8a", "#f2c84a"]).map((c) => hex(c, 0xd6262e));
const mkFan = (i: number, x: number, y: number, z: number, ry: number, sit: boolean, cs: number[], c?: number): Fan =>
  ({ x, y, z, ry, sit, ph: rnd1(i) * 6.28, c: c ?? cs[Math.floor(rnd1(i + 7) * cs.length)], skin: SKINS[Math.floor(rnd1(i + 3) * SKINS.length)], hair: HAIRS[Math.floor(rnd1(i + 5) * HAIRS.length)], legs: [0x2a3a5a, 0x3a3a40, 0x6a7a8a, 0x2a2a2e][Math.floor(rnd1(i + 9) * 4)] });

const CASES = [0xd6262e, 0x2a6ad6, 0x3a3a40, 0x3a9a4a, 0xffb02a, 0x8a4ac8, 0x2ab8b8, 0xe8508a];
/** Maleta apoyada en y = 0 del grupo que devuelve: cuerpo, asa y dos correas. */
const suitcase = (k: O, parent: O, w: number, h: number, d: number, c: number) => { const g = k.group(0, 0, 0, parent); k.box(w, h, d, c, 0, h / 2, 0, 0.06, g);
  k.box(w * 0.34, 0.035, 0.05, 0x1d1d22, 0, h + 0.045, 0, 0.008, g); [-1, 1].forEach((s) => { k.box(0.03, 0.05, 0.04, 0x1d1d22, s * w * 0.14, h + 0.02, 0, 0.004, g); k.box(0.05, h + 0.005, d + 0.01, 0x1d1d22, s * w * 0.28, h / 2, 0, 0.004, g); }); return g; };

/** JAMÓN ASADO de las mesas de fiesta (23-12-2026, vista previa de «la casa equivocada»: en el plano de cerca era una cúpula rosa lisa).
 *  Corteza glaseada con rombos y clavos, la cara del corte en rosa con su borde de grasa y el hueso, y una rodaja de piña con guinda.
 *  Devuelve el cuerpo, que es lo que enfoca el plano de detalle. r = radio del cuerpo. */
function roastHam(A: O, k: O, g: O, x: number, y: number, z: number, r: number): O {
  const body = k.ball(r, 0xb85a26, x, y, z, g); body.scale.set(1.3, 0.82, 0.98);
  const shine = k.ball(r * 0.8, 0xd9883a, x - r * 0.12, y + r * 0.2, z + r * 0.1, g); shine.scale.set(1.2, 0.6, 0.9);   // brillo del glaseado
  for (let i = -2; i <= 2; i++) for (const d of [-1, 1]) {   // rombos de la corteza
    const l = k.box(r * 1.5, r * 0.035, r * 0.035, 0x7a3412, x + i * r * 0.3, y + r * 0.58 - Math.abs(i) * r * 0.07, z + r * 0.42, 0.004, g); l.rotation.set(-0.55, 0, d * 0.75); l.scale.x = 0.55; }
  for (let i = -2; i <= 2; i++) k.ball(r * 0.05, 0x3a1c0c, x + i * r * 0.3, y + r * 0.62 - Math.abs(i) * r * 0.08, z + r * 0.5, g);   // clavos
  const cut = k.cyl(r * 0.72, r * 0.72, r * 0.06, 0xf2ded0, x + r * 1.22, y, z, g, 22); cut.rotation.z = Math.PI / 2; cut.scale.set(1, 1, 0.95);   // borde de grasa
  const meat = k.cyl(r * 0.6, r * 0.6, r * 0.07, 0xf08a8a, x + r * 1.24, y, z, g, 22); meat.rotation.z = Math.PI / 2;
  const bone = k.cyl(r * 0.16, r * 0.16, r * 0.9, 0xfaf4e4, x + r * 1.6, y, z, g, 10); bone.rotation.z = Math.PI / 2; k.ball(r * 0.22, 0xfaf4e4, x + r * 2.05, y + r * 0.08, z, g); k.ball(r * 0.22, 0xfaf4e4, x + r * 2.05, y - r * 0.1, z, g);
  const pine = new A.THREE.Mesh(new A.THREE.TorusGeometry(r * 0.26, r * 0.1, 8, 20), A.T(0xf6d04a)); pine.position.set(x - r * 0.35, y + r * 0.5, z + r * 0.72); pine.rotation.x = -0.6; g.add(pine);
  k.ball(r * 0.1, 0xd6262e, x - r * 0.35, y + r * 0.52, z + r * 0.78, g);   // guinda
  return body;
}

/** Gestos en los que nadie mide lo que de pie (26-12-2026): tumbado, colgado, saltando; ahí el tope de estatura de la gente no vale. */
/** Cuánto se puede correr de lado a este actor para que quepa su cara (Framing.handFaces), en radios de su cabeza: el que está de pie y suelto, medio; medio cuerpo tras un mostrador o una ventanilla, un
 *  cuarto; sentado, tumbado, de rodillas, tirando de algo, tocando a alguien o de paso, nada (27-12-2026). `"fixed": true` en el guion lo deja clavado. */
const AFOOT = new Set(["stand", "talk", "cheer", "point", "recoil", "wave", "panic", "think", "phone", "listen", "plead", "give", "shrug", "thumbs_up", "cross_arms", "clap", "hands_up", "hold_up", "look", "eat", "facepalm", "salute", "write", "raise_hand", "drink", "cover", "scream", "shush", "flex", "laugh", "shake_head", "inspect", "dance", "stretch", "cough", "ears", "bow", "cheek", "clench", "nod", "whisper", "shiver", "jump", "loaded", "cradle", "sing", "pray", "yawn", "read", "tiptoe", "walk", "run", "sneak", "crawl"]);
export const looseActor = (o: O): number => { const L = [o, ...((o.seq ?? []) as O[])], tied = o.fixed || o.go || o.gox || o.near !== undefined || o.load || o.turn !== undefined || (o.s ?? 1) > 1.24 || L.some((v) => v.pair !== undefined || v.gap !== undefined || v.rz !== undefined || v.rx !== undefined || v.spin || v.rock);
  return tied || L.some((v) => (v !== o || !o.seq) && !AFOOT.has(String(v.pose ?? "stand"))) ? 0 : o.y || o.legs === false ? 0.28 : 0.55; };
const KIDS = new Set(["nia", "jay"]);   // niños: sin la estatura mínima de la gente (26-12-2026)
const LOOSE = new Set(["lie", "faint", "fall", "dead", "sleep", "jump", "hang", "hide", "kneel", "sit", "crawl", "cheer", "raise_hand", "touch"]);
/** Pone a alguien del reparto dentro de una pieza, a su escala, con su gesto en bucle. */
function put(A: O, k: O, p: O, who: string, o: O, s = 1, x = 0, y = 0, z = 0, ry = 0): { q: O; e: { root: O; run: (t: number) => void } } | null {
  if (!A.setActor || !k.s) return null; const q = k.group(x, y, z, p); q.rotation.y = ry; q.scale.setScalar(s); const e = A.setActor(k, who, o); if (!e) return null; e.root.removeFromParent(); q.add(e.root); e.run(0); k.ups.push((t: number) => e.run(t)); return { q, e };
}
/** EL VAHO, DE LA BOCA (1-1-2027, «thmnight»: la nube de aliento le salía al padre de un ojo): lo que sale de la boca de alguien va con ella, se agache o mire a otro lado. El que no tiene a nadie cerca se queda donde lo puso el guion. */
function atMouths(scene: O): (() => void) | null {
  const V3 = new THREE.Vector3(), L: { g: O; h: O }[] = [], H: O[] = []; scene.traverse((q: O) => { if (q.userData.head) H.push(q); });
  for (const g of scene.children as O[]) { const at = g.userData.boca as number[] | undefined; if (!at) continue; let best = 1.15, h: O | null = null; for (const q of H) { q.updateWorldMatrix(true, false); q.localToWorld(V3.set(0, 0.17, 0.3)); const d = Math.hypot(V3.x - at[0], V3.z - at[2], 0.5 * (V3.y - at[1])); if (d < best) { best = d; h = q; } } if (h) L.push({ g, h }); }
  return L.length ? () => L.forEach(({ g, h }) => { h.updateWorldMatrix(true, false); g.position.copy(h.localToWorld(V3.set(0, 0.16, 0.34))); }) : null;
}
/** LO QUE TIENE DELANTE, EN SUS MANOS (30-12-2026): después de los gestos, las manos van a lo que está suelto en el aire en brazos de alguien (Clutch.ts). */
function inHands(k: O): void {
  const cast: O[] = []; (k.s.children as O[]).forEach((g) => { if (g.userData.pieza === "actor") g.traverse((q: O) => { if (q.userData.celActor && q.userData.arms) cast.push(q); }); }); if (!cast.length) return;
  const ups = [...k.ups] as ((t: number) => void)[], loose: ReturnType<typeof looseIn> = []; let has = new Set<string>(); const plans: Parameters<typeof clutch>[4] = new Map();
  asAt((at) => { const go = (u: number) => { at(u); ups.forEach((f) => f(u)); }; for (const u of [0.3, 1.4, 2.8]) { go(u); for (const q of looseIn(k.s)) if (!loose.some((v) => v.g === q.g)) loose.push(q); } if (loose.length) { has = already(k.s, cast, loose, go); const plan = () => { plans.clear(); for (const u of [0.5, 0.9, 1.4, 2, 2.8, 3.6]) { go(u); clutch(cast, loose, u, has, plans, true); } }; plan();
      const v = VIEW.at[0]; if (VIEW.on && v) { go(1.4); const low = faceFree(cast, loose, plans, new THREE.Vector3(v.x + v.d * Math.cos(v.pitch) * Math.sin(v.ry), v.y + v.d * Math.sin(v.pitch), v.z + v.d * Math.cos(v.pitch) * Math.cos(v.ry))); if (low.length) { k.s.userData.bajado = low.map(([q, d]) => [q.kind, d]); plan(); } } } });   // en tres momentos: lo que llega volando también cuenta
  if (!loose.length) return; k.s.userData.inHands = { cast, loose }; k.ups.push((t: number) => clutch(cast, loose, t, has, plans)); }
/** Apagado mientras se mira el sitio en momentos sueltos (dónde poner la cámara, los controles): ahí no hace falta y sería recorrer el plano entero. */
export const SENSE = { off: false };
/** Recorre el plano desde el principio, sin dibujarlo, para que cada brazo se aparte de los demás siempre por el mismo lado y sin tirones (Clear.steady). `acts`: lo que mueve a los actores. */
function armSense(k: O, acts: ((t: number) => void)[]): void {
  const roots: O[] = []; (k.s.children as O[]).forEach((g) => { if (g.userData.pieza === "actor") g.traverse((q: O) => { if (q.userData.celActor && q.userData.arms) roots.push(q); }); }); if (!roots.length) return;
  const cast = new Set(roots), sense = { cast, prev: null as ArmMem | null, dt: 1 }, BLOCK = 90; let key = "", from = 0, seen: { a: ArmMem; b: ArmMem; m: Map<O, Record<string, THREE.Vector3>> }[] = []; k.s.userData.armSense = sense;
  // `a`: al colocar a cada uno (antes de poner lo que lleva en la mano); `b`: lo último, con todos en su sitio
  const first = (i: number, dt: number) => { const p = i > from ? seen[i - 1 - from] : null, next: ArmMem = new Map(), m = new Map<O, Record<string, THREE.Vector3>>(); roots.forEach((r) => { const o = {}; m.set(r, o); r.userData.sense0 = { prev: p?.a ?? null, next, dt, more: { prev: p ? p.m.get(r) ?? {} : null, next: o } } satisfies Sense; }); return { a: next, m }; };
  k.ups.unshift((t: number) => { if (SENSE.off) { sense.prev = null; roots.forEach((r) => { r.userData.sense0 = undefined; }); return; }
    const u = Math.max(0, BEAT.bt), now = VOICE.now, i = Math.ceil(u * 30 - 1e-3) /* el primero que ya no es de antes */, b0 = Math.max(0, Math.floor(i / BLOCK) - 1) * BLOCK, id = `${b0}|${(t - u).toFixed(3)}|${(now - u - VOICE.start).toFixed(3)}|${(BEAT.marks ?? []).map((v: number) => v.toFixed(3)).join()}`;
    if (id !== key) { key = id; from = b0; seen = []; } if (from + seen.length < i) { const bt = BEAT.bt; while (from + seen.length < i) { const n = from + seen.length, f = n / 30; BEAT.bt = f; VOICE.now = now + f - u; const q0 = first(n, 1); acts.forEach((q) => q(t + f - u)); roots.forEach((r) => r.updateWorldMatrix(true, true)); seen.push({ ...q0, b: senseArms(k.s, cast as never, seen[seen.length - 1]?.b ?? null) }); } BEAT.bt = bt; VOICE.now = now; }
    const dt = Math.min(1, Math.max(0.05, u * 30 - (i - 1))); first(i, dt); sense.prev = i > from ? seen[i - 1 - from].b : null; sense.dt = dt; });
}
/** Monta un momento del plano sin voz ni palabras marcadas (igual en todas las máquinas) y lo deja todo como estaba. */
function asAt<T>(f: (at: (u: number) => void) => T): T { const keep = { ...BEAT }, say = { ...VOICE }, off = SENSE.off; SENSE.off = true; try { return f((u) => { Object.assign(BEAT, { bt: u, on: false, marks: [], open: 0 }); Object.assign(VOICE, { now: u, start: 0, list: null, turns: null }); }); } finally { SENSE.off = off; Object.assign(BEAT, keep); Object.assign(VOICE, say); } }
/** Control de los sitios (check_sets): lo que flota pegado a alguien sin que nadie lo toque, a los 0,9 y a los 2,4 s. */
export function nobodyHolds(b: O): string {
  const h = b.s?.userData?.inHands, ups = b.ups as ((t: number) => void)[] | undefined; if (!h || !ups) return ""; let bad: [string, string, number][] | null = null;
  asAt((at) => { for (const u of [0.9, 2.4]) { at(u); ups.forEach((f) => f(u)); const now = unheldIn(b.s, h.cast, h.loose); bad = bad === null ? now : (bad as [string, string, number][]).filter(([w]) => now.some(([v]) => v === w)); } });
  return ((bad ?? []) as [string, string, number][]).map(([what, who, d]) => `«${what}» flota al lado de «${who}» y nadie lo coge (la mano más cercana, a ${Math.round(d * 100)} cm): acércaselo, dale el gesto \`hug\`, \`cradle\` o \`give\`, pon \`paw\` en el actor, apóyalo en algo o, si tiene que flotar, "free": true en la pieza`).join("; "); }
/** En qué momentos está o acaba en el suelo, y dónde (Lying.ts). Metido en una cama, subido a algo o girado entero a mano, no. */
const floorDown = (o: O, x: number, z: number, ry: number): Down[] => { const S = (o.seq as O[] | undefined) ?? [o], fx = (((x * 7.3 + z * 3.1) % 1) + 1) % 1; let a = x, b = z, r = ry; const out: Down[] = []; if ([o, ...S].some((v) => v.y || v.spin) || !o.seq && (o.rx !== undefined || o.rz !== undefined)) return out;
  for (const s of S) { if (s.to) [a, b] = s.to; if (s.ry !== undefined) r = s.ry; const pose = String(s.pose ?? o.pose); if ((/^(lie|sleep|dead)$/.test(pose) || isFall({ ...s, pose })) && !s.rx && !s.rz) out.push({ x: a, z: b, ry: r, pose, spill: s.spill, pair: s.pair ?? o.pair, side: s.side ?? o.side, fx }); } return out; };
const isGo = (s?: O | null) => s?.pose === "walk" || s?.pose === "run", isFall = (s?: O | null) => !!spillKind(asSpill((s ?? {}) as { pose?: string; spill?: string }));
/** Lo que dura el paso `i`: lo que pide (`T`) o hasta el siguiente. Si el siguiente llega antes (la palabra cae antes de lo previsto), se llega a tiempo: antes se quedaba a medio camino y aparecía de golpe al final (31-12-2026). */
const spanOf = (S: O[], at: number[], i: number) => { const gap = at[i + 1] === undefined ? undefined : at[i + 1] - at[i]; return Math.max(0.05, Math.min(S[i].T ?? gap ?? 1, gap !== undefined && has("clean_frame") ? gap : Infinity)); };
/** LA ACTUACIÓN DE QUIEN HACE DE PIEZA (26-12-2026, recreaciones con planos de cuatro segundos en los que pasan varias cosas): `seq` = [{t, pose, mood, prop, take, hat, talk, to: [x, z], ry, y, T}…], en segundos desde
 *  que entra el plano. Cada paso sale del gesto anterior; con `to` va andando hasta ese punto (pisando de verdad: `dist`), y `y` lo sube o lo baja (una cama que bota, un agujero). */
function play(k: O, g: O, q: O, e: { run: (t: number, a?: O) => void }, x: number, z: number, ry: number, o: O, R: O | null = null) {
  // QUIEN LLEGA ANDANDO, SE PARA (2-1-2027): si su último paso es andar hasta un sitio y el plano sigue, se quedaba con la zancada a medias, como una foto, hasta el corte (segundo y medio en «you just keep walking»). Ahora junta los pies.
  const S = [...(o.seq as O[])], z9 = S[S.length - 1]; if (has("clean_frame") && isGo(z9) && z9.to) S.push({ ...z9, pose: "stand", to: undefined, y: undefined, ry: undefined, T: undefined, after: true }); const clock = (): number[] => { const at: number[] = []; S.forEach((s, j) => at.push(s.after ? at[j - 1] + (S[j - 1].T ?? 1) : when(s.t))); return at; };   /* `t`: segundos, o la palabra de `marks` («m1+0.2») */
  const sm = (u: number) => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v); }, y0 = o.y ?? (S[0]?.y !== undefined && S[0].T === undefined && !(Number(S[0].t ?? 0) > 0) ? S[0].y : 0) /* sin `y` en el actor ni `T` en el primer paso, ya está a esa altura cuando entra el plano: subía medio segundo desde el suelo, atravesando el porche (1-1-2027) */, spot: number[][] = [[x, z, ry, y0]];
  S.forEach((s, i) => { const [a, b, r, h] = spot[i], to = s.to ?? [a, b], dx = to[0] - a, dz = to[1] - b, go = Math.hypot(dx, dz) > 0.05; spot.push([to[0], to[1], s.ry ?? (go && (s.pose === "walk" || s.pose === "run") ? Math.atan2(dx, dz) * 0.86 : r), s.y ?? h]); });
  const how = (v: O) => ({ ...v, state: v.state ?? o.state ?? (o.who === "hero" ? BUZZ.state ?? undefined : undefined) });   // borracho, sus pasos son los de un borracho (Tipsy.ts)
  const lean: number[][] = [[o.rx ?? 0, o.rz ?? 0]]; S.forEach((s, i) => { const down = has("clean_frame") && (isFall(s) || /^(lie|sleep|dead)$/.test(String(s.pose))) /* al caerse deja de estar recostado */; lean.push([s.rx ?? (down ? 0 : lean[i][0]), s.rz ?? (down ? 0 : lean[i][1])]); });
  // LA ZANCADA (31-12-2026): lo que lleva andado sobre el suelo. Quien corre sin moverse del sitio con el mundo pasando (`run_world`) pisa ese suelo, y sin él marca el paso: hasta hoy las piernas se quedaban quietas, corriendo como
  // estatuas (veintisiete sitios, «Everybody runs»). Y al cambiar de rumbo o de cara sin pararse, la zancada sigue donde iba: volvía a empezar y el cuerpo daba un bote.
  const farOf = (j: number) => Math.hypot(spot[j + 1][0] - spot[j][0], spot[j + 1][1] - spot[j][1]);
  // HACIA DÓNDE VA Y HACIA DÓNDE MIRA (31-12-2026). El gesto de andar traía su propio giro (51°, el de los planos automáticos, donde el rumbo se le da aparte), así que en los puestos a mano andaban de lado como los cangrejos (62° de
  // error medio en 92 paseos) y el que corría «hacia la derecha» enseñaba la nuca. Ahora `ry` es hacia dónde mira, tal cual; sin `ry`, hacia donde va, algo vuelto hacia el público; y las piernas pisan en la línea del camino.
  const D = Math.PI / 180, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), cheat = (a: number) => Math.sign(a) * (Math.abs(a) < 90 * D ? 0.7 * Math.abs(a) : 63 * D + (Math.abs(a) - 90 * D) * 1.3); let aimed = !has("clean_frame");
  const aim = () => { aimed = true; if (S[S.length - 1].after && k.s?.userData?.pace) S.pop(); /* en la cinta de correr (`run_world`) no se para nadie */ const cam = (k.focus?.userData.yaw as (() => number) | undefined)?.() ?? 0; S.forEach((s, j) => { const b = spot[j + 1]; b[2] = s.ry ?? spot[j][2]; if (!isGo(s) || farOf(j) <= 0.05) return; const dir = Math.atan2(b[0] - spot[j][0], b[1] - spot[j][1]); if (s.ry === undefined) { b[2] = cam + cheat(wrap(dir - cam)); return; } const off = wrap(s.ry - dir); if (Math.abs(off) > 50 * D && Math.abs(off) < 130 * D) b[2] = dir + Math.sign(off) * 50 * D; }); };
  /** Hacia dónde pisan en el tramo `j`, visto desde su cuerpo (girado `ry`); `back`: va de espaldas. */
  const treadOf = (j: number, ry: number): { tread?: number; back?: boolean } => { const go = farOf(j) > 0.05, dir = go ? Math.atan2(spot[j + 1][0] - spot[j][0], spot[j + 1][1] - spot[j][1]) : (k.s?.userData?.paceDir as number | undefined); if (dir === undefined || !has("clean_frame")) return {}; const off = wrap(dir - ry), back = Math.abs(off) > 130 * D, w = back ? wrap(off + Math.PI) : off; return { tread: Math.max(-0.7, Math.min(0.7, w)), back }; };
  const stride = (at: number[], j: number, v: number): { w: number; dist: number; gaitK?: number; left?: number } => { const s = S[j], far = farOf(j), T = spanOf(S, at, j), tr = far > 0.05 ? stroll(far, T, v, how(s), j > 0 && !isGo(S[j - 1]) /* si el plano entra con él andando, ya viene andando */, !isGo(S[j + 1])) : null, pace = k.s?.userData?.pace as ((u: number) => number) | undefined; if (tr && !pace) return tr;
    const ground = pace ? pace(at[j] + v) - pace(at[j]) : v * (s.pose === "run" ? 2.9 : 1.1), top = (pace ? (pace(at[j] + 0.01) - pace(at[j])) / 0.01 : s.pose === "run" ? 2.9 : 1.1) + (tr ? far / T : 0), gaitK = stroll(60 * Math.max(0.3, top), 60, 1, how(s), false, false).gaitK; return { w: tr?.w ?? Math.min(1, v / T), dist: ((tr ? tr.dist / tr.gaitK : 0) + ground) * gaitK, gaitK, left: tr?.left }; };
  const walked = (at: number[], i: number) => { let d = 0; for (let j = i - 1; j >= 0 && isGo(S[j]); j--) d += stride(at, j, at[j + 1] - at[j]).dist; return d; };
  g.userData.near = true; const step = (t: number, u: number) => { if (!aimed) aim(); const at = clock(); let i = 0; while (i + 1 < S.length && u >= at[i + 1]) i++; const s = S[i], v = u - at[i], A = spot[i], B = spot[i + 1], T = spanOf(S, at, i), w = Math.min(1, v / T), foot = isGo(s), far = Math.hypot(B[0] - A[0], B[1] - A[1]), trip = foot && has("clean_frame") ? stride(at, i, v) : null, e1 = trip ? trip.w : foot ? w : sm(w), turn = !i && foot && has("clean_frame") ? 1 /* entra ya de camino */ : sm(v / 0.22);
    g.position.x = A[0] + (B[0] - A[0]) * e1; g.position.z = A[1] + (B[1] - A[1]) * e1; let d = B[2] - A[2]; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; g.rotation.y = A[2] + d * turn; q.position.y = A[3] + (B[3] - A[3]) * e1; const p = i ? S[i - 1] : null, was = i ? spot[i - 1] : A, d0 = Math.hypot(A[0] - was[0], A[1] - was[1]), T0 = p ? spanOf(S, at, i - 1) : 1, end = p && !foot && isGo(p) && has("clean_frame") ? stride(at, i - 1, T0) : null, came = end ? { dist: (treadOf(i - 1, g.rotation.y).back ? -1 : 1) * (end.dist + walked(at, i - 1)), gaitK: end.gaitK, left: end.left === undefined ? undefined : -v } : {};   // acaba de llegar: se asienta desde la última zancada
    if (R) { const la = lean[i], lb = lean[i + 1]; R.rotation.set(la[0] + (lb[0] - la[0]) * e1, 0, la[1] + (lb[1] - la[1]) * e1 + (s.spin ?? 0) * v); }
    const go = foot ? treadOf(i, g.rotation.y) : end ? treadOf(i - 1, g.rotation.y) : {}, sign = go.back ? -1 : 1;
    e.run(t, { ...s, ...(go.tread !== undefined ? { tread: go.tread } : {}), ...(s.hat && i && s.hat !== (p!.hat ?? o.hat) ? { hatNew: true } : {}), bt: v + (i ? 0 : o.lead ?? 0.3), ...(trip ? { dist: sign * (trip.dist + walked(at, i)), gaitK: trip.gaitK, left: trip.left } : foot ? { dist: far * w } : came), ...(isFall(s) ? { bd: i + 1 < S.length ? at[i + 1] - at[i] : BEAT.bd ? BEAT.bd - at[i] : undefined } : {}), ...(p ? { from: p.pose, fromProp: p.prop ?? o.prop, fromPaw: p.paw ?? o.paw, fromSeat: p.seat, fromBt: u - at[i - 1] + (i === 1 ? o.lead ?? 0.3 : 0) /* el primer gesto ya llevaba su adelanto: sin contarlo, al cambiar se partía de otra figura y las manos pegaban un salto (31-12-2026) */, fromMood: p.mood ?? o.mood, ...(isFall(p) ? { fromBd: at[i] - at[i - 1], fromSpill: p.spill, fromSide: p.side } : {}) } : {}) }); return { i, v, at }; };
  // NADIE SALTA AL CAMBIAR DE GESTO (31-12-2026: medidos 767 cambios en 290 sitios, en uno de cada tres una mano aparecía de golpe a más de 10 cm): casi todo lo arregla salir del gesto anterior tal como estaba; lo que quede
  // (coge o suelta algo, la mano en un botón, se levanta de gatas, un paso tan corto que el anterior no había acabado) se mide una vez, en el instante del cambio, y se reparte en el primer cuarto de segundo: el cuerpo entero y,
  // con él, las manos. Es función del plano, no de los fotogramas de antes.
  const rest = new Map<string, Figure | null>(), root = (e as O).root as O, EASE = 0.26, still = (v: O) => isFall(v) || /^(lie|sleep|dead|faint)$/.test(String(v.pose));
  const act = (t: number, u: number): void => { let r = step(t, u); if (!r.i || r.v >= EASE || !root?.userData?.arms || !root.userData.rig?.torso || (still(S[r.i]) || still(S[r.i - 1])) && !(isFall(S[r.i - 1]) && still(S[r.i]) && !isFall(S[r.i])) /* de caerse a quedarse en el suelo, sí */ || !has("clean_frame")) return;
    const id = `${r.i}|${(t - u).toFixed(3)}|${r.at.map((v) => v.toFixed(3)).join()}|${root.userData.lay ? 1 : 0}` /* lo medido mientras se montaba el sitio, antes de saber dónde queda tumbado (Lying.ts), no vale */; let d = rest.get(id);
    if (d === undefined) { const bt = BEAT.bt, now = VOICE.now, u0 = r.at[r.i], t0 = t - r.v; BEAT.bt = u0; VOICE.now = now - r.v; act(t0 - 1e-4, u0 - 1e-4); const a = figureOf(root); step(t0 + 1e-4, u0 + 1e-4); d = apart(a, figureOf(root)); rest.set(id, d); BEAT.bt = bt; VOICE.now = now; r = step(t, u); }
    if (d) lean2(root, d, 1 - sm(r.v / EASE)); };
  k.ups.push((t: number) => act(t, Math.max(0, BEAT.bt)));
}
/** Cómo está en un instante: sus articulaciones y, en las medidas del tronco, sus manos y sus codos. */
type Figure = { j: ({ q: THREE.Quaternion; p: THREE.Vector3 } | null)[]; a: ({ h: THREE.Vector3; e: THREE.Vector3 } | null)[] };
const jointsOf = (root: O): O[] => { const q = root.userData.rig as O; return [q.body, q.L?.hip, q.L?.knee, q.R?.hip, q.R?.knee, q.torso, q.head]; };
const figureOf = (root: O): Figure => ({ j: jointsOf(root).map((o) => (o ? { q: o.quaternion.clone(), p: o.position.clone() } : null)), a: (root.userData.arms as O[]).map((A) => { if (!A?.sh) return null; const s = armShot(A as never); return { h: s.hand, e: s.elbow }; }) });
/** Lo que va de la figura `b` a la `a`; `null`, nada que se note. */
const apart = (a: Figure, b: Figure): Figure | null => { let any = false; const j = a.j.map((x, i) => { const y = b.j[i]; if (!x || !y || x.q.angleTo(y.q) < 0.03 && x.p.distanceTo(y.p) < 0.008) return null; any = true; return { q: x.q.multiply(y.q.invert()), p: x.p.sub(y.p) }; }), arms = a.a.map((x, i) => { const y = b.a[i]; if (!x || !y) return null; x.h.sub(y.h); x.e.sub(y.e); if (x.h.length() < 0.025 && x.e.length() < 0.04) return null; any = true; return x; }); return any ? { j, a: arms } : null; };
/** Le suma a la figura de ahora la parte `w` de lo que le faltaba. */
const lean2 = (root: O, d: Figure, w: number): void => { if (w <= 0) return; const one = new THREE.Quaternion(), now = (root.userData.arms as O[]).map((A, i) => (d.a[i] && A?.sh ? armShot(A as never) : null));
  jointsOf(root).forEach((o, i) => { const x = d.j[i]; if (!o || !x) return; o.quaternion.premultiply(new THREE.Quaternion().slerpQuaternions(one, x.q, w)); o.position.addScaledVector(x.p, w); });
  (root.userData.arms as O[]).forEach((A, i) => { const s = now[i], x = d.a[i]; if (s && x) bendTo(A as never, s.elbow.clone().addScaledVector(x.e, w), s.hand.clone().addScaledVector(x.h, w), false); }); };
/** Los colores escritos en el sitio («#c8414a») pasan a número. */
const nums = (o: O): O => Object.fromEntries(Object.entries(o).map(([n, v]) => [n, typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v) ? parseInt(v.slice(1), 16) : v]));
/** Grupo de una pieza de un plano puesto a mano: no se recoloca, no choca y se dibuja como historia, no como fondo (27-12-2026). `bg: true` = decorado. */
/** `go` [dx, dy, dz, T, desde cuándo]: la pieza se desplaza eso en T segundos (los pilotos bajan de verdad por la espuma). */
const own = (k: O, x: number, z: number, ry: number, o: O): O => { const g = k.group(x, o.y ?? 0, z); g.rotation.y = ry; Object.assign(g.userData, { air: true, decor: true, near: !o.bg, ...(o.bg ? {} : { story: true }), ...(o.story ? { tale: true } : {}) }); if (o.go) { const [dx, dy, dz, T, at] = o.go as [number, number, number, number, any], y0 = o.y ?? 0; k.ups.push(() => { const v = Math.min(1, Math.max(0, (BEAT.bt - when(at, 0)) / (T || 1))), u = v * v * (3 - 2 * v); /* el mismo arranque y frenada que quien va encima (`play`) */ g.position.set(x + dx * u, y0 + dy * u, z + dz * u); }); } return g; };
/** Lo que sale en una foto (26-12-2026): `cast` = [[quién, dx, gesto, cara, tamaño, gorro]…] y `with` = grill | wedding | dinner. Va aplastado contra el papel. */
function photoOf(A: O, k: O, q: O, o: O, s: number, y0: number, zMax: number): void {
  const f = k.group(0, y0, 0.05, q); f.scale.z = 0.16; void zMax; const w = String(o.with ?? "");
  if (w === "grill") { const g = k.group(0.4 * (s / 0.46), 0, 0, f); g.scale.setScalar(s * 1.05); PX.grill09(A, k, g, { fresh: true, shut: true, tag: "NEW" }); }
  if (w === "wedding") { const g = k.group(0, 0, -0.2, f); g.scale.setScalar(s * 0.92); for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI, c = [0xffffff, 0xf6a0c0, 0xf28ab8][i % 3]; k.ball(0.19, c, Math.cos(a) * 1.5, 1.25 + Math.sin(a) * 1.0, 0, g); } [-1.5, 1.5].forEach((x) => k.box(0.1, 1.3, 0.1, 0xffffff, x, 0.65, 0, 0.02, g)); }
  if (w === "dinner") { const g = k.group(0, 0, 1.3, f); g.scale.setScalar(s); k.box(2.6, 0.1, 0.7, 0xc8303a, 0, 0.78, 0, 0.03, g); k.box(2.5, 0.7, 0.6, 0xf4efe4, 0, 0.4, 0, 0.02, g); roastHam(A, k, g, 0.0, 1.0, 0.1, 0.24); }
  ((o.cast ?? []) as [string, number, string?, string?, number?, string?, string?][]).forEach(([who, dx, pose, mood, sc, hat, prop], i) => { const m = put(A, k, f, who, { pose: pose ?? "wave", mood: mood ?? "happy", fx: 0.3 + 0.12 * i, hat, prop }, s * (sc ?? 1), dx, 0, 0.2 * (i % 2)); void m; });
}

export const PROPS: Record<string, PropFn> = {
  // ---- videojuego retro INVENTADO (Luis, 19-12-2026: Earl se come unas setas y acaba dentro de un videojuego). Todo original: setas de
  // fantasía turquesa/violeta con rayas (nunca la roja de puntos blancos), cristales en vez de monedas, plataformas de hierba flotantes,
  // muelles, árboles de cubos, portal de salida y un robot-tostadora de enemigo. Nada de tuberías verdes, bloques «?», castillos ni banderas.
  glow_mushroom(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "plant"); const s = o.s ?? 1, c = C(o, "c", [0x3ad6c8, 0xa86ad8, 0x6ad86a][Math.abs(Math.round(x * 3 + z)) % 3]);
    [[0, 0, 1], [0.32, 0.18, 0.62], [-0.28, 0.12, 0.5]].forEach(([dx, dz, f], i) => { const h = 0.5 * s * f; k.cyl(0.07 * s * f, 0.1 * s * f, h, 0xf4ecd8, dx * s, h / 2, dz * s, g, 10);
      const cap = new A.THREE.Mesh(new A.THREE.SphereGeometry(0.28 * s * f, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), A.T(c, 0.55)); cap.position.set(dx * s, h, dz * s); cap.scale.y = 0.75; cap.castShadow = true; g.add(cap);
      const band = new A.THREE.Mesh(new A.THREE.TorusGeometry(0.2 * s * f, 0.025 * s * f, 6, 20), A.T(0xffffff, 0.6)); band.rotation.x = Math.PI / 2; band.position.set(dx * s, h + 0.08 * s * f, dz * s); g.add(band); void i; });
    k.ups.push((t: number) => { g.children.forEach((m: O, j: number) => { if (m.material?.emissive) m.material.emissiveIntensity = 0.5 + 0.35 * Math.sin(t * 2.4 + j + x); }); }); },
  giant_mushroom(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "mascot"); const s = o.s ?? 1, c = C(o, "c", 0xa86ad8);
    k.cyl(0.38 * s, 0.5 * s, 1.6 * s, 0xf4ecd8, 0, 0.8 * s, 0, g, 20);
    const cap = new A.THREE.Mesh(new A.THREE.SphereGeometry(1.15 * s, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), A.T(c, 0.35)); cap.position.y = 1.55 * s; cap.scale.y = 0.62; cap.castShadow = true; g.add(cap);
    for (let i = 0; i < 3; i++) { const b = new A.THREE.Mesh(new A.THREE.TorusGeometry(1.0 * s - i * 0.28 * s, 0.05 * s, 6, 30), A.T(0x3ad6c8, 0.6)); b.rotation.x = Math.PI / 2; b.position.y = 1.62 * s + i * 0.17 * s; g.add(b); }
    // cara en el tallo (como los objetos con cara del canal): ojos grandes y sonrisa
    [-0.15, 0.15].forEach((ex) => { k.ball(0.11 * s, 0xffffff, ex * s, 1.05 * s, 0.42 * s, g); k.ball(0.055 * s, 0x1d1d22, ex * s, 1.05 * s, 0.51 * s, g); });
    const m = new A.THREE.Mesh(new A.THREE.TorusGeometry(0.12 * s, 0.025 * s, 6, 16, Math.PI), A.T(0x5a1a2a)); m.position.set(0, 0.86 * s, 0.47 * s); m.rotation.z = Math.PI; g.add(m);
    k.ups.push((t: number) => { cap.rotation.y = 0.1 * Math.sin(t * 0.8 + x); g.scale.y = 1 + 0.02 * Math.sin(t * 1.6 + z); }); },
  float_platform(A, k, x, z, ry, o) { const g = k.group(x, o.y ?? 2.2, z); g.userData.air = true; g.rotation.y = ry; const w = o.w ?? 2.2;
    k.box(w, 0.42, 1.1, 0x9a6a3a, 0, 0, 0, 0.06, g); k.box(w + 0.06, 0.16, 1.16, 0x5ac84a, 0, 0.26, 0, 0.05, g);
    for (let i = 0; i < 4; i++) k.box(0.12, 0.14 + 0.08 * (i % 2), 0.05, 0x3a9a3a, -w / 2 + 0.3 + i * (w - 0.6) / 3, -0.24, 0.56, 0.02, g);
    k.ups.push((t: number) => { g.position.y = (o.y ?? 2.2) + 0.06 * Math.sin(t * 1.3 + x); }); },
  gem(A, k, x, z, ry, o) { const g = k.group(x, o.y ?? 1.4, z); g.userData.air = true; const c = C(o, "c", [0xff3a8a, 0x3ad6ff, 0xffd23a][Math.abs(Math.round(x * 2 + z)) % 3]);
    const m = new A.THREE.Mesh(new A.THREE.OctahedronGeometry(0.22, 0), A.T(c, 0.6)); m.scale.y = 1.4; m.castShadow = true; g.add(m); void ry;
    k.ups.push((t: number) => { m.rotation.y = t * 2.2 + x; g.position.y = (o.y ?? 1.4) + 0.1 * Math.sin(t * 2.6 + z); }); },
  spring_pad(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); k.cyl(0.4, 0.45, 0.12, 0x2a2a30, 0, 0.06, 0, g, 18);
    for (let i = 0; i < 4; i++) { const r = new A.THREE.Mesh(new A.THREE.TorusGeometry(0.26, 0.03, 6, 18), A.T(0xc8ccd4, 0.2)); r.rotation.x = Math.PI / 2; r.position.y = 0.18 + i * 0.09; g.add(r); }
    k.cyl(0.42, 0.42, 0.08, C(o, "c", 0xff3a3a), 0, 0.55, 0, g, 18); void o; },
  block_tree(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "tree"); const s = o.s ?? 1.15; k.box(0.32 * s, 1.4 * s, 0.32 * s, 0x8a5a34, 0, 0.7 * s, 0, 0.02, g);
    [[0, 1.9, 0, 1.4], [0, 2.75, 0, 0.95], [0.45, 2.2, 0.2, 0.7]].forEach(([dx, y, dz, b]) => k.box(b * s, b * s, b * s, C(o, "c", 0x3aaa4a), dx * s, y * s, dz * s, 0.04, g)); },
  exit_portal(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "arch"); [-1.05, 1.05].forEach((px) => k.box(0.22, 0.4, 0.4, 0x5a5a66, px, 0.2, 0, 0.03, g));
    const ring = new A.THREE.Mesh(new A.THREE.TorusGeometry(1.0, 0.13, 12, 36), A.T(0x3ad6ff, 0.8)); ring.position.y = 1.45; g.add(ring);
    const disc = new A.THREE.Mesh(new A.THREE.CircleGeometry(0.9, 32), new A.THREE.MeshBasicMaterial({ color: 0xa86aff, transparent: true, opacity: 0.55 })); disc.position.y = 1.45; g.add(disc);
    A.label(k, ["EXIT"], 0.9, 0.3, "#1d1d22", "#3ad6ff", x, 2.75, z + 0.05, ry); void o;
    k.ups.push((t: number) => { disc.rotation.z = t * 2; ring.scale.setScalar(1 + 0.04 * Math.sin(t * 5)); }); },
  toaster_bot(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "mascot"); const s = o.s ?? 1, body = k.group(0, 0, 0, g); body.scale.setScalar(s);
    k.box(0.7, 0.55, 0.45, 0xc8ccd4, 0, 0.6, 0, 0.08, body); [-0.14, 0.14].forEach((sx) => k.box(0.12, 0.04, 0.32, 0x1d1d22, sx, 0.88, 0, 0.01, body));
    [-0.15, 0.15].forEach((ex) => { k.ball(0.08, 0xffffff, ex, 0.65, 0.23, body); k.ball(0.04, 0xd6262e, ex, 0.65, 0.3, body); });
    k.box(0.26, 0.04, 0.02, 0x1d1d22, 0, 0.5, 0.235, 0.01, body);
    const legs = [-0.2, 0.2].map((lx) => { const l = k.group(lx, 0.33, 0, body); k.box(0.07, 0.33, 0.07, 0x5a5a66, 0, -0.165, 0, 0.01, l); k.box(0.16, 0.06, 0.2, 0x2a2a30, 0, -0.33, 0.04, 0.01, l); return l; });
    k.ups.push((t: number) => { legs[0].rotation.x = 0.5 * Math.sin(t * 6 + x); legs[1].rotation.x = -0.5 * Math.sin(t * 6 + x); body.position.y = 0.03 * Math.abs(Math.sin(t * 6 + x)); }); },
  hp_sign(A, k, x, z, ry, o) { PW.hpSign(A, k, G(k, x, z, ry, "pole"), String(o.text ?? "FINAL BOSS")); },
  pixel_hill(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "rock"); const s = o.s ?? 1, c = C(o, "c", 0x4ab84a);
    [[3.2, 0.8, 0], [2.2, 1.6, 0], [1.2, 2.4, 0]].forEach(([w, h]) => k.box(w * s, h * s, 2 * s, c, 0, h * s / 2, 0, 0.04, g)); },
  // ---- guerra del amigo invisible (Earl, 16-12-2026): árbol, vela, sacos terreros y catapulta de pastel de frutas
  xmas_tree(A, k, x, z, ry, o) { PZ.xmasTree(A, k, glows(G(k, x, z, ry, "prop"), 1.7 * (o.s ?? 1), 1.1 * (o.s ?? 1)), o.s ?? 1, seedAt(x, z)); },
  candle_table(A, k, x, z, ry, o) { PM37.candleTable(k, glows(G(k, x, z, ry, "table"), 1.4, 1.1, 0), o, (m) => { glow(A, m, 0xffc41a, 1.0); }); },
  sandbags(A, k, x, z, ry, o) { const w = o.w ?? 3.2, rows = o.rows ?? 3, g = G(k, x, z, ry, "barrier"); const n = Math.max(2, Math.round(w / 0.55));
    for (let j = 0; j < rows; j++) for (let i = 0; i < n - (j % 2); i++) k.box(0.54, 0.24, 0.4, j % 2 ? 0xc8b07a : 0xb89c66, -w / 2 + 0.28 + i * (w / n) + (j % 2) * (w / n / 2), 0.12 + j * 0.23, 0, 0.11, g); },
  flying_cake(A, k, x, z, ry, o) { const g = k.group(x, o.y ?? 2.0, z); g.userData.air = true; g.rotation.y = ry; PC.fruitCake(k, g); void A;
    k.ups.push((t: number) => { g.position.y = (o.y ?? 2.0) + 0.22 * Math.sin(t * 4 + x); g.rotation.z = t * 3 * (x < 0 ? -1 : 1); }); },
  catapult(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); const wood = 0x8a5a34; [-0.45, 0.45].forEach((s) => { k.box(0.14, 0.16, 1.6, wood, s, 0.2, 0, 0.03, g); k.box(0.12, 0.8, 0.14, wood, s, 0.6, 0.1, 0.02, g); });
    [-0.55, 0.55].forEach((s) => [-0.6, 0.6].forEach((d) => { k.cyl(0.16, 0.16, 0.1, 0x3a3a40, s, 0.16, d, g, 14).rotation.z = Math.PI / 2; })); k.box(1.0, 0.1, 0.1, 0x6a3a1e, 0, 0.98, 0.1, 0.02, g);
    const arm = k.group(0, 0.6, 0.1, g); k.box(0.12, 0.1, 1.3, wood, 0, 0, -0.45, 0.02, arm); k.box(0.46, 0.08, 0.46, 0x6a3a1e, 0, 0.05, -1.1, 0.03, arm);
    k.box(0.58, 0.36, 0.44, 0x7a3a1a, 0, 0.27, -1.1, 0.12, arm); [[-0.1, 0xd6262e], [0.04, 0x3a9a4a], [0.13, 0xd6262e], [-0.02, 0xffd23a]].forEach(([a, c], i) => k.ball(0.07, c, a * 1.4, 0.47, -1.1 + (i - 1.5) * 0.09, arm));
    k.ups.push((t: number) => { arm.rotation.x = 0.25 + 0.3 * Math.pow(Math.max(0, Math.sin(t * 3.2)), 3); }); },
  // ---- nevera lista que manda (Rocco, 16-12-2026): nevera con pantalla (y cadena), estantes llenos y mesa de quesos de vecinos
  smart_fridge(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "appliance"), c = C(o, "c", 0xc8ccd4); k.box(1.2, 2.1, 0.75, c, 0, 1.05, 0, 0.08, g); k.box(0.02, 2.0, 0.02, 0x6a6e76, 0, 1.05, 0.385, 0.004, g);
    [-0.1, 0.1].forEach((s) => k.box(0.05, 0.7, 0.06, 0x6a6e76, s, 1.0, 0.41, 0.015, g)); glow(A, k.box(0.46, 0.6, 0.02, 0x3ad0ff, 0.32, 1.48, 0.39, 0.01, g), 0x3ad0ff, 0.7);
    const eye = k.group(0.32, 1.5, 0.41, g); [-0.09, 0.09].forEach((s) => k.ball(0.05, 0x14101c, s, 0.06, 0, eye)); k.box(0.22, 0.035, 0.02, 0x14101c, 0, -0.12, 0, 0.008, eye);
    if (o.chain) { [0.95, 1.2].forEach((y, i) => { const b = k.box(1.28, 0.07, 0.04, 0x8a8e96, 0, y, 0.45, 0.02, g); b.rotation.z = i ? 0.12 : -0.12; }); k.box(0.22, 0.24, 0.1, 0xf2c84a, 0, 1.07, 0.5, 0.03, g); } },
  food_shelf(A, k, x, z, ry, o) { P9.foodShelf(k, G(k, x, z, ry, "shelf"), o.w ?? 2.6, o.seed ?? 0); void A; },
  cheese_table(A, k, x, z, ry, o) { const w = o.w ?? 2.2, g = G(k, x, z, ry, "table"); k.box(w, 0.06, 0.8, 0xd6262e, 0, 0.78, 0, 0.02, g); legs4(k, g, w - 0.1, 0.7, 0.76, 0x8a5a34, 0.06);
    const n = Math.floor(w / 0.42); for (let i = 0; i < n; i++) { const px = -w / 2 + 0.25 + i * ((w - 0.45) / Math.max(1, n - 1)); for (let j = 0; j < 1 + (i % 3 === 1 ? 1 : 0); j++) { k.cyl(0.17, 0.17, 0.13, 0xf2c84a, px, 0.875 + j * 0.135, 0, g, 16); k.ball(0.028, 0xd8a020, px + 0.06, 0.945 + j * 0.135, 0.08, g); } }
    const card = k.group(0, 0.55, 0.42, g), l = A.label(k, [o.text ?? "$1"], 0.44, 0.24, "#f2f2ee", "#1d1d22", x + Math.sin(ry) * 0.45, 0.55, z + Math.cos(ry) * 0.45, ry); card.userData.tag = true; k.box(0.5, 0.3, 0.04, 0xf2f2ee, 0, 0, 0, 0.01, card); if (has("clean_frame")) { l.removeFromParent(); l.position.set(0, 0, 0.03); l.rotation.y = 0; card.add(l); } },
  // ---- maleta perdida (Rocco, 15-12-2026): cinta con maletas que pasan, estanterías de maletas, maleta abierta y etiqueta de precio
  bag_belt(A, k, x, z, ry, o) { const w = o.w ?? 4.6, g = G(k, x, z, ry, "counter"); k.box(w, 0.6, 0.9, 0x8a8e96, 0, 0.3, 0, 0.04, g); k.box(w, 0.04, 0.8, 0x2a2c34, 0, 0.62, 0, 0.005, g);
    const n = 5, step = (w - 0.7) / n; for (let i = 0; i < n; i++) { const c = suitcase(k, g, 0.5, 0.36, 0.34, CASES[i % CASES.length]); const set = (t: number) => c.position.set(-(w - 0.7) / 2 + ((i * step + t * 0.45) % (w - 0.7)), 0.64, 0); set(0); k.ups.push(set); } void A; },
  case_shelf(A, k, x, z, ry, o) { const w = o.w ?? 2.4, lv = o.levels ?? 3, g = G(k, x, z, ry, "shelf"); [-1, 1].forEach((s) => k.box(0.08, lv * 0.62 + 0.1, 0.5, 0x6a6e76, s * w / 2, (lv * 0.62 + 0.1) / 2, 0, 0.01, g));
    for (let l = 0; l < lv; l++) { const y = 0.1 + l * 0.62; k.box(w, 0.05, 0.52, 0x8a6a4a, 0, y, 0, 0.005, g); const n = Math.floor(w / 0.58); for (let i = 0; i < n; i++) suitcase(k, g, 0.48, 0.34 + 0.12 * rnd1(l * 9 + i), 0.34, CASES[(l * 2 + i + (o.seed ?? 0)) % CASES.length]).position.set(-w / 2 + 0.34 + i * ((w - 0.2) / n), y + 0.025, 0); } void A; },
  case_stack(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "pile"); let y = 0; for (let i = 0; i < (o.n ?? 3); i++) { const w = 0.9 - i * 0.14, h = 0.38 - i * 0.03; const c = suitcase(k, g, w, h, 0.5 - i * 0.05, CASES[(i + (o.seed ?? 0)) % CASES.length]); c.position.set((rnd1(i + 3) - 0.5) * 0.12, y, 0); y += h + 0.07; } void A; },
  open_case(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "counter"), c = C(o, "c", 0xd6262e), dark = A.shade(c, 0.55);
    [-0.6, 0.6].forEach((sx) => [-0.28, 0.28].forEach((sz) => k.box(0.05, 0.5, 0.05, 0x8a5a34, sx, 0.25, sz, 0.008, g))); [-0.28, 0.28].forEach((sz) => k.box(1.25, 0.05, 0.06, 0x8a5a34, 0, 0.5, sz, 0.008, g));   // banqueta portaequipajes
    k.box(1.3, 0.24, 0.72, c, 0, 0.645, 0, 0.07, g); k.box(1.18, 0.03, 0.6, 0xf2e4c0, 0, 0.775, 0, 0.005, g);
    const lid = k.group(0, 0.76, -0.36, g); lid.rotation.x = -0.3; k.box(1.3, 0.8, 0.12, c, 0, 0.4, 0, 0.07, lid); k.box(1.16, 0.66, 0.02, 0xf2e4c0, 0, 0.4, 0.07, 0.005, lid); [-0.35, 0.35].forEach((sx) => k.box(0.08, 0.68, 0.02, dark, sx, 0.4, 0.085, 0.004, lid));
    [-0.22, 0.22].forEach((sx) => k.box(0.05, 0.09, 0.05, 0x1d1d22, sx, 0.62, 0.39, 0.006, g)); k.box(0.5, 0.05, 0.06, 0x1d1d22, 0, 0.66, 0.41, 0.01, g);   // asa
    [[-0.38, 0xf4f4f2], [-0.08, 0x2a6ad6], [0.22, 0xffd23a], [0.45, 0x3ad06a]].forEach(([xx, cc], i) => { const sk = k.group(xx as number, 0.83, 0.02 - (i % 2) * 0.12, g); sk.rotation.y = (i - 1.5) * 0.35; k.box(0.13, 0.08, 0.34, cc as number, 0, 0, 0, 0.035, sk); k.box(0.22, 0.08, 0.13, cc as number, 0.05, 0.005, 0.15, 0.035, sk); k.box(0.135, 0.085, 0.05, 0xd6262e, 0, 0, -0.14, 0.01, sk); }); },
  tag_sign(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "pole"); k.box(0.07, 1.9, 0.07, 0x8a8e96, 0, 0.95, 0, 0.01, g); k.box(0.45, 0.04, 0.45, 0x8a8e96, 0, 0.02, 0, 0.01, g); k.box(1.0, 0.62, 0.06, 0xf2c84a, 0, 2.15, 0, 0.03, g); A.label(k, [o.text ?? "$12"], 0.88, 0.5, "#f2c84a", "#b01a1a", x + Math.sin(ry) * 0.05, 2.15, z + Math.cos(ry) * 0.05, ry); },
  // ---- historia de las galletas (Rocco, 20-12-2026): bote de galletas a escala de dibujos y cartel de «se vende»
  cookie_jar(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); const n = Math.max(0, Math.min(8, o.n ?? 5));
    k.box(0.7, 0.05, 0.7, 0x8a5a34, 0, 0.025, 0, 0.01, g); k.cyl(0.26, 0.26, 0.5, 0xcfe8f2, 0, 0.3, 0, g, 18); k.cyl(0.24, 0.24, 0.04, 0xf2f8fc, 0, 0.56, 0, g, 18);
    k.cyl(0.29, 0.29, 0.07, 0xd6262e, 0, 0.6, 0, g, 18); k.cyl(0.05, 0.05, 0.09, 0xb0202a, 0, 0.68, 0, g, 10);
    for (let i = 0; i < n; i++) { const a = i * 2.4; k.cyl(0.11, 0.11, 0.035, 0xc8904a, Math.cos(a) * 0.09, 0.1 + i * 0.045, Math.sin(a) * 0.09, g, 14); k.box(0.03, 0.04, 0.03, 0x5a3418, Math.cos(a) * 0.09 + 0.03, 0.12 + i * 0.045, Math.sin(a) * 0.09, 0.004, g); } },
  sale_sign(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "pole"); k.box(0.07, 1.2, 0.07, 0x6a4a2a, 0, 0.6, 0, 0.01, g); k.box(0.9, 0.06, 0.07, 0x6a4a2a, 0.4, 1.17, 0, 0.01, g); k.box(0.8, 0.55, 0.05, 0xf4f2ec, 0.45, 0.88, 0, 0.03, g); k.box(0.8, 0.12, 0.06, 0xd6262e, 0.45, 0.62, 0, 0.01, g);
    A.label(k, [o.text ?? "FOR SALE"], 0.74, 0.34, "#f4f2ec", "#d6262e", x + Math.cos(ry) * 0.45 + Math.sin(ry) * 0.04, 0.92, z - Math.sin(ry) * 0.45 + Math.cos(ry) * 0.04, ry); },
  // ---- reglas de la casa de sus padres (Rocco, 16-12-2026): termostato vigilado, toallas «buenas», mesa del jamón y escalera con el padre
  thermostat(A, k, x, z, ry, o) { const g = k.group(x, o.y ?? 1.75, z); g.userData.air = true; g.rotation.y = ry; g.scale.setScalar(o.s ?? 1); k.box(0.62, 0.62, 0.05, 0xd8b04a, 0, 0, 0, 0.04, g); k.box(0.52, 0.52, 0.06, 0xf6f2e8, 0, 0, 0.01, 0.04, g);
    const ring = new A.THREE.Mesh(new A.THREE.TorusGeometry(0.2, 0.025, 8, 28), A.T(C(o, "c", 0x3ad0ff), 0.8)); ring.position.z = 0.05; g.add(ring); k.ups.push((t: number) => { ring.scale.setScalar(1 + 0.05 * Math.sin(t * 4)); });
    const l = A.label(k, [o.text ?? "62°"], 0.3, 0.2, "#10202c", "#7ae8ff", 0, 0, 0, 0, true); l.removeFromParent(); l.position.set(0, 0, 0.055); g.add(l); l.userData.dist = 2.4 * (o.s ?? 1); k.focus = l; },
  towel_rack(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "rack"); const c = C(o, "c", 0xf2c84a); [-0.6, 0.6].forEach((s) => { k.box(0.06, 1.5, 0.06, 0xd8b04a, s, 0.75, 0, 0.01, g); k.box(0.3, 0.04, 0.3, 0xd8b04a, s, 0.02, 0, 0.01, g); }); k.box(1.26, 0.05, 0.05, 0xd8b04a, 0, 1.5, 0, 0.01, g);
    [-0.34, 0.06, 0.4].forEach((px, i) => { k.box(0.32, 0.72, 0.09, i === 1 ? 0xfaf6ee : c, px, 1.17, 0, 0.03, g); k.box(0.33, 0.07, 0.1, 0xb0202a, px, 0.95, 0, 0.01, g); }); },
  family_table(A, k, x, z, ry, o) {   // cena familiar (23-12-2026): 4 sillas al otro lado mirando a cámara y 1 en cada cabecera, todas hacia la mesa; el lado de la cámara, libre
    const w = o.w ?? 3.4, g = G(k, x, z, ry, "table"); k.box(w, 0.07, 1.1, 0xb0202a, 0, 0.76, 0, 0.02, g); k.box(w + 0.02, 0.18, 0.02, 0xf4f4f2, 0, 0.67, 0.56, 0.01, g); legs4(k, g, w - 0.1, 1.0, 0.74, 0x6a3a1e, 0.07);
    const n = 4; for (let i = 0; i < n; i++) { const cx = -w / 2 + 0.5 + i * (w - 1.0) / (n - 1); chairIn(k, g, cx, -0.85, 0, 0x6a3a1e);
      k.cyl(0.16, 0.16, 0.015, 0xf4f4f2, cx, 0.8, -0.32, g, 20); k.cyl(0.03, 0.025, 0.12, 0xdff4ff, cx + 0.22, 0.86, -0.36, g, 10); }   // plato y vaso de cada uno
    if (o.endL !== false) chairIn(k, g, -w / 2 - 0.42, 0, Math.PI / 2, 0x6a3a1e); chairIn(k, g, w / 2 + 0.42, 0, -Math.PI / 2, 0x6a3a1e);   // endL: false = paso libre por la izquierda (entra por la puerta)
    if (o.food === "veg") { const v = k.group(0, 0, -0.32, g); PX.vegPlates(k, v, { n: 4, w: w - 1.0, y: 0.812 }); const b = k.group(0, 0, 0.14, g); PX.vegPlates(k, b, { n: 3, w: 1.5, y: 0.812 }); return; }   // cena de verduras (26-12-2026: nadie se levanta hasta que se las coma)
    const hx = o.hx ?? 0; k.cyl(0.36, 0.36, 0.03, 0xe8e8f0, hx, 0.81, 0.12, g, 24); const ham = roastHam(A, k, g, hx, 0.975, 0.12, 0.2);   // algo más bajo: no tapa a quien cena detrás   // del tamaño de un jamón: no tapa las caras de los que cenan
    if (o.focus) { k.focus = ham; ham.userData.dist = 2.2; }   // insert: el jamón de cerca con su bandeja y la mesa
    [[-1.0, 0x3f9a44], [0.95, 0xf2e2b0], [1.35, 0x8a2a6a]].forEach(([px, c]) => { if (Math.abs(px - hx) < 0.75) px = hx + (hx > 0 ? -0.85 : 0.85);   // ninguna fuente metida en el jamón (tapaba su parte de delante en el plano de cerca)
      k.cyl(0.2, 0.15, 0.13, 0xffffff, px, 0.86, 0.15, g, 16); k.ball(0.14, c, px, 0.93, 0.15, g).scale.set(1, 0.55, 1); });
    [-0.55, 0.6].forEach((px) => { k.cyl(0.025, 0.025, 0.32, 0xfaf4e4, px, 0.96, 0.3, g, 8); const f = glow(A, k.ball(0.04, 0xffc41a, px, 1.17, 0.3, g), 0xffc41a, 1.0); k.ups.push((t: number) => f.scale.set(1, 1.5 + 0.3 * Math.sin(t * 9 + px), 1)); }); },
  holiday_table(A, k, x, z, ry, o) { const w = o.w ?? 3.4, g = G(k, x, z, ry, "table"); k.box(w, 0.07, 1.0, 0xb0202a, 0, 0.76, 0, 0.02, g); legs4(k, g, w - 0.1, 0.9, 0.74, 0x6a3a1e, 0.07);
    [-w / 2 + 0.45, w / 2 - 0.45].forEach((cx) => chairIn(k, g, cx, -0.8, 0, 0x6a3a1e));
    const hx = o.hx ?? -1.0; k.cyl(0.55, 0.55, 0.04, 0xe8e8f0, hx, 0.82, 0, g, 24); const ham = roastHam(A, k, g, hx, 1.14, 0, 0.4); if (o.focus) { k.focus = ham; ham.userData.dist = 3.2; }   // insert: el jamón de cerca (23-12-2026)
    [[0.3, 0x3f9a44], [0.9, 0xf2e2b0], [1.35, 0x8a2a6a]].forEach(([px, c]) => { if (Math.abs(px - hx) < 1.1) px = hx + (hx > 0 ? -1.2 : 1.2);
      k.cyl(0.2, 0.15, 0.13, 0xffffff, px, 0.86, 0.05, g, 16); k.ball(0.14, c, px, 0.93, 0.05, g).scale.set(1, 0.55, 1); });
    [-0.3, 0.6].forEach((px) => { k.cyl(0.025, 0.025, 0.32, 0xfaf4e4, px, 0.96, -0.3, g, 8); const f = glow(A, k.ball(0.04, 0xffc41a, px, 1.17, -0.3, g), 0xffc41a, 1.0); k.ups.push((t: number) => f.scale.set(1, 1.5 + 0.3 * Math.sin(t * 9 + px), 1)); }); },
  /** Escalera contra la pared con la puerta de arriba encendida y el padre en bata en el rellano. */
  dad_stairs(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); const n = 6, sw = 0.28, sh = 0.17, x0 = -1.7;
    for (let i = 0; i < n; i++) k.box(sw, sh * (i + 1), 0.8, i % 2 ? 0x8a5a34 : 0x9a6a3e, x0 + sw * (i + 0.5), sh * (i + 1) / 2, 0, 0.01, g);
    const top = n * sh, lx = x0 + n * sw; k.box(1.2, top, 0.8, 0x9a6a3e, lx + 0.6, top / 2, 0, 0.01, g);
    const lit = glow(A, k.box(0.95, 1.95, 0.05, 0xffe27a, lx + 0.62, top + 0.98, -0.34, 0.01, g), 0xffe27a, 1.0); k.ups.push((t: number) => { lit.visible = t > (o.on ?? 0.5); });
    k.box(1.1, 2.05, 0.03, 0x4a2a1a, lx + 0.62, top + 1.02, -0.38, 0.01, g);
    const d = k.group(lx + 0.6, top, 0.05, g); const robe = C(o, "c", 0x8a2a2a), skin = 0xe8b48a;
    [-0.11, 0.11].forEach((s) => k.box(0.14, 0.35, 0.16, skin, s, 0.175, 0, 0.04, d)); const body = new A.THREE.Mesh(new A.THREE.CylinderGeometry(0.22, 0.34, 1.05, 16), A.T(robe)); body.position.y = 0.87; body.castShadow = true; d.add(body);
    k.box(0.1, 0.55, 0.1, robe, -0.3, 1.08, 0, 0.04, d).rotation.z = -0.35; k.box(0.1, 0.55, 0.1, robe, 0.3, 1.08, 0, 0.04, d).rotation.z = 0.35; k.ball(0.22, skin, 0, 1.6, 0, d);
    [-0.08, 0.08].forEach((e) => { k.ball(0.028, 0x1d1d22, e, 1.63, 0.2, d); k.box(0.11, 0.03, 0.02, 0x4a3a2a, e, 1.71, 0.2, 0.005, d).rotation.z = e > 0 ? 0.35 : -0.35; }); k.box(0.2, 0.055, 0.04, 0x6a5a4a, 0, 1.52, 0.21, 0.02, d); },
  // ---- sátira de EE. UU. (14-12-2026): conciertos, festivales, discotecas, parques, tiendas gigantes, Las Vegas, Hollywood…
  truss_lights(A, k, x, z, ry, o) { const w = o.w ?? 10, h = o.h ?? 6.5, cs = ((o.colors as string[] | undefined) ?? ["#ff3ad0", "#3ad0ff", "#ffd23a", "#7a3aff"]).map((c) => hex(c, 0xffffff));
    const g = G(k, x, z, ry, "pole"); [-1, 1].forEach((s) => k.box(0.35, h, 0.35, 0x3a3e46, s * w / 2, h / 2, 0, 0.02, g)); k.box(w + 0.35, 0.35, 0.35, 0x3a3e46, 0, h, 0, 0.02, g);
    const n = Math.max(3, Math.round(w / 1.6)); const beams = k.group(x, 0, z); beams.userData.air = beams.userData.beams = true; beams.rotation.y = ry;
    for (let i = 0; i < n; i++) { const bx = -w / 2 + 0.8 + i * (w - 1.6) / (n - 1); k.cyl(0.14, 0.18, 0.32, 0x1d1d22, bx, h - 0.35, 0, g, 10);
      const piv = k.group(bx, h - 0.5, 0, beams); const c = cs[i % cs.length]; piv.add(lightCone(c, h + 1.5, 0.12, 1.15));
      k.ups.push((t: number) => { piv.rotation.z = 0.5 * Math.sin(t * 1.3 + i * 1.7); piv.rotation.x = 0.35 + 0.25 * Math.sin(t * 0.9 + i); }); } },
  speaker_stack(A, k, x, z, ry, o) { PZ.speakerStack(A, k, G(k, x, z, ry, "speaker"), o.n ?? 3, seedAt(x, z)); },
  dj_booth(A, k, x, z, ry, o) { PC.djBooth(A, k, G(k, x, z, ry, "counter"), o.text ?? "DJ"); },
  /** PISTA DE BAILE (rehecha el 25-12-2026: 54 planchas sueltas de colores fijos, y él bailaba en el suelo liso de delante). Baldosas de luz con las esquinas redondas sobre un marco oscuro; dos veces por
   *  segundo se encienden otras: unas de color y otras apagadas. Una malla por color. */
  dance_floor(A, k, x, z, ry, o) { const { THREE } = A, w = o.w ?? 6, d = o.d ?? 4, cs = [0xff4ad0, 0x35c8ff, 0xffd23a, 0x8a4aff, 0x2e2454], n = Math.round(w) * Math.round(d), N = Math.round(w), g = k.group(x, 0, z); g.userData.air = g.userData.decor = true; void ry;
    const base = A.flat(k, 0x15102a, w + 0.16, d + 0.16, x, 0.01, z); base.material = A.T(0x15102a); const e = 0.46, r = 0.1, sh = new THREE.Shape(); sh.moveTo(-e + r, -e); sh.lineTo(e - r, -e); sh.quadraticCurveTo(e, -e, e, -e + r); sh.lineTo(e, e - r); sh.quadraticCurveTo(e, e, e - r, e); sh.lineTo(-e + r, e); sh.quadraticCurveTo(-e, e, -e, e - r); sh.lineTo(-e, -e + r); sh.quadraticCurveTo(-e, -e, -e + r, -e);
    const geo = new THREE.ShapeGeometry(sh, 5).rotateX(-Math.PI / 2), M = new THREE.Matrix4(), L = cs.map((c, i) => { const im = new THREE.InstancedMesh(geo, A.T(c, i === 4 ? 0.1 : 0.62), n); im.receiveShadow = true; im.frustumCulled = false; im.userData.plane = im.userData.decor = im.userData.air = true; g.add(im); return im; });
    let was = -1; k.ups.push((t: number) => { const s = Math.floor(t * 2); if (s === was) return; was = s; const cnt = cs.map(() => 0); for (let i = 0; i < n; i++) { const q = i % N, v = Math.floor(i / N), h = Math.abs(Math.sin(q * 12.9898 + v * 78.233 + s * 37.719) * 43758.5453) % 1, c = h < 0.36 ? 4 : Math.floor(((h - 0.36) / 0.64) * 4); M.makeTranslation(q - w / 2 + 0.5, 0.016, v - d / 2 + 0.5); L[c].setMatrixAt(cnt[c]++, M); } L.forEach((im: O, i: number) => { im.count = cnt[i]; im.instanceMatrix.needsUpdate = true; }); }); },
  disco_ball(A, k, x, z, ry, o) { const y = o.y ?? 3.2; const g = k.group(x, y, z); g.userData.air = true; k.box(0.02, (o.ceil ?? 4.6) - y, 0.02, 0x8a8e96, 0, ((o.ceil ?? 4.6) - y) / 2, 0, 0.001, g);
    const b = PC.mirrorBall(k, g, o.r ?? 0.45); k.ups.push((t: number) => { b.rotation.y = t * 1.2; }); void ry; void A; },
  neon(A, k, x, z, ry, o) { const w = o.w ?? 2.4, h = o.h ?? 0.8; const g = k.group(x, o.y ?? 2.6, z); g.userData.air = true; g.userData.wallSign = true;   // como los demás letreros: si cae detrás del titular, se quita en ese plano
    g.rotation.y = ry;
    const l = A.label(k, Array.isArray(o.text) ? o.text : [o.text ?? "OPEN"], w, h, o.bg ?? "#14101c", o.fg ?? "#ff3ad0", 0, 0, 0, 0, true); l.removeFromParent(); g.add(l); if (o.focus !== false) k.focus = l;
    PC.neonFrame(A, k, g, w, h, C(o, "bg", 0x14101c), C(o, "fg", 0xff3ad0)); g.userData.signRoom = [w + 2.4, w + 0.2, x, h + 0.2];   // tubo encendido alrededor (24-12-2026); si el borde lo corta, fitLabels lo arrima
    k.ups.push((t: number) => { l.visible = !(o.flicker && Math.sin(t * 13) > 0.97); }); },
  velvet_rope(A, k, x, z, ry, o) { PM.velvetRope(k, G(k, x, z, ry, "barrier"), o.w ?? 3, C(o, "c", 0xb0202a)); void A; },
  door(A, k, x, z, ry, o) { [x, z] = toWall(x, z, ry); const g = G(k, x, z, ry, "door"); PC.panelDoor(k, g, C(o, "c", [0x8a4a2a, 0x3a5a7a, 0x9a2f2a][seedAt(x, z) % 3]));
    if (o.text) { const l = A.label(k, [o.text], 0.9, 0.3, o.bg ?? "#d6262e", o.fg ?? "#ffffff", 0, 0, 0, 0, true); l.removeFromParent(); l.position.set(0, 1.62, 0.075); g.add(l); } },
  revolving_door(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "door"); const gl = C(o, "c", 0xbfe6f2); k.cyl(1.2, 1.2, 0.12, 0x3a3e46, 0, 0.06, 0, g, 28); k.cyl(1.25, 1.25, 0.2, 0x3a3e46, 0, 2.3, 0, g, 28); k.cyl(0.07, 0.07, 2.3, 0xb8bcc4, 0, 1.15, 0, g, 10);
    k.box(2.0, 2.1, 0.05, gl, 0, 1.12, 0, 0.01, g); k.box(0.05, 2.1, 2.0, gl, 0, 1.12, 0, 0.01, g);
    [-1, 1].forEach((s) => { k.box(0.1, 2.2, 0.1, 0xb8bcc4, s * 1.2, 1.15, 0, 0.01, g); k.box(0.1, 2.2, 0.1, 0xb8bcc4, 0, 1.15, s * 1.2, 0.01, g); k.box(0.04, 2.1, 1.0, gl, s * 1.22, 1.12, 0.62, 0.01, g); k.box(0.04, 2.1, 1.0, gl, s * 1.22, 1.12, -0.62, 0.01, g); }); },
  road_case(A, k, x, z, ry, o) { const n = o.n ?? 2, g = G(k, x, z, ry, "box"); for (let i = 0; i < n; i++) PC.roadCase(k, g, i ? 0.1 + i * 0.74 - 0.01 : 0, !i, [0x2a2d38, 0x7a2330, 0x24476e][(seedAt(x, z) + i) % 3]);
    if (o.text) { const l = A.label(k, [o.text], 0.62, 0.15, "#ffffff", "#1d1d22", 0, 0, 0); l.removeFromParent(); l.position.set(0, 0.21, 0.356); g.add(l); } },
  rack(A, k, x, z, ry, o) {
    const w = o.w ?? 6, h = o.h ?? 5, lv = o.levels ?? 3, g = G(k, x, z, ry, "shelf");
    const cs = [0xc89a62, 0xb07a48, 0xe8d8b8, 0x8a6a3a];
    const stock = has("clay_depth") ? packaging(cs, true) : undefined;
    const step = (h - 0.4) / lv;
    // La bandeja pierde 10 cm en cada extremo. Cada caja ocupa 95 cm, con 15 cm entre cajas.
    const count = Math.floor((w - 0.2 + 0.15) / 1.1);
    for (const s of [-1, 1]) for (const dz of [-0.5, 0.5]) {
      k.box(0.12, h, 0.12, 0xe8862a, s * w / 2, h / 2, dz, 0.01, g);
    }
    for (let l = 0; l < lv; l++) {
      const y = 0.15 + l * step, base = y + 0.19;
      for (const dz of [-0.5, 0.5]) k.box(w - 0.12, 0.14, 0.1, 0x2a6ad6, 0, y, dz, 0.01, g);
      k.box(w - 0.2, 0.12, 1.0, 0xc89a62, 0, y + 0.13, 0, 0.01, g);
      // Altura libre hasta el siguiente travesaño o el extremo superior del poste.
      const limit = (l + 1 < lv ? y + step - 0.07 : h) - base - 0.02;
      if (limit < 0.1) throw new Error("rack: demasiadas baldas para la altura disponible");
      for (let b = 0; b < count; b++) {
        const bh = Math.min(limit, 0.6 + 0.4 * rnd1(l * 13 + b));
        const xx = (b - (count - 1) / 2) * 1.1;
        if (stock) stock(g, l + b, xx, base, 0, 0.95, bh, 0.9);
        else k.box(0.95, bh, 0.9, cs[(l + b) % 4], xx, base + bh / 2, 0, 0.02, g);
      }
    }
  },
  sample_stand(A, k, x, z, ry, o) { k.focus = PZ.sampleStand(A, k, G(k, x, z, ry, "counter"), o.text ?? "FREE SAMPLES", seedAt(x, z)); },
  coaster(A, k, x, z, ry, o) { const w = o.w ?? 30, H = o.h ?? 14, g = G(k, x, z, ry, "ride"); const c = C(o, "c", 0xd6262e); const y = (u: number) => 3 + (H - 3) * Math.pow(Math.max(0, Math.sin(u * Math.PI * 1.5 + 0.4)), 2);
    for (let u = 0; u < 1; u += 0.025) { const px = -w / 2 + u * w, py = y(u), py2 = y(u + 0.025), seg = k.box(w * 0.025 + 0.1, 0.25, 1.4, c, px + w * 0.0125, (py + py2) / 2, 0, 0.02, g); seg.rotation.z = Math.atan2(py2 - py, w * 0.025);
      if (Math.round(u * 40) % 3 === 0) k.box(0.2, py, 0.2, 0xf2f2ee, px, py / 2, 0, 0.01, g); }
    const car = k.group(0, 0, 0, g); k.box(1.4, 0.6, 1.2, 0xffd23a, 0, 0.4, 0, 0.05, car); car.userData.air = true;
    k.ups.push((t: number) => { const u = ((t * 0.08) % 1), py = y(u); car.position.set(-w / 2 + u * w, py, 0); }); },
  castle(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "building"); const c = C(o, "c", 0xf4d8e8), r = C(o, "roof", 0x3a6ad6); k.box(10, 7, 6, c, 0, 3.5, 0, 0.1, g); k.box(3, 4, 0.3, 0x3a2a4a, 0, 2, 3.05, 0.05, g);
    [[-5, 3, 1.6, 12], [5, 3, 1.6, 12], [-2.5, -1, 1.3, 15], [2.5, -1, 1.3, 15], [0, -1.5, 1.8, 20]].forEach(([tx, tz, tr, th]) => { k.cyl(tr, tr, th, c, tx, th / 2, tz, g, 18); const cn = new A.THREE.Mesh(new A.THREE.ConeGeometry(tr * 1.25, tr * 2.6, 18), A.T(r)); cn.position.set(tx, th + tr * 1.3, tz); cn.castShadow = true; g.add(cn); }); },
  queue_rails(A, k, x, z, ry, o) { const w = o.w ?? 6, n = o.n ?? 3, g = G(k, x, z, ry, "barrier"); for (let j = 0; j <= n; j++) { const zz = -j * 1.1; for (let i = 0; i <= Math.round(w / 1.5); i++) { const px = -w / 2 + i * 1.5; k.cyl(0.03, 0.03, 0.95, 0x8a8e96, px, 0.47, zz, g, 8); k.cyl(0.14, 0.14, 0.03, 0x3a3e46, px, 0.015, zz, g, 10); }
    k.box(w, 0.05, 0.04, 0x2a4ad6, 0, 0.85, zz, 0.01, g); } },
  ring(A, k, x, z, ry, o) { const w = o.w ?? 6, g = G(k, x, z, ry, "stage"); k.box(w, 1.0, w, 0x1d1d22, 0, 0.5, 0, 0.03, g); k.box(w - 0.1, 0.06, w - 0.1, 0xf2f2ee, 0, 1.03, 0, 0.02, g);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => k.cyl(0.08, 0.08, 1.5, 0x8a8e96, a * (w / 2 - 0.1), 1.75, b * (w / 2 - 0.1), g, 10));
    [1.45, 1.85, 2.25].forEach((ry2, i) => { const rc = [0xd6262e, 0xf2f2ee, 0x2a6ad6][i]; [-1, 1].forEach((s) => { k.box(w - 0.2, 0.05, 0.05, rc, 0, ry2, s * (w / 2 - 0.1), 0.01, g); k.box(0.05, 0.05, w - 0.2, rc, s * (w / 2 - 0.1), ry2, 0, 0.01, g); }); });
    if (o.text) { const l = A.label(k, [o.text], w * 0.8, 0.6, "#1d1d22", "#ffd23a", 0, 0, 0, 0, true); l.removeFromParent(); l.position.set(0, 0.5, w / 2 + 0.02); g.add(l); } },
  race_car(A, k, x, z, ry, o) { const c = C(o, "c", 0xd6262e), q = k.car(c, x, z, ry, false, "sedan", { rim: 0xffd23a }); PC.raceTrim(A, k, q.body, String(o.num ?? 3), C(o, "c2", c === 0xffd23a ? 0xd6262e : 0xffffff)); },
  canopy(A, k, x, z, ry, o) { const w = o.w ?? 3, g = G(k, x, z, ry, "tent"); const c = C(o, "c", 0x2a6ad6); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => k.box(0.06, 2.4, 0.06, 0xb8bcc4, a * (w / 2 - 0.05), 1.2, b * (w / 2 - 0.05), 0.01, g));
    const t = new A.THREE.Mesh(new A.THREE.ConeGeometry(w * 0.72, 0.6, 4), A.T(c)); t.rotation.y = Math.PI / 4; t.position.y = 2.7; t.castShadow = true; g.add(t); k.box(w, 0.25, 0.04, c, 0, 2.3, w / 2, 0.01, g); },
  smoker(A, k, x, z, ry, o) { PC.smoker(k, G(k, x, z, ry, "grill")); void A; void o; },
  net(A, k, x, z, ry, o) { PS.sportNet(k, G(k, x, z, ry, "fence"), o.w ?? 6, o.h ?? 0.92); void A; },   // `h`: 2.3 = vóley playa
  ring_light(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "lamp"); k.cyl(0.02, 0.02, 1.6, 0x1d1d22, 0, 0.8, 0, g, 8); [0, 2.1, 4.2].forEach((a) => k.box(0.03, 0.03, 0.5, 0x1d1d22, Math.sin(a) * 0.2, 0.08, Math.cos(a) * 0.2, 0.002, g).rotation.y = a);
    const r = new A.THREE.Mesh(new A.THREE.TorusGeometry(0.3, 0.04, 8, 28), A.T(0xffffff, 1.2)); r.position.y = 1.75; g.add(r); void o; },
  // bola de Nochevieja (22-12-2026, vídeo de Times Square): mástil de acero sobre la azotea, bola de cristales que brilla con luces de
  // colores y los números «2027» abajo. La bola baja por el mástil con el campo del beat `"ball": "drop"` (Toon3D: userData.nyeBall).
  // Luna (23-12-2026, prueba de Rocco «la NASA y la Luna»): módulo lunar de patas abiertas con lámina dorada, cráteres planos y la Tierra en el cielo
  lunar_lander(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "vehicle"), m = k.group(0, 0, 0, g), GOLD = 0xe0b040, GREY = 0xc8ccd4, DK = 0x2a2e3a, T3 = A.THREE; m.scale.setScalar(o.s ?? 1);   // rehecho el 24-12-2026: eran dos cajas con palos
    // módulo de bajada: octógono con lámina dorada arrugada (caras a distinta altura) y banda oscura
    const oct = (r0: number, r1: number, h: number, c: number, y: number, line = 0.03) => { const q = k.mesh(new T3.CylinderGeometry(r1, r0, h, 8), c, 0, y, 0, line, m); q.rotation.y = Math.PI / 8; return q; };
    oct(1.12, 1.12, 0.78, GOLD, 1.2); oct(1.16, 1.16, 0.09, DK, 1.6, 0.01); oct(1.15, 1.15, 0.07, 0xb8862a, 0.82, 0.01);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, f = k.group(Math.sin(a) * 1.05, 1.2, Math.cos(a) * 1.05, m); f.rotation.y = a; [[-0.2, 0.14, 0.4], [0.18, -0.12, -0.5], [0.02, 0.05, 0.2]].forEach(([px, py, rz], n) => { const q = k.box(0.26 - 0.05 * n, 0.012, 0.012, n % 2 ? 0xf6d878 : 0xb8862a, px, py, 0.0, 0.004, f); q.rotation.z = rz + i; }); }
    k.cyl(0.24, 0.42, 0.34, DK, 0, 0.66, 0, m, 18);   // tobera
    // patas: puntal, dos tirantes y plato
    for (let i = 0; i < 4; i++) { const l = k.group(0, 0, 0, m); l.rotation.y = Math.PI / 4 + (i * Math.PI) / 2; const bar = (a: number[], b: number[], r: number, c: number) => { const p = new T3.Vector3(...(a as [number, number, number])), q = new T3.Vector3(...(b as [number, number, number])), d = q.clone().sub(p), e = k.cyl(r, r, d.length(), c, 0, 0, 0, l, 8); e.position.copy(p).addScaledVector(d, 0.5); e.quaternion.setFromUnitVectors(new T3.Vector3(0, 1, 0), d.normalize()); };
      bar([0, 1.42, 1.0], [0, 0.1, 1.82], 0.055, GOLD); bar([-0.42, 0.88, 0.98], [0, 0.42, 1.62], 0.032, GREY); bar([0.42, 0.88, 0.98], [0, 0.42, 1.62], 0.032, GREY); k.cyl(0.3, 0.24, 0.07, GREY, 0, 0.05, 1.85, l, 20); }
    // cabina: cuerpo redondeado, dos ventanas triangulares, escotilla, propulsores, antena y parábola
    const cab = k.mesh(new T3.CylinderGeometry(0.72, 0.86, 0.92, 10), GREY, 0, 2.1, 0, 0.03, m); cab.rotation.y = Math.PI / 10; k.mesh(new T3.SphereGeometry(0.72, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0xdfe3ea, 0, 2.55, 0, 0.02, m).scale.y = 0.5;
    [-1, 1].forEach((sd) => { const t = new T3.Shape(); t.moveTo(0, -0.16); t.lineTo(0.27 * sd, 0.13); t.lineTo(0, 0.13); const w = k.mesh(new T3.ExtrudeGeometry(t, { depth: 0.03, bevelEnabled: false }), 0x1a2a44, sd * 0.14, 2.24, 0.79, 0.014, m); w.rotation.x = -0.1; const gl = k.box(0.09, 0.02, 0.01, 0x9fd0f4, sd * 0.22, 2.31, 0.825, 0.003, m); gl.rotation.z = sd * 0.8;
      const rc = k.group(sd * 0.88, 2.32, 0, m); k.box(0.16, 0.16, 0.16, DK, 0, 0, 0, 0.02, rc); [[0, 0.13, 0, 0], [0, -0.13, Math.PI, 0], [0, 0, Math.PI / 2, 0.13]].forEach(([, yy, rx, zz]) => { const n = k.cyl(0.03, 0.065, 0.12, GREY, 0, yy, zz, rc, 12); n.rotation.x = rx + Math.PI; }); });
    k.box(0.42, 0.5, 0.06, 0xaeb4be, 0, 1.86, 0.8, 0.04, m); k.cyl(0.03, 0.03, 0.5, GREY, -0.4, 3.0, 0, m, 8); k.ball(0.05, 0xff3b30, -0.4, 3.27, 0, m);
    const dish = k.mesh(new T3.LatheGeometry([[0, 0], [0.14, 0.02], [0.27, 0.09], [0.34, 0.18], [0.31, 0.18], [0.25, 0.115], [0.13, 0.05], [0, 0.03]].map(([r, h]) => new T3.Vector2(r, h)), 24), 0xf0f2f6, 0.42, 2.95, 0.05, 0.014, m); dish.rotation.set(0.9, 0, -0.4); k.cyl(0.02, 0.02, 0.3, GREY, 0.4, 2.8, 0, m, 8);
    // escalerilla de la pata de delante y bandera pintada en el costado
    [-0.13, 0.13].forEach((dx) => { const r = k.box(0.03, 1.25, 0.03, GREY, dx, 0.72, 1.28, 0.008, m); r.rotation.x = -0.42; }); for (let i = 0; i < 6; i++) k.box(0.28, 0.025, 0.025, GREY, 0, 0.24 + i * 0.19, 1.47 - i * 0.085, 0.006, m);
  },
  crater(A, k, x, z, ry, o) { const g = k.group(x, 0, z); g.rotation.y = ry; const r = o.r ?? 1.4;   // plano en el suelo: no cuenta como sólido
    const rim = new A.THREE.Mesh(new A.THREE.TorusGeometry(r, 0.18 * r, 6, 28), A.T(0x8a8a92)); rim.rotation.x = -Math.PI / 2; rim.scale.z = 0.4; rim.position.y = 0.04; g.add(rim);
    const pit = new A.THREE.Mesh(new A.THREE.CircleGeometry(r * 0.95, 28), A.T(0x6a6a72)); pit.rotation.x = -Math.PI / 2; pit.position.y = 0.012; g.add(pit); },
  ice_rink(A, k, x, z, ry, o) { const g = k.group(x, 0, z); g.rotation.y = ry; const rx = o.rx ?? 7, rz = o.rz ?? 5;   // pista de hielo plana: no cuenta como sólido (23-12-2026)
    const ice = new A.THREE.Mesh(new A.THREE.CircleGeometry(1, 48), A.T(0x9fd8f4)); ice.rotation.x = -Math.PI / 2; ice.scale.set(rx, rz, 1); ice.position.y = 0.015; g.add(ice);
    for (let i = 0; i < 14; i++) { const a = i * 2.39, r = 0.3 + (i % 5) * 0.14; const m = new A.THREE.Mesh(new A.THREE.PlaneGeometry(1.6 + (i % 3) * 0.7, 0.03), A.T(0xffffff)); m.rotation.x = -Math.PI / 2; m.rotation.z = a; m.position.set(Math.cos(a) * rx * r, 0.02, Math.sin(a) * rz * r); g.add(m); }
    for (let i = 0; i <= 14; i++) { const a = Math.PI + (i / 14) * Math.PI, bx = Math.cos(a) * rx, bz = Math.sin(a) * rz;   // tablas solo en la mitad del fondo
      const bg = G(k, x + bx, z + bz, -Math.atan2(rz * Math.cos(a), -rx * Math.sin(a)) + Math.PI / 2, "barrier"); k.box(1.15, 1.0, 0.12, i % 2 ? 0xd6262e : 0xf4f4f8, 0, 0.5, 0, 0.02, bg); } void o; },
  earth_sky(A, k, x, z, ry, o) { const g = k.group(x, 0, z); g.rotation.y = ry; g.userData.air = true; const r = o.r ?? 14;
    const e = new A.THREE.Mesh(new A.THREE.SphereGeometry(r, 32, 20), A.T(0x2a6ad6, 0.35)); e.position.y = o.y ?? 42; g.add(e);
    [[0.3, 0.4, 0.5], [-0.4, -0.1, 0.45], [0.1, -0.5, 0.35]].forEach(([a, b, c]) => { const l = new A.THREE.Mesh(new A.THREE.SphereGeometry(r * c, 16, 12), A.T(0x3ab05a, 0.3)); l.position.set(a * r * 0.75, (o.y ?? 42) + b * r * 0.75, r * 0.7); l.scale.z = 0.35; g.add(l); }); },
  nye_ball(A, k, x, z, ry, o) { const H = o.h ?? 7.2, g = G(k, x, z, ry, "building"), T3 = A.THREE;
    k.box(3.6, 0.5, 2.4, 0x2a2e36, 0, 0.25, 0, 0.05, g); k.cyl(0.16, 0.2, H, 0x9a9ea8, 0, H / 2, 0, g, 12); k.ball(0.22, 0xd8dce4, 0, H + 0.1, 0, g);
    for (let i = 1; i < 9; i++) k.box(0.5, 0.04, 0.04, 0x6a6e76, 0, (H / 9) * i, 0, 0.01, g);   // peldaños del mástil
    const nums = A.label(k, [o.text ?? "2027"], 3.2, 1.2, "#16161c", "#ffd23a", 0, 0, 0, 0, true); nums.removeFromParent(); nums.position.set(0, 1.15, 0.45); g.add(nums);
    k.box(3.4, 1.4, 0.3, 0x16161c, 0, 1.15, 0.28, 0.04, g);
    const y0 = H - 1.1, y1 = 3.0, bg = k.group(0, y0, 0, g); bg.userData.nyeBall = true; bg.userData.y0 = y0; bg.userData.y1 = y1;
    const mat = A.T(0xd8e6ff, 0.5); mat.flatShading = true; mat.needsUpdate = true;
    const sph = new T3.Mesh(new T3.IcosahedronGeometry(1.25, 2), mat); sph.castShadow = true; bg.add(sph);
    const cols = [0xff3a5a, 0x3a8aff, 0x3ad06a, 0xffd23a, 0xd27aff, 0xffffff], sp: O[] = [];
    for (let i = 0; i < 40; i++) { const a = i * 2.39996, yy = 1 - (2 * (i + 0.5)) / 40, rr = Math.sqrt(1 - yy * yy);
      const m = k.ball(0.07, cols[i % cols.length], 1.27 * rr * Math.cos(a), 1.27 * yy, 1.27 * rr * Math.sin(a), bg); m.material = A.T(cols[i % cols.length], 0.95); sp.push(m); }
    k.ups.push((t: number) => { sp.forEach((m: O, j: number) => { m.scale.setScalar(0.6 + 0.6 * Math.max(0, Math.sin(t * 5 + j * 1.7))); }); }); },
  billboard_tower(A, k, x, z, ry, o) { const w = o.w ?? 8, h = o.h ?? 24, g = G(k, x, z, ry, "building"); PZ.screenTower(k, g, w, h, C(o, "c", 0x3a3e4a), (o.seed ?? 0) + 3, has("cel_look") && (o.screens as unknown[] | undefined)?.length === 0);
    const ts = (o.screens as string[][] | undefined) ?? [["SALE"], ["NEW!"]]; const cols = ["#d6262e", "#2a6ad6", "#ffd23a", "#ff3ad0", "#3ad06a"];
    ts.forEach((t, i) => { const sh = Math.min(5, (h - 4) / ts.length - 0.6); const wide = has("clean_frame") && w > 14, l = A.label(k, wide ? [""] : t, w - 0.6, sh, cols[(i + (o.seed ?? 0)) % 5], "#ffffff", 0, 0, 0, 0, true); const y = o.low === false ? h - 2 - i * (sh + 0.6) - sh / 2 : 3.2 + i * (sh + 0.6) + sh / 2; l.removeFromParent(); l.position.set(0, y, 3.32); g.add(l);
      if (wide) { const tw = 11.2, th = 1.75, q = A.label(k, t, tw, th, cols[(i + (o.seed ?? 0)) % 5], "#ffffff", 0, 0, 0, 0, true); if (ry) { q.removeFromParent(); q.position.set(0, y + sh / 2 - th / 2 - 0.45, 3.35); g.add(q); } else { q.position.set(x, y + sh / 2 - th / 2 - 0.45, z + 3.48); q.userData.wallSign = true; q.userData.air = true; } }   // más ancha que el plano (26-12-2026: del «GAME DAY» del estadio se leía «AME D»): las letras, en el trozo que ve la cámara y por encima de su cabeza
      screenArt(A, k, g, i + (o.seed ?? 0) * 2, w - 0.6, sh, y, 3.2, hex(cols[(i + (o.seed ?? 0)) % 5], 0xd6262e)); PZ.screenFrame(A, k, g, w - 0.6, sh, y, 3.2, hex(cols[(i + (o.seed ?? 0) + 2) % 5], 0xffd23a)); });   // pantallas desde abajo: se ven en un plano vertical
    if (o.ball) { const b = k.ball(1.2, 0xd8dce4, 0, h + 2.4, 0, g); b.material = A.T(0xd8dce4, 0.5); k.cyl(0.15, 0.15, 2.4, 0x6a6e76, 0, h + 1.0, 0, g, 8); } },
  gator(A, k, x, z, ry, o) { PC.gator(k, G(k, x, z, ry, "animal")); void A; void o; },
  airboat(A, k, x, z, ry, o) { PC.airboat(k, G(k, x, z, ry, "boat")); void A; void o; },
  star_tile(A, k, x, z, ry, o) { const l = A.label(k, ["★", o.text ?? "EARL"], 1.0, 1.0, "#e8a8b8", "#8a6a2a", 0, 0, 0); l.rotation.set(-Math.PI / 2, 0, ry); l.position.set(x, 0.02, z); l.userData.plane = true; },
  tour_bus(A, k, x, z, ry, o) { PC.tourBus(A, k, G(k, x, z, ry, "bus"), o); },
  contest_table(A, k, x, z, ry, o) { PW.contestTable(A, k, G(k, x, z, ry, "table"), o.w ?? 6, o.text); },
  dinner_table(A, k, x, z, ry, o) { PW.dinnerTable(k, G(k, x, z, ry, "table")); void A; void o; },
  glass_table(A, k, x, z, ry, o) { const w = o.w ?? 4, g = G(k, x, z, ry, "table"); k.box(w, 0.08, 1.1, 0xd8c0a0, 0, 0.9, 0, 0.02, g); legs4(k, g, w, 1.1, 0.9, 0xd8c0a0, 0.08);
    for (let i = 0; i < Math.floor(w / 0.6); i++) { const p = k.box(0.16, 0.02, 0.3, 0x1d1d22, -w / 2 + 0.35 + i * 0.6, 0.95, 0, 0.005, g); void p; k.box(0.14, 0.005, 0.27, 0x8ad0ff, -w / 2 + 0.35 + i * 0.6, 0.962, 0, 0.001, g).material = A.T(0x8ad0ff, 0.8); } void o; },
  squat_rack(A, k, x, z, ry, o) { PW.squatRack(k, G(k, x, z, ry, "gym")); void A; void o; },

  // efectos de escenario (backlog S7 stage_fx, 18-12-2026): humo bajo que se mueve, chorros de fuego que se encienden a ritmo y cañones de
  // confeti que disparan cada 4 s. w = ancho del escenario; todo «air» (no cuenta como sólido) y nada a la altura del personaje delante.
  stage_fx(A, k, x, z, ry, o) { const { THREE } = A; const w = o.w ?? 10, g = G(k, x, z, ry, "fx"); g.userData.air = true;
    const smoke = Array.from({ length: 9 }, (_, i) => { const m = new THREE.Mesh(puffGeo(i, 0.9), new THREE.MeshBasicMaterial({ color: 0xd8dcf0, transparent: true, opacity: 0.22, depthWrite: false }));
      m.scale.set(1.6, 0.45, 1.0); g.add(m); return m; });
    const jets = [-1, 1].map((sd) => { const base = k.box(0.5, 0.3, 0.5, 0x1d1d22, sd * (w / 2 - 0.4), 0.15, -0.4, 0.02, g);
      const fl = new THREE.Mesh(new THREE.ConeGeometry(0.28, 2.2, 10), new THREE.MeshBasicMaterial({ color: 0xffa21a, transparent: true, opacity: 0.85, depthWrite: false }));
      fl.position.set(sd * (w / 2 - 0.4), 1.4, -0.4); g.add(fl); void base; return fl; });
    const N = 90, conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.26, 0.15), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), N); conf.frustumCulled = false; g.add(conf);
    const cc = new THREE.Color(), cols = [0xff3ad0, 0x3ad0ff, 0xffd23a, 0x7cff6b, 0xffffff];
    for (let i = 0; i < N; i++) conf.setColorAt(i, cc.setHex(cols[i % cols.length]));
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1);
    k.ups.push((t: number) => {
      smoke.forEach((m, i) => { m.position.set(-w / 2 + (i + 0.5) * (w / 9) + 0.4 * Math.sin(t * 0.4 + i), 0.35, -0.2 + 0.3 * Math.sin(t * 0.3 + i * 2)); (m.material as O).opacity = 0.16 + 0.08 * Math.sin(t * 0.7 + i); });
      jets.forEach((f, i) => { const on = Math.sin(t * 3.1 + i * 1.7) > 0.55; f.visible = on; f.scale.set(1, 0.8 + 0.3 * Math.abs(Math.sin(t * 20 + i)), 1); });
      const u = (t % 4) / 4;   // una ráfaga cada 4 s
      for (let i = 0; i < N; i++) { const r1 = rnd1(i + 3), r2 = rnd1(i + 7), sd = i % 2 ? 1 : -1;
        const vx = -sd * (1.5 + 2.5 * r1), vy = 6 + 3 * r2, tt = u * 4, px = sd * (w / 2 - 0.4) + vx * tt * 0.6, py = Math.max(0.05, 0.4 + vy * tt - 4.9 * tt * tt * 0.6);
        Q.setFromEuler(E.set(t * 7 + i, t * 5 + i, 0)); M.compose(V.set(px, u < 0.95 ? py : -50, -0.3 + (r2 - 0.5) * 2), Q, S); conf.setMatrixAt(i, M); }
      conf.instanceMatrix.needsUpdate = true; }); void o; },
  // público de pie: w (ancho, m) × r filas; fill 0–1; anim; colors; signs: textos de pancartas que sujetan algunos; phones
  fans(A, k, x, z, ry, o) { const w = o.w ?? 8, r = o.r ?? 3, gap = o.gap ?? 0.62, cs = fanColors(o), g = G(k, x, z, ry, "crowd"); const fans: Fan[] = []; let i = 0;
    for (let j = 0; j < r; j++) for (let px = -w / 2 + 0.3 + (j % 2) * gap / 2; px <= w / 2 - 0.3; px += gap, i++) if (rnd1(i + 11) < (o.fill ?? 0.9)) fans.push(mkFan(i, px + (rnd1(i + 2) - 0.5) * 0.12, 0, -j * 0.7, (rnd1(i + 4) - 0.5) * 0.3, false, cs));
    k.box(w, 0.02, r * 0.7, 0x55555a, 0, 0.01, -(r - 1) * 0.35, 0.002, g);   // suelo pisado (ancla el grupo al suelo)
    crowdMesh(A, k, g, fans, o.anim ?? "cheer", !!o.phones || o.anim === "phones", !!o.gear);
    (o.signs as string[] | undefined ?? []).forEach((t, si) => { const f = fans[Math.floor((si + 0.5) * fans.length / ((o.signs as string[]).length))]; if (!f) return; const sg = k.group(f.x, 0, f.z + 0.12, g);
      k.box(0.05, 2.3, 0.05, 0x8a6a4a, 0, 1.15, 0, 0.005, sg); const b = A.label(k, [t], 1.2, 0.6, "#ffffff", "#1d1d22", 0, 0, 0); b.removeFromParent(); b.position.set(0, 2.5, 0.04); sg.add(b); k.box(1.24, 0.64, 0.03, 0xffffff, 0, 2.5, 0.0, 0.005, sg); signDoodle(k, sg, si, 2.5, 0.02);   // debajo del texto, un garabato: si el texto se quita (detrás del titular), la pancarta no queda en blanco
      k.ups.push((t2: number) => { sg.position.y = 0.08 * Math.max(0, Math.sin(t2 * 5 + si)); }); }); },
  // gradas profesionales: decks pisos × rows filas, gente sentada en sección de colores; ribbon: cinta LED en el frente de cada piso
  pro_stands(A, k, x, z, ry, o) { const w = o.w ?? 24, decks = o.decks ?? 3, rows = o.rows ?? 5, rd = o.rd ?? 0.8, rise = o.rise ?? 0.5, lift = o.lift ?? 1.6, cs = fanColors(o);
    const g = G(k, x, z, ry, "seats"); const fans: Fan[] = []; const conc = C(o, "c", 0x5a5e66), seat = C(o, "seat", 0x2a2e36); let idx = 0, top = 0.6, n = 0;
    for (let d = 0; d < decks; d++) {
      if (d) { top += lift; const fz = -idx * rd + rd / 2; k.box(w, top, 0.12, 0x1d1d22, 0, top / 2, fz + 0.06, 0.01, g);
        if (o.ribbon) { const l = A.label(k, [o.ribbon], w * 0.98, 0.55, o.ribbonBg ?? "#1d1d22", o.ribbonFg ?? "#ffd23a", 0, 0, 0, 0, true); l.removeFromParent(); l.position.set(0, top - 0.55, fz + 0.14); g.add(l); } }
      for (let j = 0; j < rows; j++, idx++) { top += rise; const zc = -idx * rd;
        k.box(w, top, rd, conc, 0, top / 2, zc, 0.01, g); k.box(w, 0.45, 0.08, seat, 0, top + 0.22, zc - rd / 2 + 0.06, 0.01, g);
        for (let px = -w / 2 + 0.3 + (idx % 2) * 0.27; px <= w / 2 - 0.3; px += 0.55, n++) if (rnd1(n + 13) < (o.fill ?? 0.88)) { const sec = Math.floor((px + w / 2) / (o.section ?? 4));
          fans.push(mkFan(n, px, top, zc - 0.1, 0, true, cs, o.mix ? undefined : cs[sec % cs.length])); } }
    }
    k.box(w, 1.0, 0.12, 0x1d1d22, 0, 0.5, rd / 2 + 0.06, 0.01, g);   // muro de la primera fila
    crowdMesh(A, k, g, fans, o.anim ?? "cheer", !!o.phones, !!o.gear); },
  // pantalla gigante: hang (colgada del techo, 4 caras) o de pie sobre postes; text: líneas; kiss: marco de corazones (kiss cam)
  jumbotron(A, k, x, z, ry, o) { const w = o.w ?? 5, h = o.h ?? 3; const txt = (o.text as string[] | undefined) ?? ["MAKE SOME NOISE!"];
    if (o.hang) { const y = o.y ?? 9.5; const g = k.group(x, y, z); g.userData.air = true; g.rotation.y = ry;
      k.box(w + 0.3, h + 0.3, w + 0.3, 0x1d1d22, 0, 0, 0, 0.05, g); k.box(w + 0.5, 0.35, w + 0.5, 0x2a2e36, 0, h / 2 + 0.3, 0, 0.03, g); k.box(w * 0.7, 0.3, w * 0.7, 0x2a2e36, 0, -h / 2 - 0.3, 0, 0.03, g);
      [-1, 1].forEach((s) => k.box(0.05, (o.ceil ?? 17) - y - h / 2, 0.05, 0x3a3e46, s * w * 0.35, ((o.ceil ?? 17) - y + h / 2) / 2, 0, 0.005, g));
      for (let f = 0; f < 4; f++) { const a = f * Math.PI / 2; const l = A.label(k, txt, w, h, o.bg ?? "#0a1a3a", o.fg ?? "#ffd23a", 0, 0, 0, 0, true); l.removeFromParent(); l.position.set(Math.sin(a) * (w / 2 + 0.17), 0, Math.cos(a) * (w / 2 + 0.17)); l.rotation.y = a; g.add(l);
        if (f === 0) { k.focus = l; } }
      return; }
    const g = G(k, x, z, ry, "pole"); const py = o.y ?? 6; [-1, 1].forEach((s) => k.box(0.4, py, 0.4, 0x6a6e76, s * w * 0.3, py / 2, 0, 0.03, g)); k.box(w + 0.4, h + 0.4, 0.4, 0x1d1d22, 0, py + h / 2, 0, 0.05, g);
    const l = k.focus = A.label(k, txt, w, h, o.bg ?? "#0a1a3a", o.fg ?? "#ffd23a", x + Math.sin(ry) * 0.22, py + h / 2, z + Math.cos(ry) * 0.22, ry, true); if (has("clean_frame")) { l.removeFromParent(); l.position.set(0, py + h / 2, 0.22); l.rotation.y = 0; g.add(l); g.userData.kind = "sign"; } },

  // ---- vídeo «proposal war» (14-12-2026): gente, tanque, maizal y cosas que vuelan (userData.air)
  figure(A, k, x, z, ry, o) { const g = G(k, x, z, ry, o.sit && !o.dress ? "seated" : "person");   // sentado: otra norma de altura
    // Variedad (19-12-2026, Luis: «mejora los personajes de fondo»): sin datos en el sitio, cada figurante sale distinto pero siempre igual
    // (semilla = su posición): tono de piel, pelo y peinado, altura y complexión, gafas, barba, colores de ropa.
    const sd = Math.abs(Math.round(x * 13.7 + z * 7.9 + (ry ?? 0) * 3.1)) + 1, rr = (j: number) => rnd1(sd * 7 + j);
    const SHIRTS = [0xe8508a, 0x3a7ad6, 0x2e9b5a, 0xf2a32a, 0x8a4ad6, 0xd6262e, 0xf4f4f2, 0x2a2a35, 0x4ab8c8, 0xc87a3a];
    const shirt = C(o, "c", SHIRTS[Math.floor(rr(1) * SHIRTS.length)]), pants = C(o, "pants", [0x2a3a5a, 0x3a3a40, 0x6a5a4a, 0x1d1d22, 0x5a6a8a][Math.floor(rr(2) * 5)]);
    const skin = o.skin ? hex(String(o.skin), 0xe8b48a) : SKINS[Math.floor(rr(3) * SKINS.length)];
    const hairC = o.hairC ? C(o, "hairC", 0x6a3a1a) : HAIRS[Math.floor(rr(4) * HAIRS.length)];
    const look = { ...o, hair: o.hair ?? !o.cap, style: o.style ?? (o.dress ? ["long", "bun", "puff", "ponytail"] : ["short", "short", "puff", "spiky", "bald", "crop"])[Math.floor(rr(5) * (o.dress ? 4 : 6))],
      glasses: o.glasses ?? rr(6) < 0.25, beard: o.beard ?? (!o.dress && rr(7) < 0.3), mood: o.mood ?? Math.floor(rr(15) * 4),
      wear: o.wear ?? (o.elf || o.medals || o.cap || o.c || o.still ? 0 : Math.floor(rr(16) * 6)), wearC: SHIRTS[Math.floor(rr(17) * SHIRTS.length)] };
    const sizeVar = !o.fixedSize; const hv = 0.93 + rr(8) * 0.1, wv = 0.95 + rr(9) * 0.04;
    const clay = has("clay_depth");
    let gesto: { rotation: { x: number; z: number } } | null = null;
    const fitSize = () => { if (!sizeVar || (o.sit && !o.dress)) return; g.scale.set(1, 1, 1); g.updateMatrixWorld(true); const h0 = new A.THREE.Box3().setFromObject(g).getSize(new A.THREE.Vector3()).y || 1.8;
      const h = o.elf ? 1.46 / h0 : Math.min(hv, 1.94 / h0, 1.06), w = o.elf ? 0.92 : wv; g.scale.set(w, Math.max(h, 1.45 / h0), w); };   // elfo: bajito (1,46 m con gorro)   // escala real: 1,45–1,94 m con pelo o gorra
    if (clay) gesto = clayFigure(g, look, A.T, shirt, pants, skin, hairC);
    else {
      if (o.dress) { [-0.1, 0.1].forEach((s) => k.box(0.09, 0.45, 0.09, skin, s, 0.225, 0, 0.03, g)); const d = new A.THREE.Mesh(new A.THREE.ConeGeometry(0.36, 0.95, 16), A.T(shirt)); d.position.y = 0.87; d.castShadow = true; g.add(d); }
      else [-0.12, 0.12].forEach((s) => k.box(0.18, 0.85, 0.2, pants, s, 0.425, 0, 0.05, g));
      k.box(0.44, 0.55, 0.26, shirt, 0, 1.12, 0, 0.1, g); [-1, 1].forEach((s) => k.box(0.1, 0.55, 0.1, o.dress ? skin : shirt, s * 0.29, 1.08, 0, 0.04, g).rotation.z = s * 0.14);
      k.ball(0.2, skin, 0, 1.58, 0, g); [-0.07, 0.07].forEach((e) => k.ball(0.025, 0x1d1d22, e, 1.61, 0.19, g)); k.box(0.1, 0.02, 0.02, 0x8a2a2a, 0, 1.5, 0.19, 0.005, g);
      if (o.hair) { const h = C(o, "hairC", 0x6a3a1a); k.ball(0.21, h, 0, 1.66, -0.05, g); if (o.dress) k.box(0.36, 0.42, 0.14, h, 0, 1.45, -0.14, 0.07, g); }
    }
    // su ficha: al terminar el sitio, Toon3D lo cambia por alguien del reparto con estos rasgos (FigureCast.ts)
    if (has("cel_look") && clay) { const hard = /f2c21a|f2c84a|ffd23a/i.test(String(o.capC ?? "")), army = !hard && (!!o.medals || !!o.capC); g.userData.fig = { seed: sd, ry: ry ?? 0, top: shirt, pants, skin, hairC, style: look.style, dress: !!o.dress, glasses: look.glasses, beard: look.beard, mood: look.mood, wear: look.wear, wearC: look.wearC,
      cap: o.cap ? C(o, "capC", army ? 0x2a4a2a : [0xd6262e, 0x2a6ad6, 0x2e8b57, 0x3a3a40, 0xf2a32a][Math.floor(rr(18) * 5)]) : undefined, capKind: hard ? "hard" : army ? "army" : "ball", medals: !!o.medals, elf: !!o.elf, veil: !!o.veil, phone: !!o.phone, ketchup: !!o.ketchup, act: o.act, sit: !!o.sit && !o.dress, still: !!o.still }; }
    // Actividades (19-12-2026, Luis: «mejora mucho los personajes de fondo»): sentado en su silla, bebiendo, comiendo o leyendo
    const sits = !!o.sit && !o.dress && clay;
    if (sits) {
      const lo = 0.36;   // la cadera baja hasta el asiento
      for (const n of ["piernaL", "piernaR"]) { const h = g.getObjectByName(n); if (h) h.rotation.x = -1.5; }
      for (const n of ["rodillaL", "rodillaR"]) { const kn = g.getObjectByName(n); if (kn) kn.rotation.x = 1.5; }
      g.children.forEach((c: O) => { c.position.y -= lo; });
      const chC = C(o, "chairC", [0x8a5a34, 0x2a2a35, 0xd6262e, 0x3a6ad6][Math.floor(rr(11) * 4)]);
      k.box(0.48, 0.06, 0.46, chC, 0, 0.45, -0.06, 0.02, g); [[-0.2, -0.25], [0.2, -0.25], [-0.2, 0.13], [0.2, 0.13]].forEach(([a, b]) => k.box(0.05, 0.43, 0.05, 0x3a3a40, a, 0.215, b, 0.01, g));
      k.box(0.48, 0.55, 0.05, chC, 0, 0.75, -0.28, 0.02, g);
    }
    const act = (o.act as string | undefined) ?? undefined;
    if (act && gesto) {   // la mano del brazo que gesticula lleva el objeto
      const h = k.group(0.08, -0.5, 0.12, gesto as unknown as O);
      if (act === "drink") { k.cyl(0.045, 0.036, 0.13, 0xd6262e, 0, 0, 0, h, 14); k.cyl(0.046, 0.046, 0.012, 0xf4f4f2, 0, 0.06, 0, h, 14); }
      else if (act === "eat") { k.cyl(0.07, 0.07, 0.03, 0xd89a4a, 0, 0, 0, h, 14); k.cyl(0.072, 0.072, 0.02, 0x6a3a1a, 0, -0.025, 0, h, 14); }
      else if (act === "read") { const bk = k.box(0.22, 0.28, 0.03, [0x2a6ad6, 0xd6262e, 0xf2c84a][Math.floor(rr(12) * 3)], 0, 0.05, 0.05, 0.01, h); bk.rotation.x = -0.5; }
    }
    if (o.elf) {   // elfo de Papá Noel (21-12-2026): gorro verde puntiagudo con ribete blanco y cascabel, orejas en punta
      k.cyl(0.215, 0.215, 0.07, 0xf6f6f2, 0, 1.72, 0, g, 18); const cn = k.cyl(0.01, 0.2, 0.42, 0x2e9b4a, 0.03, 1.96, -0.02, g, 16); cn.rotation.z = -0.25;
      k.ball(0.045, 0xf2c84a, 0.14, 2.14, -0.03, g);
      [-1, 1].forEach((sd) => { const e = k.cyl(0.005, 0.045, 0.16, skin, 0.2 * sd, 1.62, 0, g, 8); e.rotation.z = -1.1 * sd; });
    }
    if (o.cap && clay) {   // 24-12-2026: según quién la lleva, gorra de plato (militares), casco de obra (amarillo) o gorra de béisbol
      const M3 = (geo: O, c: number, x0: number, y0: number, z0: number, s?: [number, number, number]) => { const m = new A.THREE.Mesh(geo, A.T(c)); m.position.set(x0, y0, z0); if (s) m.scale.set(...s); m.castShadow = true; g.add(m); return m; };
      const hard = /f2c21a|f2c84a|ffd23a/i.test(String(o.capC ?? "")), army = !hard && (!!o.medals || !!o.capC), c = C(o, "capC", army ? 0x2a4a2a : [0xd6262e, 0x2a6ad6, 0x2e8b57, 0x3a3a40, 0xf2a32a][Math.floor(rr(18) * 5)]);
      const dome = (h: number, r = 0.223) => M3(new A.THREE.SphereGeometry(1, 22, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), c, 0, 1.655, -0.005, [r, h, r * 0.97]);
      if (army) { M3(new A.THREE.LatheGeometry([[0.15, 0], [0.216, 0], [0.22, 0.05], [0.262, 0.105], [0.268, 0.122], [0.25, 0.14], [0, 0.152]].map(([q, y]) => new A.THREE.Vector2(q, y)), 28), c, 0, 1.68, -0.005); M3(billGeo(0.32, 0.14, 0.024), 0x15151b, 0, 1.685, 0.135); M3(new A.THREE.SphereGeometry(0.03, 12, 8), 0xf2c84a, 0, 1.745, 0.232); }
      else if (hard) { dome(0.19, 0.236); M3(new A.THREE.CylinderGeometry(0.262, 0.262, 0.016, 28), c, 0, 1.658, 0.012); M3(billGeo(0.3, 0.12, 0.022), c, 0, 1.662, 0.17); M3(new A.THREE.CapsuleGeometry(0.02, 0.26, 4, 8), A.shade(c, 0.88), 0, 1.835, -0.005).rotation.x = Math.PI / 2; }
      else { dome(0.18); M3(billGeo(0.32, 0.17, 0.026), A.shade(c, 0.86), 0, 1.672, 0.14); M3(new A.THREE.SphereGeometry(0.018, 10, 8), A.shade(c, 0.86), 0, 1.838, -0.005); }
    } else if (o.cap) { const c = C(o, "capC", 0x2a4a2a); k.cyl(0.21, 0.21, 0.12, c, 0, 1.76, 0, g, 16); k.box(0.3, 0.03, 0.18, 0x1d1d22, 0, 1.71, 0.18, 0.01, g); k.ball(0.035, 0xf2c84a, 0, 1.77, 0.21, g); }
    if (o.medals) for (let i = 0; i < 6; i++) k.ball(0.028, [0xf2c84a, 0xd6262e, 0x2a6ad6][i % 3], -0.14 + (i % 3) * 0.07, 1.25 - Math.floor(i / 3) * 0.08, 0.14, g);
    if (o.focus) { k.focus = k.group(0, o.focusY ?? 1.25, 0, g); k.focus.userData.dist = 3.6; }   // plano de detalle (insert): busto
    if (o.phone) { if (!clay) k.box(0.1, 0.3, 0.1, shirt, -0.2, 1.3, 0.16, 0.04, g).rotation.x = -1.1; k.box(0.17, 0.29, 0.03, 0x1d1d22, -0.17, 1.42, 0.31, 0.008, g); k.ball(0.022, 0xff3b30, -0.12, 1.53, 0.33, g); }
    if (o.ketchup) { k.cyl(0.1, 0.11, 0.42, 0xd6262e, 0.42, 1.5, 0.14, g, 12); k.cyl(0.035, 0.065, 0.14, 0xf4f4f2, 0.42, 1.78, 0.14, g, 10); if (!clay) k.box(0.1, 0.45, 0.1, 0xe8b48a, 0.38, 1.22, 0.1, 0.04, g); }
    if (o.veil) { const v = k.box(0.42, 0.5, 0.06, 0xffffff, 0, 1.55, -0.2, 0.03, g); void v; k.box(0.3, 0.05, 0.2, 0xffffff, 0, 1.8, -0.02, 0.02, g); }
    // Gente que reacciona al tiempo (20-12-2026, Luis: «naturalidad»): con lluvia o tormenta, unos sacan el paraguas (nunca dos
    // paraguas a menos de 1,15 m: no se atraviesan) y los demás se encogen tapándose la cabeza con la mano; con nieve se encogen,
    // se abrazan y tiritan; con viento se inclinan contra él. El paraguas se construye oculto y solo sale con lluvia.
    const figs = ((k as unknown as { figs?: { x: number; z: number; want: boolean; umb?: boolean }[] }).figs ??= []);
    const me = { x, z, want: !!gesto && clay && !act && !o.phone && !o.sit && rr(12) < 0.55 } as { x: number; z: number; want: boolean; umb?: boolean };
    figs.push(me);
    let umb: O | null = null;
    const makeUmb = () => {   // se construye la primera vez que llueve: oculto en la construcción contaba para la altura y los choques
      const u0: O = new A.THREE.Group(); umb = u0; u0.position.set(0.08, -0.45, 0.1); (gesto as unknown as O).add(u0);
      const tilt = new A.THREE.Group(); tilt.rotation.x = -0.3; u0.add(tilt);
      const ub = [0x1d1d22, 0xd6262e, 0x2a6ad6, 0xf2c84a, 0x2e9b5a, 0x8a4ad6][Math.floor(rr(13) * 6)];
      k.cyl(0.014, 0.014, 1.05, 0x3a3a40, 0, 0.5, 0, tilt, 6);
      const can = new A.THREE.Mesh(new A.THREE.ConeGeometry(0.56, 0.28, 8, 1, true), A.T(ub)); can.material.side = A.THREE.DoubleSide; can.position.y = 1.08; can.castShadow = true; tilt.add(can);
      k.ball(0.022, 0x3a3a40, 0, 1.24, 0, tilt); return u0;
    };
    const umbOk = () => { if (me.umb !== undefined) return me.umb;   // se decide la primera vez que llueve, en orden de construcción
      me.umb = me.want && !figs.some((f) => f !== me && f.umb === true && Math.hypot(f.x - x, f.z - z) < 1.15); return me.umb; };
    const weather = (t: number, ph: number) => {
      const w = WEATHER.w; if (umb) umb.visible = false; if (!w || o.sit) return;
      const G2 = gesto as unknown as { rotation: { x: number; z: number } } | null;
      if (w === "rain" || w === "storm") {
        if (me.want && umbOk() && G2) { const u = umb ?? makeUmb(); u.visible = true; G2.rotation.x = -1.25 + 0.03 * Math.sin(t * 1.7 + ph); G2.rotation.z = 0.05; u.rotation.x = 1.25; return; }
        g.rotation.x = 0.1; if (G2 && !act && !o.phone) { G2.rotation.x = -2.6; G2.rotation.z = -0.55; }   // se encoge y se tapa la cabeza
      } else if (w === "snow") {
        g.rotation.x = 0.07; g.rotation.z = 0.012 * Math.sin(t * 38 + ph * 9); if (G2 && !act && !o.phone) { G2.rotation.x = -1.15; G2.rotation.z = -0.85; }   // se abraza y tirita
      } else if (w === "wind") g.rotation.z = -0.06 - 0.025 * Math.sin(t * 2.1 + ph);
    };
    // Nadie quieto del todo (virales medidos, 18-12-2026): respira, se balancea y gira el cuerpo hacia otro lado cada ~2,5 s.
    // `still: true` lo deja fijo (maniquíes, estatuas). Determinista: cada figura con su fase según su sitio.
    fitSize();
    if (!o.still && k.ups) { const ph = Math.abs(x * 3.7 + z * 1.3) % 6.28, sy0 = g.scale.y, talker = !o.phone && !act && rr(10) < 0.55;
      // 20-12-2026 (Luis: «naturalidad»): cada figurante cambia de mirada a su ritmo (tramos de ~1,5–3,5 s, no 2,5 s exactos)
      const idle = (t0: number) => { const t = t0 + 1.4 * noise(t0 * 0.17, ph * 31), k2 = Math.floor((t + ph) / 2.5), u = ((t + ph) % 2.5) / 2.5, e = u < 0.25 ? (u / 0.25) ** 2 * (3 - 2 * u / 0.25) : 1;
        const turn = (a: number) => 0.22 * Math.sin(a * 12.9898 + ph * 7.1);   // a dónde mira en cada tramo
        g.rotation.y = ry + turn(k2 - 1) + (turn(k2) - turn(k2 - 1)) * e + 0.03 * Math.sin(t * 1.3 + ph);
        g.rotation.x = 0; g.scale.y = sy0 * (1 + 0.01 * Math.sin(t * 2.2 + ph));
        if (gesto) {   // uno de cada dos habla con las manos: sube el antebrazo y gesticula a ratos
          const talk = Math.max(0, noise(t0 * 0.45, ph * 17) * 1.4), on = talker ? Math.min(1, talk * talk) : 0;   // la conversación va y viene sin ritmo fijo
          gesto.rotation.x = -on * (0.9 + 0.25 * Math.sin(t * 5.3 + ph)); gesto.rotation.z = on * (0.25 + 0.12 * Math.sin(t * 3.7 + ph));
          if (act === "drink" || act === "eat") {   // se lo lleva a la boca cada pocos segundos
            const u = ((t + ph) % 3.4) / 3.4, up = u < 0.15 ? u / 0.15 : u < 0.45 ? 1 : u < 0.6 ? 1 - (u - 0.45) / 0.15 : 0, e = up * up * (3 - 2 * up);
            gesto.rotation.x = -0.35 - 1.75 * e; gesto.rotation.z = -0.3 * e;
          } else if (act === "read") { gesto.rotation.x = -1.0 - 0.05 * Math.sin(t * 0.7 + ph); gesto.rotation.z = -0.25; }
        }
        g.rotation.z = 0; weather(t, ph); };
      // El sitio reacciona (19-12-2026): cuando el protagonista hace algo gordo (caerse, bailar, saltar, gritar, lluvia de objetos)
      // la gente cercana se gira a mirarle con un retraso distinto cada uno y se echa un poco hacia atrás. Lo activa Toon3D (CROWD).
      const look = (t: number) => { idle(t);
        const F = CROWD; if (!F.on) return;
        const dx = F.x - g.position.x, dz = F.z - g.position.z, d = Math.hypot(dx, dz); if (d > 13 || d < 0.6) return;
        const lag = 0.18 + (ph % 1) * 0.35 + d * 0.03, e0 = Math.min(1, Math.max(0, (t - F.since - lag) / 0.3)), e = e0 * e0 * (3 - 2 * e0);
        let want = Math.atan2(dx, dz) - g.rotation.y; want = Math.atan2(Math.sin(want), Math.cos(want));
        if (F.stink && d < 9) {   // peste (21-12-2026): le dan la espalda a medias, se echan hacia atrás y se tapan la nariz
          const away = want + (want > 0 ? -1 : 1) * Math.PI * 0.62; g.rotation.y += away * e; g.rotation.x = 0.14 * e;
          if (gesto) { gesto.rotation.x = -2.35 * e - 0.05 * Math.sin(t * 9 + ph); gesto.rotation.z = -0.45 * e; }
          return; }
        g.rotation.y += want * e; g.rotation.x = -0.1 * e * (F.strong ? 1 : 0.5);
        if (gesto && ["dance", "cheer", "chant", "lift", "follow", "panic"].includes(F.act)) {   // el sitio se suma: brazo arriba al ritmo
          gesto.rotation.x = -(2.4 + 0.4 * Math.sin(t * 6 + ph)) * e; gesto.rotation.z = 0.25 * Math.sin(t * 3 + ph) * e; g.rotation.z = 0.08 * Math.sin(t * 3 + ph) * e; }
        else if (gesto && (F.act === "laugh" || F.act === "point")) { gesto.rotation.x = -1.5 * e; gesto.rotation.z = 0; g.rotation.x = (F.act === "laugh" ? 0.12 + 0.05 * Math.sin(t * 14 + ph) : 0) * e; } };
      (look as CrowdUp).crowd = true; k.ups.push(look); g.userData.figUps = [look]; } },
  tank(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "vehicle"); const c = C(o, "c", 0x6a7a3a), d = A.shade(c, 0.75);
    [-1, 1].forEach((s) => { k.box(3.6, 0.7, 0.5, 0x2a2a26, 0, 0.35, s * 0.85, 0.3, g); for (let i = -2; i <= 2; i++) k.cyl(0.24, 0.24, 0.52, 0x55554a, i * 0.68, 0.35, s * 0.85, g, 14).rotation.x = Math.PI / 2; });
    k.box(3.8, 0.55, 1.75, c, 0, 0.92, 0, 0.14, g); k.box(1.9, 0.6, 1.4, c, -0.2, 1.47, 0, 0.2, g); const gun = k.cyl(0.11, 0.11, 2.2, d, 1.7, 1.52, 0, g, 12); gun.rotation.z = Math.PI / 2; k.cyl(0.15, 0.15, 0.25, d, 2.75, 1.52, 0, g, 12).rotation.z = Math.PI / 2;
    k.cyl(0.36, 0.36, 0.12, d, -0.45, 1.82, 0, g, 18);
    if (o.star !== false) A.label(k, ["\u2605"], 0.4, 0.4, "#6a7a3a", "#ffffff", x + Math.sin(ry) * 0.71 - Math.cos(ry) * 0.2, 1.47, z + Math.cos(ry) * 0.71 + Math.sin(ry) * 0.2, ry);
    if (o.driver) { const h = k.group(-0.45, 1.85, 0, g); k.box(0.42, 0.45, 0.28, 0x55662a, 0, 0.22, 0, 0.1, h); k.ball(0.2, 0xe8b48a, 0, 0.62, 0, h); k.ball(0.22, 0x44542a, 0, 0.72, -0.03, h).scale.set(1.05, 0.75, 1.05); [-0.07, 0.07].forEach((e) => k.ball(0.025, 0x1d1d22, e, 0.63, 0.19, h)); k.box(0.12, 0.03, 0.02, 0x8a2a2a, 0, 0.54, 0.19, 0.005, h);
      const arm = k.group(0.24, 0.35, 0, h); k.box(0.1, 0.5, 0.1, 0x55662a, 0, 0.25, 0, 0.04, arm); k.ball(0.07, 0xe8b48a, 0, 0.55, 0, arm); arm.rotation.z = -0.5; k.ups.push((t: number) => { arm.rotation.z = -0.5 + 0.35 * Math.sin(t * 7); }); } },
  drone(A, k, x, z, ry, o) { const g = k.group(x, o.y ?? 3.0, z); g.userData.air = true; g.rotation.y = ry; const s = o.s ?? 1; g.scale.setScalar(s);
    k.box(0.5, 0.18, 0.5, 0x3a3e46, 0, 0, 0, 0.07, g); const rots: O[] = []; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { k.box(0.06, 0.04, 0.42, 0x1d1d22, a * 0.3, 0.02, b * 0.3, 0.01, g).rotation.y = a * b * 0.78; const r = k.group(a * 0.46, 0.12, b * 0.46, g); k.box(0.46, 0.015, 0.05, 0x8a8e96, 0, 0, 0, 0.005, r); rots.push(r); });
    k.box(0.01, 0.35, 0.01, 0x1d1d22, 0, -0.26, 0, 0.001, g); k.box(0.3, 0.2, 0.22, 0xd6262e, 0, -0.52, 0, 0.04, g);
    const ring = new A.THREE.Mesh(new A.THREE.TorusGeometry(0.11, 0.028, 8, 20), A.T(0xf2c84a, 0.5)); ring.position.set(0, -0.33, 0); g.add(ring); k.ball(0.055, 0xdff8ff, 0, -0.2, 0, g);
    k.focus = g;
    k.ups.push((t: number) => { g.position.y = (o.y ?? 3.0) + 0.12 * Math.sin(t * 2.4); g.position.x = x + 0.15 * Math.sin(t * 1.3); rots.forEach((r, i) => { r.rotation.y = t * 30 + i; }); }); },
  jet(A, k, x, z, ry, o) { const g = k.group(x, o.y ?? 4.2, z); g.userData.air = true; g.rotation.y = ry; g.scale.setScalar(o.s ?? 0.8); const c = 0x8a94a4;
    const body = k.cyl(0.28, 0.34, 2.6, c, 0, 0, 0, g, 14); body.rotation.z = Math.PI / 2; const nose = new A.THREE.Mesh(new A.THREE.ConeGeometry(0.28, 0.8, 14), A.T(c)); nose.rotation.z = -Math.PI / 2; nose.position.x = 1.7; g.add(nose);
    k.ball(0.22, 0x6ac8f0, 0.7, 0.24, 0, g).scale.set(1.8, 0.8, 0.9); k.box(0.9, 0.07, 2.6, c, -0.2, -0.05, 0, 0.03, g); k.box(0.45, 0.06, 1.3, c, -1.2, 0, 0, 0.02, g); [-0.28, 0.28].forEach((s) => k.box(0.45, 0.65, 0.05, 0x6a7484, -1.15, 0.45, s, 0.02, g));
    const f = new A.THREE.Mesh(new A.THREE.ConeGeometry(0.2, 0.9, 12), A.T(0xffa02a, 0.9)); f.rotation.z = Math.PI / 2; f.position.x = -1.8; g.add(f);
    k.ups.push((t: number) => { g.position.x = x + 0.5 * Math.sin(t * 0.9 + z); g.position.y = (o.y ?? 4.2) + 0.15 * Math.sin(t * 3 + x); f.scale.y = 1 + 0.25 * Math.sin(t * 30); }); },
  chopper(A, k, x, z, ry, o) { const g = k.group(x, o.y ?? 4.0, z); g.userData.air = true; g.rotation.y = ry; g.scale.setScalar(o.s ?? 0.7); const { rot, tr } = PZ.chopper(A, k, g, C(o, "c", 0xf4f4f2), C(o, "c2", 0xd6262e), o.text);
    k.ups.push((t: number) => { rot.rotation.y = t * 22; tr.rotation.z = t * 26; g.position.y = (o.y ?? 4.0) + 0.15 * Math.sin(t * 1.8); if (o.vx || o.vz) { g.position.x = x + (o.vx ?? 0) * BEAT.bt; g.position.z = z + (o.vz ?? 0) * BEAT.bt; } g.rotation.z = 0.035 * Math.sin(t * 1.3); }); },   // `vx`, `vz`: pasa volando (m/s)
  crop_words(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "hill"); const w = o.w ?? 5.6, h = o.h ?? 2.8; const tilt = k.group(0, 0, 0, g); tilt.rotation.x = -0.75;
    k.box(w + 0.5, h + 0.3, 0.3, 0x5a7a2a, 0, (h + 0.3) / 2, -0.1, 0.1, tilt); const l = A.label(k, o.text ?? ["MARRY", "ME"], w, h, "#5a7a2a", "#ffe27a", 0, 0, 0); l.removeFromParent(); l.position.set(0, h / 2 + 0.15, 0.08); tilt.add(l);
    k.focus = l; },
  corn(A, k, x, z, ry, o) { PC.cornRow(k, G(k, x, z, ry, "plant"), o); void A; },
  firework(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); k.box(0.4, 0.1, 0.4, 0x6a4a2a, 0, 0.05, 0, 0.02, g); k.cyl(0.1, 0.1, 0.55, 0xd6262e, 0, 0.35, 0, g, 12); k.cyl(0.105, 0.105, 0.08, 0xffd23a, 0, 0.45, 0, g, 12);
    const b = k.group(x + (o.dx ?? 0), o.y ?? 4.3, z - 0.5); b.userData.air = true; const cols = [0xff4a6a, 0xffd23a, 0x4ad6ff, 0x8aff6a];
    for (let i = 0; i < 28; i++) { const a = (i / 14) * Math.PI * 2, rr = i < 14 ? 1.2 : 0.65; k.ball(0.07, cols[i % 4], Math.cos(a) * rr, Math.sin(a) * rr, 0, b).material = A.T(cols[i % 4], 0.95); }
    k.ups.push((t: number) => { const p = (t * 0.7) % 1; b.scale.setScalar(0.35 + 0.75 * Math.min(1, p * 2.2)); b.visible = p < 0.92; }); void o; },
  heart(A, k, x, z, ry, o) { const g = k.group(x, o.y ?? 3.2, z); g.userData.air = true; g.userData.loose = true; g.rotation.y = ry; const h = k.mesh(PC.heartGeo(), 0xff2f62, 0, 0, 0, 0.03, g); h.material = A.T(0xff2f62, 0.3); const s = k.ball(0.055, 0xffffff, -0.2, 0.17, 0.13, g); s.scale.set(1.3, 0.8, 0.5); s.rotation.z = 0.7;
    k.ups.push((t: number) => { g.scale.setScalar((o.s ?? 1) * (1 + 0.12 * Math.sin(t * 6))); }); },
  // ---- muebles
  table(A, k, x, z, ry, o) { const w = o.w ?? 1.4, d = o.d ?? 0.8, desk = w >= 1.5 && !o.legs && VIEW.on && has("clean_frame") && Math.abs(ry) < 0.5 && /\b(office|boss|ceo|manager|lawyer|principal)\b/i.test(PLACE) && VIEW.cast.some(([X, Z]) => Z < z - 0.1 && Math.abs(X - x) < w / 2);
    PM.table(k, G(k, x, z, ry, "table"), w, d, o.h ?? 0.75, C(o, "c", 0xc89a62), legsIn(x, z, ry, w, d), desk); void A; },
  dining(A, k, x, z, ry, o) { const c = C(o, "c", 0xb07a48), w = o.w ?? 1.6; const g = G(k, x, z, ry, "table"); PM.table(k, g, w, 0.9, 0.75, c); void A;
    for (let i = 0; i < Math.round(w / 0.7); i++) { const cx = -w / 2 + 0.4 + i * (w - 0.8) / Math.max(1, Math.round(w / 0.7) - 1); chairIn(k, g, cx, -0.75, 0, C(o, "chair", 0x8a5a34)); chairIn(k, g, cx, 0.75, Math.PI, C(o, "chair", 0x8a5a34)); }
    if (o.plates !== false) for (let i = -1; i <= 1; i += 2) PM.placeSet(k, g, i * w / 4, 0.778, 0.06, i); },
  chair(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "chair"); chairIn(k, g, 0, 0, 0, C(o, "c", 0x3a6ad6)); },
  stool(A, k, x, z, ry, o) { PM.stool(k, G(k, x, z, ry, "chair"), C(o, "c", 0xd6262e)); void A; },
  desk_pc(A, k, x, z, ry, o) { const c = C(o, "c", 0xe8dcc4); const g = G(k, x, z, ry, "desk"); k.box(1.4, 0.05, 0.7, c, 0, 0.74, 0, 0.02, g); k.box(0.05, 0.72, 0.66, A.shade(c, 0.8), -0.66, 0.36, 0, 0.01, g); k.box(0.05, 0.72, 0.66, A.shade(c, 0.8), 0.66, 0.36, 0, 0.01, g);
    const mx = o.mx ?? 0;   // `mx`: la pantalla a un lado (quien atiende al otro lado de la mesa se ve entero); `chair: false`, sin silla
    k.box(0.6, 0.38, 0.04, 0x1d1d22, mx, 1.0, -0.2, 0.02, g); k.box(0.3, 0.2, 0.05, 0x2c2d34, mx, 0.98, -0.235, 0.03, g); k.cyl(0.028, 0.028, 0.012, 0xc9ced6, mx, 1.0, -0.262, g, 18).rotation.x = Math.PI / 2; glow(A, k.box(0.54, 0.32, 0.01, 0x6ab8f0, mx, 1.0, -0.175, 0.005, g), 0x6ab8f0, 0.7); onScreen(A, k, g, 0.54, 0.32, mx, 1.0, -0.168, /mission control|space/i.test(PLACE) ? "space" : /trading|crypto/i.test(PLACE) ? "chart" : /gamer|gaming/i.test(PLACE) ? "game" : "desk", Math.round(Math.abs(x) * 3)); k.box(0.06, 0.12, 0.06, 0x1d1d22, mx, 0.82, -0.2, 0.01, g); k.box(0.22, 0.014, 0.16, 0x1d1d22, mx, 0.77, -0.2, 0.006, g); k.box(0.45, 0.02, 0.15, 0x3a3a40, mx, 0.775, 0.1, 0.005, g);
    if (o.mug !== false) k.cyl(0.04, 0.04, 0.1, 0xffffff, mx < 0 ? 0.3 : 0.45, 0.82, 0.05, g, 10);
    if (o.chair === false) return; const ch = k.group(0, 0, 0.62, g); k.box(0.5, 0.08, 0.5, 0x2a2a30, 0, 0.48, 0, 0.03, ch); k.box(0.48, 0.6, 0.08, 0x2a2a30, 0, 0.82, 0.22, 0.03, ch); k.cyl(0.03, 0.03, 0.4, 0x8a8e96, 0, 0.24, 0, ch, 8); k.box(0.56, 0.04, 0.06, 0x3a3a40, 0, 0.03, 0, 0.01, ch); k.box(0.06, 0.04, 0.56, 0x3a3a40, 0, 0.03, 0, 0.01, ch); },
  school_desk(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "desk"); PM.schoolDesk(k, g, C(o, "c", 0xd8b888)); chairIn(k, g, 0, 0.5, Math.PI, C(o, "chair", 0x2a6ad6)); void A; },
  sofa(A, k, x, z, ry, o) { const c = C(o, "c", 0x6a8ab8), w = o.w ?? 2.0; const g = G(k, x, z, ry, "sofa"); k.box(w - 0.08, 0.42, 0.83, c, 0, 0.25, 0, 0.1, g); k.box(w - 0.05, 0.55, 0.2, c, 0, 0.7, -0.33, 0.08, g);   // el cuerpo, por dentro de los brazos: con los lados en el mismo plano la tinta salía a puntos (25-12-2026)
    // brazos de sofá de siempre: el lado y, encima, el rollo con su botón al frente
    [-1, 1].forEach((s) => { k.box(0.18, 0.56, 0.85, A.shade(c, 0.9), s * (w / 2 - 0.1), 0.29, 0, 0.07, g); const r = k.cyl(0.118, 0.118, 0.87, A.shade(c, 0.94), s * (w / 2 - 0.1), 0.585, 0.004, g, 22); r.rotation.x = Math.PI / 2; const b = k.cyl(0.05, 0.05, 0.02, A.shade(c, 0.72), s * (w / 2 - 0.1), 0.585, 0.442, g, 18); b.rotation.x = Math.PI / 2; }); for (let i = 0; i < 2; i++) k.box(w / 2 - 0.25, 0.12, 0.6, A.shade(c, 1.08), (i - 0.5) * (w / 2 - 0.2), 0.52, 0.05, 0.05, g);
    // 24-12-2026 (30 mejoras, n.º 20): cojines de respaldo, un cojín suelto de otro color, patas y la costura del frente
    const nb = w > 1.4 ? 2 : 1; for (let i = 0; i < nb; i++) k.box((w - 0.5) / nb - 0.04, 0.4, 0.14, A.shade(c, 1.05), nb === 1 ? 0 : (i - 0.5) * ((w - 0.5) / nb), 0.78, -0.2, 0.07, g);
    const pil = k.box(0.34, 0.3, 0.12, C(o, "pillow", w > 1.4 ? 0xe8a23a : 0xd6485a), w / 2 - 0.42, 0.72, 0.0, 0.07, g); pil.rotation.set(-0.25, 0, 0.28);
    k.box(w - 0.4, 0.012, 0.01, A.shade(c, 0.8), 0, 0.3, 0.43, 0.003, g);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => k.cyl(0.035, 0.028, 0.06, 0x4a3020, sx * (w / 2 - 0.12), 0.03, sz * 0.34, g, 8)); },
  armchair(A, k, x, z, ry, o) { PROPS.sofa(A, k, x, z, ry, { ...o, w: 1.0 }); },
  bed(A, k, x, z, ry, o) { PM.bed(k, G(k, x, z, ry, "bed"), o.w ?? 1.6, C(o, "frame", 0x8a5a34), C(o, "c", 0x3a8ad6)); void A; },
  hosp_bed(A, k, x, z, ry, o) { PW.hospBed(A, k, G(k, x, z, ry, "bed"), C(o, "c", 0x8ac8e8)); },
  bookshelf(A, k, x, z, ry, o) { PM.bookshelf(k, G(k, x, z, ry, "shelf"), o.w ?? 1.6, o.h ?? 2.0, C(o, "c", 0x8a5a34), (o.seed ?? 0) + Math.abs(Math.round(x * 3 + z))); void A; },
  store_shelf(A, k, x, z, ry, o) {
    const w = o.w ?? 2.4, h = o.h ?? 1.7, g = G(k, x, z, ry, "shelf");
    k.box(w, 0.12, 0.9, 0xd8d8d4, 0, 0.06, 0, 0.01, g);
    k.box(w, h - 0.12, 0.1, 0xe8e8e4, 0, (h + 0.12) / 2, 0, 0.01, g);
    const cs = o.colors?.length ? o.colors.map((s: string) => hex(s, 0)) : [0xd6262e, 0xffd23a, 0x2a6ad6, 0x3ad06a, 0xff7ab4, 0xe8862a];
    const stock = has("clay_depth") ? packaging(cs, false) : undefined, dry = /game|comic|book|toy|thrift|goodwill|outlet|pharmacy|medicine|tech|phone|pet (store|food|shop)/i.test(PLACE);   // refrescos, solo donde se venden (25-12-2026: en la tienda de cómics)
    for (let y = 0.15, r = 0; y < h - 0.2; y += 0.42, r++) {
      const base = y + 0.015;
      for (const s of [-1, 1]) {
        k.box(w, 0.03, 0.39, 0xc8c8c4, 0, y, s * 0.245, 0.005, g);
        for (let xx = -w / 2 + 0.2, i = 0; xx + 0.085 <= w / 2; xx += 0.22, i++) {
          const bh = 0.24 + 0.06 * (i % 2);
          if (stock) {
            // Bloques de la misma referencia como en un lineal real.
            const sku = Math.floor(i / 3) + r * 2;
            if (dry) stock(g, i + r * 2, xx, base, s * 0.29, [0.17, 0.13, 0.19][(i + r) % 3], 0.2 + 0.05 * ((i * 2 + r) % 3), 0.12);
            else if (r % 2) stock(g, sku, xx, base, s * 0.32, 0.13, 0.31, 0.13, true);
            else stock(g, sku, xx, base, s * 0.28, 0.17, bh, 0.19);
          } else k.box(0.17, bh, 0.28, cs[(i + r * 2) % cs.length], xx, base + bh / 2, s * 0.24, 0.02, g);
        }
      }
    }
  },
  counter(A, k, x, z, ry, o) { const w = o.w ?? 3.0, c = C(o, "c", 0x8a5a34), top = C(o, "top", 0xe8e2d6); const g = G(k, x, z, ry, "counter"); PC.counterFront(k, g, w, c, top);
    if (o.register) { k.box(0.4, 0.22, 0.35, 0x2a2a30, w / 2 - 0.5, 1.17, 0, 0.03, g); glow(A, k.box(0.28, 0.14, 0.02, 0x3ad06a, w / 2 - 0.5, 1.36, -0.05, 0.005, g), 0x3ad06a, 0.7); }
    if (o.bell) k.ball(0.06, 0xd8a838, -w / 2 + 0.4, 1.08, 0.1, g);
    if (o.items) for (let i = 0; i < 4; i++) k.cyl(0.06, 0.05, 0.18, [0xd6262e, 0xffd23a, 0x3a9a4a, 0xffffff][i], -w / 2 + 0.4 + i * 0.25, 1.15, 0.05, g, 10); },
  // 24-12-2026 (30 mejoras, n.º 24): dos puertas marcadas, tiradores largos, imanes, un dibujo sujeto con imán, rejilla y patas
  fridge(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "appliance"), c = C(o, "c", 0xf4f4f2); k.box(0.8, 1.8, 0.7, c, 0, 0.95, 0, 0.06, g); k.box(0.76, 0.06, 0.6, 0x3a3a40, 0, 0.03, 0, 0.005, g);
    k.box(0.76, 1.16, 0.02, A.shade(c, 1.03), 0, 0.66, 0.355, 0.02, g); k.box(0.76, 0.56, 0.02, A.shade(c, 1.03), 0, 1.55, 0.355, 0.02, g); k.box(0.78, 0.02, 0.03, 0x9a9ea6, 0, 1.255, 0.36, 0.004, g);
    k.box(0.035, 0.5, 0.045, 0xb8bcc4, 0.31, 0.95, 0.385, 0.012, g); k.box(0.035, 0.3, 0.045, 0xb8bcc4, 0.31, 1.5, 0.385, 0.012, g);
    if (o.plain !== true) { [[-0.2, 1.62, 0xd6262e], [-0.05, 1.7, 0xf2c84a], [-0.24, 1.45, 0x2a6ad6]].forEach(([mx, my, mc]) => k.cyl(0.028, 0.028, 0.012, mc, mx, my, 0.372, g, 10).rotation.x = Math.PI / 2);
      const dr = k.box(0.26, 0.32, 0.006, 0xfffdf4, -0.12, 0.92, 0.37, 0.002, g); dr.rotation.z = 0.06; k.cyl(0.024, 0.024, 0.012, 0x2e9b5a, -0.12, 1.05, 0.376, g, 10).rotation.x = Math.PI / 2;
      k.ball(0.05, 0xf2a01a, -0.16, 0.95, 0.372, g).scale.z = 0.1; k.box(0.14, 0.012, 0.004, 0x3a8ad6, -0.1, 0.84, 0.374, 0.001, g); k.box(0.012, 0.1, 0.004, 0x4a9a3a, -0.05, 0.9, 0.374, 0.001, g); } },
  stove(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "appliance"); k.box(0.75, 0.9, 0.65, C(o, "c", 0xf4f4f2), 0, 0.45, 0, 0.04, g); k.box(0.6, 0.4, 0.02, 0x1d1d22, 0, 0.45, 0.33, 0.02, g); [[-0.18, -0.15], [0.18, -0.15], [-0.18, 0.15], [0.18, 0.15]].forEach(([a, b]) => k.cyl(0.1, 0.1, 0.02, 0x2a2a30, a, 0.91, b, g, 14)); k.box(0.75, 0.15, 0.05, 0xe8e8e4, 0, 1.0, -0.3, 0.02, g);
    // 24-12-2026 (30 mejoras, n.º 24): mandos, tirador del horno, cristal con luz dentro y una olla en el fuego
    [-0.27, -0.09, 0.09, 0.27].forEach((kx) => k.cyl(0.03, 0.03, 0.03, 0x2a2a30, kx, 0.8, 0.335, g, 10).rotation.x = Math.PI / 2); k.box(0.52, 0.03, 0.04, 0xb8bcc4, 0, 0.7, 0.35, 0.008, g);
    k.box(0.46, 0.26, 0.006, 0x5a3a1e, 0, 0.44, 0.342, 0.004, g); k.box(0.3, 0.04, 0.004, 0xf2a01a, 0, 0.36, 0.346, 0.002, g);
    if (o.pot !== false) { k.cyl(0.13, 0.12, 0.14, 0xc8ccd4, -0.18, 0.99, -0.15, g, 16); k.cyl(0.135, 0.135, 0.015, 0x8a8e96, -0.18, 1.065, -0.15, g, 16); k.ball(0.022, 0x2a2a30, -0.18, 1.09, -0.15, g); [-1, 1].forEach((sd) => k.box(0.05, 0.02, 0.04, 0x2a2a30, -0.18 + sd * 0.15, 1.03, -0.15, 0.005, g)); } },
  // MUEBLE DE COCINA CON DETALLE (23-12-2026, vista previa de «galletas gigantes»: era un cajón liso con rayas, una losa gris arriba y nada
  // en la encimera; en plano solo se veían dos bloques grises). Puertas con marco y tirador, fila de cajones, zócalo, encimera, azulejos,
  // muebles altos por módulos, fregadero con grifo de cuello y cosas de cocina encima: tostadora, hervidor, tabla, bote de utensilios y frutero.
  kitchen_run(A, k, x, z, ry, o) { const w = o.w ?? 4.0, c = C(o, "c", 0xf2f2ee), top = C(o, "top", 0x8a8e96); const g = G(k, x, z, ry, "counter");
    const n = Math.max(2, Math.round(w / 0.6)), mw = w / n, dk = A.shade(c, 0.8), lt = A.shade(c, 1.04), steel = 0xb8bcc4, sx = -w / 4;
    k.box(w, 0.8, 0.62, c, 0, 0.5, 0, 0.02, g); k.box(w, 0.1, 0.56, 0x3a3a40, 0, 0.05, -0.02, 0.005, g);   // cuerpo y zócalo
    for (let i = 0; i < n; i++) { const xx = -w / 2 + mw * (i + 0.5);
      k.box(mw - 0.05, 0.14, 0.015, lt, xx, 0.8, 0.315, 0.004, g); k.box(0.12, 0.02, 0.025, steel, xx, 0.8, 0.33, 0.004, g);   // cajón y su tirador
      k.box(mw - 0.05, 0.56, 0.015, lt, xx, 0.42, 0.315, 0.004, g); k.box(mw - 0.17, 0.42, 0.006, dk, xx, 0.42, 0.324, 0.002, g); k.box(mw - 0.21, 0.38, 0.006, lt, xx, 0.42, 0.328, 0.002, g);   // puerta con marco
      k.box(0.02, 0.14, 0.025, steel, xx + (i % 2 ? -1 : 1) * (mw / 2 - 0.07), 0.56, 0.335, 0.004, g); }
    k.box(w + 0.04, 0.05, 0.66, top, 0, 0.925, 0, 0.01, g);   // encimera
    k.box(w, 0.6, 0.02, 0xf6f2ea, 0, 1.26, -0.3, 0.002, g); for (let yy = 1.1; yy < 1.55; yy += 0.15) k.box(w, 0.008, 0.004, 0xd8d0c0, 0, yy, -0.288, 0.001, g);   // azulejos
    for (let xx = -w / 2 + 0.15; xx < w / 2; xx += 0.15) k.box(0.008, 0.6, 0.004, 0xd8d0c0, xx, 1.26, -0.288, 0.001, g);
    for (let i = 0; i < n; i++) { const xx = -w / 2 + mw * (i + 0.5);   // muebles altos, por módulos
      k.box(mw - 0.02, 0.7, 0.35, c, xx, 1.95, -0.12, 0.02, g); k.box(mw - 0.1, 0.6, 0.012, lt, xx, 1.95, 0.06, 0.004, g); k.box(mw - 0.2, 0.5, 0.006, dk, xx, 1.95, 0.068, 0.002, g); k.box(mw - 0.24, 0.46, 0.006, lt, xx, 1.95, 0.072, 0.002, g);
      k.box(0.02, 0.12, 0.022, steel, xx + (i % 2 ? -1 : 1) * (mw / 2 - 0.09), 1.72, 0.075, 0.004, g); }
    k.box(0.6, 0.02, 0.4, steel, sx, 0.955, 0, 0.01, g); k.box(0.5, 0.012, 0.3, 0x7c8088, sx, 0.968, 0, 0.004, g);   // fregadero
    k.cyl(0.02, 0.024, 0.3, steel, sx, 1.1, -0.2, g, 8); const sp = k.cyl(0.016, 0.016, 0.18, steel, sx, 1.25, -0.12, g, 8); sp.rotation.x = Math.PI / 2; k.cyl(0.016, 0.016, 0.06, steel, sx, 1.22, -0.035, g, 8);
    const ix = (f: number) => (sx < 0 ? 1 : -1) * w * f + w * 0.02;   // lo de la encimera va al lado contrario del fregadero
    const tx = ix(0.1); k.box(0.3, 0.2, 0.2, 0xd8dce2, tx, 1.05, -0.08, 0.04, g); k.box(0.2, 0.012, 0.035, 0x2a2a30, tx, 1.152, -0.12, 0.003, g); k.box(0.2, 0.012, 0.035, 0x2a2a30, tx, 1.152, -0.04, 0.003, g); k.box(0.02, 0.07, 0.03, 0x2a2a30, tx + 0.16, 1.08, -0.08, 0.004, g);   // tostadora
    const kx = ix(0.22); k.cyl(0.085, 0.11, 0.2, 0xd6262e, kx, 1.05, -0.1, g, 14); k.cyl(0.03, 0.085, 0.05, 0xd6262e, kx, 1.175, -0.1, g, 14); k.ball(0.025, 0x2a2a30, kx, 1.21, -0.1, g); k.box(0.03, 0.14, 0.03, 0x2a2a30, kx + 0.13, 1.08, -0.1, 0.01, g);   // hervidor
    const bx = ix(0.34); const board = k.box(0.3, 0.38, 0.025, 0xc99a5a, bx, 1.14, -0.25, 0.008, g); board.rotation.x = -0.18;   // tabla de cortar apoyada
    k.cyl(0.06, 0.055, 0.15, 0xf2ead8, bx - 0.26, 1.025, -0.16, g, 12); [[-0.02, 0.2], [0.02, -0.15], [0.0, 0.05]].forEach(([dx, r], u) => { const st = k.box(0.014, 0.22, 0.014, [0x8a5a2e, 0xb8bcc4, 0x8a5a2e][u], bx - 0.26 + dx, 1.17, -0.16, 0.003, g); st.rotation.z = r; });   // bote de utensilios
    if (w >= 2.4) { const fx = ix(0.44); k.cyl(0.14, 0.09, 0.07, 0x3a6aa8, fx, 0.985, 0.04, g, 16); [[-0.05, 0xd6262e], [0.04, 0xf2a01a], [0.0, 0x4a9a3a]].forEach(([dx, cc], u) => k.ball(0.05, cc, fx + dx, 1.05 + (u === 2 ? 0.035 : 0), 0.04 + (u === 2 ? -0.03 : 0.02), g)); } },   // frutero
  lockers(A, k, x, z, ry, o) { const n = o.n ?? 6, c = C(o, "c", 0x3a6ad6); const g = G(k, x, z, ry, "lockers"); for (let i = 0; i < n; i++) { const xx = (i - (n - 1) / 2) * 0.42; k.box(0.4, 1.85, 0.45, i % 2 ? c : A.shade(c, 0.93), xx, 0.925, 0, 0.02, g);
    [1.55, 1.5, 1.45].forEach((y) => k.box(0.22, 0.015, 0.01, A.shade(c, 0.7), xx, y, 0.23, 0.002, g)); k.box(0.03, 0.1, 0.02, 0xd8d8d4, xx + 0.14, 1.0, 0.235, 0.005, g); } },
  coat_rack(A, k, x, z, ry, o) { PM.coatRack(k, G(k, x, z, ry, "prop")); void A; void o; },
  family_photos(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "fixture");   // fotos de familia en la pared: la de los vecinos, no la suya (23-12-2026)
    [[-0.42, 1.75, 0.36, 0.46], [0.08, 1.55, 0.44, 0.34], [0.5, 1.85, 0.3, 0.38]].forEach(([px, py, w, h], i) => { k.box(w + 0.06, h + 0.06, 0.03, 0x5a3a24, px, py, 0, 0.01, g);
      k.box(w, h, 0.01, [0xdfeaf4, 0xf4e4d0, 0xe4f0dc][i], px, py, 0.02, 0.005, g);
      const n = i === 1 ? 3 : 2; for (let j = 0; j < n; j++) { const fx = px + (j - (n - 1) / 2) * w / (n + 0.4); k.ball(0.045, [0xf0c8a0, 0xd9a07a, 0xf2c8a8][j % 3], fx, py + 0.04, 0.03, g); k.box(0.07, 0.08, 0.01, [0xd6262e, 0x2e7a3e, 0x2a6ad6][(i + j) % 3], fx, py - 0.07, 0.03, 0.005, g); } }); void o; },
  wreath(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "fixture"); const y = o.y ?? 1.9; g.userData.wallSign = true; g.userData.signY = y;   // corona de Navidad colgada (23-12-2026); se quita cuando cae detrás del titular
    const r = k.mesh(new A.THREE.TorusGeometry(0.28, 0.09, 10, 24), 0x2a7a3a, 0, y, 0, 0.01, g); void r;
    [0, 1, 2, 3, 4, 5].forEach((i) => k.ball(0.035, 0xd6262e, Math.sin(i * 1.05) * 0.28, y + Math.cos(i * 1.05) * 0.28, 0.08, g)); k.box(0.16, 0.1, 0.05, 0xd6262e, 0, y - 0.3, 0.08, 0.02, g); },
  bench(A, k, x, z, ry, o) { PM.bench(k, G(k, x, z, ry, "bench"), o.w ?? 1.8, C(o, "c", 0xb07a48), o.back !== false); void A; },
  pew(A, k, x, z, ry, o) { PM.pew(k, G(k, x, z, ry, "bench"), o.w ?? 3.2, C(o, "c", 0x7a4a2a)); void A; },
  podium(A, k, x, z, ry, o) { PW.podium(A, k, G(k, x, z, ry, "podium"), C(o, "c", 0x7a4a2a), o.text, o.bg); },
  judge_bench(A, k, x, z, ry, o) { PW.judgeBench(A, k, G(k, x, z, ry, "desk"), o.w ?? 3.4, C(o, "c", 0x6a3a1e), o.text); },
  rows(A, k, x, z, ry, o) { const n = o.n ?? 5, r = o.r ?? 2, c = C(o, "c", 0xb8202a); const g = G(k, x, z, ry, "seats");
    for (let j = 0; j < r; j++) for (let i = 0; i < n; i++) { const xx = (i - (n - 1) / 2) * 0.6, zz = j * 1.0, y = j * (o.rise ?? 0.3); if (y > 0 && i === 0) k.box(n * 0.6 + 0.1, y, 1.0, 0x3a2a3a, 0, y / 2, zz, 0.02, g);
      k.box(0.52, 0.14, 0.5, c, xx, y + 0.42, zz, 0.06, g); k.box(0.52, 0.6, 0.12, c, xx, y + 0.75, zz + 0.22, 0.06, g); k.box(0.06, 0.4, 0.5, 0x2a2a30, xx - 0.29, y + 0.2, zz, 0.01, g); }
    if (o.rise === 0 || !o.rise) for (let j = 0; j < r; j++) k.box(0.06, 0.4, 0.5, 0x2a2a30, ((n - 1) / 2) * 0.6 + 0.29, 0.2, j * 1.0, 0.01, g); },
  stage(A, k, x, z, ry, o) { const w = o.w ?? 6, d = o.d ?? 2.2, h = o.h ?? 0.6, c = C(o, "c", 0x6a4a2a); const g = G(k, x, z, ry, "stage"); k.box(w, h, d, c, 0, h / 2, 0, 0.03, g); PM.stageFront(A, k, g, w, d, h, c);
    if (o.curtain !== false) { const cc = C(o, "curtain", 0xb8202a); if (!o.drape) PM.curtains(A, k, g, w, h, -d / 2 + 0.15, cc);
      if (o.drape) {   // telón echado de lado a lado, con pliegues, y bambalina ondulada con fleco dorado (24-12-2026: en vertical las patas de los lados no se ven y el teatro no parecía un teatro)
        const n = 56, H2 = 3.5, P: number[] = [], I: number[] = []; for (let j = 0; j <= 1; j++) for (let i = 0; i <= n; i++) P.push(-w / 2 + (w * i) / n, h + 0.02 + H2 * (1 - j), -d / 2 + 0.22 + 0.09 * Math.sin((i / n) * w * 7.5) * (0.75 + 0.35 * j));
        for (let i = 0; i < n; i++) I.push(i, i + n + 1, i + 1, i + 1, i + n + 1, i + n + 2);
        const dg = new A.THREE.BufferGeometry(); dg.setAttribute("position", new A.THREE.Float32BufferAttribute(P, 3)); dg.setIndex(I); dg.computeVertexNormals(); const dm = new A.THREE.Mesh(dg, A.T(cc)); dm.receiveShadow = true; g.add(dm);
        for (let i = 0; i < Math.round(w / 0.9); i++) { const cx = -w / 2 + 0.45 + i * 0.9; const sw = new A.THREE.Mesh(new A.THREE.SphereGeometry(0.47, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), A.T(A.shade(cc, 0.86))); sw.scale.set(1, 0.95, 0.3); sw.position.set(cx, h + 3.2, -d / 2 + 0.34); g.add(sw);
          const fr = new A.THREE.Mesh(new A.THREE.TorusGeometry(0.46, 0.022, 6, 18, Math.PI), A.T(0xf2c84a)); fr.rotation.z = Math.PI; fr.scale.y = 0.95; fr.position.set(cx, h + 3.2, -d / 2 + 0.44); g.add(fr); }
      } } },
  // Vidriera: arco apuntado de piedra con cristales de colores que dejan pasar la luz (iglesias)
  stained_glass(A, k, x, z, ry, o) { const w = o.w ?? 1.1, h = o.h ?? 2.6, y0 = o.y ?? 1.5; const g = G(k, x, z, ry, "wallart"); g.userData.air = true; g.userData.decor = true;
    const cv = document.createElement("canvas"); cv.width = 256; cv.height = Math.round(256 * h / w); fine(cv); const c = cv.getContext("2d")!, W2 = 256, H2 = Math.round(256 * h / w), PAL = ["#e23b4e", "#2f7fe0", "#ffc53d", "#36b37e", "#9b5de5", "#ff8a3d", "#5bc8f5"];
    const arch = () => { c.beginPath(); c.moveTo(0, H2); c.lineTo(0, W2 * 0.75); c.quadraticCurveTo(0, W2 * 0.2, W2 / 2, 0); c.quadraticCurveTo(W2, W2 * 0.2, W2, W2 * 0.75); c.lineTo(W2, H2); c.closePath(); };
    c.clearRect(0, 0, W2, H2); c.save(); arch(); c.clip(); const cx = W2 / 2, cy = W2 * 0.78; c.lineWidth = 6; c.strokeStyle = "#1c1a26";
    for (let r = 0; r < 9; r++) for (let q = 0; q < 6; q++) { c.fillStyle = PAL[(r * 3 + q * 5 + (o.i ?? 0)) % PAL.length]; const yy = (r * H2) / 9, ox = r % 2 ? -W2 / 12 : 0; c.beginPath(); c.moveTo(ox + (q * W2) / 5, yy); c.lineTo(ox + ((q + 0.5) * W2) / 5 + 14, yy + H2 / 18); c.lineTo(ox + ((q + 1) * W2) / 5, yy); c.lineTo(ox + ((q + 1) * W2) / 5, yy + H2 / 9); c.lineTo(ox + (q * W2) / 5, yy + H2 / 9); c.closePath(); c.fill(); c.stroke(); }
    for (let q = 0; q < 12; q++) { c.fillStyle = PAL[(q + (o.i ?? 0)) % PAL.length]; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, W2 * 0.36, (q / 12) * Math.PI * 2, ((q + 1) / 12) * Math.PI * 2); c.closePath(); c.fill(); c.stroke(); }
    c.fillStyle = "#fff3c4"; c.beginPath(); c.arc(cx, cy, W2 * 0.12, 0, Math.PI * 2); c.fill(); c.stroke(); c.restore(); c.lineWidth = 16; arch(); c.stroke();
    const tex = new A.THREE.CanvasTexture(cv); tex.colorSpace = A.THREE.SRGBColorSpace; const pane = new A.THREE.Mesh(new A.THREE.PlaneGeometry(w, h), new A.THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.4 })); pane.position.set(0, y0 + h / 2, 0.06); g.add(pane);
    k.box(w + 0.3, 0.14, 0.24, 0xd8cdb8, 0, y0 - 0.05, 0.08, 0.03, g); },
  big_screen(A, k, x, z, ry, o) { const w = o.w ?? 6, h = o.h ?? 2.8, top = G(k, x, z, ry, "screen"), parts = has("clean_frame"), g = parts ? k.group(0, 0, 0, top) : top, legs = parts ? k.group(0, 0, 0, top) : top; if (parts) { top.userData.parts = true; g.name = "pantalla"; legs.name = "patas"; }   // por partes: la sube Tidy.raiseScreens cuando las cabezas taparían lo que pone
    k.box(w + 0.3, h + 0.3, 0.12, 0x1d1d22, 0, (o.y ?? 2.4), 0, 0.02, g); [-1, 1].forEach((s) => k.box(0.12, (o.y ?? 2.4) - h / 2 + 0.15, 0.12, 0x1d1d22, s * w / 2, ((o.y ?? 2.4) - h / 2 + 0.15) / 2, 0, 0.01, legs));
    const scr = glow(A, k.box(w, h, 0.02, C(o, "c", 0xdff0ff), 0, o.y ?? 2.4, 0.07, 0.005, g), C(o, "c", 0xdff0ff), 0.8);
    if (!o.movie && !o.text) onScreen(A, k, g, w, h, 0, o.y ?? 2.4, 0.085, (o.show as Show | undefined) ?? showFor(PLACE), Math.round(Math.abs(x) * 7));   // sin texto ya no es un rectángulo blanco (24-12-2026)
    if (o.movie) moviePicture(A, scr, w, h, o.seed ?? 0);   // 21-12-2026: la pantalla del autocine ya no está en blanco
    if (o.text && has("cel_look")) { const back = showBehind(PLACE); if (back === "movie") moviePicture(A, scr, w, h, o.seed ?? 0); else onScreen(A, k, g, w, h, 0, o.y ?? 2.4, 0.083, back, Math.round(Math.abs(x) * 7)); }   // detrás del texto también echa algo: con el titular encima se quedaba vacía (25-12-2026)
    if (o.text) { const l = A.label(k, [o.text], w * 0.8, h * 0.4, o.bg ?? "#dff0ff", o.fg ?? "#1d3a6a", x, (o.y ?? 2.4) - (has("cel_look") ? 0.24 * h : 0), z + 0.09, ry, true); if (parts) { l.removeFromParent(); l.position.set(0, (o.y ?? 2.4) - 0.24 * h, 0.09); l.rotation.y = 0; g.add(l); } } },   // en su tercio de abajo: en medio caía detrás del titular (25-12-2026)
  arcade(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "machine"), i = (o.i ?? 0) % 3, show = () => { glow(A, k.box(0.5, 0.42, 0.02, 0x3ad0ff, 0, 1.45, 0.362, 0.01, g), [0x3ad0ff, 0xff4ab4, 0x3ad06a][i], 0.9); onScreen(A, k, g, 0.5, 0.42, 0, 1.45, 0.376, "game", Math.round(Math.abs(x) * 3)); }; PM37.arcadeBox(k, g, C(o, "c", 0x8a2ad6), i, show, (m, c) => { glow(A, m, c, 0.85); }); },
  slot_machine(A, k, x, z, ry, o) { PC.slotMachine(A, k, G(k, x, z, ry, "machine"), o, (g, w, h, px, py, pz) => { glow(A, k.box(w, h, 0.012, 0xfff2c0, px, py, pz - 0.012, 0.004, g), 0xfff2c0, 0.8); onScreen(A, k, g, w, h, px, py, pz, "slots", Math.round(Math.abs(x) * 3)); }); },
  pool_table(A, k, x, z, ry, o) { PM.poolTable(k, G(k, x, z, ry, "table"), C(o, "c", 0x2a8a4a)); void A; },
  barber_chair(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "chair"); k.cyl(0.28, 0.32, 0.08, 0x8a8e96, 0, 0.04, 0, g, 16); k.cyl(0.06, 0.06, 0.4, 0xb8bcc4, 0, 0.28, 0, g, 10); k.box(0.6, 0.15, 0.6, C(o, "c", 0xd6262e), 0, 0.55, 0, 0.06, g);
    k.box(0.6, 0.75, 0.15, C(o, "c", 0xd6262e), 0, 0.98, -0.25, 0.06, g); [-1, 1].forEach((s) => k.box(0.08, 0.06, 0.5, 0xb8bcc4, s * 0.32, 0.75, 0, 0.02, g)); k.box(0.4, 0.06, 0.25, 0x2a2a30, 0, 0.25, 0.4, 0.02, g); },
  mirror_station(A, k, x, z, ry, o) { PM.mirrorStation(A, k, G(k, x, z, ry, "counter"), o.w ?? 1.4, C(o, "c", 0xf2f2ee)); },
  tv(A, k, x, z, ry, o) { const g = glows(G(k, x, z, ry, "tv"), 1.5, 0.95, 0.75, "cool"); nearHim(k, g, o, x, z); PM.tvStand(k, g, C(o, "c", 0x5a3a24));
    glow(A, k.box(1.2, 0.66, 0.01, 0x3a8ad6, 0, 1.0, 0.035, 0.005, g), C(o, "screen", 0x5ab0f0), 0.75);
    // 24-12-2026 (30 mejoras, n.º 25): la tele echa algo (un paisaje con sol y un rótulo de noticias), no un rectángulo azul liso
    if (o.blank !== true) onScreen(A, k, g, 1.2, 0.66, 0, 1.0, 0.055, (o.show as Show | undefined) ?? showFor(PLACE), Math.round(Math.abs(x) * 7));   // programa en movimiento (24-12-2026)
    if (o.blank !== true) { glow(A, k.box(1.2, 0.26, 0.004, 0x4a9a4a, 0, 0.8, 0.042, 0.002, g), 0x4a9a4a, 0.5); glow(A, k.cyl(0.1, 0.1, 0.004, 0xffd23a, 0.32, 1.14, 0.043, g, 18), 0xffd23a, 0.8).rotation.x = Math.PI / 2;
      const hill = k.ball(0.3, 0x3a7a3a, -0.25, 0.8, 0.03, g); hill.scale.set(1.3, 0.55, 0.04); glow(A, k.box(1.2, 0.1, 0.005, 0xd6262e, 0, 0.72, 0.046, 0.002, g), 0xd6262e, 0.6); k.box(0.7, 0.03, 0.004, 0xffffff, -0.18, 0.72, 0.05, 0.001, g); }
    if (o.bad) { const sn = onScreen(A, k, g, 1.2, 0.66, 0, 1.0, 0.09, "snow", 3); [-1, 1].forEach((s) => { const an = k.cyl(0.012, 0.012, 0.55, 0xb8bcc4, s * 0.13, 1.6, 0, g, 8); an.rotation.z = -s * 0.5; k.ball(0.03, 0xd6262e, s * 0.262, 1.842, 0, g); });   // sin señal hasta que él le da al botón (`fix`)
      if (o.fix !== undefined) { const off = k.box(1.22, 0.68, 0.01, 0x0c0e14, 0, 1.0, 0.078, 0.004, g); k.ups.push(() => { const u = BEAT.bt - o.fix; sn.visible = u < 0; off.visible = u >= 0 && u < 0.3; }); } }
    if (o.blink) { const off = k.box(1.22, 0.68, 0.01, 0x0c0e14, 0, 1.0, 0.075, 0.004, g), ln = glow(A, k.box(1.1, 0.03, 0.006, 0xffffff, 0, 1.0, 0.083, 0.002, g), 0xffffff, 1); k.ups.push(() => { const u = BEAT.bt - 0.25; off.visible = u > 0 && u < 0.55; ln.visible = u > 0 && u < 0.55; ln.scale.set(Math.max(0.02, u < 0.12 ? 1 : 1 - (u - 0.12) * 6), 1, 1); }); } },
  board(A, k, x, z, ry, o) { const w = o.w ?? 2.8, h = o.h ?? 1.2, ys = o.y ?? 1.6; const g = G(k, x, z, ry, "board"); g.userData.wallSign = true; g.userData.signY = ys; g.userData.signH = h / 2 + 0.07; /* sin contar las patas: de pie, el motor lo daba por detrás del titular y lo quitaba siempre (25-12-2026: aula, guardería, sala del jurado…) */ const hung = !!ROOM && ys - h / 2 > 0.85 && (z - ROOM.z0 < 0.6 || ROOM.hx - Math.abs(x) < 0.6); if (hung) g.userData.air = true;   // en la pared va colgado: sin patas (24-12-2026, «SWEET DREAMS» de pie en un dormitorio)
     PM.board(k, g, w, h, ys, C(o, "c", 0xf8f8f4), C(o, "frame", 0xb8bcc4), !!ROOM, !hung);   // pizarra con texto: si cae detrás del titular se quita en ese plano (24-12-2026, «SYNERGY» de la oficina)
    if (o.text) { const bl = A.label(k, Array.isArray(o.text) ? o.text : [o.text], w * 0.9, h * 0.7, o.bg ?? "#f8f8f4", o.fg ?? "#1d3a6a", x + Math.sin(ry) * 0.05, ys, z + Math.cos(ry) * 0.05, ry); if (bl) { bl.userData.wallSign = true; if (hung) bl.userData.air = true; } } },
  plant(A, k, x, z, ry, o) { const s = o.s ?? 1, sd = Math.abs(Math.round(x * 7 + z * 3)); const g = G(k, x, z, ry, "plant"), v = (o.v as number | undefined) ?? sd % 4;   // cuatro plantas distintas (24 y 25-12-2026; era siempre la misma bola verde en una maceta)
    const q = PM.pot(k, g, s, C(o, "pot", [0xc86a3a, 0xf0e4cc, 0x4a7ab0, 0xe0a83a][v]), v); void A;
    if (v === 0) { k.cyl(0.018, 0.028, 0.62, 0x7a5a34, 0.01, 0.66, 0, q, 10); broadLeaves(k, q, { y0: 0.52, y1: 0.94, len: 0.36, seed: sd }); }   // ficus de hoja ancha, hoja a hoja
    else PM.plantTop(k, q, v, sd); },   // costilla de Adán, lengua de suegra o maceta de flores
  water_cooler(A, k, x, z, ry, o) { PM.waterCooler(A, k, G(k, x, z, ry, "appliance")); void o; },
  vending(A, k, x, z, ry, o) { PC.vending(A, k, G(k, x, z, ry, "machine"), o, seedAt(x, z)); },
  atm(A, k, x, z, ry, o) { PZ.atm(A, k, G(k, x, z, ry, "machine"), C(o, "c", 0x2a4a8a)); },
  treadmill(A, k, x, z, ry, o) { PZ.treadmill(A, k, G(k, x, z, ry, "machine"), C(o, "c", 0xff3a3a)); },
  weight_bench(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "machine"); k.box(0.35, 0.1, 1.3, C(o, "c", 0x2a2a30), 0, 0.45, 0, 0.04, g); legs4(k, g, 0.3, 1.1, 0.42, 0x8a8e96, 0.05); [-1, 1].forEach((s) => k.box(0.05, 1.2, 0.05, 0x8a8e96, s * 0.55, 0.6, -0.55, 0.01, g));
    const bar = k.cyl(0.02, 0.02, 1.8, 0xb8bcc4, 0, 1.15, -0.55, g, 8); bar.rotation.z = Math.PI / 2; [-1, 1].forEach((s) => { const p = k.cyl(0.22, 0.22, 0.06, 0x1d1d22, s * 0.75, 1.15, -0.55, g, 18); p.rotation.z = Math.PI / 2; }); },
  dumbbells(A, k, x, z, ry, o) { PW.dumbbellRack(k, G(k, x, z, ry, "rack")); void A; void o; },
  hoop(A, k, x, z, ry, o) { PW.hoop(k, G(k, x, z, ry, "pole")); void A; void o; },
  // Rueda de reconocimiento (22-12-2026, «security lines up every guy in a red cap»): pared con la regla de alturas y los números encima
  height_wall(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "fixture"); const w = o.w ?? 9, n = o.n ?? 7;
    k.box(w, 2.9, 0.06, 0xe8e6de, 0, 1.45, 0, 0.01, g);
    for (let f = 4; f <= 7; f++) { const y = f * 0.3048; k.box(w, 0.035, 0.07, 0x1d1d22, 0, y, 0.02, 0.002, g);
      A.label(k, [`${f}'`], 0.4, 0.26, "#e8e6de", "#1d1d22", x - w / 2 + 0.35, y + 0.16, z + 0.05, ry); }
    for (let f = 4; f < 7; f++) k.box(w, 0.012, 0.065, 0x6a6a70, 0, (f + 0.5) * 0.3048, 0.02, 0.002, g);
    for (let i = 0; i < n; i++) { const px = -w / 2 + (i + 0.5) * (w / n); A.label(k, [String(i + 1)], 0.5, 0.42, "#1d1d22", "#ffffff", x + px, 2.55, z + 0.05, ry); } },
  // Navidad (21-12-2026, vídeo de Earl «pillas a un ladrón y es Papá Noel»)
  reindeer(A, k, x, z, ry, o) { const fly = o.y ?? 0, g = fly ? k.group(x, fly, z) : G(k, x, z, ry, "animal"); if (fly) { g.userData.air = true; g.rotation.y = ry; }
    const B = 0x8a5a34, L = 0xd8c0a0, s = o.s ?? 1; g.scale.setScalar(s);
    const body = k.mesh(new A.THREE.CapsuleGeometry(0.3, 0.75, 8, 16), B, 0, 1.05, 0, 0.04, g); body.rotation.z = Math.PI / 2;
    k.ball(0.22, L, 0, 0.98, 0.02, g).scale.set(2.2, 0.8, 1.15);   // vientre claro
    const legs: O[] = []; [[-0.38, -0.16], [-0.38, 0.16], [0.38, -0.16], [0.38, 0.16]].forEach(([lx, lz], i) => { const lg = k.group(lx, 0.88, lz, g);
      PO.beastLeg(k, lg, 0, 0, 0, 0.88, 0.1, B, 0x2a1a12, 0.92); legs.push(lg); void i; });
    const nk = k.group(0.55, 1.2, 0, g); const neck = k.mesh(new A.THREE.CapsuleGeometry(0.14, 0.35, 6, 12), B, 0.08, 0.2, 0, 0.03, nk); neck.rotation.z = -0.6;
    k.ball(0.32, 0xf6f6f2, 0.02, 0.05, 0, nk).scale.set(0.9, 0.7, 1.0);   // pechera de pelo
    const ears: O[] = [], hd = k.group(0.32, 0.5, 0, nk); k.ball(0.17, B, 0, 0, 0, hd).scale.set(1.3, 1, 0.95); k.ball(0.11, L, 0.2, -0.04, 0, hd).scale.set(1.2, 0.8, 0.9);
    k.ball(0.05, 0x1d1d22, 0.33, -0.02, 0, hd);   // nariz negra
    [-1, 1].forEach((sd) => { k.ball(0.066, 0xffffff, 0.075, 0.075, 0.1 * sd, hd); k.ball(0.036, 0x1d1d22, 0.122, 0.078, 0.118 * sd, hd); k.ball(0.011, 0xffffff, 0.15, 0.092, 0.122 * sd, hd);
      const ear = k.mesh(new A.THREE.ConeGeometry(0.05, 0.16, 8), B, -0.06, 0.12, 0.15 * sd, 0.01, hd); ear.rotation.x = 1.1 * sd; ears.push(ear);
      const ant = k.group(-0.05, 0.14, 0.08 * sd, hd); const a0 = k.cyl(0.02, 0.025, 0.42, 0x6a4a2a, 0, 0.2, 0, ant, 6); void a0; ant.rotation.x = 0.45 * sd; ant.rotation.z = 0.25;
      [0.12, 0.26, 0.36].forEach((ty, j) => { const t2 = k.cyl(0.013, 0.016, 0.16, 0x6a4a2a, 0.04, ty, 0, ant, 6); t2.rotation.z = -0.9 - 0.2 * j; });
      if (o.angry) { const br = k.box(0.05, 0.034, 0.13, 0x2a1a12, 0.11, 0.155, 0.095 * sd, 0.012, hd); br.rotation.x = 0.5 * sd; } }); turnsTo(k, nk, 0.95, { head: hd, ears });
    if (o.lamp) { k.cyl(0.19, 0.19, 0.05, 0xf2c84a, -0.02, 0.1, 0, hd, 16); const lp = k.cyl(0.05, 0.06, 0.07, 0xffffff, 0.12, 0.13, 0, hd, 12); lp.rotation.z = Math.PI / 2; lp.material = A.T(0xfff4c0, 0.95); }   // Kevin: casco de minero (el reno nuestro)
    k.ball(0.07, 0xf6f6f2, -0.62, 1.15, 0, g);   // rabito
    const harn = k.cyl(0.33, 0.33, 0.1, 0xd6262e, 0.1, 1.05, 0, g, 18); harn.rotation.z = Math.PI / 2; harn.scale.set(1, 1, 1.05);
    for (let i = 0; i < 3; i++) k.ball(0.04, 0xf2c84a, 0.1, 0.78 + 0.08 * i, 0.3, g);   // cascabeles
    const ph = (o.ph ?? x * 1.7 + z) as number;
    k.ups.push((t: number) => { const gal = !!fly || o.gallop;
      legs.forEach((lg, i) => { lg.rotation.z = gal ? 0.55 * Math.sin(t * 9 + ph + (i < 2 ? 0 : Math.PI)) : 0.04 * Math.sin(t * 1.3 + ph + i); });
      hd.rotation.z = 0.08 * Math.sin(t * (o.angry ? 5 : 1.1) + ph); nk.rotation.z = (o.angry ? -0.25 : 0) + 0.03 * Math.sin(t * 0.9 + ph);
      if (fly) g.position.y = fly + 0.15 * Math.sin(t * 3 + ph); }); },
  sleigh(A, k, x, z, ry, o) { const fly = o.y ?? 0, g = fly ? k.group(x, fly, z) : G(k, x, z, ry, "vehicle"); if (fly) { g.userData.air = true; g.rotation.y = ry; }
    const R = C(o, "c", 0xc0202a), Gd = 0xf2c84a;
    k.box(2.0, 0.55, 1.15, R, 0, 0.62, 0, 0.18, g); k.box(0.6, 0.95, 1.15, R, -0.8, 0.85, 0, 0.18, g);   // caja y respaldo alto
    k.box(2.04, 0.07, 1.19, Gd, 0, 0.9, 0, 0.02, g); k.box(0.64, 0.07, 1.19, Gd, -0.8, 1.33, 0, 0.02, g);
    k.box(0.5, 0.18, 0.95, 0x4a2a6a, -0.45, 0.92, 0, 0.06, g);   // asiento de terciopelo
    [-0.5, 0.5].forEach((rz) => { k.box(2.3, 0.06, 0.06, Gd, 0.1, 0.12, rz, 0.02, g); const cur = k.mesh(new A.THREE.TorusGeometry(0.22, 0.03, 8, 16, Math.PI), Gd, 1.25, 0.34, rz, 0.01, g); cur.rotation.z = -Math.PI / 2;
      [-0.6, 0.0, 0.6].forEach((sx) => k.box(0.05, 0.36, 0.05, Gd, sx, 0.3, rz, 0.01, g)); });
    if (o.sack !== false) { k.ball(0.38, 0x8a5a3a, -0.6, 1.35, 0.15, g).scale.set(1, 1.15, 1); k.box(0.3, 0.25, 0.3, 0x2e9b4a, -0.95, 1.65, -0.25, 0.03, g); k.box(0.26, 0.22, 0.26, 0xd6262e, -0.35, 1.6, -0.3, 0.03, g); }
    if (fly) k.ups.push((t: number) => { g.position.y = fly + 0.15 * Math.sin(t * 3 + 0.6); }); },
  fireplace(A, k, x, z, ry, o) { const g = glows(G(k, x, z, ry, "fixture"), 2.3, 0.55, 0.5); const Bk = C(o, "c", 0xa84a32); PZ.fireplace(A, k, g, o, Bk);
    if (o.chimney) {   // campana de ladrillo que se estrecha y sube, con una corona de Navidad (24-12-2026: era un bloque naranja liso)
      const H = 1.75; k.box(1.06, H, 0.4, A.shade(Bk, 0.8), 0, 1.36 + H / 2, -0.04, 0.012, g); k.box(1.2, 0.09, 0.48, A.shade(Bk, 0.7), 0, 1.36 + H, -0.04, 0.01, g);   // el mismo ladrillo que abajo, con sus juntas (era un bloque naranja con parches)
      for (let r = 0; r < 15; r++) for (let c = -1; c < 4; c++) { const bw = 0.3, x = -0.53 + bw * (c + (r % 2 ? 0.5 : 0)) + bw / 2, x0 = Math.max(-0.53, x - bw / 2 + 0.008), x1 = Math.min(0.53, x + bw / 2 - 0.008); if (x1 - x0 < 0.05) continue; k.box(x1 - x0, 0.106, 0.03, A.shade(Bk, [0.94, 1.1, 1.02, 1.16][(r * 5 + c * 3 + 9) % 4]), (x0 + x1) / 2, 1.42 + r * 0.114, 0.166, 0.008, g); }
      const wr = k.mesh(new A.THREE.TorusGeometry(0.24, 0.075, 9, 24), 0x2f8a3e, 0, 2.2, 0.2, 0.02, g); void wr; for (let i = 0; i < 6; i++) k.ball(0.036, 0xe0242c, Math.sin(i * 1.05) * 0.24, 2.2 + Math.cos(i * 1.05) * 0.24, 0.275, g); [-1, 1].forEach((q) => { const b = k.ball(0.07, 0xe0242c, q * 0.07, 1.96, 0.27, g); b.scale.set(1.3, 0.8, 0.6); b.rotation.z = q * 0.5; }); } },
  chimney(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "fixture"); const Bk = C(o, "c", 0xa84a32);
    k.box(0.9, o.h ?? 1.3, 0.9, Bk, 0, (o.h ?? 1.3) / 2, 0, 0.03, g); k.box(1.05, 0.14, 1.05, 0x7a3a2a, 0, (o.h ?? 1.3) + 0.07, 0, 0.02, g);
    k.box(1.06, 0.12, 1.06, 0xf6f8fa, 0, (o.h ?? 1.3) + 0.2, 0, 0.05, g);   // nieve encima
    for (let r = 0; r < 4; r++) k.box(0.92, 0.015, 0.92, 0x7a2a1a, 0, 0.2 + r * 0.3, 0, 0.002, g); },
  // Baño de la discoteca (21-12-2026, vídeo de Earl «What if you sharted at the club?»)
  loo_stalls(A, k, x, z, ry, o) { const n = o.n ?? 4, w = 1.05, g = G(k, x, z, ry, "fixture"), P = C(o, "c", 0x2a1f3a), D = C(o, "door", 0x3f2c5e);
    for (let i = 0; i <= n; i++) { const px = (i - n / 2) * w; k.box(0.05, 1.85, 1.4, P, px, 1.08, 0, 0.01, g); k.cyl(0.03, 0.03, 0.16, 0xb8bcc4, px, 0.08, 0.66, g, 8); k.cyl(0.03, 0.03, 0.16, 0xb8bcc4, px, 0.08, -0.66, g, 8); }
    k.box(n * w + 0.05, 0.05, 0.06, 0xb8bcc4, 0, 2.03, 0.72, 0.01, g);
    for (let i = 0; i < n; i++) { const cx = (i - (n - 1) / 2) * w, broken = i === (o.broken ?? 1);
      k.box(w - 0.08, 1.8, 0.05, D, cx, 1.06, 0.7, 0.02, g); k.box(w - 0.06, 0.03, 0.06, 0xff3ad0, cx, 1.97, 0.71, 0.005, g); glow(A, k.box(w - 0.06, 0.03, 0.06, 0xff3ad0, cx, 0.17, 0.71, 0.005, g), 0xff3ad0, 0.8);
      k.box(0.03, 0.12, 0.05, 0xd8dade, cx + w / 2 - 0.16, 1.05, 0.74, 0.005, g);
      const lb = A.label(k, broken ? ["OUT OF", "ORDER"] : [String(i + 1)], broken ? 0.62 : 0.24, broken ? 0.34 : 0.24, broken ? "#ffd23a" : "#ff3ad0", "#1d1d22", 0, 0, 0); lb.removeFromParent(); lb.position.set(cx, 1.5, 0.735); lb.rotation.z = broken ? 0.12 : 0; g.add(lb);
      const tl = k.group(cx, 0, -0.3, g); k.box(0.4, 0.4, 0.5, 0xf8f8f6, 0, 0.2, 0.05, 0.12, tl); k.cyl(0.22, 0.2, 0.08, 0xf8f8f6, 0, 0.44, 0.1, tl, 18); }
  },
  hand_dryer(A, k, x, z, ry, o) { const g = k.group(x, o.y ?? 1.25, z); g.userData.air = true; g.rotation.y = ry;
    k.box(0.32, 0.34, 0.2, 0xc8ccd2, 0, 0, 0, 0.06, g); k.cyl(0.04, 0.05, 0.1, 0x8a8e96, 0, -0.2, 0.04, g, 12); k.box(0.12, 0.05, 0.01, 0x1d1d22, 0, 0.05, 0.105, 0.005, g);
    const lb = A.label(k, [o.text ?? "PUSH"], 0.22, 0.08, "#d6262e", "#ffffff", 0, 0, 0); lb.removeFromParent(); lb.position.set(0, -0.06, 0.105); g.add(lb); },
  attendant_tray(A, k, x, z, ry, o) { const w = o.w ?? 1.5, g = G(k, x, z, ry, "counter");
    k.box(w, 0.95, 0.55, C(o, "c", 0x1d1a28), 0, 0.475, 0, 0.03, g); k.box(w + 0.04, 0.04, 0.6, 0xd8b04a, 0, 0.97, 0, 0.01, g);
    const cols = [0x3a7ad6, 0xd6262e, 0xffd23a, 0x8a4ad6, 0x2e9b5a];
    for (let i = 0; i < 5; i++) { const bx = -w / 2 + 0.18 + i * 0.12; k.cyl(0.035, 0.04, 0.16, cols[i], bx, 1.07, -0.12, g, 10); k.cyl(0.015, 0.015, 0.04, 0x1d1d22, bx, 1.17, -0.12, g, 8); }   // colonias
    k.cyl(0.11, 0.08, 0.07, 0xf4f4f2, 0.05, 1.03, 0.1, g, 16); for (let i = 0; i < 6; i++) k.ball(0.022, [0xffffff, 0x8ad0ff][i % 2], 0.05 + 0.05 * Math.cos(i), 1.08, 0.1 + 0.05 * Math.sin(i), g);   // caramelos de menta
    for (let i = 0; i < 4; i++) { k.cyl(0.006, 0.006, 0.14, 0xffffff, w / 2 - 0.55 + i * 0.05, 1.06, 0.12, g, 6); k.ball(0.03, [0xff3ad0, 0x3ad0ff, 0xffd23a, 0x8aff6a][i], w / 2 - 0.55 + i * 0.05, 1.14, 0.12, g); }   // piruletas
    for (let i = 0; i < 3; i++) k.box(0.26, 0.05, 0.18, 0xfaf6ee, w / 2 - 0.25, 1.01 + i * 0.05, -0.12, 0.02, g);   // toallitas
    const jar = new A.THREE.Mesh(new A.THREE.CylinderGeometry(0.09, 0.09, 0.2, 16), A.T(0xcfe9ff, 0.35)); jar.position.set(w / 2 - 0.22, 1.09, 0.14); g.add(jar); k.box(0.1, 0.07, 0.03, 0x5aa04a, w / 2 - 0.22, 1.04, 0.14, 0.005, g);
    const tag = A.label(k, [o.text ?? "TIPS"], 0.2, 0.09, "#ffffff", "#1d1d22", 0, 0, 0); tag.removeFromParent(); tag.position.set(w / 2 - 0.22, 1.1, 0.235); g.add(tag);
    const price = A.label(k, o.price ?? ["1 WET WIPE", "$20"], 0.5, 0.3, "#ffd23a", "#d6262e", 0, 0, 0); price.removeFromParent(); price.position.set(-w / 2 + 0.35, 0.68, 0.285); g.add(price); },
  pants_display(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "rack"); const cols = [C(o, "c", 0xc8a46a), 0x3d5f99, 0x6a5a4a];
    k.box(2.2, 0.08, 0.6, 0xd8dade, 0, 0.04, 0, 0.02, g);
    cols.forEach((c, i) => { const px = (i - 1) * 0.72; k.cyl(0.02, 0.02, 0.2, 0xb8bcc4, px, 0.18, 0, g, 8);
      [-1, 1].forEach((sd) => k.cyl(0.075, 0.065, 0.82, c, px + sd * 0.09, 0.7, 0, g, 12)); k.box(0.36, 0.2, 0.2, c, px, 1.18, 0, 0.06, g); k.box(0.37, 0.04, 0.21, 0x3a2a1a, px, 1.25, 0, 0.01, g); });
    const lb = A.label(k, o.text ?? ["STAIN", "PROOF"], 0.9, 0.36, "#d6262e", "#ffffff", 0, 0, 0); lb.removeFromParent(); lb.position.set(0, 1.55, 0.05); lb.userData.air = true; g.add(lb); },
  toilet(A, k, x, z, ry, o) { PM.toilet(k, G(k, x, z, ry, "fixture")); void A; void o; },
  bathtub(A, k, x, z, ry, o) { PM.bathtub(A, k, G(k, x, z, ry, "fixture")); void o; },
  sink_vanity(A, k, x, z, ry, o) { PM.sinkVanity(A, k, G(k, x, z, ry, "counter"), C(o, "c", 0xf2f2ee)); },
  piano(A, k, x, z, ry, o) { PC.piano(k, G(k, x, z, ry, "piano"), C(o, "c", 0x2a2230)); void A; },
  mic_stand(A, k, x, z, ry, o) { PM.micStand(k, G(k, x, z, ry, "pole")); void A; void o; },
  amp(A, k, x, z, ry, o) { PC.amp(k, G(k, x, z, ry, "speaker"), o.s ?? 1); void A; },
  news_desk(A, k, x, z, ry, o) { const w = o.w ?? 3.0, c = C(o, "c", 0x1d3a6a); const g = G(k, x, z, ry, "desk"); k.box(w, 0.9, 0.8, c, 0, 0.45, 0, 0.06, g); k.box(w + 0.1, 0.05, 0.9, 0xf4f4f2, 0, 0.92, 0, 0.02, g);
    glow(A, k.box(w * 0.9, 0.15, 0.02, 0x3ad0ff, 0, 0.55, 0.41, 0.005, g), 0x3ad0ff, 0.9); [-0.6, 0.6].forEach((xx) => chairIn(k, g, xx, -0.7, 0, 0x2a2a30)); if (o.text) A.label(k, [o.text], w * 0.6, 0.3, o.bg ?? "#d6262e", "#ffffff", x, 0.6, z + 0.436, ry); },
  tv_camera(A, k, x, z, ry, o) { const g = G(k, x, z, o.free ? ry : Math.atan2(-x, 0.9 - z), "camera"), T3 = A.THREE, DK = 0x2b2e38, GR = 0x565c6a;   // rehecha el 24-12-2026 (las patas del trípode iban al revés); apunta sola a quien habla
    const bar = (a: number[], b: number[], r: number, c: number) => { const p = new T3.Vector3(...(a as [number, number, number])), d = new T3.Vector3(...(b as [number, number, number])).sub(p), e = k.cyl(r, r * 0.8, d.length(), c, 0, 0, 0, g, 10); e.position.copy(p).addScaledVector(d, 0.5); e.quaternion.setFromUnitVectors(new T3.Vector3(0, 1, 0), d.normalize()); };
    [0.5, 2.6, 4.7].forEach((a) => { bar([0.05 * Math.sin(a), 1.12, 0.05 * Math.cos(a)], [0.46 * Math.sin(a), 0.03, 0.46 * Math.cos(a)], 0.034, GR); k.ball(0.05, 0x16181f, 0.46 * Math.sin(a), 0.04, 0.46 * Math.cos(a), g).scale.y = 0.6; bar([0, 0.5, 0], [0.27 * Math.sin(a), 0.52, 0.27 * Math.cos(a)], 0.014, GR); }); k.cyl(0.035, 0.035, 0.75, GR, 0, 0.8, 0, g, 12); k.cyl(0.09, 0.07, 0.1, 0x16181f, 0, 1.16, 0, g, 16);
    const b = k.group(0, 1.42, -0.04, g); b.rotation.x = 0.04; k.box(0.3, 0.36, 0.62, DK, 0, 0, 0, 0.05, b); k.box(0.31, 0.07, 0.4, 0xd6262e, 0, -0.05, -0.06, 0.012, b); k.box(0.24, 0.05, 0.3, GR, 0, 0.27, 0.0, 0.02, b); [-0.1, 0.12].forEach((dz) => k.box(0.05, 0.1, 0.04, GR, 0, 0.22, dz, 0.01, b));   // cuerpo, franja roja y asa
    [[0.13, 0.16, 0.18, 0x3a3f4c, 0.38], [0.155, 0.135, 0.13, DK, 0.52], [0.18, 0.16, 0.07, 0x16181f, 0.61]].forEach(([r0, r1, h, c, zz]) => { const q = k.cyl(r0, r1, h, c, 0, 0.01, zz, b, 28); q.rotation.x = Math.PI / 2; });   // objetivo por tramos con su parasol
    const gl = k.cyl(0.135, 0.135, 0.02, 0x2a4a7a, 0, 0.01, 0.642, b, 28); gl.rotation.x = Math.PI / 2; k.ball(0.04, 0xcfe8ff, -0.05, 0.06, 0.65, b).scale.z = 0.25; k.ball(0.018, 0xcfe8ff, 0.05, -0.04, 0.652, b).scale.z = 0.25;
    k.box(0.12, 0.12, 0.16, 0x16181f, -0.2, 0.12, -0.2, 0.02, b); k.box(0.16, 0.06, 0.22, GR, 0, -0.02, -0.4, 0.015, b); bar([0.02, 1.2, -0.1], [0.14, 1.02, -0.62], 0.018, GR);   // visor, batería y palanca
    const led = k.ball(0.035, 0xff3a34, 0.1, 0.21, 0.27, b); glow(A, led, 0xff2a2a, 1.0); const tl = A.label(k, ["LIVE"], 0.34, 0.13, "#d6262e", "#ffffff", 0, 0, 0); if (tl) { tl.removeFromParent(); tl.position.set(0.162, 0.09, -0.04); tl.rotation.y = Math.PI / 2; b.add(tl); } },
  studio_light(A, k, x, z, ry, o) { PZ.studioLight(A, k, G(k, x, z, ry, "pole")); void o; },
  lab_bench(A, k, x, z, ry, o) { PM.labBench(A, k, G(k, x, z, ry, "counter"), o.w ?? 2.4); },
  server_rack(A, k, x, z, ry, o) { P9.serverRack(A, k, G(k, x, z, ry, "machine"), o.n ?? 3, Math.abs(Math.round(x * 3 + z))); },
  display_case(A, k, x, z, ry, o) { // lo que se vende allí (25-12-2026: magdalenas en la vitrina del estudio de tatuajes y de la casa de empeños)
    const items = /bak|cake|donut|pastr|coffee|cafe|diner|wedding|buffet|cook|dessert|restaurant|church/i.test(PLACE) ? "cakes" : /\bnail/i.test(PLACE) ? "bottles" : /phone|tech|device/i.test(PLACE) ? "phones" : /comic|convention|toy|game/i.test(PLACE) ? "comics" : "gems";
    PC.displayCase(A, k, G(k, x, z, ry, "counter"), { items, ...o }); },
  pedestal(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "pedestal"); PZ.pedestal(A, k, g, String(o.item ?? "vase"));
    if (o.text) A.label(k, [o.text], 0.5, 0.14, "#f2f0ea", "#1d1d22", x + Math.sin(ry) * 0.275, 0.72, z + Math.cos(ry) * 0.275, ry); },
  // ---- «el botón prohibido» (recreación viral 20-12-2026): pedestal con campana de cristal y botón rojo que brilla, escalera y muro alto con anillo en el cielo
  red_button(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "pedestal"); const s = o.s ?? 1;
    k.cyl(0.5 * s, 0.58 * s, 0.9 * s, 0xb8b4aa, 0, 0.45 * s, 0, g, 24); k.cyl(0.58 * s, 0.58 * s, 0.08 * s, 0x8a867c, 0, 0.94 * s, 0, g, 24);
    const btn = k.cyl(0.24 * s, 0.27 * s, 0.14 * s, 0xd6262e, 0, 1.05 * s, 0, g, 20); glow(A, btn, 0xff2a2a, 0.9);
    const dome = new A.THREE.Mesh(new A.THREE.SphereGeometry(0.42 * s, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new A.THREE.MeshStandardMaterial({ color: 0xdff4ff, transparent: true, opacity: 0.28, roughness: 0.1 }));
    dome.position.y = 0.98 * s; g.add(dome);
    A.label(k, [o.text ?? "DO NOT PRESS"], 0.9 * s, 0.18 * s, "#d6262e", "#ffffff", x + Math.sin(ry) * 0.6 * s, 0.62 * s, z + Math.cos(ry) * 0.6 * s, ry);
    k.ups.push((t: number) => { if (btn.material && "emissiveIntensity" in btn.material) btn.material.emissiveIntensity = 0.6 + 0.3 * Math.sin(t * 3); }); },
  wall_ladder(A, k, x, z, ry, o) { const h = o.h ?? 6, g = G(k, x, z, ry, "wallunit"); [-0.25, 0.25].forEach((xx) => k.box(0.06, h, 0.06, 0xc8a050, xx, h / 2, 0, 0.01, g));
    for (let i = 0; i < Math.floor(h / 0.3); i++) k.box(0.5, 0.04, 0.05, 0xc8a050, 0, 0.3 + i * 0.3, 0, 0.01, g); },
  tall_wall(A, k, x, z, ry, o) { const w = o.w ?? 30, h = o.h ?? 12, g = G(k, x, z, ry, "wallunit"); k.box(w, h, 1.2, C(o, "c", 0x8a8e96), 0, h / 2, 0, 0.05, g);
    for (let r = 1; r < Math.floor(h / 1.5); r++) k.box(w, 0.05, 1.24, 0x6a6e76, 0, r * 1.5, 0, 0.01, g); k.box(w + 0.4, 0.4, 1.6, 0x6a6e76, 0, h + 0.2, 0, 0.03, g); },
  sky_ring(A, k, x, z, ry, o) { const g = k.group(x, o.y ?? 26, z); g.userData.air = true; g.rotation.y = ry; const m = new A.THREE.Mesh(new A.THREE.TorusGeometry(o.r ?? 16, 0.9, 10, 64), A.T(0xffe08a, 0.95)); m.rotation.x = Math.PI / 2 - 0.35; g.add(m);
    k.ups.push((t: number) => { m.rotation.z = t * 0.05; if (m.material && "emissiveIntensity" in m.material) m.material.emissiveIntensity = 0.55 + 0.35 * Math.sin(t * 0.9); }); },
  teller(A, k, x, z, ry, o) { PM.teller(A, k, G(k, x, z, ry, "counter"), o.w ?? 4.0, C(o, "c", 0x6a3a1e)); },
  po_boxes(A, k, x, z, ry, o) { const w = o.w ?? 3.0; const g = G(k, x, z, ry, "wallunit"); k.box(w, 2.0, 0.3, 0xb8a888, 0, 1.0, 0, 0.02, g); for (let r = 0; r < 8; r++) for (let i = 0; i < Math.floor(w / 0.3); i++) { const xx = -w / 2 + 0.18 + i * 0.3; k.box(0.26, 0.2, 0.02, 0xd8b060, xx, 0.25 + r * 0.23, 0.16, 0.01, g); k.ball(0.015, 0x3a2a14, xx + 0.08, 0.25 + r * 0.23, 0.175, g); } void o; },
  dentist_chair(A, k, x, z, ry, o) { PM.dentistChair(A, k, G(k, x, z, ry, "chair"), C(o, "c", 0x3ab8c8)); },
  cages(A, k, x, z, ry, o) { PC.cages(k, G(k, x, z, ry, "wallunit"), o.n ?? 3); void A; },
  fish_tank(A, k, x, z, ry, o) { PC.fishTank(k, G(k, x, z, ry, "counter"), o); void A; },
  booth(A, k, x, z, ry, o) { PM.booth(k, G(k, x, z, ry, "booth"), C(o, "c", 0xd6262e)); void A; },
  pizza_oven(A, k, x, z, ry, o) { PZ.pizzaOven(A, k, glows(G(k, x, z, ry, "oven"), 1.7, 1, 0.5), seedAt(x, z)); void o; },
  menu_board(A, k, x, z, ry, o) { const L = (o.text ? (Array.isArray(o.text) ? o.text : [o.text]) : menuFor(PLACE)) as string[], far = !ROOM || ROOM.z0 < -6, [w, h] = menuSize(L.length, far), my = o.y ?? 2.55, hung = !!ROOM && !ry && z - ROOM.z0 < 0.95 && my - h / 2 > 0.85;   // 25-12-2026 (Boards.ts): con marco, focos y el dibujo de cada plato; en la pared va colgada y se pone donde se lee
    const g = G(k, x, hung ? ROOM!.z0 + 0.19 /* la pared acaba en +0,15: a 0,1 el tablero quedaba DENTRO y de la carta solo se veían los tornillos y los focos (27-12-2026) */ : z, ry, "board"); g.userData.wallSign = true; g.userData.signY = my; g.userData.signH = h / 2 + 0.08; if (hung) g.userData.air = true; void w;
    menuBoard(A, k, g, my, L, o.bg ?? "#23262e", o.fg ?? "#ffd23a", hung, !o.bg, far); g.userData.carta = true; },
  nachos(A, k, x, z, ry, o) { const y = o.y ?? 1.06, g = k.group(x, y, z); g.userData.air = true; g.rotation.y = ry; // bandeja de nachos sobre un mostrador (14-12-2026)
    k.box(0.9, 0.12, 0.5, C(o, "c", 0xd6262e), 0, 0.06, 0, 0.03, g); for (let i = 0; i < 16; i++) { const cx = -0.34 + (i % 6) * 0.135, cz = -0.14 + (i % 3) * 0.13, h = 0.12 + (i % 4) * 0.04; const c = k.cyl(0, 0.11, h * 1.6, 0xffc93a, cx, 0.12 + h * 0.6, cz, g, 3); c.rotation.set((i % 3 - 1) * 0.35, i * 0.9, (i % 5 - 2) * 0.22); }
    for (let i = 0; i < 6; i++) k.ball(0.06, i % 3 ? 0xff9a1a : 0x3f9a44, -0.26 + i * 0.105, 0.2 + (i % 2) * 0.06, (i % 2) * 0.1 - 0.05, g); },
  car_show(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "platform"); k.cyl(1.9, 1.9, 0.12, 0xd8dade, 0, 0.06, 0, g, 32); const c = k.group(0, 0.12, 0, g); const car = k.car(C(o, "c", 0xd6262e), 0, 0, 0).g; car.removeFromParent(); car.userData.kind = undefined; c.add(car); k.ups.push((t: number) => { c.rotation.y = ry + t * 0.25; }); },
  luggage_cart(A, k, x, z, ry, o) { PZ.luggageCart(k, G(k, x, z, ry, "cart")); void A; void o; },
  rocket(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "building"), h = o.h ?? 16;   // cohete en su plataforma, sin marcas (23-12-2026)
    // el cuerpo va en su propio grupo para despegar con el campo del beat `"launch": "go"` (Toon3D: userData.rocketBody)
    const bd = k.group(0, 0, 0, g); bd.userData.rocketBody = true;
    k.cyl(1.0, 1.0, h * 0.72, 0xf2f2f4, 0, h * 0.36 + 0.4, 0, bd, 24); k.cyl(1.02, 1.02, 0.5, 0x1d1d22, 0, h * 0.2, 0, bd, 24); k.cyl(1.02, 1.02, 0.5, 0x1d1d22, 0, h * 0.55, 0, bd, 24);
    k.cyl(0.05, 1.0, h * 0.24, 0xd6262e, 0, h * 0.72 + 0.4 + h * 0.12, 0, bd, 24); k.cyl(0.75, 1.0, 0.8, 0x3a3a40, 0, 0.4, 0, bd, 20);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, f = k.box(0.12, 2.2, 1.3, 0xd6262e, Math.sin(a) * 1.3, 1.6, Math.cos(a) * 1.3, 0.03, bd); f.rotation.y = a; }
    const w = k.cyl(0.32, 0.32, 0.06, 0x7ad0ff, 0, h * 0.62, 0.99, bd, 18); w.rotation.x = Math.PI / 2; glow(A, w, 0x7ad0ff, 0.4);
    const fl = k.group(0, 0, 0, bd); fl.userData.rocketFlame = true; fl.visible = false;   // llamarada bajo las toberas
    [[1.0, 3.2, 0xff8a1a], [0.7, 4.4, 0xffd23a], [0.4, 5.2, 0xfff6c0]].forEach(([r, hh, c]) => { const cn = new A.THREE.Mesh(new A.THREE.ConeGeometry(r, hh, 18), new A.THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9 })); cn.rotation.x = Math.PI; cn.position.y = -hh / 2 + 0.05; fl.add(cn); });
    const sm = k.group(0, 0, 0, g); sm.userData.rocketSmoke = true; sm.visible = false;   // nube de humo en la plataforma
    for (let i = 0; i < 12; i++) { const a = i * 0.52, r = 1.6 + (i % 3) * 0.9; const b = k.ball(1.0 + (i % 4) * 0.35, i % 2 ? 0xf2f2f4 : 0xdcdcde, Math.sin(a) * r, 0.7 + (i % 3) * 0.4, Math.cos(a) * r * 0.6, sm); b.userData.p0 = b.position.clone(); }
    k.ups.push((t: number) => { bd.position.x = 0.002 * Math.sin(t * 40); sm.position.x = 0.002 * Math.sin(t * 33); });   // así no se funde con lo quieto (despega)
    k.box(1.4, h * 0.95, 1.4, 0x9a6a2a, 3.0, h * 0.475, 0, 0.02, g); for (let y = 2; y < h; y += 2.5) k.box(1.9, 0.15, 0.15, 0x9a6a2a, 2.0, y, 0, 0.02, g); void o; },
  // 23-12-2026 (E10, «las luces se apagan, las puertas se cierran», «un reino de papel de cocina»): persiana metálica bajada con candado y
  // cadena en la entrada del almacén, y castillo hecho de rollos de papel de cocina con torres, almenas y banderas
  shutter_door(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "wallunit"), w = o.w ?? 4.2, h = o.h ?? 3.4;
    k.box(w + 0.5, 0.5, 0.4, 0x3a3e46, 0, h + 0.25, 0, 0.03, g); [-1, 1].forEach((s2) => k.box(0.22, h, 0.3, 0x4a4e56, s2 * (w / 2 + 0.11), h / 2, 0, 0.02, g));
    for (let y = 0.15; y < h; y += 0.22) k.box(w, 0.2, 0.08, y % 0.44 < 0.22 ? 0xa8adb5 : 0x9aa0a8, 0, y, 0.02, 0.01, g);   // lamas
    k.box(w, 0.12, 0.12, 0x6a6e76, 0, 0.06, 0.03, 0.01, g); k.box(0.5, 0.08, 0.06, 0x2a2a30, 0, 0.35, 0.1, 0.01, g);
    const pl = k.group(0, 0.32, 0.16, g); k.box(0.26, 0.22, 0.1, 0xf2c22a, 0, 0, 0, 0.03, pl); const sh = k.mesh(new A.THREE.TorusGeometry(0.09, 0.025, 8, 16, Math.PI), 0xb8bcc4, 0, 0.11, 0, 0.005, pl); void sh;   // candado
    for (let i = 0; i < 9; i++) { const l = k.mesh(new A.THREE.TorusGeometry(0.05, 0.014, 6, 10), 0xb8bcc4, -0.5 + i * 0.12, 0.38 + 0.08 * Math.sin(i * 0.7), 0.14, 0.004, g); l.rotation.y = i % 2 ? Math.PI / 2 : 0; }   // cadena
    A.label(k, [o.text ?? "CLOSED"], 1.6, 0.5, "#d6262e", "#ffffff", x + Math.sin(ry) * 0.12, 1.9, z + Math.cos(ry) * 0.12, ry); },
  towel_castle(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "pile"), roll = (xx: number, y: number, zz: number) => { k.cyl(0.18, 0.18, 0.3, 0xfbf8f2, xx, y, zz, g, 16); k.cyl(0.185, 0.185, 0.05, 0x7ac0e8, xx, y, zz, g, 16); };
    // bajo y ancho (23-12-2026): con la cámara del humor lo alto queda bajo el titular; así se lee como castillo al lado del protagonista
    for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) if (i !== 3 || j > 0) roll(-1.08 + i * 0.36, 0.15 + j * 0.3, 0);   // muralla con la puerta
    for (let i = 0; i < 7; i += 2) roll(-1.08 + i * 0.36, 0.75, 0);   // almenas
    [-1, 1].forEach((s2) => { for (let j = 0; j < 4; j++) for (let q = 0; q < 2; q++) roll(s2 * 1.35 + (q - 0.5) * 0.36, 0.15 + j * 0.3, 0.15);   // torres
      roll(s2 * 1.35, 1.35, 0.15); k.cyl(0, 0.44, 0.62, s2 > 0 ? 0xd6262e : 0x2a6ad6, s2 * 1.35, 1.81, 0.15, g, 16);   // tejado cónico: se lee como castillo
      k.cyl(0.02, 0.02, 0.5, 0x6a4a2a, s2 * 1.35, 2.3, 0.15, g, 6); k.box(0.4, 0.26, 0.01, s2 > 0 ? 0xd6262e : 0x2a6ad6, s2 * 1.35 + 0.2, 2.42, 0.15, 0.004, g); });
    P9.castleGate(k, g, 0.42, 0.52, 0, 0.2);   // portón
    A.label(k, ["KINGDOM"], 1.3, 0.26, "#ffd23a", "#2a1d14", x + Math.sin(ry) * 0.25 * (o.s ?? 1), 1.28 * (o.s ?? 1), z + Math.cos(ry) * 0.25 * (o.s ?? 1), ry);
    const cr = k.group(0, 0.98, 0, g); k.cyl(0.2, 0.2, 0.13, 0xf2c22a, 0, 0, 0, cr, 16); for (let i = 0; i < 5; i++) k.cyl(0, 0.05, 0.14, 0xf2c22a, Math.sin(i * 1.26) * 0.18, 0.13, Math.cos(i * 1.26) * 0.18, cr, 4); g.scale.setScalar(o.s ?? 1); },
  suitcase_pile(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "boxes"); const n = o.n ?? 11, cols = [0xd6262e, 0x2a6ad6, 0x6ac04a, 0xd8a838, 0x8a2ad6, 0xf28ab8, 0x3a3a40, 0xe86a1a];   // maletas de la suegra (23-12-2026)
    let i = 0; for (let row = 0; i < n; row++) { const m = Math.max(1, 4 - row); for (let j = 0; j < m && i < n; j++, i++) { const xx = (j - (m - 1) / 2) * 0.62, y = 0.2 + row * 0.42, c = cols[i % cols.length];
      k.box(0.58, 0.38, 0.4, c, xx, y, (row % 2) * 0.05, 0.06, g); k.box(0.2, 0.05, 0.05, 0x1d1d22, xx, y + 0.22, (row % 2) * 0.05, 0.02, g); k.box(0.6, 0.04, 0.41, 0x1d1d22, xx, y, (row % 2) * 0.05, 0.01, g); } } void o; },
  elevator(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "wallunit"); k.box(1.6, 2.6, 0.12, 0xb8bcc4, 0, 1.3, 0, 0.02, g); [-1, 1].forEach((s) => k.box(0.6, 2.2, 0.03, 0xd8dade, s * 0.31, 1.1, 0.07, 0.01, g)); glow(A, k.box(0.3, 0.12, 0.02, 0x1d1d22, 0, 2.4, 0.08, 0.01, g), 0xff8a2a, 0.8); k.ball(0.04, 0xfff2c0, 0.95, 1.2, 0.08, g); void o; },
  ticket_booth(A, k, x, z, ry, o) { PZ.ticketBooth(A, k, G(k, x, z, ry, "booth"), o, C(o, "c", 0xd6262e), seedAt(x, z)); },
  seats_train(A, k, x, z, ry, o) { const n = o.n ?? 4, c = C(o, "c", 0x2a6ad6); const g = G(k, x, z, ry, "seats"); for (let i = 0; i < n; i++) { const xx = (i - (n - 1) / 2) * 0.5; k.box(0.46, 0.12, 0.45, c, xx, 0.45, 0, 0.05, g); k.box(0.46, 0.6, 0.1, c, xx, 0.8, -0.2, 0.05, g); } k.box(n * 0.5, 0.39, 0.4, 0xb8bcc4, 0, 0.195, 0, 0.02, g); },
  grab_pole(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "pole"); k.cyl(0.025, 0.025, (o.h ?? 2.4), 0xd8a838, 0, (o.h ?? 2.4) / 2, 0, g, 8); },
  trophy_case(A, k, x, z, ry, o) { PC.trophyCase(k, G(k, x, z, ry, "shelf"), o); void A; },
  // ---- exterior
  tree(A, k, x, z, ry, o) { k.tree(x, z, o.s ?? 1.6, C(o, "c", 0x4caf50), o.i ?? Math.round(x * 7 + z)); void ry; },
  pine(A, k, x, z, ry, o) { k.pine(x, z, o.s ?? 1.4, C(o, "c", 0x2e8b4a), o.i ?? Math.round(x * 5 + z)); void ry; },
  bush(A, k, x, z, ry, o) { k.bush(x, z, o.s ?? 1.0, C(o, "c", 0x3f9a44), o.i ?? Math.round(x * 3 + z)); void ry; },
  house(A, k, x, z, ry, o) { k.house(x, z, C(o, "c", 0xf2e2c4), SNOWY ? 0xf4f6fa : C(o, "roof", 0x8a3a2a), ry, o.s ?? 1.6, !!o.chimney); },
  // coche (24-12-2026: Cars.ts). `style`: sedan | compact | suv | pickup | van; sin él, uno distinto según el sitio
  car(A, k, x, z, ry, o) { const i = Math.abs(Math.round(x * 3 + z)); k.car(C(o, "c", [0x2a6ad6, 0xd6262e, 0xf2f2ee, 0x3a9a6a, 0xf0a52a, 0x9aa2ae, 0x7a4ac0][(i * 5 + 2) % 7]), x, z, ry, !!o.truck, o.style ?? (o.truck ? "pickup" : anyCar(i))); },
  fence(A, k, x, z, ry, o) { k.fence(x, x + (o.w ?? 6), z); void ry; },
  flag(A, k, x, z, ry, o) { if (has("clean_frame") && ROOM) { const pole = PX.roomFlag(k, k.group(x, 0, z), x > 0 ? -1 : 1, Math.min(o.h ?? 2.45, 2.45)); k.solid?.(pole, "pole"); return; } k.flag(x, z, o.h ?? 4); void ry; },
  // 25-12-2026: la azotea y el callejón, con lo suyo (Pieces7)
  ac_unit(A, k, x, z, ry, o) { PO.acUnit(k, G(k, x, z, ry, "appliance"), o); void A; },
  roof_tank(A, k, x, z, ry, o) { PO.roofTank(k, G(k, x, z, ry, "tower"), o); void A; },
  sat_dish(A, k, x, z, ry, o) { PO.satDish(k, G(k, x, z, ry, "appliance"), o); void A; },
  roof_vent(A, k, x, z, ry, o) { PO.roofVent(k, G(k, x, z, ry, "appliance"), o); void A; },
  parapet(A, k, x, z, ry, o) { PO.parapet(A, k, G(k, x, z, ry, "building"), { ...o, c: o.c ? hex(o.c, 0) : undefined }); },
  alley_wall(A, k, x, z, ry, o) { const g = G(k, x, z, 0, "room"); g.userData.decor = true; PO.alleySide(A, k, g, { side: x < 0 ? -1 : 1, ...o }); void ry; },   // como las paredes de una sala: ni se ocultan ni «chocan» entre sí en las esquinas
  alley_back(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "room"); g.userData.decor = true; PO.alleyBack(A, k, g, o); },
  casino_front(A, k, x, z, ry, o) { PO.casinoFront(A, k, G(k, x, z, ry, "building"), { ...o, c: o.c ? hex(o.c, 0) : undefined }); },
  civic_front(A, k, x, z, ry, o) { PO.civicFront(A, k, G(k, x, z, ry, "building"), { ...o, c: o.c ? hex(o.c, 0) : undefined }); },
  stadium_front(A, k, x, z, ry, o) { PO.stadiumFront(A, k, G(k, x, z, ry, "building"), { ...o, c: o.c ? hex(o.c, 0) : undefined, c2: o.c2 ? hex(o.c2, 0) : undefined }); },
  clothes_line(A, k, x, z, ry, o) { const g = k.group(x, 0, z); g.rotation.y = ry; g.userData.air = true; PO.clothesLine(k, g, o); void A; },
  trash_bags(A, k, x, z, ry, o) { PO.trashBags(k, G(k, x, z, ry, "prop"), o); void A; },
  lamp(A, k, x, z, ry, o) { if (ROOM) return PZ.floorLamp(A, k, glows(G(k, x, z, 0, "lamp"), o.on === false ? 0 : 1.8, 1.45, 0, "lamp"), o.on !== false, seedAt(x, z)); PZ.streetLamp(A, k, G(k, x, z, 0, "pole"), !!o.on); void ry; },
  palm(A, k, x, z, ry, o) { PC.palmTree(k, G(k, x, z, ry, "tree"), o, seedAt(x, z)); void A; },
  park_bench(A, k, x, z, ry, o) { PROPS.bench(A, k, x, z, ry, { c: "#7a4a2a", w: 1.8, ...o }); },
  picnic(A, k, x, z, ry, o) { PM.picnic(k, G(k, x, z, ry, "table"), C(o, "c", 0xb07a48), !!o.bare); void A; },
  trash_can(A, k, x, z, ry, o) { PC.trashCan(k, G(k, x, z, ry, "prop"), C(o, "c", 0x2f6a3a), o.open ?? seedAt(x, z) % 3 === 0); void A; },
  fountain(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "fountain"); k.cyl(2.2, 2.3, 0.55, 0xd8d4cc, 0, 0.275, 0, g, 32); const w = k.cyl(2.0, 2.0, 0.04, 0x6ac8f0, 0, 0.5, 0, g, 32); w.material = A.T(0x6ac8f0, 0.35); k.cyl(0.25, 0.35, 1.4, 0xd8d4cc, 0, 1.0, 0, g, 16); k.cyl(0.8, 0.6, 0.18, 0xd8d4cc, 0, 1.75, 0, g, 24);
    const jet = k.cyl(0.05, 0.12, 0.9, 0xbfe8ff, 0, 2.3, 0, g, 10); jet.material = A.T(0xbfe8ff, 0.5); k.ups.push((t: number) => { jet.scale.y = 0.85 + 0.15 * Math.sin(t * 6); }); void o; },
  slide(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "playground"); legs4(k, g, 1.2, 1.2, 1.8, 0xd6262e, 0.08); k.box(1.3, 0.08, 1.3, 0xffd23a, 0, 1.8, 0, 0.02, g); [-1, 1].forEach((s) => k.box(0.06, 0.7, 1.3, 0x2a6ad6, s * 0.62, 2.2, 0, 0.02, g));
    const sl = k.box(0.6, 0.06, 2.6, 0x3ad06a, 0, 0.95, 1.65, 0.02, g); sl.rotation.x = 0.66; const lad = k.group(0, 0, -0.85, g); [-1, 1].forEach((s) => k.box(0.05, 1.85, 0.05, 0x2a6ad6, s * 0.25, 0.92, 0, 0.01, lad)); for (let i = 1; i < 6; i++) k.box(0.5, 0.04, 0.04, 0x2a6ad6, 0, i * 0.3, 0, 0.01, lad); void o; },
  swings(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "playground"); [-1.4, 1.4].forEach((xx) => [-1, 1].forEach((s) => { const l = k.cyl(0.05, 0.05, 2.6, 0xd6262e, xx, 1.19, s * 0.55, g, 8); l.rotation.x = s * 0.42; }));
    const top = k.cyl(0.06, 0.06, 3.0, 0xd6262e, 0, 2.37, 0, g, 8); top.rotation.z = Math.PI / 2; [-0.6, 0.6].forEach((xx, i) => { const sw = k.group(xx, 2.37, 0, g); [-0.2, 0.2].forEach((s) => k.cyl(0.01, 0.01, 1.85, 0x8a8e96, s, -0.93, 0, sw, 4)); k.box(0.5, 0.05, 0.22, 0x1d1d22, 0, -1.86, 0, 0.02, sw); k.ups.push((t: number) => { sw.rotation.x = 0.25 * Math.sin(t * 1.6 + i * 1.7); }); }); void o; },
  sandbox(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "playground"); [[0, -1], [0, 1]].forEach(([a, b]) => k.box(2.4, 0.25, 0.12, 0xb07a48, a, 0.125, b * 1.14, 0.02, g)); [-1, 1].forEach((s) => k.box(0.12, 0.25, 2.4, 0xb07a48, s * 1.14, 0.125, 0, 0.02, g)); k.box(2.2, 0.16, 2.2, 0xf0dca0, 0, 0.08, 0, 0.05, g);
    k.cyl(0.08, 0.1, 0.12, 0xd6262e, 0.4, 0.22, 0.2, g, 10); void o; },
  tent(A, k, x, z, ry, o) { PC.aTent(k, G(k, x, z, ry, "tent"), C(o, "c", 0xe8862a), 2.3, 1.6, 1.9); void A; },
  campfire(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "fire"); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28; k.ball(0.14, 0x8a8e96, Math.cos(a) * 0.5, 0.08, Math.sin(a) * 0.5, g); } for (let i = 0; i < 4; i++) { const l = k.cyl(0.06, 0.06, 0.7, 0x6a4a2a, 0, 0.12, 0, g, 8); l.rotation.set(Math.PI / 2, 0, (i / 4) * Math.PI); }
    k.fire(x, z, o.s ?? 0.6, 3); },
  logs(A, k, x, z, ry, o) { PM.log(k, G(k, x, z, ry, "bench")); void A; void o; },
  // ---- lo que da nombre a cada sitio de la calle (24-12-2026, repaso entero del motor): dibujo en Pieces2.ts
  pumpkins(A, k, x, z, ry, o) { PS.pumpkins(A, k, G(k, x, z, ry, "prop"), o.n ?? 6, seedAt(x, z)); },
  lemonade_stand(A, k, x, z, ry, o) { PS.lemonadeStand(A, k, G(k, x, z, ry, "stall"), o.text ?? "LEMONADE 50¢"); },
  yard_sale(A, k, x, z, ry, o) { PS.yardSale(A, k, G(k, x, z, ry, "table")); void o; },
  golf_windmill(A, k, x, z, ry, o) { PS.golfWindmill(k, G(k, x, z, ry, "building")); void A; void o; },
  dog(A, k, x, z, ry, o) { const i = seedAt(x, z), [c, c2] = [[0xc98a4a, 0xf6e2c0], [0xf2ede2, 0xffffff], [0x6a4630, 0xd8a878], [0x3a3a42, 0xe8e2d8]][i % 4]; PS.dog(k, G(k, x, z, ry, "animal"), o.act ?? "sit", C(o, "c", c), C(o, "c2", c2), i); void A; },
  bull(A, k, x, z, ry, o) { PS.bull(k, G(k, x, z, ry, "animal"), !!o.buck); void A; },
  skate_ramp(A, k, x, z, ry, o) { PS.skateRamp(A, k, G(k, x, z, ry, "platform"), o.w ?? 2.8, seedAt(x, z), o.text); },
  parade_float(A, k, x, z, ry, o) { PS.paradeFloat(A, k, G(k, x, z, ry, "vehicle"), o.text ?? "HAPPY PARADE"); },
  camper(A, k, x, z, ry, o) { PS.camper(A, k, G(k, x, z, ry, "vehicle"), C(o, "c", 0x3ab0b0)); },
  golf_cart(A, k, x, z, ry, o) { PS.golfCart(k, G(k, x, z, ry, "vehicle"), C(o, "c", 0x3a9a5a)); void A; },
  ball_field(A, k, x, z, ry, o) { const g = k.group(x, 0, z); g.rotation.y = ry; g.userData.decor = true; PS.ballField(A, k, g); void o; },
  scarecrow(A, k, x, z, ry, o) { PS.scarecrow(k, G(k, x, z, ry, "prop")); void A; void o; },
  barn(A, k, x, z, ry, o) { PS.barn(k, G(k, x, z, ry, "building"), C(o, "c", 0xc0322a)); void A; },
  silo(A, k, x, z, ry, o) { PS.silo(k, G(k, x, z, ry, "building"), C(o, "c", 0xb8bcc4)); void A; },
  hay(A, k, x, z, ry, o) { PS.hayRoll(k, G(k, x, z, ry, "hay")); void A; void o; },
  cow(A, k, x, z, ry, o) { PC.cow(k, G(k, x, z, ry, "animal"), seedAt(x, z)); void A; void o; },
  tractor(A, k, x, z, ry, o) { PC.tractor(A, k, G(k, x, z, ry, "vehicle"), o); },
  umbrella(A, k, x, z, ry, o) { PS.beachUmbrella(k, G(k, x, z, ry, "umbrella"), C(o, "c", 0xd6262e), C(o, "c2", 0xffffff)); void A; },
  news_tv(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); nearHim(k, g, o, x, z); const y = 1.2; const cab = k.group(0, 0, 0, g); cab.scale.set(0.96, 0.85, 0.92); PM.tvCabinet(k, cab, 0x7a4a2a); k.box(1.6, 1.05, 0.1, 0x1d1d22, 0, y - 0.1, 0, 0.03, g); k.box(0.6, 0.05, 0.2, 0x1d1d22, 0, 0.495, 0, 0.012, g); k.box(0.14, 0.1, 0.06, 0x1d1d22, 0, 0.54, 0, 0.01, g); const sc = k.box(1.48, 0.93, 0.02, 0x2a6ad6, 0, y - 0.1, 0.06, 0.01, g); void sc;   // tele con el telediario: titular rojo y, con hero, él y la vaca
    const lab = (t0: string, w: number, h0: number, bg: string, fg: string, px: number, py: number) => { const l = A.label(k, [t0], w, h0, bg, fg, 0, 0, 0); if (l) { l.removeFromParent(); l.position.set(px, py, 0.085); g.add(l); } }; lab("LIVE", 0.3, 0.13, "#d6262e", "#ffffff", -0.54, y + 0.26); lab(String(o.text ?? "NO CRASH"), 1.42, 0.24, "#d6262e", "#ffffff", 0, y - 0.41);
    if (o.hero) { const m = k.group(-0.25, y - 0.02, 0.09, g); k.ball(0.16, 0xe8b48a, 0, 0, 0, m).scale.z = 0.3; k.ball(0.165, 0xd6262e, 0, 0.06, 0.005, m).scale.set(1, 0.6, 0.32); [-0.05, 0.05].forEach((q) => k.ball(0.022, 0xffffff, q, 0.0, 0.05, m)); [-0.05, 0.05].forEach((q) => k.ball(0.01, 0x1d1d22, q, 0.0, 0.07, m)); k.ball(0.03, 0xe0705a, 0, -0.045, 0.05, m); const c = k.group(0.3, y - 0.04, 0.09, g); k.ball(0.15, 0xf6f4ee, 0, 0, 0, c).scale.z = 0.3; k.ball(0.08, 0x26262c, 0.06, 0.05, 0.03, c).scale.z = 0.3; k.ball(0.1, 0xf2a8a8, 0, -0.09, 0.03, c).scale.set(1.1, 0.6, 0.4); [-0.05, 0.05].forEach((q) => k.ball(0.016, 0x1d1d22, q, 0.03, 0.06, c)); }
    else { k.box(1.44, 0.2, 0.01, 0x8a8e96, 0, y - 0.2, 0.075, 0.002, g); [-0.45, 0, 0.45].forEach((q) => k.box(0.2, 0.025, 0.01, 0xffffff, q, y - 0.2, 0.082, 0.002, g)); k.ball(0.09, 0xffd23a, 0.45, y + 0.2, 0.07, g).scale.z = 0.3; } },
  towel(A, k, x, z, ry, o) { A.flat(k, C(o, "c", 0x3a8ad6), 0.9, 1.8, x, 0.02, z).rotation.z = ry; void o; },
  lifeguard(A, k, x, z, ry, o) { PM.lifeguard(k, G(k, x, z, ry, "tower"), C(o, "c", 0xd6262e)); void A; },
  cooler(A, k, x, z, ry, o) { PC.coolerBox(k, G(k, x, z, ry, "prop"), C(o, "c", 0x2a6ad6)); void A; },
  sandcastle(A, k, x, z, ry, o) { PM.sandcastle(k, G(k, x, z, ry, "prop")); void A; void o; },
  water(A, k, x, z, ry, o) { const w = o.w ?? 200, d = o.d ?? 120, c = C(o, "c", 0x3a98d8); void A; void ry; if (w < 14 && !ROOM && !o.square) WT.pond(k, x, z, w, d, c, C(o, "rim", 0xd9c79a)); else WT.water(k, x, z, w, d, c, w < 14); },   // agua de dibujo: crestas, espuma en la orilla y brillos (Water.ts, 25-12-2026)
  goalposts(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "pole"); k.cyl(0.08, 0.08, 3.0, 0xffd23a, 0, 1.5, 0, g, 10); const cb = k.cyl(0.07, 0.07, 5.6, 0xffd23a, 0, 3.0, 0, g, 10); cb.rotation.z = Math.PI / 2; [-1, 1].forEach((s) => k.cyl(0.06, 0.06, 4.5, 0xffd23a, s * 2.8, 5.25, 0, g, 10)); void o; },
  bleachers(A, k, x, z, ry, o) { const w = o.w ?? 8, r = o.r ?? 5; const g = G(k, x, z, ry, "seats"); for (let j = 0; j < r; j++) { k.box(w, 0.08, 0.5, 0xb8bcc4, 0, 0.45 + j * 0.45, -j * 0.7, 0.01, g); k.box(w, 0.45 + j * 0.45, 0.06, 0x8a8e96, 0, (0.45 + j * 0.45) / 2, -j * 0.7 + 0.25, 0.01, g); }
    k.box(w, 0.45 * r + 0.1, 0.08, 0x8a8e96, 0, (0.45 * r + 0.1) / 2, -(r - 1) * 0.7 - 0.3, 0.01, g); if (o.crowd) { const cs = fanColors(o), fans: Fan[] = []; for (let j = 0, n = 0; j < r; j++) for (let px = -w / 2 + 0.35 + (j % 2) * 0.3; px <= w / 2 - 0.3; px += 0.62, n++) if (rnd1(n + 17) < (o.fill ?? 0.78)) fans.push(mkFan(n, px, 0.04 + j * 0.45, -j * 0.7, 0, true, cs)); crowdMesh(A, k, g, fans, o.anim ?? "cheer", !!o.phones, !!o.gear); } },   // la gente de verdad, no bolos de color (25-12-2026)
  scoreboard(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "pole"); [-1, 1].forEach((s) => k.box(0.25, 4.0, 0.25, 0x6a6e76, s * 1.6, 2.0, 0, 0.02, g)); k.box(4.4, 2.0, 0.3, 0x1d1d22, 0, 5.0, 0, 0.05, g);
    const l = A.label(k, o.text ?? ["HOME 0  AWAY 0"], 4.0, 1.4, "#1d1d22", "#ffd23a", x + Math.sin(ry) * 0.16, 5.0, z + Math.cos(ry) * 0.16, ry, true); if (has("clean_frame")) { l.removeFromParent(); l.position.set(0, 5.0, 0.16); l.rotation.y = 0; g.add(l); g.userData.kind = "sign"; scoreFace(l, (o.text ?? ["HOME 0  AWAY 0"]).join("  ")); } },   // con su texto dentro, y como letrero: entero o fuera («OME 98  A», 27-12-2026)
  court_lines(A, k, x, z, ry, o) { const c = C(o, "c", 0xffffff); A.flat(k, c, o.w ?? 14, o.lw ?? 0.08, x, 0.02, z); if (o.d !== 0) A.flat(k, c, 0.08, o.d ?? 8, x, 0.02, z - (o.d ?? 8) / 2); if (o.circle === false) return; const ci = new A.THREE.Mesh(new A.THREE.RingGeometry(1.7, 1.78, 40), A.T(c)); ci.rotation.x = -Math.PI / 2; ci.position.set(x, 0.021, o.cz ?? z); ci.userData.plane = true; k.s.add(ci); void ry; },
  golf_flag(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "pole"); k.cyl(0.02, 0.02, 2.2, 0xf4f4f2, 0, 1.1, 0, g, 6); const f = k.box(0.6, 0.38, 0.01, C(o, "c", 0xd6262e), 0.3, 1.98, 0, 0.002, g); k.ups.push((t: number) => { f.rotation.y = 0.2 * Math.sin(t * 3); }); A.flat(k, 0x1d1d22, 0.12, 0.12, x, 0.015, z); },
  pool(A, k, x, z, ry, o) { WT.pool(k, G(k, x, z, ry, "pool"), o.w ?? 8, o.d ?? 4); void A; },
  lounger(A, k, x, z, ry, o) { PM.lounger(k, G(k, x, z, ry, "chair"), C(o, "c", 0xf4f4f2)); void A; },
  grill(A, k, x, z, ry, o) { PC.grill(A, k, G(k, x, z, ry, "appliance")); k.smoke(x, 1.25, z, 0xb4b4b4, 2); void o; },
  storefront(A, k, x, z, ry, o) { const c = C(o, "c", 0xd8a878), shop = o.goods || o.awning || (o.h ?? 0) > 8 || /hotel|motel|airport|restaurant|drive-thru|fast food|police station|\bbank\b|school|hospital|court|city hall/i.test(PLACE) ? null : shopOf(c, o.text);   // color de catálogo y sin rótulo: la tienda que le toque a este vídeo (Town.ts)
    PS.storefront(A, k, G(k, x, z, ry, "building"), { goods: shop?.goods ?? goodsOf(String(o.text ?? ""), PLACE, seedAt(x, z)), ...(shop ? { h: shop.h } : {}), ...o, shop }, shop?.c ?? c, shop?.aw ?? C(o, "awning", 0xd6262e), seedAt(x, z)); },
  dumpster(A, k, x, z, ry, o) { PZ.dumpster(A, k, G(k, x, z, ry, "prop"), C(o, "c", 0x2f6a3a), o.text); },
  cone(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "cone"); k.box(0.36, 0.04, 0.36, 0xff6a1a, 0, 0.02, 0, 0.01, g); const c = new A.THREE.Mesh(new A.THREE.ConeGeometry(0.15, 0.7, 14), A.T(0xff6a1a)); c.position.y = 0.39; g.add(c); k.cyl(0.11, 0.13, 0.1, 0xffffff, 0, 0.4, 0, g, 14); void o; },
  barrier(A, k, x, z, ry, o) { PM.barrier(A, k, G(k, x, z, ry, "barrier")); void o; },
  girders(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "pile"); for (let i = 0; i < 4; i++) { const b = k.box(4.0, 0.25, 0.25, 0xd6262e, 0, 0.13 + Math.floor(i / 2) * 0.26, (i % 2) * 0.35 - 0.17, 0.02, g); void b; } k.box(0.2, 0.2, 0.8, 0x8a6a3a, -1.5, 0.1, 0, 0.01, g); void o; },
  porta_potty(A, k, x, z, ry, o) { PM.portaPotty(k, G(k, x, z, ry, "booth"), C(o, "c", 0x3a8ad6)); void A; },
  excavator(A, k, x, z, ry, o) { PC.excavator(k, G(k, x, z, ry, "vehicle"), o); void A; },
  dock(A, k, x, z, ry, o) { const w = o.w ?? 2.4, d = o.d ?? 8; const g = G(k, x, z, ry, "dock"); k.box(w, 0.12, d, 0xa8845a, 0, 0.5, 0, 0.02, g); for (let zz = -d / 2 + 0.4; zz < d / 2; zz += 0.3) k.box(w, 0.005, 0.015, 0x7a5a3a, 0, 0.565, zz, 0.001, g);
    for (let zz = -d / 2 + 0.3; zz <= d / 2; zz += 2) [-1, 1].forEach((s) => k.cyl(0.12, 0.12, 0.9, 0x7a5a3a, s * (w / 2 - 0.1), 0.45, zz, g, 10)); },
  boat(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "boat"); nearHim(k, g, o, x, z); PC.motorBoat(k, g, C(o, "c", 0xf4f4f2), C(o, "c2", 0xd6262e)); void A;
    k.ups.push((t: number) => { g.position.y = 0.05 * Math.sin(t * 1.4 + x); g.rotation.z = 0.03 * Math.sin(t * 1.1); }); },
  cactus(A, k, x, z, ry, o) { PO.cactus(k, G(k, x, z, ry, "plant"), o, seedAt(x, z)); void A; },
  rock(A, k, x, z, ry, o) { const how = SNOWY ? "snow" : /desert|canyon|mesa|cactus|rodeo|sahara|festival|texas|route 66/i.test(PLACE) ? "sand" : /forest|wood|trail|camp|lake|swamp|park|zoo|garden|yard/i.test(PLACE) ? "moss" : "plain"; PM.boulder(k, G(k, x, z, ry, "rock"), o.s ?? 1, C(o, "c", how === "sand" ? 0xc98f62 : 0xa89c8e), how, Math.abs(Math.round(x * 7 + z * 3))); void A; },
  snowman(A, k, x, z, ry, o) { PZ.snowman(A, k, G(k, x, z, ry, "prop"), C(o, "c", 0xd6262e), seedAt(x, z)); },
  ferris(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "ride"); const R = o.r ?? 7; [-1, 1].forEach((s) => [-1, 1].forEach((d) => { const l = k.box(0.25, R + 1.3, 0.25, 0xf4f4f2, s * 1.8, (R + 1.3) / 2 * Math.cos(0.22) + 0.125 * Math.sin(0.22), d * 0.6, 0.02, g); l.rotation.z = -s * 0.22; }));
    const wh = k.group(0, R + 1.2, 0, g); const ring = new A.THREE.Mesh(new A.THREE.TorusGeometry(R, 0.12, 8, 48), A.T(0xd6262e)); wh.add(ring); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28; const sp = k.box(0.06, R, 0.06, 0xf4f4f2, Math.sin(a) * R / 2, Math.cos(a) * R / 2, 0, 0.01, wh); sp.rotation.z = -a; }
    const cabs: O[] = []; for (let i = 0; i < 12; i++) { const c = k.group(0, 0, 0, wh); k.box(0.9, 0.8, 0.9, [0xffd23a, 0x3a8ad6, 0x3ad06a, 0xff7ab4][i % 4], 0, -0.5, 0, 0.08, c); cabs.push(c); }
    k.ups.push((t: number) => { wh.rotation.z = t * 0.15; cabs.forEach((c, i) => { const a = (i / 12) * 6.28; c.position.set(Math.sin(a) * R, Math.cos(a) * R, 0.5); c.rotation.z = -wh.rotation.z; }); }); },
  carnival_tent(A, k, x, z, ry, o) { PM.carnivalTent(A, k, G(k, x, z, ry, "tent"), o.r ?? 3, C(o, "c", 0xd6262e)); },
  food_truck(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "vehicle"), real = has("clean_frame") && !!A.setActor && o.cook !== false; PC.foodTruck(A, k, g, real ? { ...o, cook: false } : o);
    const out = (VIEW.props as [string, number, number, number, O?][]).filter((q) => q[0] === "actor").map((q) => q[4] ?? {});   /* si quien despacha ya está fuera, dentro no hay otro */
    if (real && !out.some((q) => q.hat === "chef" || q.who === "tio")) { const m = put(A, k, g, String(o.cook ?? "tio"), { pose: "stand", mood: "happy", hat: "sailor", legs: false, fx: 0.37 }, 0.7, -0.35, 0.68, 0.64); if (m) { m.e.root.userData.noLegs = true; m.q.traverse((q: O) => { if (q.userData.kind === "person") q.userData.kind = "prop"; }); } } },   // quien cocina, del reparto: era una bola marrón con dos ojos (1-1-2027)
  stall(A, k, x, z, ry, o) { PS.stall(A, k, G(k, x, z, ry, "stall"), C(o, "c", 0x3a8ad6), seedAt(x, z)); },
  bus_shelter(A, k, x, z, ry, o) { PM.busShelter(A, k, G(k, x, z, ry, "shelter")); void o; },
  statue(A, k, x, z, ry, o) { PC.statue(A, k, G(k, x, z, ry, "statue"), C(o, "c", 0x6ab89a), o.text); },
  hydrant(A, k, x, z, ry, o) { PZ.hydrant(k, G(k, x, z, ry, "prop"), C(o, "c", 0xd6262e)); void A; },
  mailbox(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); nearHim(k, g, o, x, z); P5.mailbox(k, g, { ...o, c: C(o, "c", 0x2a4a8a) }); },
  meter(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "pole"); k.cyl(0.04, 0.04, 1.2, 0x6a6e76, 0, 0.6, 0, g, 8); k.box(0.22, 0.32, 0.16, 0x8a8e96, 0, 1.35, 0, 0.06, g); glow(A, k.box(0.12, 0.08, 0.02, 0x3ad06a, 0, 1.4, 0.085, 0.005, g), 0x3ad06a, 0.7); void o; },
  sign_post(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "pole"); nearHim(k, g, o, x, z); if (has("clean_frame") && o.near === undefined) g.userData.kind = "sign";   // un letrero con su poste: entero o fuera («SOMEDAY,» cortado por el borde, 27-12-2026)
    if (o.s) g.scale.setScalar(o.s); k.cyl(0.05, 0.05, 2.72, 0x8a8e96, 0, 1.36, 0, g, 12); k.ball(0.075, 0xc9ced6, 0, 2.74, 0, g); k.box(1.52, 0.62, 0.05, 0xf6f6f2, 0, 2.38, 0.05, 0.03, g); k.box(1.42, 0.52, 0.06, C(o, "c", 0x2a8a4a), 0, 2.38, 0.056, 0.02, g); [-0.62, 0.62].forEach((q) => k.ball(0.022, 0xe4e8ee, q, 2.38, 0.09, g));
    if (o.text) { const l = A.label(k, [o.text], 1.14, 0.42, o.bg ?? "#2a8a4a", o.fg ?? "#ffffff", 0, 0, 0); l.removeFromParent(); l.position.set(0, 2.38, 0.09); g.add(l); g.userData.signPost = 0.78; } },   // `signPost`: Toon3D lo arrima si el borde de la pantalla lo corta
  gravestone(A, k, x, z, ry, o) { PC.gravestone(A, k, G(k, x, z, ry, "stone"), o, seedAt(x, z)); },
  car_lift(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "lift"); [-1, 1].forEach((s) => k.box(0.35, 3.0, 0.35, 0xd6262e, s * 1.6, 1.5, 0, 0.03, g)); [-1, 1].forEach((s) => k.box(0.15, 0.12, 2.4, 0xd6262e, s * 0.75, 1.5, 0, 0.02, g)); const car = k.car(C(o, "c", 0x2a6ad6), 0, 0, 0).g; car.removeFromParent(); car.userData.kind = undefined; car.position.set(0, 1.56, 0); g.add(car); },
  tool_wall(A, k, x, z, ry, o) { PM.toolWall(k, G(k, x, z, ry, "wallunit"), o.w ?? 3.0); void A; },
  tire_stack(A, k, x, z, ry, o) { PZ.tireStack(k, G(k, x, z, ry, "pile"), o.n ?? 4); void A; },
  shopping_cart(A, k, x, z, ry, o) { PC.shoppingCart(A, k, G(k, x, z, ry, "cart"), o, seedAt(x, z)); },
  // ---- albóndigas gratis en el almacén (Earl, 15-12-2026): torre de muestras, muro de papel higiénico, canoa y olla de salsa
  meatball_tower(A, k, x, z, ry, o) {
    const g = G(k, x, z, ry, "counter"), tint = C(o, "c", 0xd6262e);
    const counter = k.box(1.2, 0.7, 0.8, tint, 0, 0.35, 0, 0.03, g);
    k.box(1.3, 0.05, 0.9, 0xf2f2ee, 0, 0.725, 0, 0.01, g);
    const {parts, top} = pyramid(o.n ?? 4);
    if (has("clay_depth")) {
      counter.material = buffet(tint);
      g.add(servings(parts));
    } else {
      for (const p of parts) k.ball(radius, p.flavor ? 0x8a4a26 : 0x9c5830, p.x, p.y, p.z, g);
    }
    k.cyl(0.008, 0.008, 0.25, 0xf0d8a0, 0, top + 0.125, 0, g, 8);
    k.box(0.16, 0.09, 0.01, 0x2a8a4a, 0.088, top + 0.205, 0, 0.002, g);
  },
  tp_stack(A, k, x, z, ry, o) {
    const cols = o.cols ?? 4, rows = o.rows ?? 5, g = G(k, x, z, ry, "pile");
    if (has("clay_depth")) { g.add(rolls(cols,rows)); return; }
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const xx = (i - (cols - 1) / 2) * 0.46, y = 0.2 + j * 0.4;
      for (const dy of [-.125,.125]) k.cyl(0.21, 0.21, 0.15, (i + j) % 2 ? 0xffffff : 0xeef2f8, xx, y+dy, 0, g, 18);
      k.cyl(0.215, 0.215, 0.1, (i + j) % 2 ? 0x4a9ad8 : 0x6ab0e8, xx, y, 0, g, 18);
    }
  },
  canoe(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "boat"), c = C(o, "c", 0x2a8a5a); const hull = k.ball(0.5, c, 0, 0.28, 0, g); hull.scale.set(3.0, 0.55, 0.9); k.box(2.3, 0.05, 0.6, 0x6a4428, 0, 0.55, 0, 0.02, g); [-0.6, 0.6].forEach((s) => k.box(0.14, 0.06, 0.66, 0xd8b07a, s, 0.59, 0, 0.01, g)); [-1, 1].forEach((s) => { const tip = k.box(0.55, 0.22, 0.2, c, s * 1.4, 0.55, 0, 0.09, g); tip.rotation.z = s * 0.6; }); const pad = k.box(1.5, 0.05, 0.07, 0xd8a05a, 0.1, 0.66, 0.18, 0.02, g); pad.rotation.y = 0.25; k.box(0.34, 0.04, 0.22, 0xd8a05a, 0.85, 0.66, 0.02, 0.02, g); void A; },
  sauce_pot(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "counter"); k.box(1.0, 0.75, 0.8, 0x8a8e96, 0, 0.375, 0, 0.03, g); k.cyl(0.45, 0.4, 0.6, 0xb8bcc4, 0, 1.05, 0, g, 24); k.cyl(0.42, 0.42, 0.03, 0xc8261e, 0, 1.36, 0, g, 24); [-0.15, 0.1, 0.22].forEach((s, i) => k.ball(0.09, 0xd63a28, s, 1.38, (i - 1) * 0.15, g)); void A; void o; },
  conveyor(A, k, x, z, ry, o) { PROPS.counter(A, k, x, z, ry, { w: 2.4, c: "#2a2a30", top: "#1d1d22", register: true, ...o }); },
  crib(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "bed"); k.box(1.3, 0.1, 0.7, 0xf4f4f2, 0, 0.45, 0, 0.02, g); legs4(k, g, 1.3, 0.7, 1.0, 0xf4f4f2, 0.05); for (let i = -6; i <= 6; i++) [-1, 1].forEach((s) => k.box(0.025, 0.5, 0.025, 0xf4f4f2, i * 0.1, 0.75, s * 0.33, 0.005, g)); k.box(1.2, 0.12, 0.62, 0xbfe2f8, 0, 0.55, 0, 0.04, g); void o; },
  // ---- tutorial del altavoz (Earl, 14-12-2026): altavoz literal, tele con un pedrusco, pato y ataúd lleno de patatas
  speaker(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "table"); k.box(0.8, 0.06, 0.6, 0x8a5a34, 0, 0.7, 0, 0.02, g); legs4(k, g, 0.8, 0.6, 0.7, 0x6a4428);
    k.cyl(0.21, 0.23, 0.55, 0x2a2c34, 0, 1.005, 0, g, 24); const ring = new A.THREE.Mesh(new A.THREE.TorusGeometry(0.2, 0.035, 10, 32), A.T(C(o, "c", 0x3ad0ff))); ring.rotation.x = Math.PI / 2; ring.position.y = 1.29; g.add(ring); glow(A, ring, C(o, "c", 0x3ad0ff), 0.9);
    [-0.07, 0.07].forEach((e) => k.ball(0.028, 0xffffff, e, 1.1, 0.222, g)); k.box(0.14, 0.025, 0.02, 0xffffff, 0, 0.98, 0.225, 0.004, g);
    k.focus = k.group(0, 1.05, 0.05, g); k.focus.userData.dist = 2.6; },
  boulder_tv(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "tv"); k.box(1.7, 0.45, 0.55, 0x5a3a24, 0, 0.225, 0, 0.03, g); const scr = k.box(1.4, 0.85, 0.07, 0x1d1d22, -0.1, 0.9, -0.12, 0.02, g);
    if (o.whole) { glow(A, k.box(1.28, 0.73, 0.01, 0x3a8ad6, -0.1, 0.9, -0.075, 0.005, g), 0x5ab0f0, 0.75); onScreen(A, k, g, 1.28, 0.73, -0.1, 0.9, -0.065, "cartoon"); return; }
    scr.rotation.z = 0.12;
    const r = new A.THREE.Mesh(rockGeo(3), A.T(0x9a9184)); r.position.set(0.12, 0.98, 0.08); r.scale.set(0.56, 0.52, 0.42); r.castShadow = true; g.add(r);
    [[-0.75, 1.3, 0.3], [-0.5, 0.75, -0.6], [0.68, 1.35, -0.9], [0.8, 0.8, 0.7], [-0.62, 1.05, 1.2]].forEach(([a, b, c]) => { k.box(0.34, 0.035, 0.03, 0xdff4ff, a, b, -0.04, 0.004, g).rotation.z = c; });
    k.focus = k.group(0, 0.95, 0.2, g); k.focus.userData.dist = 3.0; },
  // ---- 22-12-2026 (Luis: «para cada guion hay que crear sus escenarios y sus acciones al detalle»): piezas de las acciones nuevas
  pb_ball(A, k, x, z, ry, o) { const g = k.group(x, 0, z); g.rotation.y = ry; g.userData.air = true; const half = (o.span ?? 2.0) / 2;   // pelota de pickleball que va y viene por encima de la red
    const b = k.mesh(new A.THREE.SphereGeometry(0.075, 16, 12), 0xf2f03a, 0, 1.3, 0, 0.02, g, 0.25); [[0.03, 0.05, 0.06], [-0.04, 0.02, 0.06], [0.0, -0.045, 0.062]].forEach(([hx, hy, hz]) => k.ball(0.014, 0x8a8a1a, hx, hy, hz, b));
    const up = (t: number) => { const u = (t * 0.95) % 2, v = u < 1 ? u : 2 - u; b.position.set(-half + 2 * half * v, 1.15 + 1.0 * Math.sin(Math.PI * v), 0); b.rotation.z = -t * 9; }; up(0); k.ups.push(up); },
  tip_tablet(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "counter");   // mostrador pequeño con la tableta de cobro girada hacia el cliente
    k.box(1.1, 1.0, 0.6, C(o, "c", 0x8a5a34), 0, 0.5, 0, 0.04, g); k.box(1.2, 0.06, 0.7, 0xe8e2d6, 0, 1.03, 0, 0.02, g);
    k.cyl(0.11, 0.14, 0.05, 0x2a2a30, 0, 1.085, 0.05, g, 16); k.box(0.07, 0.3, 0.07, 0x2a2a30, 0, 1.24, 0.05, 0.02, g);
    const scr = k.group(0, 1.52, 0.1, g); scr.rotation.x = -0.18; scr.scale.setScalar(0.74); k.box(1.0, 0.72, 0.06, 0x1d1d22, 0, 0, 0, 0.04, scr);
    const l = A.label(k, Array.isArray(o.text) ? o.text : ["ADD A TIP?", "25%  30%  50%"], 0.9, 0.62, "#f4f6fa", "#1d3a8a", 0, 0, 0, 0, true); l.removeFromParent(); l.position.set(0, 0, 0.036); scr.add(l);
    const nt = A.label(k, [o.no ?? "no tip"], 0.3, 0.07, "#d8dce4", "#6a6e78", 0, 0, 0); nt.removeFromParent(); nt.position.set(0.26, -0.27, 0.04); scr.add(nt); k.focus = l; },
  doorbell_door(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "door");   // trozo de fachada con la puerta de casa, felpudo, farol y el timbre con cámara
    k.box(2.6, 2.7, 0.16, C(o, "wall", 0xe8dcc0), 0, 1.35, 0, 0.03, g); k.box(1.16, 2.24, 0.08, 0xf4f2ec, -0.25, 1.12, 0.07, 0.02, g); k.box(1.0, 2.1, 0.07, C(o, "c", 0xb03a2e), -0.25, 1.05, 0.11, 0.03, g);
    [[1.55, 0.5], [0.62, 0.62]].forEach(([y, h]) => k.box(0.7, h, 0.02, 0x8a2a22, -0.25, y, 0.15, 0.03, g)); k.ball(0.05, 0xf2c84a, 0.12, 1.02, 0.17, g);
    k.box(1.3, 0.03, 0.7, 0x6a4a2a, -0.25, 0.015, 0.5, 0.01, g); const mat = A.label(k, ["WELCOME"], 1.0, 0.3, "#6a4a2a", "#f2e8c8", 0, 0, 0); mat.removeFromParent(); mat.rotation.x = -Math.PI / 2; mat.position.set(-0.25, 0.035, 0.5); g.add(mat);
    k.box(0.16, 0.3, 0.14, 0x1d1d22, 0.98, 2.2, 0.14, 0.03, g); k.mesh(new A.THREE.SphereGeometry(0.09, 14, 10), 0xffe8a8, 0.98, 2.02, 0.14, 0.02, g, 0.9);
    for (let y = 0.24; y < 2.68; y += 0.21) k.box(2.58, 0.014, 0.012, PO.tint(C(o, "wall", 0xe8dcc0), 0.84), 0, y, 0.083, 0.003, g).castShadow = false;   // tablas de la fachada
    // el timbre, de cerca (26-12-2026: era una caja negra con un aro): placa de metal con tornillos, lente con bisel, reflejos y luces de noche, rejilla del micro, botón con su campana y un aro que late, y el aviso de que te graban
    const cam = k.group(-1.02, 1.34, 0.1, g), F = (r: number, h: number, c: number, x: number, y: number, z: number, line = 0.008) => PO.face(k, cam, r, h, c, x, y, z, 40, line); cam.userData.dist = 1.85;
    k.box(0.3, 0.6, 0.03, 0xc9ced6, 0, 0, -0.02, 0.05, cam); [-1, 1].forEach((sd) => { F(0.013, 0.012, 0x8a929e, 0, sd * 0.281, 0, 0.004); k.box(0.02, 0.004, 0.004, 0x3a3f4a, 0, sd * 0.281, 0.008, 0.001, cam).castShadow = false; }); k.box(0.252, 0.53, 0.07, 0x20232d, 0, 0, 0.025, 0.055, cam);
    F(0.1, 0.03, 0x3d4350, 0, 0.12, 0.062); F(0.084, 0.03, 0x8a94a4, 0, 0.12, 0.068, 0.006); const gl = k.ball(0.074, 0x101a34, 0, 0.12, 0.078, cam); gl.scale.z = 0.4; F(0.04, 0.012, 0x24407a, 0, 0.12, 0.106, 0); F(0.021, 0.012, 0x070a14, 0, 0.12, 0.111, 0);
    [[-0.028, 0.152, 0.017], [0.03, 0.094, 0.008]].forEach(([x, y, r]) => { const w = k.mesh(new A.THREE.SphereGeometry(r, 14, 10), 0xffffff, x, y, 0.108, 0, cam, 0.8); w.scale.set(1.2, 0.8, 0.2); w.castShadow = false; });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2; k.mesh(new A.THREE.SphereGeometry(0.0055, 8, 6), 0xff5a5a, Math.cos(a) * 0.091, 0.12 + Math.sin(a) * 0.091, 0.083, 0, cam, 0.7).castShadow = false; }
    for (let i = 0; i < 5; i++) k.ball(0.0055, 0x5a6272, -0.036 + i * 0.018, -0.003, 0.061, cam).castShadow = false;
    const ring = k.mesh(new A.THREE.TorusGeometry(0.083, 0.0125, 14, 48), 0x3ad0ff, 0, -0.132, 0.064, 0.004, cam, 0.9); F(0.07, 0.022, 0xe9edf3, 0, -0.132, 0.064, 0.006);
    PO.cut(k, cam, [[-0.036, -0.02], [-0.024, -0.004], [-0.022, 0.018], [-0.012, 0.034], [0, 0.038], [0.012, 0.034], [0.022, 0.018], [0.024, -0.004], [0.036, -0.02]], 0.006, 0x3a4252, 0, -0.132, 0.076, 0.002, 0); k.ball(0.008, 0x3a4252, 0, -0.16, 0.078, cam).scale.z = 0.4;
    const led = k.mesh(new A.THREE.SphereGeometry(0.0125, 12, 8), 0xff2a2a, 0.092, 0.232, 0.06, 0.004, cam, 1); k.ups.push((t: number) => { led.visible = Math.sin(t * 7) > -0.2; const q = 0.5 + 0.5 * Math.sin(t * 4.2); ring.scale.setScalar(1 + 0.05 * q); gl.rotation.y = 0.3 * Math.sin(t * 0.9); });
    const rec = A.label(k, ["● REC"], 0.5, 0.17, "#1d1d22", "#ff3a3a", 0, 0, 0, 0, true); rec.removeFromParent(); rec.position.set(-1.02, 1.72, 0.1); g.add(rec); k.focus = cam; },
  parcel(A, k, x, z, ry, o) { PM37.parcelBox(k, G(k, x, z, ry, "prop"), o); void A; },
  microwave_cart(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "counter");   // mueble de la cocina de la oficina con el microondas encendido y el plato dando vueltas
    k.box(1.3, 0.95, 0.6, C(o, "c", 0xdcd8d0), 0, 0.475, 0, 0.04, g); k.box(1.4, 0.06, 0.7, 0x5a5e6a, 0, 0.98, 0, 0.02, g); [-0.32, 0.32].forEach((dx) => k.box(0.03, 0.3, 0.03, 0x8a8e96, dx, 0.55, 0.31, 0.01, g));
    k.box(1.0, 0.58, 0.5, 0xeef0f2, 0, 1.3, 0, 0.05, g); k.box(0.64, 0.42, 0.02, 0x1d1d22, -0.13, 1.3, 0.255, 0.03, g); k.mesh(new A.THREE.BoxGeometry(0.56, 0.34, 0.02), 0xffb03a, -0.13, 1.3, 0.262, 0.01, g, 0.85);
    const plate = k.group(-0.13, 1.19, 0.28, g); k.cyl(0.17, 0.17, 0.015, 0xf4f4f2, 0, 0, 0, plate, 18); const fish = k.ball(0.1, 0xf28a6a, 0, 0.05, 0, plate); fish.scale.set(1.5, 0.45, 0.7); k.box(0.02, 0.1, 0.12, 0xf28a6a, -0.17, 0.05, 0, 0.01, plate); k.ball(0.015, 0x1d1d22, 0.1, 0.07, 0.04, plate);
    k.ups.push((t: number) => { plate.rotation.y = t * 1.6; }); k.box(0.2, 0.42, 0.02, 0x3a3e46, 0.37, 1.3, 0.255, 0.02, g);
    const l = A.label(k, [o.text ?? "0:30"], 0.17, 0.09, "#0a1a10", "#4af28a", 0, 0, 0, 0, true); l.removeFromParent(); l.position.set(0.37, 1.44, 0.268); g.add(l);
    for (let i = 0; i < 6; i++) k.box(0.04, 0.04, 0.01, 0x8a8e96, 0.32 + (i % 2) * 0.1, 1.32 - Math.floor(i / 2) * 0.07, 0.268, 0.008, g); k.focus = plate; },
  hotdog_tower(A, k, x, z, ry, o) { const g = k.group(x, o.y ?? 1.03, z); g.rotation.y = ry; g.userData.air = true; const n = o.n ?? 4;   // bandeja con la pirámide de perritos (va encima de la mesa del concurso)
    k.cyl(0.36, 0.36, 0.03, 0xf4f4f2, 0, 0.015, 0, g, 20);
    for (let lv = 0; lv < n; lv++) for (let i = 0; i < n - lv; i++) { const d = k.group((i - (n - lv - 1) / 2) * 0.15, 0.07 + lv * 0.085, 0, g); d.rotation.x = Math.PI / 2;
      const bun = k.cyl(0.045, 0.045, 0.36, 0xe0a860, 0, 0, 0, d, 10); bun.scale.set(1.2, 1, 0.8); k.cyl(0.026, 0.026, 0.4, 0xb8442a, 0, 0, -0.025, d, 8); } },
  score_sign(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "pole"); k.box(0.08, 2.3, 0.08, 0x8a8e96, 0, 1.15, 0, 0.01, g); k.box(0.5, 0.05, 0.5, 0x8a8e96, 0, 0.025, 0, 0.01, g);   // marcador del concurso en un poste
    k.box(1.3, 0.85, 0.08, 0x1d1d22, 0, 2.55, 0, 0.03, g); const l = A.label(k, Array.isArray(o.text) ? o.text : [o.text ?? "61"], 1.15, 0.7, "#14101c", "#ffd23a", 0, 0, 0, 0, true); l.removeFromParent(); l.position.set(0, 2.55, 0.045); g.add(l); },
  pickleball_court(A, k, x, z, ry, o) {   // pista de pickleball reglamentaria (22-12-2026, Luis: «la pista no parece una pista de pickleball»): 13,4 × 6,1 m, zona de
    // no volea («kitchen») de 2,13 m a cada lado de la red en otro color, líneas blancas (fondos, bandas, cocina y central) y red de banda a banda.
    // Vista como en la tele: la red cruza de izquierda a derecha en z y el largo se aleja de la cámara (el jugador de cerca queda delante de la red).
    const L = 13.41, W = 6.1, KZ = 2.13, lw = 0.07, white = 0xffffff, y = o.y ?? 0.012;
    const F = (c: number, across: number, along: number, dx: number, dz: number, yy: number) => A.flat(k, c, across, along, x + dx, yy, z + dz);
    F(C(o, "apron", 0x2f8f5f), W + 5, L + 6, 0, 0, y);                                   // corredor verde alrededor
    F(C(o, "c", 0x2f6fd0), W, L, 0, 0, y + 0.003);                                        // pista azul
    [-1, 1].forEach((s) => F(C(o, "kitchen", 0xe07a3a), W, KZ, 0, s * KZ / 2, y + 0.006));   // cocina naranja
    const ly = y + 0.01;
    [-1, 1].forEach((s) => { F(white, lw, L, s * W / 2, 0, ly);                           // bandas
      F(white, W, lw, 0, s * L / 2, ly);                                                  // fondos
      F(white, W, lw, 0, s * KZ, ly);                                                     // línea de la cocina
      F(white, lw, L / 2 - KZ, 0, s * (KZ + (L / 2 - KZ) / 2), ly); });                   // línea central de los cuadros de saque
    if (o.net === false) return;
    const g = G(k, x, z, 0, "fence"); [-1, 1].forEach((s) => { k.cyl(0.05, 0.05, 0.98, 0x2a2e36, s * (W / 2 + 0.3), 0.49, 0, g, 10); k.ball(0.06, 0x2a2e36, s * (W / 2 + 0.3), 0.98, 0, g); });
    k.box(W + 0.6, 0.72, 0.02, 0x1d2430, 0, 0.5, 0, 0.002, g); k.box(W + 0.6, 0.07, 0.05, white, 0, 0.89, 0, 0.01, g); k.box(W + 0.6, 0.04, 0.03, white, 0, 0.14, 0, 0.005, g);
    k.box(0.06, 0.76, 0.035, white, 0, 0.5, 0, 0.005, g);                                 // cinta central
    for (let i = -7; i <= 7; i++) if (i) k.box(0.012, 0.7, 0.026, 0x4a5466, i * 0.42, 0.5, 0, 0.002, g);   // malla
    void ry; },
  paddle_rack(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop");   // cesta de bolas amarillas y palas apoyadas junto a la pista
    k.cyl(0.26, 0.2, 0.42, 0x6a7a8a, 0, 0.21, 0, g, 14); for (let i = 0; i < 9; i++) k.ball(0.075, 0xf2f03a, 0.13 * Math.cos(i * 1.7), 0.42 + 0.03 * (i % 3), 0.13 * Math.sin(i * 1.7), g);
    [[0.42, 0x2ab8b8], [0.62, 0xd6262e]].forEach(([dx, c], i) => { const p = k.group(dx, 0, 0.05, g); p.rotation.z = -0.25 - i * 0.1; k.cyl(0.02, 0.02, 0.16, 0x1d1d22, 0, 0.08, 0, p, 8); const f = k.cyl(0.13, 0.13, 0.02, c, 0, 0.3, 0, p, 20); f.rotation.x = Math.PI / 2; f.scale.set(1, 1, 1.25); }); void o; },
  email_desk(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "desk");   // mesa de oficina con el monitor grande y el correo a punto de salir (22-12-2026)
    k.box(1.5, 0.05, 0.75, 0xe8dcc4, 0, 0.74, 0, 0.02, g); [-0.7, 0.7].forEach((dx) => k.box(0.05, 0.72, 0.7, 0xc8bca4, dx, 0.36, 0, 0.01, g));
    k.box(0.5, 0.03, 0.18, 0x2a2e36, 0, 0.78, 0.2, 0.01, g); k.box(0.1, 0.03, 0.06, 0x2a2e36, 0.42, 0.78, 0.2, 0.01, g); k.cyl(0.045, 0.036, 0.11, 0xffffff, -0.5, 0.82, 0.15, g, 12);
    k.box(0.3, 0.03, 0.2, 0x2a2e36, 0, 0.775, -0.15, 0.01, g); k.box(0.06, 0.3, 0.05, 0x2a2e36, 0, 0.92, -0.17, 0.01, g);
    const scr = k.group(0, 1.4, -0.12, g); k.box(0.86, 0.6, 0.05, 0x1d1d22, 0, 0, 0, 0.03, scr);
    k.box(0.8, 0.54, 0.01, 0xf4f6fa, 0, 0, 0.026, 0.005, scr);
    const l = A.label(k, Array.isArray(o.text) ? o.text : ["TO: ALL STAFF (4,000)", "WHO KEEPS", "MICROWAVING", "FISH?"], 0.62, 0.36, "#f4f6fa", "#1d1d22", 0, 0, 0, 0, true); l.removeFromParent(); l.position.set(0, 0.07, 0.034); scr.add(l);
    const b = A.label(k, [o.button ?? "REPLY ALL"], 0.3, 0.09, "#d6262e", "#ffffff", 0, 0, 0, 0, true); b.removeFromParent(); b.position.set(0, -0.2, 0.036); scr.add(b); k.focus = scr; },
  brand_can(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop");   // el cubo de basura de la marca sobre su peana, con etiqueta y estrella
    k.cyl(0.45, 0.5, 0.3, 0xf4f2ec, 0, 0.15, 0, g, 20); k.cyl(0.3, 0.26, 0.95, C(o, "c", 0xc8ccd4), 0, 0.78, 0, g, 18); k.cyl(0.33, 0.33, 0.07, 0x8a8e96, 0, 1.28, 0, g, 18); k.ball(0.05, 0x8a8e96, 0, 1.35, 0, g);
    const l = A.label(k, Array.isArray(o.text) ? o.text : ["CANS", "BY ROCCO"], 0.42, 0.3, "#1d3a8a", "#ffd23a", 0, 0, 0, 0, true); l.removeFromParent(); l.position.set(0, 0.8, 0.3); g.add(l);
    const st = k.group(0, 1.75, 0, g); for (let i = 0; i < 5; i++) { const p = k.box(0.07, 0.22, 0.04, 0xffd23a, 0, 0, 0, 0.01, st); p.rotation.z = i * Math.PI * 2 / 5; p.position.set(0.09 * Math.sin(-i * Math.PI * 2 / 5), 0.09 * Math.cos(i * Math.PI * 2 / 5), 0); }
    k.ups.push((t: number) => { st.rotation.y = t * 1.4; }); k.focus = l; },
  contract_table(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "table");   // mesita con el contrato y el boli
    k.cyl(0.42, 0.42, 0.05, 0x6a4a2a, 0, 0.95, 0, g, 20); k.cyl(0.05, 0.05, 0.92, 0x4a3a2a, 0, 0.47, 0, g, 10); k.cyl(0.28, 0.3, 0.04, 0x4a3a2a, 0, 0.02, 0, g, 16);
    if (has("clean_frame")) {   // de pie en su atril, hacia el público (27-12-2026: tumbado en la mesa, con la cámara a la altura de los ojos, era una raya blanca)
      const b = k.group(0, 0.975, 0.02, g); b.rotation.x = -0.32; k.box(0.5, 0.62, 0.03, 0x7a4a26, 0, 0.33, 0, 0.02, b); const l = A.label(k, Array.isArray(o.text) ? o.text : ["CONTRACT", "SIGN HERE"], 0.42, 0.52, "#fbfaf4", "#23262f", 0, 0, 0, 0, true); l.removeFromParent(); l.position.set(0, 0.35, 0.021); b.add(l); k.box(0.16, 0.05, 0.04, 0xc9ced6, 0, 0.63, 0.012, 0.012, b);
    } else { k.box(0.34, 0.012, 0.44, 0xffffff, 0, 0.985, 0, 0.004, g); for (let i = 0; i < 5; i++) k.box(0.26, 0.004, 0.02, 0x8a8e96, 0, 0.993, -0.14 + i * 0.06, 0.001, g); }
    const pen = k.cyl(0.012, 0.012, 0.2, 0x1d3a8a, 0.24, 0.99, 0.05, g, 8); pen.rotation.z = Math.PI / 2; pen.rotation.y = 0.5; void o; },
  duck(A, k, x, z, ry, o) { const g = o.afloat ? k.group(x, 0.03, z) : G(k, x, z, ry, "prop"); if (o.afloat) { g.rotation.y = ry; g.userData.air = true; k.ups.push((t: number) => { g.position.y = 0.03 + 0.02 * Math.sin(t * 2.4 + x * 5); g.rotation.z = 0.06 * Math.sin(t * 1.9 + x * 3); }); } const s = o.s ?? 1; const b = k.ball(0.26 * s, 0xffd23a, 0, 0.18 * s, 0, g); b.scale.set(1.25, 0.8, 1); k.ball(0.17 * s, 0xffd23a, 0.16 * s, 0.46 * s, 0, g); k.box(0.16 * s, 0.05 * s, 0.14 * s, 0xff7a1a, 0.34 * s, 0.43 * s, 0, 0.015, g); k.ball(0.028 * s, 0x1d1d22, 0.23 * s, 0.52 * s, 0.13 * s, g);
    k.ups.push((t: number) => { g.position.y = 0.03 * (1 + Math.sin(t * 2 + x)); }); },
  fry_coffin(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); [-0.7, 0.7].forEach((a) => k.box(0.12, 0.5, 0.6, 0x3a3a40, a, 0.25, 0, 0.02, g));
    k.box(2.1, 0.42, 0.75, 0x6a3a1e, 0, 0.71, 0, 0.08, g); k.box(2.0, 0.05, 0.65, 0xf4f4f2, 0, 0.93, 0, 0.01, g); [-1, 1].forEach((s) => k.box(1.9, 0.07, 0.04, 0xd8b050, 0, 0.74, s * 0.39, 0.01, g));
    for (let i = 0; i < 60; i++) { const a = -0.9 + ((i * 37) % 60) / 60 * 1.8, c = -0.26 + ((i * 17) % 23) / 23 * 0.52, h = 0.99 + 0.09 * ((i * 7) % 5) / 5 + 0.1 * (1 - Math.abs(a)); const f = k.box(0.055, 0.34, 0.055, i % 3 ? 0xf2c84a : 0xe8b030, a, h, c, 0.008, g); f.rotation.z = -0.9 + ((i * 13) % 19) / 10; f.rotation.x = -0.4 + ((i * 11) % 9) / 10; }
    k.focus = k.group(0, 1.05, 0.2, g); k.focus.userData.dist = 3.0; void o; },
  // ---- guerra de nieve (ORYNAX, 14-12-2026)
  snowbot(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); const c = C(o, "c", 0xff6a1a); [-1, 1].forEach((s) => k.box(0.22, 0.34, 1.15, 0x23232a, s * 0.5, 0.17, 0, 0.1, g));
    k.box(0.85, 0.55, 0.85, c, 0, 0.55, -0.1, 0.14, g); const au = k.cyl(0.24, 0.24, 1.3, 0x8a8e96, 0, 0.27, 0.72, g, 14); au.rotation.z = Math.PI / 2;
    k.box(1.36, 0.14, 0.34, c, 0, 0.56, 0.7, 0.04, g); k.box(0.62, 0.46, 0.3, 0x2a2a32, 0, 1.08, 0.02, 0.08, g);
    [-1, 1].forEach((s) => glow(A, k.ball(0.075, 0x6ae8ff, s * 0.14, 1.12, 0.19, g), 0x6ae8ff)); k.box(0.24, 0.035, 0.03, 0x6ae8ff, 0, 0.96, 0.18, 0.005, g);
    const ch = k.cyl(0.09, 0.12, 0.6, c, 0.36, 1.1, -0.35, g, 10); ch.rotation.z = -0.5; const an = k.cyl(0.015, 0.015, 0.34, 0x8a8e96, -0.2, 1.48, 0, g, 6); void an; glow(A, k.ball(0.055, 0xd6262e, -0.2, 1.68, 0, g), 0xd6262e);
    if (o.focus) { const f = k.group(0, 1.08, 0.2, g); k.focus = f; } },
  snow_missile(A, k, x, z, ry, o) { const g = k.group(x, o.y ?? 2.2, z); g.userData.air = true; g.rotation.y = ry; PM37.snowMissile(k, g); void A; if (o.focus) { g.userData.dist = 3.2; k.focus = g; } },
  snow_pile(A, k, x, z, ry, o) { PM37.snowPile(k, G(k, x, z, ry, "pile"), o); void A; },
  heap(A, k, x, z, ry, o) { heap(k, G(k, x, z, ry, "pile"), o, o.seed ?? seedAt(x, z)); void A; },   // montaña de cosas: of = gifts, packages, pizza, cookies, cash, laundry, cans, books, toys, burgers (Heaps.ts)
  mega_gift(A, k, x, z, ry, o) { const s = o.s ?? 1, g = G(k, x, z, ry, "prop"); PZ.megaGift(k, g, s, C(o, "c", 0xd6262e));
    if (o.tag) { const m = A.label(k, Array.isArray(o.tag) ? o.tag : [o.tag], 0.68 * s, 0.48 * s, "#ffffff", "#1d1d22", x + Math.sin(ry) * (0.76 * s) + 0.49 * s, 0.62 * s, z + Math.cos(ry) * (0.76 * s), ry); m.userData.dist = 4.6 * s; k.focus = m; } },
  frozen_ham(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); k.box(1.25, 0.6, 0.85, 0xc89a62, 0, 0.3, 0, 0.03, g); k.box(1.3, 0.05, 0.9, 0x8ad0f0, 0, 0.62, 0, 0.02, g);
    const ham = k.ball(0.42, 0xd8707a, -0.08, 0.98, 0, g); ham.scale.set(1.35, 0.9, 0.95); const rind = k.ball(0.34, 0xf2d8c0, -0.45, 0.98, 0, g); rind.scale.set(0.5, 0.95, 0.95); const bone = k.cyl(0.08, 0.08, 0.42, 0xfaf4e4, 0.6, 1.1, 0, g, 10); bone.rotation.z = -1.1; k.ball(0.12, 0xfaf4e4, 0.8, 1.2, 0, g);
    [[-0.3, 1.34, 0.12], [0.12, 1.36, -0.05], [0.3, 1.2, 0.3], [-0.55, 1.15, 0.28]].forEach(([a, b, c]) => k.box(0.14, 0.14, 0.14, 0xcdf0ff, a, b, c, 0.03, g));
    const m = A.label(k, o.text ?? ["FROZEN", "SHOULDER"], 1.0, 0.45, "#ffffff", "#1d4a9a", x + Math.sin(ry) * 0.44, 0.31, z + Math.cos(ry) * 0.44, ry); m.userData.dist = 4.0; k.focus = m; },
  steamroller(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "vehicle"); const c = C(o, "c", 0xffc41a); const dr = k.cyl(0.62, 0.62, 1.5, 0x8a909a, 1.15, 0.62, 0, g, 24); dr.rotation.x = Math.PI / 2;
    const hub = k.cyl(0.2, 0.2, 1.56, 0x3a3e46, 1.15, 0.62, 0, g, 14); hub.rotation.x = Math.PI / 2; k.box(1.7, 0.55, 1.2, c, -0.25, 0.9, 0, 0.08, g);
    [-1, 1].forEach((s) => { const w = k.cyl(0.46, 0.46, 0.3, 0x1d1d22, -0.85, 0.46, s * 0.62, g, 18); w.rotation.x = Math.PI / 2; }); k.box(0.7, 0.12, 0.2, c, 0.7, 1.25, 0, 0.02, g);
    [-1, 1].forEach((s) => k.box(0.07, 1.1, 0.07, 0x2a2a30, -0.6, 1.7, s * 0.5, 0.01, g)); k.box(1.1, 0.1, 1.2, c, -0.45, 2.28, 0, 0.04, g); glow(A, k.ball(0.09, 0xff8a1a, -0.45, 2.42, 0, g), 0xff8a1a); },
  snow_flat(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "pile"); const d = k.cyl(0.75, 0.8, 0.08, 0xfafdff, 0, 0.04, 0, g, 24); d.scale.z = 0.8; const n = k.cyl(0.02, 0.07, 0.34, 0xff7a1a, 0.25, 0.13, 0.2, g, 8); n.rotation.z = Math.PI / 2;
    [-0.18, 0.08].forEach((a) => k.ball(0.06, 0x1d1d22, a, 0.11, -0.06, g)); k.cyl(0.24, 0.24, 0.05, 0x1d1d22, -0.62, 0.1, -0.2, g, 16); k.cyl(0.15, 0.15, 0.2, 0x1d1d22, -0.62, 0.22, -0.2, g, 16); void o; },
  // ---- «hasta arriba de zaza» (Earl, 18-12-2026): nachos policía, lámpara de lava, humo de colores, luces de sirena, alce, arco de boda
  // Nacho del tamaño de una persona con piernas, brazos, ojos y gorra de policía (o velo y ramo: `bride`). Se balancea un poco.
  tree_kid(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "mascot"); const s = o.s ?? 1, b = k.group(0, 0, 0, g); b.scale.setScalar(s);   // el abeto-hijo de Rocco (23-12-2026): cara de dibujos, maceta y adornos
    k.cyl(0.26, 0.2, 0.3, 0xc86a3a, 0, 0.15, 0, b, 16); k.cyl(0.27, 0.27, 0.05, 0xa8542a, 0, 0.3, 0, b, 16); k.cyl(0.05, 0.05, 0.2, 0x6a4a2a, 0, 0.4, 0, b, 8);
    [[0.48, 0.5, 0.42], [0.4, 0.82, 0.38], [0.3, 1.1, 0.32]].forEach(([r, y, h]) => k.cyl(0, r, h, 0x2e8a4a, 0, y + h / 2 - 0.02, 0, b, 18));
    k.cyl(0.47, 0.5, 0.04, 0x26783e, 0, 0.5, 0, b, 18);
    [[-0.1, 0.68], [0.1, 0.68]].forEach(([dx, dy]) => { const w = k.ball(0.075, 0xffffff, dx, dy, 0.27, b); w.scale.set(1, 1.15, 0.6); k.ball(0.035, 0x1d1d22, dx + 0.01, dy - 0.005, 0.31, b); k.ball(0.012, 0xffffff, dx + 0.022, dy + 0.012, 0.335, b); });   // la cara en el piso de abajo: la junta de los pisos no cruza los ojos
    const m = k.mesh(new A.THREE.TorusGeometry(0.09, 0.022, 6, 14, Math.PI), 0x8a1a2a, 0, 0.575, 0.43, 0.004, b); m.rotation.set(-0.8, 0, Math.PI);   // sonrisa, inclinada como el cono: recta quedaba dentro y solo asomaban dos puntos (24-12-2026)
    [[0.34, 0.6, 0xd6262e], [-0.33, 0.62, 0xffd23a], [0.22, 0.98, 0x2a6ad6], [-0.18, 1.0, 0xd6262e], [0.05, 0.86, 0xffd23a]].forEach(([dx, dy, c]) => k.ball(0.04, c, dx, dy, 0.2 + 0.1 * Math.abs(dx), b));
    if (!o.grad) { const st = k.ball(0.07, 0xffd23a, 0, 1.3, 0, b); st.scale.set(1, 1, 0.4); }
    const arms: [O, number][] = []; [-1, 1].forEach((sd) => { const a = k.group(sd * 0.34, 0.68, 0.05, b); arms.push([a, sd]); k.cyl(0.02, 0.02, 0.26, 0x6a4a2a, 0, -0.1, 0, a, 6); k.ball(0.045, 0x2e8a4a, 0, -0.24, 0, a); a.rotation.z = sd * (o.wave ? -2.2 : 0.9); });   // bracitos de rama
    if (o.grad) { const cap = k.group(0, 1.3, 0, b); cap.scale.setScalar(1.5); k.cyl(0.12, 0.13, 0.07, 0x1d1d22, 0, 0, 0, cap, 14); const bd = k.box(0.34, 0.02, 0.34, 0x1d1d22, 0, 0.05, 0, 0.004, cap); bd.rotation.y = Math.PI / 4; k.ball(0.025, 0xffd23a, 0.14, 0.04, 0.12, cap); }
    if (o.tie) k.box(0.06, 0.18, 0.02, 0xd6262e, 0, 0.5, 0.42, 0.01, b);
    if (o.focus) { const f = k.group(0, 0.9 * s, 0.3 * s, g); f.userData.dist = 3.6 * s; k.focus = f; }   // insert: la carita del abeto
    if (o.water) { const cg = k.group(0.62 * s, 1.75 * s, 0.25 * s, g); cg.rotation.z = 0.55; k.cyl(0.13, 0.15, 0.26, 0x3a9a4a, 0, 0, 0, cg, 16);   // la regadera inclinada sobre él y el chorro que le cae (23-12-2026)
      const sp = k.cyl(0.02, 0.035, 0.36, 0x3a9a4a, -0.2, 0.06, 0, cg, 8); sp.rotation.z = 1.1; k.cyl(0.06, 0.035, 0.05, 0x2a7a3a, -0.36, -0.02, 0, cg, 10);
      const drops = [...Array(14)].map(() => k.ball(0.035, 0x6ac8ff, 0, 0, 0, g));
      k.ups.push((t: number) => { drops.forEach((d, i) => { const u = (t * 1.6 + i / 14) % 1; d.position.set(0.3 * s + 0.06 * Math.sin(i * 2.7), (1.62 - 0.55 * u) * s, 0.25 * s + 0.05 * Math.cos(i * 1.9)); d.scale.set(1, 1.6, 1); }); }); }
    // ACTÚA (24-12-2026): era una estatua. Se mece, da un botecito cada 2 s (se encoge y se estira) y mueve las ramas; de vez en cuando saluda.
    k.ups.push((t: number) => { const c = (t + 0.6) % 2.1, h = c < 0.16 ? -Math.sin((c / 0.16) * Math.PI) : c < 0.56 ? Math.sin(((c - 0.16) / 0.4) * Math.PI) : c < 0.8 ? -0.6 * Math.sin(((c - 0.56) / 0.24) * Math.PI) : 0;
      b.position.y = 0.09 * s * Math.max(0, h); const q = h < 0 ? 0.09 * h : 0.05 * h; b.scale.set(s * (1 - 0.6 * q), s * (1 + q), s * (1 - 0.6 * q));
      b.rotation.z = 0.1 * Math.sin(t * 2.1 + x); b.rotation.y = 0.14 * Math.sin(t * 1.1 + x);
      const w = (t + 1.2) % 5.2, up = Math.min(1, Math.max(0, w / 0.25)) * Math.min(1, Math.max(0, (1.7 - w) / 0.25));
      arms.forEach(([a, sd]) => { const rest = o.wave ? 2.2 : 0.9, hail = sd > 0 ? up : 0; a.rotation.z = sd * (rest + (2.35 - rest) * hail + 0.3 * hail * Math.sin(t * 13) + 0.16 * Math.sin(t * 4.2 + sd) + 0.45 * Math.max(0, h)) * (o.wave ? -1 : 1); }); });
  },
  // PAVO QUE SE ESCAPA (24-12-2026): pavo asado con cara, bracitos de ala y zapatillas. run = velocidad (1 = la de quien corre), sad = llora, crown, seat = sentado
  turkey_guy(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "mascot"); if (o.decor) g.userData.decor = true; if (o.near !== undefined) { g.userData.near = true; g.userData.nearX = o.near; } const s = o.s ?? 1, b = k.group(0, 0, 0, g); b.scale.setScalar(s); if (o.y) b.position.y = o.y; const c = 0xc47a32, d = 0x9a5620, hi = 0xe0a050;
    const bd = k.group(0, o.seat ? 0.45 : 0.78, 0, b); k.ball(0.5, c, 0, 0, 0, bd).scale.set(1.12, 0.92, 0.95); k.ball(0.34, hi, 0.05, 0.2, 0.12, bd).scale.set(1.1, 0.7, 0.9);
    const dr: O[] = []; [-1, 1].forEach((sd) => { const w = k.group(sd * 0.5, 0.05, 0.08, bd); dr.push(w); const m = k.ball(0.17, d, 0, -0.1, 0, w); m.scale.set(0.8, 1.5, 0.8); k.cyl(0.045, 0.05, 0.16, 0xfff3dc, 0, -0.36, 0, w, 10); k.ball(0.06, 0xfff3dc, -0.035, -0.45, 0, w); k.ball(0.06, 0xfff3dc, 0.035, -0.45, 0, w); });   // muslos-brazo con el hueso a la vista
    [[-0.17, 0.09], [0.17, 0.09]].forEach(([dx, dy]) => { const w = k.ball(0.125, 0xffffff, dx, dy + 0.06, 0.42, bd); w.scale.set(1, 1.15, 0.5); k.ball(0.055, 0x1d1d22, dx + (o.run ? 0.03 : 0), dy + 0.05, 0.485, bd); });
    [-1, 1].forEach((sd) => { const e = k.box(0.2, 0.045, 0.04, 0x5a2e12, sd * 0.17, 0.33, 0.42, 0.015, bd); e.rotation.z = o.sad ? sd * -0.45 : o.smug ? sd * 0.1 : sd * 0.35; });
    const mo = o.sad ? k.mesh(new A.THREE.TorusGeometry(0.12, 0.028, 6, 14, Math.PI), 0x5a1a12, 0, -0.24, 0.45, 0.004, bd) : k.ball(0.12, 0x5a1a12, 0, -0.16, 0.43, bd); if (!o.sad) mo.scale.set(1.2, o.smug ? 0.3 : 0.75, 0.4);
    const legs: O[] = []; if (!o.seat) [-1, 1].forEach((sd) => { const l = k.group(sd * 0.2, 0.42, 0, b); legs.push(l); k.cyl(0.06, 0.05, 0.36, 0xfff3dc, 0, -0.17, 0, l, 10); const sh = k.ball(0.13, 0xd6262e, 0.05, -0.34, 0.02, l); sh.scale.set(1.35, 0.6, 0.85); k.box(0.3, 0.04, 0.19, 0xffffff, 0.05, -0.4, 0.02, 0.015, l); });   // zapatillas
    if (o.crown) { const cr = k.group(0.02, 0.47, 0.05, bd); k.cyl(0.2, 0.2, 0.09, 0xffd23a, 0, 0, 0, cr, 16); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; k.cyl(0, 0.055, 0.13, 0xffd23a, Math.cos(a) * 0.17, 0.09, Math.sin(a) * 0.17, cr, 4); } }
    if (o.medal) { k.cyl(0.12, 0.12, 0.03, 0xffd23a, 0, -0.42, 0.42, bd, 20).rotation.x = Math.PI / 2; [-1, 1].forEach((sd) => { const r = k.box(0.05, 0.42, 0.02, 0x2a6ad6, sd * 0.1, -0.24, 0.46, 0.004, bd); r.rotation.z = sd * -0.4; }); }
    if (o.sweater) { const sw = k.ball(0.5, 0xc8202c, 0, -0.1, 0, bd); sw.scale.set(1.17, 0.68, 1.0); for (let i = 0; i < 9; i++) { const a = -1.1 + i * 0.275; k.ball(0.035, i % 2 ? 0xffffff : 0x2a8a4a, Math.sin(a) * 0.575, -0.16, Math.cos(a) * 0.49, bd); } }   // jersey de Navidad
    const tears: O[] = []; if (o.sad) [-1, 1].forEach((sd) => [0, 1].forEach((i) => { const t0 = k.ball(0.045, 0x5ab8f0, sd * 0.2, 0, 0.5, bd); t0.scale.set(0.8, 1.3, 0.6); t0.userData.k = i * 0.5 + (sd > 0 ? 0.25 : 0); t0.userData.sd = sd; tears.push(t0); }));
    k.ups.push(Object.assign((t: number) => { const r = o.run ?? 0, cyc = t * (r ? 15 : 0);
      if (r) { const u = BEAT.bt; g.position.x = (o.near !== undefined && BEAT.on ? BEAT.x + o.near : x) + (o.near !== undefined && o.pair ? 0.2 * Math.sin(u * 2) : 3.4 * r * u); b.rotation.y = 0.75; legs.forEach((l, i) => { l.rotation.z = 0.85 * Math.sin(cyc + i * Math.PI); }); bd.position.y = 0.78 + 0.07 * Math.abs(Math.sin(cyc)); bd.rotation.z = -0.14; dr.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (0.9 + 0.5 * Math.sin(cyc + i)); }); }
      else { if (o.near !== undefined && BEAT.on) g.position.x = BEAT.x + o.near * BEAT.close; bd.position.y = (o.seat ? 0.45 : 0.78) + 0.015 * Math.sin(t * 2.6); bd.rotation.z = (o.sad ? 0.05 : 0.03) * Math.sin(t * 1.9); dr.forEach((w, i) => { const sd = i ? 1 : -1; w.rotation.z = sd * (o.cheer ? 2.4 + 0.3 * Math.sin(t * 9 + i) : o.sad ? 0.35 + 0.05 * Math.sin(t * 6) : 0.5 + 0.12 * Math.sin(t * 2.3 + i)); }); }
      tears.forEach((q) => { const u = (t * 0.9 + q.userData.k) % 1; q.position.set(q.userData.sd * (0.2 + 0.05 * u), 0.02 - 0.5 * u, 0.5 - 0.03 * u); q.scale.setScalar(0.5 + 0.7 * Math.sin(Math.PI * u)); }); }, { near: o.near !== undefined || !!o.run }));
    if (o.focus) { const f = k.group(0, (o.y ?? 0) + (o.fy ?? 0.85) * s, 0.2, g); f.userData.dist = o.fd ?? 3.4 * s; k.focus = f; } },
  podium123(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "stand"); nearHim(k, g, o, x, z); [[0, 0.7, 0xffd23a, "1"], [-1.15, 0.45, 0xc8ccd4, "2"], [1.15, 0.3, 0xc88a4a, "3"]].forEach(([dx, h, c, n]) => { k.box(1.1, h as number, 0.9, c as number, dx as number, (h as number) / 2, 0, 0.03, g); const l = A.label(k, [n as string], 0.4, 0.26, "#ffffff", "#1d1d22", 0, 0, 0); if (l) { l.removeFromParent(); l.userData.air = true; l.position.set(dx as number, (h as number) / 2, 0.47); g.add(l); } }); void o; },
  animal_van(A, k, x, z, ry, o) { PC.animalVan(A, k, G(k, x, z, ry, "vehicle"), o.text ?? "ANIMAL CONTROL"); },   // furgoneta de la perrera (24-12-2026; con la carrocería nueva)
  cozy_corner(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "rug"); g.userData.decor = true; nearHim(k, g, o, x, z); k.cyl(1.25, 1.25, 0.02, 0xc8303a, 0, 0.01, 0, g, 40); k.cyl(1.05, 1.05, 0.022, 0xf2d8a0, 0, 0.012, 0, g, 40); k.cyl(0.85, 0.85, 0.024, 0xc8303a, 0, 0.014, 0, g, 40);   // alfombra, lámpara de pie y felpudo alrededor del cubo (24-12-2026)
    k.cyl(0.16, 0.18, 0.04, 0x3a3a40, 0.95, 0.03, -0.45, g, 18); k.cyl(0.018, 0.018, 1.5, 0x3a3a40, 0.95, 0.78, -0.45, g, 8); const sh = k.cyl(0.15, 0.27, 0.3, 0xffe2a0, 0.95, 1.6, -0.45, g, 20); (sh.material as O).emissive = new A.THREE.Color(0xffb84a); (sh.material as O).emissiveIntensity = 0.6;
    const m = A.label(k, ["HOME SWEET CAN"], 1.15, 0.34, "#8a5a34", "#fff3dc", 0, 0, 0); if (m) { m.removeFromParent(); m.position.set(0, 0.05, 0.86); m.rotation.x = -1.15; m.userData.air = true; g.add(m); } },
  printer_stand(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); nearHim(k, g, o, x, z); k.box(0.95, 0.7, 0.62, 0x5a6472, 0, 0.35, 0, 0.03, g); k.box(0.86, 0.34, 0.56, 0xe8eaee, 0, 0.88, 0, 0.05, g); k.box(0.8, 0.08, 0.5, 0xc8ccd4, 0, 1.08, -0.02, 0.03, g); k.box(0.56, 0.04, 0.04, 0x1d1d22, 0, 0.84, 0.29, 0.01, g); k.box(0.2, 0.1, 0.03, 0xff3b30, 0.26, 0.97, 0.285, 0.01, g);   // impresora atascada: escupe folios
    const ps: O[] = [0, 1, 2].map((i) => { const p = k.box(0.38, 0.005, 0.28, 0xffffff, 0, 0, 0, 0.001, g); p.userData.i = i; return p; });
    k.ups.push((t: number) => ps.forEach((p, i) => { const u = (t * 0.7 + i / 3) % 1; p.position.set(0.12 * Math.sin(i * 2 + t), 0.84 - 0.75 * u * u, 0.3 + 0.42 * u); p.rotation.set(0.3 + u * 1.2, i, 0.4 * Math.sin(t * 5 + i)); })); },
  hero_poster(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "sign"); g.userData.air = true; const y = o.y ?? 1.85; k.box(1.25, 1.65, 0.05, 0x3a2a5a, 0, y, 0, 0.02, g); k.box(1.15, 1.55, 0.02, 0xffd23a, 0, y, 0.035, 0.01, g);   // cartel de CAPTAIN LEFTOVERS, superhéroe inventado
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; const r = k.box(0.07, 0.62, 0.012, 0xffe88a, Math.sin(a) * 0.32, y + 0.05 + Math.cos(a) * 0.32, 0.046, 0.002, g); r.rotation.z = -a; }
    k.box(0.36, 0.42, 0.02, 0x8a2ad6, 0, y - 0.18, 0.06, 0.05, g); k.ball(0.15, 0xe8b48a, 0, y + 0.18, 0.06, g).scale.z = 0.25; k.box(0.3, 0.07, 0.02, 0x3a1a6a, 0, y + 0.21, 0.1, 0.02, g); [-1, 1].forEach((s) => { const a2 = k.box(0.1, 0.36, 0.02, 0x8a2ad6, s * 0.27, y - 0.14, 0.06, 0.03, g); a2.rotation.z = s * 0.7; });
    const l = A.label(k, ["CAPTAIN", "LEFTOVERS"], 1.05, 0.42, "#8a2ad6", "#ffffff", 0, 0, 0); if (l) { l.removeFromParent(); l.position.set(0, y - 0.55, 0.075); g.add(l); } if (o.focus) { const f = k.group(0, y, 0.1, g); f.userData.dist = 2.9; k.focus = f; } },
  taxi(A, k, x, z, ry, o) { PC.taxi(A, k, G(k, x, z, ry, "vehicle")); void o; },   // taxi amarillo inventado (24-12-2026; con la carrocería nueva)
  wave_statue(A, k, x, z, ry, o) { PROPS.hero_statue(A, k, x, z, ry, { text: "OUR MAYOR", pose: "wave", ...o }); },
  // estatua del protagonista (o de quien se diga): su cuerpo, su cara y su gesto, de bronce (24-12-2026)
  hero_statue(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "statue"); nearHim(k, g, o, x, z); const s = o.s ?? (o.near === undefined ? 1 : 0.72), y = PC.pedestal(A, k, g, o.text, 1.25, o.h ?? (o.near === undefined ? 0.7 : 0.3)), m = k.group(0, y, 0, g), e = A.setActor?.(k, String(o.who ?? "hero"), { pose: o.pose ?? "wave", mood: o.mood ?? "smug", prop: o.prop, hat: o.hat, fx: 0.5 }); if (!e) return;
    m.scale.setScalar(1.15 * s); e.root.removeFromParent(); m.add(e.root); e.run(o.t ?? 0.42); PC.bronze(e.root, C(o, "c", 0xc8963a)); g.updateMatrixWorld(true); const b = new A.THREE.Box3().setFromObject(e.root); if (o.pigeon !== false) PC.pigeon(k, g, 0.02, (b.max.y - g.position.y) - 0.04, 0.02); if (o.focus) { const f = k.group(0, y + 1.42 * s, 0.3, g); f.userData.dist = 1.3 + 3.3 * s; k.focus = f; } },   // junto a él va más baja: grande, la cara caía detrás del titular
  bride_moose(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "mascot"); nearHim(k, g, o, x, z); const s = o.s ?? 1, m = k.group(0, 0, 0, g); m.scale.setScalar(s); const c = 0x7a5230, d = 0x4a3220;   // alce novia: velo, ramo y pestañas
    [-0.2, 0.2].forEach((dx) => { k.cyl(0.08, 0.07, 0.6, d, dx, 0.3, 0, m, 12); k.ball(0.1, 0x2a1c12, dx, 0.06, 0.04, m).scale.set(1, 0.6, 1.2); }); k.cyl(0.26, 0.62, 0.85, 0xffffff, 0, 0.62, 0, m, 24); k.ball(0.34, c, 0, 1.15, 0, m).scale.set(1, 1.1, 0.85); k.box(0.6, 0.24, 0.5, 0xffffff, 0, 1.04, 0, 0.1, m);
    const h = k.group(0, 1.62, 0.05, m); k.ball(0.26, c, 0, 0, 0, h).scale.set(0.95, 1.05, 0.95); k.ball(0.19, 0x9a7048, 0, -0.15, 0.2, h).scale.set(1.15, 0.85, 1); [-0.07, 0.07].forEach((dx) => k.ball(0.028, 0x2a1c12, dx, -0.11, 0.38, h)); [-1, 1].forEach((sd) => { const w = k.ball(0.075, 0xffffff, sd * 0.12, 0.08, 0.2, h); w.scale.set(1, 1.15, 0.5); k.ball(0.033, 0x1d1d22, sd * 0.115, 0.075, 0.24, h); [0, 1, 2].forEach((i) => { const e = k.box(0.012, 0.06, 0.012, 0x1d1d22, sd * (0.09 + i * 0.04), 0.185, 0.21, 0.002, h); e.rotation.z = -sd * (0.1 + i * 0.3); });
      const an = k.group(sd * 0.17, 0.2, -0.02, h); an.rotation.z = -sd * 0.75; k.cyl(0.03, 0.04, 0.3, 0xd8c090, 0, 0.14, 0, an, 8); const pl = k.ball(0.17, 0xd8c090, 0, 0.36, 0, an); pl.scale.set(0.8, 1.1, 0.25); [-0.1, 0, 0.1].forEach((q) => k.cyl(0.012, 0.028, 0.16, 0xd8c090, q, 0.54 - Math.abs(q) * 0.5, 0, an, 6)); k.ball(0.07, c, sd * 0.27, 0.06, -0.04, h).scale.set(1.4, 0.7, 0.4); });
    const mo = k.mesh(new A.THREE.TorusGeometry(0.07, 0.014, 6, 12, Math.PI), 0x3a1a12, 0, -0.2, 0.375, 0.003, h); mo.rotation.z = Math.PI; const v = k.box(0.55, 0.85, 0.03, 0xffffff, 0, -0.2, -0.27, 0.05, h); (v.material as O) = (v.material as O).clone(); (v.material as O).transparent = true; (v.material as O).opacity = 0.75; k.cyl(0.17, 0.2, 0.06, 0xffffff, 0, 0.25, -0.02, h, 18);
    [[0, 0], [0.09, 0.04], [-0.09, 0.03], [0.04, -0.08], [-0.05, -0.07]].forEach(([dx, dy], i) => k.ball(0.065, [0xff5a8a, 0xffffff, 0xff8ab4][i % 3], dx, 1.0 + dy, 0.42, m)); k.ups.push((t: number) => { h.rotation.z = 0.08 * Math.sin(t * 2.2); m.position.y = 0.02 * Math.abs(Math.sin(t * 3)); }); },
  dryer(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "appliance"); const s = o.s ?? 1, m = k.group(0, 0, 0, g); m.scale.setScalar(s); k.box(0.95, 1.25, 0.8, o.c ? C(o, "c", 0xf4f4f2) : 0xf4f4f2, 0, 0.625, 0, 0.05, m); k.box(0.95, 0.2, 0.06, 0xd8dce4, 0, 1.14, 0.4, 0.02, m); k.cyl(0.05, 0.05, 0.05, 0x3a3f4a, -0.3, 1.14, 0.44, m, 16).rotation.x = Math.PI / 2; k.box(0.26, 0.08, 0.02, o.hot ? 0xff3b30 : 0x2a8a4a, 0.22, 1.14, 0.435, 0.01, m);   // secadora con la puerta redonda; spin = él dando vueltas dentro
    const rg = k.mesh(new A.THREE.TorusGeometry(0.33, 0.045, 10, 36), 0xaab2c0, 0, 0.6, 0.41, 0.004, m); void rg; const inr = k.cyl(0.31, 0.31, 0.03, o.hot ? 0x5a1c10 : 0x1d2430, 0, 0.6, 0.395, m, 36); inr.rotation.x = Math.PI / 2; const dr = k.group(0, 0.6, 0.42, m);
    if (o.spin) { const f = k.group(0, -0.11, 0, dr); k.ball(0.125, 0xe8b48a, 0, 0, 0.02, f).scale.z = 0.5; const cap = k.ball(0.13, 0xd6262e, 0, 0.045, 0.015, f); cap.scale.set(1, 0.62, 0.5); k.box(0.15, 0.025, 0.05, 0xd6262e, 0.05, 0.04, 0.07, 0.01, f); [-0.045, 0.045].forEach((dx) => { k.ball(0.032, 0xffffff, dx, 0.0, 0.075, f); k.ball(0.014, 0x1d1d22, dx, 0.0, 0.1, f); }); k.ball(0.028, 0xe0705a, 0, -0.03, 0.09, f); k.ball(0.03, 0x5a1a12, 0, -0.075, 0.07, f); [[-0.14, 0.12], [0.17, 0.05]].forEach(([dx, dy], i) => k.box(0.12, 0.09, 0.03, i ? 0x2a9a5a : 0xffffff, dx, dy, 0, 0.02, dr)); }
    else k.box(0.2, 0.15, 0.03, 0x2a9a5a, 0, -0.1, 0.01, 0.02, dr); k.ups.push((t: number) => { if (o.spin) { dr.rotation.z = -t * 5.5; m.position.x = 0.018 * Math.sin(t * 47); m.rotation.z = 0.012 * Math.sin(t * 39); } }); if (o.focus) { const f = k.group(0, 0.62 * s, 0.4 * s, g); f.userData.dist = 1.75 * s; k.focus = f; } },
  washer_shelf(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "shelf"); g.userData.air = true; k.box(1.6, 0.05, 0.35, 0x8a5a34, 0, 1.75, 0, 0.01, g); [[-0.55, 0x2a6ad6], [-0.2, 0xffa02a], [0.5, 0x8a4ad6]].forEach(([dx, c]) => { k.box(0.24, 0.32, 0.16, c, dx, 1.94, 0, 0.04, g); k.box(0.1, 0.06, 0.1, 0xffffff, dx, 2.12, 0, 0.02, g); }); void o; },
  // ---- vídeos del 26-12-2026 (Pieces10.ts): villano de medio metro, qué día es, cubo a prueba de mapaches, barbacoa sin tique, oficina sin humanos, quince años en casa de
  // tu madre, Navidad de la basura, línea recta, refugio, táper de otra madre, algodón de azúcar y carrito que solo gira a la izquierda
  auto_door(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "building"); g.userData.grip = 9; nearHim(k, g, o, x, z); PX.autoDoor(A, k, g, { ...o, c: C(o, "c", 0xe0c898) }); },
  height_ruler(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); nearHim(k, g, o, x, z); PX.heightRuler(A, k, g, o); },
  stack_up(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); g.userData.air = true; nearHim(k, g, { near: 0, nz: 0, ...o }, x, z); const n = o.n ?? 1, h = PX.stackUp(A, k, g, Math.min(2, n)); if (n > 2) put(A, k, g, "brother", { pose: "hang", mood: "scared" }, 0.4, 0, h, 0.02); },   // el secuaz lo sujeta con los brazos en alto
  tall_counter(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "counter"); nearHim(k, g, o, x, z); PX.tallCounter(A, k, g, o); },
  gold_sticker(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "sign"); g.userData.air = true; PX.goldSticker(A, k, g, o); },
  giant_robot(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "mascot"); g.userData.big = true; const q = PX.giantRobot(A, k, g, o); put(A, k, q, "hero", { pose: "laugh", mood: "evil", fx: 0.4, outfit: o.outfit }, o.ps ?? 0.62, 0, 3.72, 0.06); },
  cockpit(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "vehicle"); g.userData.air = true; PX.cockpit(A, k, g, o); const m = put(A, k, g, "hero", { pose: "sit", mood: "scared", fx: 0.5, outfit: o.outfit }, 0.56, 0, 0.78, 0.0); if (m) k.ups.push((t: number) => { m.e.root.traverse((c: O) => { if (c.userData.knee) c.rotation.x += 0; }); m.q.position.y = 0.78 + 0.012 * Math.sin(t * 14); }); },
  // ---- la barbacoa del barrio (26-12-2026, idea de Luis; Pieces12.ts): casas con porche, mudanza, libreta de Miss Loretta, nevera que no cierra, ensaladilla con nubes, entierro, lista y árbol de la familia
  porch_house(A, k, x, z, ry, o) { const g0 = G(k, x, z, ry, "building"), g = o.low ? k.group(0, -0.405, 0, g0) : g0; if (o.low) { g0.userData.near = true; g0.userData.air = true; g0.userData.decor = true; } /* low: el suelo del porche a ras del suyo, para rodar encima */ P12.porchHouse(A, k, g, { ...o, c: C(o, "c", 0xe8a24a), roof: C(o, "roof", 0x5c4b60), door: C(o, "door", 0xc8323a), shut: C(o, "shut", 0x2f5a7a), seed: Math.abs(seedAt(x, z)) }); },
  street_strip(A, k, x, z, ry, o) { const g = k.group(x, 0, z); g.rotation.y = ry; g.userData.decor = true; g.userData.air = true; P12.streetStrip(k, g, o); void A; },
  moving_van(A, k, x, z, ry, o) { P12.movingVan(A, k, G(k, x, z, ry, "vehicle"), { ...o, c: C(o, "c", 0xf08a2a) }); },
  bunting(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "pole"); g.userData.air = true; g.userData.decor = true; P12.bunting(A, k, g, o); },
  food_spread(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "table"); if (o.bare) g.userData.air = true /* encima de otra mesa */; nearHim(k, g, o, x, z); P12.foodSpread(k, g, o); if (o.lemonade !== undefined) { const q = k.group(o.lemonade, 0.82, 0, g); P12.lemonade(k, q); } void A; },
  neighbor_file(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "sign"); g.userData.air = true; P12.neighborFile(A, k, g, { ...o, skin: C(o, "skin", 0xa86e4a), sleeve: C(o, "sleeve", 0xa678e0) }); },
  stuff_fridge(A, k, x, z, ry, o) { const g = glows(G(k, x, z, ry, "appliance"), 2.6, 1, 0.7, "cool"); g.userData.air = true; nearHim(k, g, o, x, z); const d = P9.openFridge(A, k, g, C(o, "c", 0x9ad8d0), false, true); P12.stuffFridge(k, g, d, o); if (o.focus) { const f = k.group(o.fx ?? -0.1, o.fy ?? 1.15, 0.3, g); f.userData.dist = o.fd ?? 4.6; k.focus = f; } },
  salad_close(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "table"); g.userData.air = true; P12.saladClose(A, k, g, o); },
  record_stop(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "sign"); g.userData.air = true; P12.recordStop(A, k, g, { ...o, skin: C(o, "skin", 0xa86e4a), sleeve: C(o, "sleeve", 0xffc62e) }); },
  dj_table(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "counter"); nearHim(k, g, o, x, z); P12.djTable(A, k, g, o); },
  salad_grave(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "stone"); g.userData.air = true; nearHim(k, g, o, x, z); P12.saladGrave(A, k, g, o); },
  eulogy_page(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "sign"); g.userData.air = true; P12.eulogyPage(k, g, { ...o, skin: C(o, "skin", 0x8f5a3c), sleeve: C(o, "sleeve", 0x2a2a36) }); void A; },
  bring_list(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "sign"); g.userData.air = true; nearHim(k, g, o, x, z); P12.bringList(A, k, g, o); },
  family_tree(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "sign"); g.userData.air = true; nearHim(k, g, o, x, z); P12.familyTree(k, g, o); void A; },
  flash_cam(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); nearHim(k, g, o, x, z); P12.flashCam(A, k, g, o); },
  gary_box(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "box"); nearHim(k, g, o, x, z); P12.garyBox(k, g); void A; },
  tray_below(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "umbrella"); g.userData.air = true; g.userData.decor = true; nearHim(k, g, { near: 0, nz: 1, ...o }, x, z); P12.trayBelow(k, g, o); void A; },
  chair_canopy(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "umbrella"); g.userData.air = true; g.userData.decor = true; nearHim(k, g, { near: 0, nz: 0, ...o }, x, z); P12.chairCanopy(k, g, o); void A; },
  yard_sign(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "sign"); nearHim(k, g, o, x, z); P12.yardSign(k, g, { ...o, c: C(o, "c", 0xfffaf0) }); void A; },
  dog_leaves(A, k, x, z, ry, o) { const g = k.group(x, 0, z); g.rotation.y = ry; g.userData.kind = "animal"; g.userData.near = true; g.userData.air = true; const d = o.dir ?? 1, q = k.group(0, 0, 0, g); q.scale.set(1.35 * d, 1.35, 1.35); PS.dog(k, q, "run", C(o, "c", 0xc98a4a), C(o, "c2", 0xf6e2c0), 3); const v = k.group(0.52, 0.2, 0, q); suitcase(k, v, 0.34, 0.25, 0.13, C(o, "case", 0x3a7ad6)); v.children[0].position.y = -0.02; k.box(0.12, 0.05, 0.03, 0x5a3a1a, 0, 0.29, 0, 0.012, v);
    k.ups.push((t: number) => { const u = Math.max(0, BEAT.bt - (o.at ?? 0.25)); g.position.x = x + d * (o.v ?? 1.25) * u; v.rotation.z = 0.12 * Math.sin(t * 14); }); void A; },   // el perro, que se va con su maleta (26-12-2026: hasta él se ofende)
  tumbleweed(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); g.userData.air = true; g.userData.near = true; P12.tumbleweed(k, g, o); void A; },
  candy_cart(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "counter"); nearHim(k, g, o, x, z); P11.candyCart(A, k, g, o); },
  wash_candy(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); g.userData.air = true; P11.washCandy(k, g, o); void A; },
  melt_candy(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); g.userData.air = true; P11.meltCandy(k, g, o); void A; },
  exit_sign(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "sign"); g.userData.air = true; g.userData.decor = true; P11.exitSign(A, k, g, o); },
  milk_trophy(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "stand"); nearHim(k, g, o, x, z); P11.milkTrophy(A, k, g, o); },
  checker_flag(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "pole"); nearHim(k, g, o, x, z); P11.checkerFlag(k, g, o); void A; },
  oval_track(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "sign"); g.userData.air = true; P11.ovalTrack(A, k, g, o); },
  talk_set(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "wall"); g.userData.decor = true; g.userData.air = true; P11.talkSet(A, k, g, o); },
  bar_back(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "counter"); g.userData.decor = true; P11.barBack(A, k, g, o); },
  cap_lake(A, k, x, z, ry, o) { const g = k.group(x, 0, z); g.rotation.y = ry; g.userData.decor = true; g.userData.air = true; P11.capLake(A, k, g, o); },
  bed_front(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "bed"); g.userData.air = true; P11.bedFront(k, g, { ...o, c: C(o, "c", 0x3a7ac0) }); (o.cast as [string, number, string?, string?, string?][] ?? []).forEach(([who, dx, pose, mood, hat], i) => put(A, k, g, who, { pose: pose ?? "stand", mood: mood ?? "happy", hat: hat || undefined, fx: 0.3 + 0.3 * i }, 1, dx, o.sy ?? 0.0, -0.52)); },
  cal_page(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "sign"); g.userData.air = true; PX.calPage(A, k, g, o); },
  jeans_pop(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "sign"); g.userData.air = true; PX.jeansPop(A, k, g, { ...o, c: C(o, "c", 0xc8282e) }); },
  ham_phone(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "table"); g.userData.air = true; nearHim(k, g, o, x, z); PX.hamPhone(A, k, g, o, (q) => { roastHam(A, k, q, -0.06, 0.12, 0, 0.44); }); },
  proof_can(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); if (o.pizza) g.userData.air = true; nearHim(k, g, o, x, z); PX.proofCan(A, k, g, o); },
  door_mat(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "sign"); g.userData.air = true; PX.doorMat(A, k, g, o); },
  safe_box(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); nearHim(k, g, o, x, z); PX.safeBox(A, k, g, o); },
  flash_dog(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "animal"); g.userData.air = true; nearHim(k, g, o, x, z); const d = o.dir ?? 1, q = k.group(0, 0, 0, g); q.scale.set(1.5 * d, 1.5, 1.5); PS.dog(k, q, o.act ?? "sit", C(o, "c", 0x3a3a42), C(o, "c2", 0xc98a4a), 3); const c = k.mesh(new A.THREE.TorusGeometry(0.115, 0.024, 9, 26), 0xd6262e, 0.13, 0.5, 0, 0.01, q); c.rotation.set(Math.PI / 2, 0.5, 0); for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; k.ball(0.016, 0xf2f4f8, 0.13 + 0.132 * Math.cos(a) * 0.86, 0.5 - 0.066 * Math.cos(a), 0.132 * Math.sin(a), q); }
    if (o.beam !== false) { const b = k.group(0.34, 0.585, 0, q); PX.flashBeam(A, k, b, { dx: 0, y: 0, z: 0, dir: 1, len: o.len ?? 1.6 }); } if (o.sign !== false) { const v = k.group(-0.42 * d, 0, -0.25, g); k.box(0.05, 0.75, 0.05, 0x8a5a30, 0, 0.37, 0, 0.01, v); k.box(0.78, 0.42, 0.05, 0xffd23a, 0, 0.92, 0.02, 0.03, v); const l = A.label(k, ["GUARD", "DOG"], 0.68, 0.36, "#ffd23a", "#1d1d22", 0, 0, 0); if (l) { l.removeFromParent(); l.position.set(0, 0.92, 0.05); v.add(l); } } },
  dogs_run(A, k, x, z, ry, o) { const g = k.group(x, 0, z); g.rotation.y = ry; g.userData.kind = "crowd"; g.userData.near = true; g.userData.air = true; const D = [[0xc98a4a, 0xf6e2c0], [0xf2ede2, 0xffffff], [0x6a4630, 0xd8a878], [0x3a3a42, 0xe8e2d8]], n = o.n ?? 4, v = o.v ?? 3.1, L = n * 1.55; for (let i = 0; i < n; i++) { const q = k.group(0, 0, -0.55 - 0.42 * (i % 2), g), e = k.group(0, 0, 0, q); e.scale.setScalar(1.25); PS.dog(k, e, "run", D[i % 4][0], D[i % 4][1], i); const c = k.mesh(new A.THREE.TorusGeometry(0.115, 0.022, 8, 24), [0xd6262e, 0x2a6ad6, 0xffc83a, 0x3a9a4a][i % 4], 0.33, 0.52, 0, 0.008, e); c.rotation.set(0, Math.PI / 2, 0.4); k.ups.push((t: number) => { q.position.x = ((t * v + i * 1.55) % L) - L / 2; }); } },   // los perros cruzan al galope por detrás de él (26-12-2026: «the other dogs run»)
  toss(A, k, x, z, ry, o) { const g = k.group(x, 0, z); g.rotation.y = ry; g.userData.kind = "prop"; g.userData.air = true; nearHim(k, g, { near: 0.001, ...o }, x, z); const b = k.ball(o.r ?? 0.085, C(o, "c", 0xd8f23a), 0, 0, 0, g), s = k.mesh(new A.THREE.TorusGeometry((o.r ?? 0.085) * 0.98, 0.009, 6, 24), 0xffffff, 0, 0, 0, 0, b); s.rotation.x = 0.7; const x0 = o.x0 ?? 1.0, x1 = o.x1 ?? 0.15, y0 = o.y0 ?? 1.0, y1 = o.y1 ?? 1.3, T0 = o.at ?? 0.3, T = o.T ?? 0.55; k.ups.push((t: number) => { const u = Math.min(1, Math.max(0, (BEAT.bt - T0) / T)); b.position.set(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + (o.arc ?? 0.55) * 4 * u * (1 - u), 0.35); b.rotation.z = -t * 9; }); },   // la pelota que le tiran, por el aire
  vault_round(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "wall"); g.userData.decor = true; g.userData.air = true; PX.vaultRound(A, k, g, o); },
  lasers(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "fence"); g.userData.air = true; g.userData.decor = true; PX.lasers(A, k, g, o); },
  pizza_case(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); nearHim(k, g, o, x, z); PX.pizzaCase(A, k, g, o); },
  gold_pile(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "pile"); nearHim(k, g, o, x, z); PX.goldPile(A, k, g, o); },
  nice_pizza(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "table"); nearHim(k, g, o, x, z); PX.nicePizza(A, k, g, o); },
  grill09(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); nearHim(k, g, o, x, z); PX.grill09(A, k, g, o); },
  polaroid(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "sign"); g.userData.air = true; const q = PX.polaroid(A, k, g, { ...o, sky: C(o, "sky", 0x8ad0f0), ground: o.ground === false ? false : C(o, "ground", 0x7cc95a) }); photoOf(A, k, q, o, 0.46, -0.66, 0.5); },
  lawn_mower(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); nearHim(k, g, o, x, z); PX.lawnMower(A, k, g, o); },
  ceiling_tail(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "sign"); g.userData.air = true; PX.ceilingTail(A, k, g, o); },
  wash_basin(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "counter"); nearHim(k, g, o, x, z); PX.washBasin(A, k, g, { ...o, c: C(o, "c", 0x6f8fb0) }); },
  paper_line(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); g.userData.air = true; PX.paperLine(A, k, g, o); },
  gold_can(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); nearHim(k, g, o, x, z); PX.goldCan(A, k, g, o); },
  triple_suit(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "mascot"); nearHim(k, g, o, x, z); PX.tripleSuit(A, k, g, o); },
  goose(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "mascot"); nearHim(k, g, o, x, z); PX.goose(k, g, 0, 0, 0, o.s ?? 1, o.i ?? seedAt(x, z)); void A; },
  geese_hr(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "table"); g.userData.air = true; nearHim(k, g, o, x, z); PX.geeseHR(A, k, g, o); },
  bear_ceo(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "mascot"); nearHim(k, g, o, x, z); PX.bearCeo(A, k, g, o); },
  pancakes(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "sign"); g.userData.air = true; PX.pancakePlate(A, k, g, o); },
  // con `hang` se tumba él, a lo largo y con los pies por fuera (de perfil, un pelo girada); de adorno, a tres cuartos y con el morro hacia el centro del plano
  car_bed(A, k, x, z, ry, o) { const g = G(k, x, z, o.hang ? 0 : ry + (x > 0.6 ? Math.PI + 0.62 : -0.62), "bed"); if (o.hang) g.userData.along = 0.72 + o.hang; PX.carBed(A, k, g, { ...o, c: C(o, "c", 0xd6262e) }); },
  nine_feet(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "rug"); g.userData.decor = true; nearHim(k, g, o, x, z); PX.nineFeet(A, k, g, o); },
  sad_bank(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "mascot"); nearHim(k, g, o, x, z); PX.sadBank(A, k, g, o); },
  boot_row(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); nearHim(k, g, o, x, z); PX.bootRow(A, k, g, o); },
  veg_plates(A, k, x, z, ry, o) { const g = k.group(x, 0, z); g.rotation.y = ry; g.userData.air = true; PX.vegPlates(k, g, o); void A; },
  usa_map(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "sign"); g.userData.air = true; PX.usaMap(A, k, g, o); },
  box_mansion(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "building"); nearHim(k, g, o, x, z); PX.boxMansion(A, k, g, o); if (o.who) put(A, k, g, String(o.who), { pose: o.pose ?? "wave", mood: o.mood ?? "happy", fx: 0.6 }, (o.s ?? 1) * (o.ws ?? 0.62), -0.13 * (o.s ?? 1), (o.wy ?? 0.1) * (o.s ?? 1), 0.02); },
  mega_sweater(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "crowd"); g.userData.air = true; nearHim(k, g, { near: 0, nz: 0, ...o }, x, z); PX.megaSweater(A, k, g, o); (o.cast as [string, number, string?][] ?? []).forEach(([who, dx, mood], i) => put(A, k, g, who, { pose: "stand", mood: mood ?? "happy", talk: !!o.sing, fx: 0.2 + 0.15 * i }, 1, dx, 0, -0.04 * (i % 2))); },
  garbage_truck(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "vehicle"); g.userData.air = true; nearHim(k, g, o, x, z); const it = (o.items ?? []) as string[]; PX.garbageTruck(A, k, g, { ...o, eat: it.length }, (q, i) => { const w = it[i]; if (w === "ham") roastHam(A, k, q, 0, 0.3, 0, 0.34); else if (w === "box") PX.boxMansion(A, k, q, { s: 0.62 }); else if (w === "bag") PO.trashBags(k, q, { n: 1 }); else put(A, k, q, w, { pose: "panic", mood: "scared", fx: 0.4 }, 0.95); }); },
  trash_mountain(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "pile"); g.userData.big = true; PX.trashMountain(A, k, g, { ...o, seed: o.seed ?? 1 + Math.abs(seedAt(x, z) % 9) }); },
  truck_cab(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "room"); g.userData.decor = true; g.userData.air = true; g.userData.near = true; /* quien conduce no es «un mueble pegado a la espalda»: no se quita */ PX.truckCab(A, k, g, o); if (o.who) { const m = put(A, k, g, String(o.who), { pose: "sit", mood: o.mood ?? "happy", talk: false, fx: 0.4 }, 1, o.sx ?? 0.75, 0.16, 0.0); if (m && o.turn !== undefined) k.ups.push(() => { const u = Math.min(1, Math.max(0, (BEAT.bt - o.turn) / 0.55)), e = u * u * (3 - 2 * u); m.q.rotation.y = Math.PI * (1 - e); }); } },
  hole_wall(A, k, x, z, ry, o) { const g = k.group(x, 0, z); g.rotation.y = ry; g.userData.kind = "wall"; g.userData.decor = true; g.userData.air = true; nearHim(k, g, o, x, z); PX.holeWall(k, g, { ...o, c: C(o, "c", 0xe8d8b8) }); void A; },
  hole_tunnel(A, k, x, z, ry, o) { const g = k.group(x, 0, z); g.rotation.y = ry; g.userData.kind = "wall"; g.userData.decor = true; g.userData.air = true; PX.holeTunnel(k, g, o); const zb = o.zb ?? -29; (["brother", "mocker"] as const).forEach((w, i) => put(A, k, g, w, { pose: i ? "cheer" : "wave", mood: "happy", fx: 0.3 + 0.2 * i }, 1, (i - 0.5) * 0.84, 0, zb - 0.2 * i)); const gl = k.box(16, 8, 0.1, 0xffd890, 0, 4, zb - 2.5, 0.01, g); gl.material = A.T(0xffd890, 0.5); },
  line_map(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "sign"); g.userData.air = true; PX.lineMap(A, k, g, o); },
  lake_bottom(A, k, x, z, ry, o) { const g = k.group(x, 0, z); g.rotation.y = ry; g.userData.decor = true; g.userData.air = true; PX.lakeBottom(A, k, g, o); },
  straight_line(A, k, x, z, ry, o) { const g = k.group(x, 0, z); g.rotation.y = ry; g.userData.decor = true; g.userData.air = true; nearHim(k, g, o, x, z); PX.straightLine(k, g, { ...o, c: C(o, "c", 0xffffff) }); void A; },
  kennels(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "fence"); g.userData.decor = true; PX.kennels(A, k, g, o); const n = o.n ?? 3, D = [[0xc98a4a, 0xf6e2c0], [0xf2ede2, 0xffffff], [0x6a4630, 0xd8a878]]; for (let i = 0; i < n; i++) if (i !== o.openAt) { const q = k.group(-n * 0.71 + (i + 0.5) * 1.42 - 0.08, 0, -0.52, g); PS.dog(k, q, "sit", D[i % 3][0], D[i % 3][1], i + 2); } },
  fight_cloud(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "mascot"); g.userData.air = true; nearHim(k, g, o, x, z); PX.fightCloud(A, k, g, o); },
  dog_ring(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "fence"); g.userData.decor = true; PX.dogShowRing(A, k, g, o); },
  lunch_box(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "table"); nearHim(k, g, o, x, z); PX.lunchBox(A, k, g, o); },
  vet_chart(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "sign"); g.userData.air = true; PX.vetChart(A, k, g, o); },
  lid_shelf(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "shelf"); PX.lidShelf(A, k, g, o); },
  cork_board(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "sign"); g.userData.air = true; const F = PX.corkBoard(A, k, g, o); ((o.photos ?? []) as O[]).forEach((ph, i) => { if (F[i]) photoOf(A, k, F[i], ph, 0.3, -0.28, 0.25); }); },
  flying_chairs(A, k, x, z, ry, o) { const g = k.group(x, 0, z); g.rotation.y = ry; g.userData.air = true; g.userData.decor = true; PX.flyingChairs(k, g, o); void A; },
  two_cakes(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "table"); nearHim(k, g, o, x, z); PX.twoCakes(A, k, g, o); },
  fish_pond(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); nearHim(k, g, o, x, z); PX.fishPond(A, k, g, o); },
  sketch_board(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "sign"); g.userData.air = true; nearHim(k, g, o, x, z); PX.sketchBoard(A, k, g, o); },
  sad_bucket(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "mascot"); g.userData.air = !!o.tape; nearHim(k, g, o, x, z); PX.sadBucket(A, k, g, o); },
  bad_wheel(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "sign"); g.userData.air = true; PX.badWheel(A, k, g, o); },
  milk_fridge(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "appliance"); nearHim(k, g, o, x, z); PX.milkFridge(A, k, g, o); },
  thought(A, k, x, z, ry, o) { const g = k.group(x, 0, z); g.rotation.y = ry; g.userData.air = true; g.userData.kind = "bubble"; nearHim(k, g, o, x, z); PX.thoughtBubble(A, k, g, o); },   // bocadillo de pensamiento de quien está en el sitio
  can_pyramid(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "pile"); if (o.crash !== undefined) g.userData.air = true; nearHim(k, g, o, x, z); PX.canPyramid(A, k, g, o); },
  // ---- vídeos del 25-12-2026 (Pieces4.ts): vela regalada, tornillo que sobra, cafetería que se empuja, picante, puerta sujeta, vecino sin nombre,
  // enchufe del planeta, gato que tira cosas, pesquero y celda, maleta con una libra de más y autoservicio sin coche
  // ---- repaso plano a plano del 25-12-2026 (Pieces5.ts): lo que se decía y no se veía
  screw_row(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); g.userData.air = true; nearHim(k, g, o, x, z); P5.screwRow(k, g, o); void A; },
  sunrise(A, k, x, z, ry, o) { const F = Math.max(1, 236 / Math.max(20, Math.hypot(x, z))), g = k.group(x * F, 0, z * F); g.scale.setScalar(F); g.rotation.y = ry;   // detrás de los cerros (están a 150–220 m) y del mismo tamaño a la vista: salía delante de ellos (26-12-2026)
    g.userData.air = true; g.userData.decor = true; P5.sunrise(k, g, o); void A; },
  house_fall(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "building"); g.userData.air = true; P5.houseFall(k, g, o, () => PROPS.house(A, k, 0, 0, 0, o)); },
  house_build(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "building"); g.userData.air = true; P5.houseBuild(k, g, o, () => PROPS.house(A, k, 0, 0, 0, o)); },
  open_gift(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); nearHim(k, g, o, x, z); P5.openGift(k, g, o); void A; },
  wrap_table(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "table"); nearHim(k, g, o, x, z); P5.wrapTable(k, g, o); void A; },
  tagged(A, k, x, z, ry, o) { const n0 = k.s ? k.s.children.length : 0; PROPS.actor(A, k, x, z, ry, o); const g = k.s?.children[n0]; if (g) P5.chestTag(A, k, g, o); },   // alguien del reparto con su pegatina
  ocean_window(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "sign"); g.userData.air = true; P5.oceanWindow(k, g, o); void A; },
  price_sign(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); nearHim(k, g, o, x, z); P5.saleSign(A, k, g, o); },
  date_table(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "table"); nearHim(k, g, o, x, z); P5.dateTable(k, g, o); void A; },
  candle_names(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "sign"); g.userData.air = true; PV.candleNames(A, k, g, o); },
  stink_candle(A, k, x, z, ry, o) { const g = glows(G(k, x, z, ry, "prop"), 1.3, 1, 0); nearHim(k, g, o, x, z); PV.stinkCandle(A, k, g, o); },
  kid_bike(A, k, x, z, ry, o) { const g = G(k, x, z, ry, o.apart ? "rug" : "prop"); if (o.apart) g.userData.decor = true; nearHim(k, g, o, x, z); PV.kidBike(k, g, o); void A; },
  bike_thing(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); if (o.of !== "chair") g.userData.air = true; nearHim(k, g, o, x, z); PV.bikeThing(k, g, o); void A; },
  rubble_house(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "pile"); PV.rubbleHouse(k, g, o); void A; },
  bike_box(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); nearHim(k, g, o, x, z); PV.bikeBox(A, k, g, o); },
  box_note(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "sign"); g.userData.air = true; PV.boxNote(A, k, g, o); },
  cafe(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "building"); g.userData.grip = o.grip ?? 0.74; nearHim(k, g, o, x, z); PV.cafe(A, k, g, o); },
  bulldozer(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "vehicle"); nearHim(k, g, o, x, z); PV.bulldozer(k, g); void A; },
  scroller(A, k, x, z, ry, o) { const g = k.group(x, 0, z); g.userData.air = true; g.userData.near = true; const of = String(o.of ?? "house"); if (!PROPS[of]) throw new Error(`scroller: «${of}» no existe`); PV.scroller(k, g, o, (i) => PROPS[of](A, k, 0, i % 2 ? -(o.dz ?? 1.2) : 0, ry, { ...(o.o ?? {}), ...((o.each ?? [])[i % Math.max(1, (o.each ?? []).length)] ?? {}) })); },
  lava_plate(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); g.userData.air = true; nearHim(k, g, o, x, z); PV.lavaPlate(A, k, g, o); },
  fire_stove(A, k, x, z, ry, o) { const g = glows(G(k, x, z, ry, "appliance"), 1.7, 1.2); nearHim(k, g, o, x, z); PV.fireStove(A, k, g); },
  straw_tank(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "counter"); nearHim(k, g, o, x, z); PV.strawTank(A, k, g, o); },
  fire_truck(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "vehicle"); nearHim(k, g, o, x, z); PV.fireTruck(A, k, g, o); if (o.v) k.ups.push(() => { g.position.x = x - o.v * BEAT.bt; }); },   // `v`: pasa por detrás (m/s, hacia la izquierda)
  dry_lake(A, k, x, z, ry, o) { const g = k.group(x, 0, z); g.rotation.y = ry; g.userData.decor = true; g.userData.air = true; PV.dryLake(A, k, g); void o; },
  fire_breath(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); g.userData.air = true; nearHim(k, g, { near: 0, ...o }, x, z); PV.fireBreath(A, k, g, o); },
  held_door(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "building"); nearHim(k, g, o, x, z); PV.heldDoor(A, k, g, o); },
  letter_card(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "sign"); g.userData.air = true; PV.letterCard(A, k, g, o); },
  wallet_photo(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "sign"); g.userData.air = true; const q = PV.walletPhoto(k, g, o); if (A.setActor && k.s) [["hero", -0.63, 0.12, "wave"], [String(o.who ?? "mocker"), -0.36, 0.12, "thumbs_up"]].forEach(([w, dx, z1, ps]) => { const m = k.group(dx as number, -0.42, z1 as number, q), e = A.setActor(k, w, { pose: ps, mood: "happy", fx: 0.4 }); if (!e) return; m.scale.setScalar(0.36); m.scale.z = 0.12; e.root.removeFromParent(); m.add(e.root); e.run(0); k.ups.push((t: number) => e.run(t * 0.25)); }); },
  name_sticker(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "sign"); g.userData.air = true; PV.nameSticker(A, k, g, o); },
  mega_plug(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "building"); g.userData.grip = o.grip ?? 0.7; nearHim(k, g, o, x, z); PV.megaPlug(A, k, g, o); },
  earth_lights(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "sign"); g.userData.air = true; PV.earthLights(A, k, g, o); },
  broken_stuff(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); nearHim(k, g, o, x, z); PV.brokenStuff(A, k, g); },
  cat_push(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "table"); nearHim(k, g, o, x, z); if (o.table !== false && !o.topple) { const w2 = (o.w ?? 1.5) / 2 + 0.08, falls = !o.hold && !o.roll && !o.tip && o.of !== "moon"; g.userData.star = [falls ? Math.max(-w2, (o.cx ?? -w2 + 0.5) - 0.62) : -w2, w2 + (falls ? 0.36 : 0), (o.top ?? 0.86) - 0.16, (o.top ?? 0.86) + (o.of === "moon" ? 1.36 : 1.02)]; }   /* lo que se cae, dentro del corte */ PV.catPush(A, k, g, o); if (o.cat !== false && A.setActor && k.s) { const w = o.w ?? 1.5, x0 = o.cx ?? -w / 2 + 0.42, q = k.group(x0, o.top ?? 0.86, 0.02, g), e = A.setActor(k, "cat", { pose: o.pose ?? "give", mood: o.mood ?? "smug", fx: 0.3 }); if (e) { q.scale.setScalar(o.cs ?? 1.15); q.rotation.y = o.stare ? -0.3 : 0.5; e.root.removeFromParent(); q.add(e.root); e.run(0); const go = !o.hold && !o.roll && !o.tip && !o.topple; k.ups.push((t: number) => { e.run(t); if (go) { const u = Math.min(1, Math.max(0, (BEAT.bt - (o.t0 ?? 0.55)) / 0.35)), v = u * u * (3 - 2 * u); q.position.x = x0 + (o.lunge ?? 0.2) * v; q.rotation.z = -0.1 * v; } }); } } },
  city_cat(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "mascot"); g.userData.air = true; PV.cityCat(A, k, g, o); },
  ship_deck(A, k, x, z, ry, o) { const g = k.group(x, 0, z); g.rotation.y = ry; g.userData.decor = true; g.userData.air = true; PV.shipDeck(A, k, g); void o; },
  crab(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "mascot"); nearHim(k, g, o, x, z); PV.crab(k, g, 0, 0, 0, o.s ?? 1); void A; },
  cell_bars(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "fence"); if (o.front) { g.userData.decor = true; g.userData.air = true; } PV.cellBlock(k, g); void A; },   // `front`: la reja va por delante de él (sale entre los barrotes)
  bunk(A, k, x, z, ry, o) { PV.bunk(k, G(k, x, z, ry, "bed")); void A; void o; },
  checkin_scale(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "counter"); nearHim(k, g, o, x, z); if (o.bag !== false) g.userData.star = [-1.5, Math.max(-0.45, (o.dx ?? -0.55) + 0.56), 0.5, (o.sy ?? 1.62) + 0.28]; PV.checkinScale(A, k, g, o); },
  suitcase(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); nearHim(k, g, o, x, z); PV.suitcase(k, g, 0, 0, 0, o.s ?? 1, C(o, "c", 0xe0842a), !!o.open); void A; },
  metal_gate(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); if (o.stuck) g.userData.air = true; nearHim(k, g, o, x, z); PV.metalGate(A, k, g, o); },
  plane_door(A, k, x, z, ry, o) { PV.planeDoor(k, G(k, x, z, ry, "vehicle")); void A; void o; },
  cargo_hold(A, k, x, z, ry, o) { const g = k.group(x, 0, z); g.rotation.y = ry; g.userData.air = true; PV.cargoHold(k, g); void A; void o; },
  closet_rail(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "shelf"); P5.closetRail(k, g, o); },
  granny_sea(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "crowd"); P5.grannySea(A, k, g, o); },
  split_room(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "room"); g.userData.decor = true; P5.splitRoom(k, g, { ...o, wall: C(o, "wall", 0x33415e), floor: C(o, "floor", 0x5a4a44) }); },
  order_can(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); nearHim(k, g, o, x, z); PV.orderCan(A, k, g, o); if (o.who && A.setActor && k.s) { const q = k.group(0, 0.12, 0.0, g), e = A.setActor(k, String(o.who), { pose: o.pose ?? "talk", mood: o.mood ?? "bored", prop: o.prop, hat: o.hat, talk: true, fx: 0.3 }); if (e) { q.scale.setScalar(0.9); e.root.removeFromParent(); q.add(e.root); e.root.userData.boxed = true; e.root.traverse((c: { userData: Record<string, unknown>; visible: boolean }) => { if (c.userData.armSide) c.visible = false; });   /* metido en el cubo solo asoma la cabeza: las manos y la cola atravesaban la chapa (24-12-2026) */ e.run(0); k.ups.push((t: number) => { const u = Math.min(1, BEAT.bt / 0.25); q.position.y = o.up ? 0.12 : -1.0 + 1.12 * (u < 1 ? u * (2.2 - 1.2 * u) : 1); e.run(t); }); } } },
  home_window(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "building"); nearHim(k, g, o, x, z); if (o.who) g.userData.star = o.sign ? [-1.08, 1.08, 0.3, 2.35] : [-0.92, 0.92, 0.88, 2.35]; PV.homeWindow(A, k, g, o); PV.focus(k, g, o, 1.55, 4.4, 0.0); if (o.who && A.setActor && k.s) { const q = k.group(o.wx ?? 0, o.y ?? 0.42, o.wz ?? -0.5, g), e = A.setActor(k, String(o.who), { pose: o.pose ?? "wave", mood: o.mood ?? "happy", prop: o.prop, hat: o.hat, talk: !!o.talk, fx: o.fx ?? 0.7 }); if (e) { e.root.removeFromParent(); q.add(e.root); e.run(0); k.ups.push((t: number) => e.run(t)); } } },
  giant_cat(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "building"); const m = k.group(0, 0, 0, g); const c = 0xf0943a, l = 0xfff0dc, d = 0xc86a1e; m.scale.setScalar(o.s ?? 1);   // el gato visto por alguien de un palmo: cabezón, ojos que le siguen y una pata que baja
    k.ball(1.7, c, 0, 1.5, -1.3, m).scale.set(1.15, 1.0, 1.1); const h = k.group(0, 2.5, 0.3, m); k.ball(1.35, c, 0, 0, 0, h).scale.set(1.15, 0.92, 0.9); [-1, 1].forEach((sd) => { const e = k.cyl(0, 0.48, 0.95, c, sd * 0.85, 1.2, 0, h, 4); e.rotation.z = -sd * 0.28; const ei = k.cyl(0, 0.28, 0.6, 0xf4a8a0, sd * 0.84, 1.14, 0.2, h, 4); ei.rotation.z = -sd * 0.28; k.ball(0.4, l, sd * 0.32, -0.42, 1.0, h).scale.set(1, 0.75, 0.7); [-0.12, 0.04, 0.2].forEach((q) => { const w = k.box(0.95, 0.022, 0.022, 0xffffff, sd * 1.0, -0.42 + q, 1.12, 0.004, h); w.rotation.z = sd * (q - 0.04) * 0.9; }); });
    [-0.35, 0, 0.35].forEach((q) => { const st = k.box(0.13, 0.5, 0.05, d, q, 0.95 - Math.abs(q) * 0.3, 0.92, 0.04, h); st.rotation.x = -0.5; }); const pu: O[] = []; [-1, 1].forEach((sd) => { k.ball(0.36, 0xd8f05a, sd * 0.5, 0.18, 0.98, h).scale.set(1, 1.05, 0.5); const p = k.ball(0.2, 0x14140f, sd * 0.5, 0.18, 1.16, h); p.scale.set(0.6, 1.2, 0.35); pu.push(p); }); k.ball(0.12, 0xe8706a, 0, -0.2, 1.32, h).scale.set(1.2, 0.8, 0.8); k.box(0.6, 0.05, 0.05, 0x5a2a1a, 0, -0.62, 1.22, 0.02, h);
    const pw = k.group(1.25, 0, 1.15, m); k.cyl(0.4, 0.46, 1.5, c, 0, 0.85, -0.25, pw, 18); k.ball(0.5, l, 0, 0.32, 0.05, pw).scale.set(1.05, 0.62, 1.15); [-0.24, 0, 0.24].forEach((q) => k.ball(0.17, l, q, 0.25, 0.5, pw)); const pw2 = k.group(-1.25, 0, 1.0, m); k.cyl(0.4, 0.46, 1.5, c, 0, 0.75, -0.25, pw2, 18); k.ball(0.5, l, 0, 0.3, 0.05, pw2).scale.set(1.05, 0.6, 1.15);
    k.ups.push((t: number) => { const q = Math.max(-0.12, Math.min(0.12, (BEAT.x - x) * 0.08)); pu.forEach((p, i) => { p.position.x = (i ? 1 : -1) * 0.5 + q; }); h.rotation.z = 0.07 * Math.sin(t * 1.3); pw.position.y = 0.55 * Math.max(0, Math.sin(t * 3.2)); }); if (o.focus) { const f = k.group(0, 3.3, 1, g); f.userData.dist = 7; k.focus = f; } },
  sock_guy(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "mascot"); nearHim(k, g, o, x, z); const s = o.s ?? 1, m = k.group(0, 0, 0, g); m.scale.setScalar(s); const c = C(o, "c", 0xf4a0c0), st = C(o, "st", 0xffffff);   // calcetín perdido con cara; bride = novia con velo
    k.cyl(0.24, 0.27, 0.95, c, 0, 0.62, 0, m, 22); k.ball(0.28, c, 0.06, 0.2, 0.08, m).scale.set(1.35, 0.72, 1); [0.5, 0.72, 0.94].forEach((y) => k.cyl(0.262, 0.262, 0.07, st, 0, y, 0, m, 22)); k.cyl(0.27, 0.26, 0.13, st, 0, 1.13, 0, m, 22); [-1, 1].forEach((sd) => { const w = k.ball(0.085, 0xffffff, sd * 0.1, 0.84, 0.23, m); w.scale.set(1, 1.15, 0.5); k.ball(0.038, 0x1d1d22, sd * 0.095, 0.835, 0.275, m); if (o.bride) [0, 1, 2].forEach((i) => { const e = k.box(0.014, 0.06, 0.012, 0x1d1d22, sd * (0.07 + i * 0.04), 0.955, 0.25, 0.002, m); e.rotation.z = -sd * (0.1 + i * 0.3); }); });
    const mo = k.mesh(new A.THREE.TorusGeometry(0.07, 0.016, 6, 12, Math.PI), 0x7a1a2a, 0, 0.68, 0.265, 0.003, m); mo.rotation.z = Math.PI; if (o.bride) { const v = k.box(0.6, 0.75, 0.03, 0xffffff, 0, 0.9, -0.28, 0.04, m); (v.material as O) = (v.material as O).clone(); (v.material as O).transparent = true; (v.material as O).opacity = 0.75; [-0.13, 0, 0.13].forEach((q, i) => k.ball(0.06, [0xff5a8a, 0xffffff, 0xffd23a][i], q, 1.22, 0.1, m)); }
    if (o.hat) { k.cyl(0.2, 0.2, 0.24, 0x1d1d22, 0, 1.32, 0, m, 18); k.cyl(0.32, 0.32, 0.03, 0x1d1d22, 0, 1.2, 0, m, 22); } const p0 = (Math.abs(x * 3.7) % 1) * 6; k.ups.push((t: number) => { m.rotation.z = 0.09 * Math.sin(t * 2.4 + p0); m.position.y = 0.05 * Math.abs(Math.sin(t * 3.1 + p0)); }); },
  lint_mayor(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "mascot"); nearHim(k, g, o, x, z); const s = o.s ?? 1, m = k.group(0, 0, 0, g); m.scale.setScalar(s); const c = 0xb4b0c4;   // el alcalde de pelusa: chistera, banda y mostacho
    for (let i = 0; i < 26; i++) { const a = i * 2.4, y = -0.9 + (i / 25) * 1.8, r = Math.sqrt(Math.max(0.05, 1 - y * y)) * 0.42; k.ball(0.2 + 0.05 * (i % 3), i % 4 ? c : 0xc8c4d4, Math.cos(a) * r, 0.68 + y * 0.48, Math.sin(a) * r * 0.85, m); } k.ball(0.45, c, 0, 0.68, 0, m);
    [-1, 1].forEach((sd) => { const w = k.ball(0.11, 0xffffff, sd * 0.14, 0.9, 0.52, m); w.scale.set(1, 1.15, 0.5); k.ball(0.048, 0x1d1d22, sd * 0.13, 0.895, 0.585, m); const b = k.box(0.24, 0.07, 0.07, 0xf4f4f2, sd * 0.11, 0.7, 0.6, 0.03, m); b.rotation.z = sd * -0.3; const e = k.box(0.16, 0.05, 0.05, 0xf4f4f2, sd * 0.15, 1.07, 0.52, 0.02, m); e.rotation.z = sd * 0.2; }); const sh = k.box(1.3, 0.16, 0.04, 0xd6262e, 0, 0.44, 0.6, 0.01, m); sh.rotation.z = 0.35; const l = A.label(k, ["MAYOR"], 0.62, 0.13, "#d6262e", "#ffffff", 0, 0, 0); if (l) { l.removeFromParent(); l.position.set(0, 0.44, 0.625); l.rotation.z = 0.35; m.add(l); }
    k.cyl(0.24, 0.24, 0.36, 0x1d1d22, 0, 1.42, 0, m, 20); k.cyl(0.245, 0.245, 0.07, 0xd6262e, 0, 1.29, 0, m, 20); k.cyl(0.4, 0.4, 0.04, 0x1d1d22, 0, 1.24, 0, m, 24); k.ups.push((t: number) => { m.scale.set(s * (1 + 0.02 * Math.sin(t * 2.6)), s * (1 - 0.02 * Math.sin(t * 2.6)), s); m.rotation.z = 0.04 * Math.sin(t * 1.7); }); },
  giant_vacuum(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "building"); const m = k.group(0, 0, 0, g); k.box(5.0, 1.1, 1.7, 0xc8202c, 0, 0.62, 0, 0.3, m); k.box(4.6, 0.42, 0.3, 0x14141a, 0, 0.28, 0.82, 0.08, m); [-1.9, 1.9].forEach((q) => { const w = k.cyl(0.4, 0.4, 0.3, 0x2a2a30, q, 0.4, 0.5, m, 20); w.rotation.z = Math.PI / 2; }); [-0.9, 0.9].forEach((q) => { k.ball(0.26, 0xfff3b0, q, 0.85, 0.82, m).scale.z = 0.4; }); const tb = k.cyl(0.42, 0.42, 5, 0x3a3f4a, 0, 3.2, -1.2, m, 20); tb.rotation.x = -0.42; const bag = k.ball(1.3, 0x8a1a24, 0, 5.4, -2.5, m); bag.scale.y = 1.6;   // el morro de la aspiradora de su madre, enorme
    const P = [...Array(18)].map((_, i) => { const q = k.ball(0.07 + 0.03 * (i % 3), i % 2 ? 0xb4b0c4 : 0xe8d8a0, 0, 0, 0, m); q.userData.air = true; return q; }); k.ups.push((t: number) => { m.position.x = 0.03 * Math.sin(t * 43); m.position.y = 0.02 * Math.abs(Math.sin(t * 37)); P.forEach((q, i) => { const u = (t * 1.6 + i / 18) % 1; q.position.set(((i * 1.7) % 5 - 2.5) * (1 - 0.5 * u), 0.15 + 0.7 * (1 - u) * ((i % 4) / 4), 0.9 + 1.6 * (1 - u)); }); }); },
  crumbs(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "litter"); g.userData.decor = true; [[-0.5, 0.2, 0xf2a02a], [0.5, -0.1, 0xf2a02a], [0.1, 0.35, 0xe8c060]].forEach(([dx, dz, c], i) => { const q = k.cyl(0.34, 0.34, 0.05, c, dx, 0.1 + i * 0.05, dz, g, 18); q.rotation.set(0.35, 0, 0.25 * (i - 1)); }); const co = k.cyl(0.42, 0.42, 0.07, 0xc88a4a, 1.3, 0.42, -0.1, g, 28); co.rotation.x = Math.PI / 2; k.cyl(0.33, 0.33, 0.075, 0xb87a3a, 1.3, 0.42, -0.1, g, 28).rotation.x = Math.PI / 2; void o; },
  fruitcake_guy(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "mascot"); nearHim(k, g, o, x, z); const s = o.s ?? 1, m = k.group(0, 0, 0, g); m.scale.setScalar(s); if (o.y) m.position.y = o.y;   // pastel de frutas con cara: quien miente sobre un regalo (24-12-2026). gran | mom | dad | kid | cop
    const b = k.group(0, 0, 0, m); k.cyl(0.46, 0.5, 0.78, 0x7a3e1c, 0, 0.4, 0, b, 30); k.cyl(0.47, 0.465, 0.1, 0xfff0dc, 0, 0.8, 0, b, 30); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; k.ball(0.09, 0xfff0dc, Math.cos(a) * 0.43, 0.74 - 0.05 * (i % 2), Math.sin(a) * 0.43, b).scale.set(1, 1.3, 1); } for (let i = 0; i < 16; i++) { const a = i * 2.4 + 0.9, y = 0.12 + ((i * 7) % 11) / 11 * 0.5; if (Math.sin(a) > 0.55 && y > 0.25) continue; k.ball(0.055, [0xd6262e, 0x2ab04a, 0xffc02a][i % 3], Math.cos(a) * 0.475, y, Math.sin(a) * 0.475, b); } [0, 1, 2, 3, 4].forEach((i) => k.ball(0.075, [0xd6262e, 0x2ab04a, 0xffc02a][i % 3], 0.25 * Math.cos(i * 1.26), 0.88, 0.25 * Math.sin(i * 1.26), b));
    [-1, 1].forEach((sd) => { const w = k.ball(0.105, 0xffffff, sd * 0.15, 0.5, 0.46, b); w.scale.set(1, 1.15, 0.5); k.ball(0.045, 0x1d1d22, sd * 0.145, 0.49, 0.52, b); const e = k.box(0.17, 0.04, 0.04, 0x3a1a0a, sd * 0.15, 0.66, 0.48, 0.012, b); e.rotation.z = -sd * 0.35; k.cyl(0.04, 0.04, 0.3, 0x5a2c12, sd * 0.2, -0.0, 0, b, 8).position.y = 0.02; }); const mo = k.ball(0.085, 0x3a120a, 0, 0.29, 0.475, b); mo.scale.set(1.1, 0.9, 0.4);
    const w0 = String(o.who ?? ""); if (w0 === "gran") { k.ball(0.2, 0xe8e8ec, 0, 1.1, -0.02, b); k.ball(0.3, 0xe8e8ec, 0, 0.94, -0.06, b).scale.y = 0.6; } if (w0 === "mom") { [-1, 1].forEach((sd) => { const q = k.cyl(0, 0.13, 0.24, 0xff6ab4, sd * 0.14, 0.98, 0.1, b, 12); q.rotation.z = sd * 1.4; }); k.ball(0.06, 0xff3a94, 0, 0.98, 0.12, b); } if (w0 === "mayor") { k.cyl(0.25, 0.25, 0.36, 0x1d1d22, 0, 1.08, 0, b, 22); k.cyl(0.255, 0.255, 0.07, 0xd6262e, 0, 0.95, 0, b, 22); k.cyl(0.42, 0.42, 0.04, 0x1d1d22, 0, 0.9, 0, b, 24); const tl = A.label(k, ["MAYOR"], 0.5, 0.12, "#d6262e", "#ffffff", 0, 0, 0); if (tl) { tl.removeFromParent(); tl.position.set(0, 0.12, 0.505); b.add(tl); } }
    if (w0 === "gran" || w0 === "dad" || w0 === "mom" || w0 === "mayor") [-1, 1].forEach((sd) => k.mesh(new A.THREE.TorusGeometry(0.13, 0.018, 8, 22), 0x2a2a30, sd * 0.15, 0.5, 0.54, 0.003, b)); if (w0 === "dad") { const st = k.box(0.3, 0.07, 0.05, 0x4a4e58, 0, 0.37, 0.5, 0.03, b); void st; } if (w0 === "kid") { k.ball(0.33, 0x2a5ad0, 0, 0.92, 0, b).scale.y = 0.55; k.box(0.36, 0.04, 0.26, 0x2a5ad0, 0, 0.9, 0.36, 0.02, b); } if (w0 === "cop") { k.cyl(0.36, 0.33, 0.16, 0x1a2444, 0, 0.98, 0, b, 22); k.box(0.4, 0.04, 0.2, 0x14141a, 0, 0.9, 0.36, 0.02, b); k.ball(0.06, 0xffd23a, 0, 1.0, 0.35, b); }
    if (o.poof) { const P = [...Array(9)].map((_, i) => { const q = k.ball(0.28, 0xffffff, 0, 0, 0, g); q.userData.i = i; q.userData.air = true; return q; }); k.ups.push(() => { const u = Math.min(1, BEAT.bt / 0.32); P.forEach((q, i) => { const a = i * 0.7; q.visible = u < 1; q.position.set(Math.cos(a) * (0.2 + 0.75 * u), 0.55 + 0.45 * Math.sin(i * 2.1) + 0.3 * u, 0.3 + 0.2 * Math.sin(a)); q.scale.setScalar(Math.max(0.01, 1.15 * (1 - u))); }); const sp = 1 + 0.35 * Math.exp(-BEAT.bt * 5) * Math.sin(BEAT.bt * 22); m.scale.set(s / Math.sqrt(sp), s * sp, s / Math.sqrt(sp)); }); }
    const p0 = (Math.abs(x * 3.7 + z) % 1) * 6; k.ups.push((t: number) => { b.rotation.z = 0.05 * Math.sin(t * 2.1 + p0); mo.scale.y = 0.6 + 0.4 * Math.abs(Math.sin(t * 3 + p0)); }); if (o.focus) { const f = k.group(0, (o.y ?? 0) + 0.6 * s, 0.3, g); f.userData.dist = 2.8 * s; k.focus = f; } },
/** PERSONAJE DE VERDAD DENTRO DEL SITIO (24-12-2026): el mismo cuerpo, cara y gestos que los protagonistas, haciendo su pose en bucle. Para quien
   *  duerme en el sofá, espera sentado, mira o vigila: nada de personajes hechos con bolas y cajas. `who`: santa, dad, mom, grandma, brother,
   *  sister, cop, boss, doctor, cashier, dog, cat…; `pose` y `mood`, los de los beats; `y` = altura del asiento o la cama; `ry` = hacia dónde mira. */
  // ---- la moneda que se cae (Pieces13.ts, 26-12-2026)
  curb_street(A, k, x, z, ry, o) { const g = k.group(x, 0, z); g.rotation.y = ry; g.userData.decor = true; g.userData.air = true; PM13.curbStreet(k, g, o); void A; },
  park_meter(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "pole"); nearHim(k, g, o, x, z); g.userData.near = true; const q = k.group(0, o.y ?? 0, 0, g); if (o.s) q.scale.setScalar(o.s); if (o.rz) q.rotation.z = o.rz; PM13.parkMeter(A, k, q, { ...o, c: C(o, "c", 0x2f74c0) }); },
  /** El protagonista junto al parquímetro cuando se le escapa la moneda: salta y se le queda en la gorra. `seq` como en `actor`. */
  coin_drop(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "mascot"); g.userData.air = true; g.userData.near = true; const q = k.group(0, 0, 0, g), seq = o.seq ?? [{ t: 0, pose: "panic", mood: "shock" }], e = A.setActor?.(k, "hero", { ...o, seq, fx: 0.5 }); if (!e) return; e.root.removeFromParent(); q.add(e.root); play(k, g, q, e, x, z, ry, { ...o, seq }); PM13.coinHop(k, g, e.root, o); },
  quarter_big(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "statue"); g.userData.air = true; g.userData.near = true; PM13.quarterBig(k, g, o); PV.focus(k, g, o, o.y ?? 1.42, 3.0, 0.1); void A; },
  pit(A, k, x, z, ry, o) { const g = k.group(x, 0, z); g.rotation.y = ry; g.userData.decor = true; g.userData.air = true; PM13.pit(k, g, { ...o, chunks: o.chunks === false ? 0 : C(o, "chunks", 0xc9c4ba) }); void A; },
  dirt_spray(A, k, x, z, ry, o) { const g = k.group(x, 0, z); g.rotation.y = ry; g.userData.decor = true; g.userData.air = true; PM13.dirtSpray(k, g, o); void A; },
  sink_car(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "vehicle"); g.userData.air = true; g.userData.near = true; PM13.sinkCar(k, g, { ...o, c: C(o, "c", 0xd6262e) }); void A; },
  dig_city(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "statue"); g.userData.air = true; g.userData.near = true; PM13.digCity(k, g, o); void A; },
  ohio_pit(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "statue"); g.userData.air = true; g.userData.near = true; PM13.ohioPit(A, k, g, o); },
  oil_gush(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "statue"); g.userData.air = true; g.userData.near = true; PM13.oilGush(A, k, g, o); },
  socket_pile(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "pile"); g.userData.air = true; g.userData.near = true; PM13.socketPile(k, g, o); void A; },
  socket(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); g.userData.air = true; g.userData.near = true; const q = PM13.socket10(k, g, o.s ?? 0.5, 0, o.y ?? 0.3, 0, 0xe6ebf2, true, 0.016); q.rotation.set(o.rx ?? -0.2, o.yaw ?? -0.3, 0); void A; },
  shovel_stand(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "stall"); nearHim(k, g, o, x, z); g.userData.near = true; PM13.shovelStand(k, g, o); PV.focus(k, g, o, 0.5, 2.6, 0.4); void A; },
  earth_shaft(A, k, x, z, ry, o) { const g = k.group(x, 0, z); g.rotation.y = ry; g.userData.air = true; g.userData.decor = true; PM13.earthShaft(A, k, g, o); },
  kangaroo(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "animal"); nearHim(k, g, o, x, z); g.userData.air = true; g.userData.near = true; PM13.kangaroo(k, g, o); void A; },
  oz_sign(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "sign"); g.userData.near = true; PM13.ozSign(k, g, o); void A; },
  big_bone(A, k, x, z, ry, o) { const g = k.group(x, 0, z); g.rotation.y = ry; g.userData.air = true; g.userData.decor = true; g.userData.near = true; PM13.bigBone(k, g, o); if (o.gox) k.ups.push(() => { g.position.x = x + o.gox * BEAT.bt; }); void A; },
  red_circle(A, k, x, z, ry, o) { const g = k.group(x, 0, z); g.rotation.y = ry; g.userData.air = true; g.userData.decor = true; g.userData.near = true; PM13.redCircle(k, g, o, o.coin ? k.s : undefined); void A; },
  dirt_pile(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "pile"); g.userData.near = true; g.userData.air = true; PM13.dirtPile(k, g, o); void A; },
  grandpa_box(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "box"); g.userData.near = true; g.userData.air = true; PM13.grandpaBox(k, g, o); void A; },
  /** La excavadora trabajando: la pluma sube y baja y el cazo muerde. */
  hoe_works(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "vehicle"); g.userData.near = true; g.userData.air = true; PC.excavator(k, g, o); const at = (p: O, X: number, Y: number) => p.children.find((c: O) => !c.isMesh && Math.abs(c.position.x - X) < 0.01 && Math.abs(c.position.y - Y) < 0.01), arm = at(g, 0.62, 1.12), bk = arm && at(arm, 2.54, 0.16); if (!arm || !bk) return; k.ups.push((t: number) => { const w = (t + (o.ph ?? 0)) * (o.v ?? 3.2); arm.rotation.z = 0.1 + 0.3 * Math.sin(w); arm.rotation.y = 0.22 * Math.sin(w * 0.5); bk.rotation.z = 0.45 * Math.sin(w + 1.3); }); void A; },
  /** Destellos de dibujo alrededor de un punto (`y`, `r`): lo que brilla. */
  glints(A, k, x, z, ry, o) { const g = k.group(x, o.y ?? 1.2, z); g.rotation.y = ry; Object.assign(g.userData, { air: true, decor: true, near: true }); const L = [...Array(o.n ?? 3)].map((_, i) => PM13.glint(k, g, (o.s ?? 0.07) * (1 - 0.18 * i), (o.r ?? 0.05) * Math.cos(i * 2.2 + 0.6) * (i ? 1.6 : 0.4), (o.r ?? 0.05) * Math.sin(i * 2.2 + 0.6) * (i ? 1.6 : 0.4), 0.02 * i, o.c ?? 0xffffff)); k.ups.push((t: number) => L.forEach((m, i) => { const v = (t * 1.25 + i * 0.37) % 1; m.scale.setScalar(Math.max(0.001, Math.sin(v * Math.PI) ** 2)); m.rotation.z = v * 0.9; })); if (o.coin && k.s) { let at: O | null = null; const V = new A.THREE.Vector3(); k.ups.push(() => { if (!at) { let best = 4; const G0 = g.getWorldPosition(new A.THREE.Vector3()); k.s.traverse((m: O) => { if (!m.userData.capCoin) return; const d = m.getWorldPosition(V).distanceTo(G0); if (d < best) { best = d; at = m; } }); } if (at) { at.getWorldPosition(V); (g.parent ?? k.s).worldToLocal(V); g.position.set(V.x + 0.03, V.y + 0.02, V.z + 0.06); } }); } /* coin: pegados a la moneda de su gorra */ void A; },
  gold_flag(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "pole"); g.userData.near = true; PM13.goldFlag(k, g); void A; void o; },
  /** Las piernas de alguien que sale del suelo cabeza abajo, pataleando (`who`, por defecto él). `up`: cuánto asoma. */
  legs_out(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "mascot"); g.userData.air = true; g.userData.near = true; const q = k.group(0, 0, 0, g), r = k.group(0, 0, 0, q); r.rotation.z = Math.PI; const e = A.setActor?.(k, String(o.who ?? "hero"), { pose: "run", mood: "shock", fx: 0.5 }); if (!e) return; e.root.removeFromParent(); r.add(e.root); e.run(0); k.ups.push((t: number) => { const u = Math.max(0, BEAT.bt - (o.at ?? 0)), p = 1 - Math.exp(-u * 9) * Math.cos(u * 15); r.position.y = -0.2 + ((o.up ?? 0.95) + 0.2) * p; r.rotation.y = 0.35 * Math.sin(t * 7); r.rotation.z = Math.PI + 0.08 * Math.sin(t * 9); e.run(t); }); },
  // ---- la novia del compañero de piso (26-12-2026, Pieces14.ts)
  flat_house(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "building"); g.userData.air = true; g.userData.near = true; PM14.flatHouse(A, k, g, o); },
  wave_words(A, k, x, z, ry, o) { const g = k.group(x, o.y ?? 0, z); g.rotation.y = ry; Object.assign(g.userData, { air: true, decor: true, near: true }); PM14.waveWords(k, g, o); void A; },
  spook_tv(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "tv"); g.userData.near = true; PM14.spookTv(k, g, o); void A; },
  frost(A, k, x, z, ry, o) { const g = k.group(x, 0, z); g.rotation.y = ry; Object.assign(g.userData, { air: true, decor: true, near: true }); PM14.frost(k, g, o); if (o.rime) PM14.rime(g, o.rime[0], o.rime[1], 0, o.rime[2] ?? 1.6, -0.04); void A; },
  breath(A, k, x, z, ry, o) { const g = k.group(x, o.y ?? 1.3, z); g.rotation.y = ry; Object.assign(g.userData, { air: true, decor: true, near: true }); if (!o.free) g.userData.boca = [x, o.y ?? 1.3, z]; PM14.breath(k, g, o); void A; },
  polter(A, k, x, z, ry, o) { const g = k.group(x, 0, z); g.rotation.y = ry; Object.assign(g.userData, { air: true, decor: true, near: true }); PM14.polter(k, g, o); void A; },
  lease_page(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "statue"); g.userData.air = true; g.userData.near = true; PM14.leasePage(k, g, o); void A; },
  burst_door(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "building"); g.userData.air = true; g.userData.near = true; PM14.burstDoor(k, g, { ...o, c: C(o, "c", 0x5a4a86), door: C(o, "door", 0xf0e6d0), glow: o.glow ? C(o, "glow", 0xffe2a4) : undefined }); void A; },
  float_bed(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "bed"); g.userData.air = true; g.userData.near = true; PM14.floatBed(k, g, o); void A; },
  ghost_portrait(A, k, x, z, ry, o) { const g = k.group(x, o.y ?? 2, z); g.rotation.y = ry; Object.assign(g.userData, { air: true, decor: true, near: true }); PM14.portrait(k, g, o); void A; },
  candle_float(A, k, x, z, ry, o) { const g = k.group(0, 0, 0); Object.assign(g.userData, { air: true, decor: true, near: true }); PM14.candle(k, g, x, o.y ?? 1.6, z, o.i ?? 0, o.s ?? 1); void A; void ry; },
  mist(A, k, x, z, ry, o) { const g = k.group(x, o.y ?? 0, z); g.rotation.y = ry; Object.assign(g.userData, { air: true, decor: true, near: true }); PM14.mist(k, g, o); void A; },
  dish_magic(A, k, x, z, ry, o) { const g = k.group(x, 0, z); g.rotation.y = ry; Object.assign(g.userData, { air: true, decor: true, near: true }); PM14.dishMagic(k, g, o); void A; },
  // los vídeos del 27-12-2026 (Pieces15.ts): `y` = a qué altura; todas son parte del gag (a todo color y con su línea)
  name_cup(A, k, x, z, ry, o) { PM15.nameCup(k, own(k, x, z, ry, o), o); void A; },
  coffee_bar(A, k, x, z, ry, o) { PM15.coffeeBar(k, own(k, x, z, ry, o), nums(o)); void A; },
  coffee_wall(A, k, x, z, ry, o) { PM15.coffeeWall(k, own(k, x, z, ry, o), o); void A; },
  id_badge(A, k, x, z, ry, o) { PM15.idBadge(k, own(k, x, z, ry, o), o); void A; },
  name_plate(A, k, x, z, ry, o) { PM15.namePlate(k, own(k, x, z, ry, o), o); void A; },
  lunch_bag(A, k, x, z, ry, o) { PM15.lunchBag(k, own(k, x, z, ry, o), o); void A; },
  produce_stand(A, k, x, z, ry, o) { PM15.produceStand(k, own(k, x, z, ry, o), nums(o)); void A; },
  mist_spray(A, k, x, z, ry, o) { PM15.mistSpray(k, own(k, x, z, ry, o), o); void A; },
  dine_table(A, k, x, z, ry, o) { PM15.dineTable(k, own(k, x, z, ry, o), nums(o)); void A; },
  front_porch(A, k, x, z, ry, o) { PM15.frontPorch(k, own(k, x, z, ry, o), nums(o)); void A; },
  car_side(A, k, x, z, ry, o) { PM15.carSide(k, own(k, x, z, ry, o), nums(o)); void A; },
  tray_in(A, k, x, z, ry, o) { PM15.trayIn(k, own(k, x, z, ry, o), nums(o)); void A; },
  sill_arms(A, k, x, z, ry, o) { PM15.sillArms(k, own(k, x, z, ry, o), nums(o)); void A; },
  wall_clock(A, k, x, z, ry, o) { PM15.wallClock(k, own(k, x, z, ry, o), nums(o)); void A; },
  knee_xray(A, k, x, z, ry, o) { PM15.kneeXray(k, own(k, x, z, ry, o), nums(o)); void A; },
  torn_photo(A, k, x, z, ry, o) { PM15.tornPhoto(k, own(k, x, z, ry, o), nums(o)); void A; },
  deer_pal(A, k, x, z, ry, o) { PM15.deerPal(k, own(k, x, z, ry, o), nums(o)); void A; },
  snow_bit(A, k, x, z, ry, o) { PM15.snowBit(k, own(k, x, z, ry, o), nums(o)); void A; },
  roof_tap(A, k, x, z, ry, o) { PM15.roofTap(k, own(k, x, z, ry, o), nums(o)); void A; },
  pizza_toss(A, k, x, z, ry, o) { PM15.pizzaToss(k, own(k, x, z, ry, o), nums(o)); void A; },
  tv_pal(A, k, x, z, ry, o) { PM15.tvPal(k, own(k, x, z, ry, o), nums(o)); void A; },
  blanket(A, k, x, z, ry, o) { const g = own(k, x, z, ry, o), on = VIEW.cast.map(([a, b]) => [a - x, b - z, Math.hypot(a - x, b - z)]).filter((q) => q[2] < 0.75).sort((p, q) => p[2] - q[2])[0]; if (!on || (o.w ?? 0.52) > 0.8) { PM15.blanket(k, g, nums(o)); return; }
    // encima de las piernas de alguien (1-1-2027, «The cat sat on me», una cúpula con dos óvalos): la manta con su caída, a su medida; y ni es el asiento ni un reposapiés, que le estiraba las piernas
    g.userData.lap = true; const c = Math.cos(ry), n = Math.sin(ry), q = k.group(on[0] * c - on[1] * n, -(o.y ?? 0), on[0] * n + on[1] * c, g); q.scale.set(0.84, 0.62, 0.72); CUTE.lapBlanket(A, k, q, x + on[0], z + on[1], { c: o.c }); },
  tally(A, k, x, z, ry, o) { PM15.tally(k, own(k, x, z, ry, o), nums(o)); void A; },
  dead_plant(A, k, x, z, ry, o) { PM15.deadPlant(k, own(k, x, z, ry, o), nums(o)); void A; },
  big_sun(A, k, x, z, ry, o) { PM15.bigSun(k, own(k, x, z, ry, o), nums(o)); void A; },
  grass_fore(A, k, x, z, ry, o) { PM15.grassFore(k, own(k, x, z, ry, o), nums(o)); void A; },
  banner(A, k, x, z, ry, o) { PM15.banner(k, own(k, x, z, ry, o), nums(o)); void A; },
  open_trunk(A, k, x, z, ry, o) { PM16.openTrunk(k, own(k, x, z, ry, o), nums(o)); void A; },
  milk_jug(A, k, x, z, ry, o) { PM16.milkJug(k, own(k, x, z, ry, o), nums(o)); void A; },
  post_sign(A, k, x, z, ry, o) { PM16.postSign(k, own(k, x, z, ry, o), nums(o)); void A; },
  everest_drive(A, k, x, z, ry, o) { PM16.everestDrive(k, own(k, x, z, ry, o), nums(o)); void A; },
  blizzard(A, k, x, z, ry, o) { PM16.blizzard(k, own(k, x, z, ry, o), nums(o)); void A; },
  ice_block(A, k, x, z, ry, o) { PM16.iceBlock(k, own(k, x, z, ry, o), nums(o)); void A; },
  egg_drop(A, k, x, z, ry, o) { PM16.eggDrop(k, own(k, x, z, ry, o), nums(o)); void A; },
  egg_boom(A, k, x, z, ry, o) { PM16.eggBoom(k, own(k, x, z, ry, o), nums(o)); void A; },
  confetti_rain(A, k, x, z, ry, o) { PM16.confettiRain(k, own(k, x, z, ry, o), nums(o)); void A; },
  purple_hand(A, k, x, z, ry, o) { PM16.purpleHand(k, own(k, x, z, ry, o), nums(o)); void A; },
  pocket_keys(A, k, x, z, ry, o) { PM16.pocketKeys(k, own(k, x, z, ry, o), nums(o)); void A; },
  bell_cam(A, k, x, z, ry, o) { PM16.bellCam(k, own(k, x, z, ry, o), nums(o)); void A; },
  bday_cake(A, k, x, z, ry, o) { PM16.bdayCake(k, own(k, x, z, ry, o), nums(o)); void A; },
  music_notes(A, k, x, z, ry, o) { PM16.musicNotes(k, own(k, x, z, ry, o), nums(o)); void A; },
  smile_hands(A, k, x, z, ry, o) { PM16.smileHands(k, own(k, x, z, ry, o), nums(o)); void A; },
  cramp_marks(A, k, x, z, ry, o) { PM16.crampMarks(k, own(k, x, z, ry, o), nums(o)); void A; },
  year_flip(A, k, x, z, ry, o) { PM16.yearFlip(k, own(k, x, z, ry, o), nums(o)); void A; },
  band_drum(A, k, x, z, ry, o) { PM16.bandDrum(k, own(k, x, z, ry, o), nums(o)); void A; },
  wall_burst(A, k, x, z, ry, o) { PM16.wallBurst(k, own(k, x, z, ry, o), nums(o)); void A; },
  park_street(A, k, x, z, ry, o) { PM16.parkStreet(k, own(k, x, z, ry, o), nums(o)); void A; },
  park_car(A, k, x, z, ry, o) { PM16.parkCar(k, own(k, x, z, ry, o), nums(o)); void A; },
  car_face(A, k, x, z, ry, o) { PM16.carFace(k, own(k, x, z, ry, o), nums(o)); void A; },
  radio_dash(A, k, x, z, ry, o) { PM16.radioDash(k, own(k, x, z, ry, o), nums(o)); void A; },
  score_paddle(A, k, x, z, ry, o) { PM16.scorePaddle(k, own(k, x, z, ry, o), nums(o)); void A; },
  judge_desk(A, k, x, z, ry, o) { PM16.judgeDesk(k, own(k, x, z, ry, o), nums(o)); void A; },
  snack_cart(A, k, x, z, ry, o) { PM16.snackCart(k, own(k, x, z, ry, o), nums(o)); void A; },
  sun_window(A, k, x, z, ry, o) { PM16.sunWindow(k, own(k, x, z, ry, o), nums(o)); void A; },
  aisle_wall(A, k, x, z, ry, o) { PM17.aisleWall(k, own(k, x, z, ry, o), nums(o)); void A; },
  seat_row(A, k, x, z, ry, o) { PM17.seatRow(k, own(k, x, z, ry, o), nums(o)); void A; },
  eiffel_tower(A, k, x, z, ry, o) { PM17.eiffelTower(k, own(k, x, z, ry, o), nums(o)); void A; },
  cheese_shop(A, k, x, z, ry, o) { PM17.cheeseShop(k, own(k, x, z, ry, o), nums(o)); void A; },
  chat_phone(A, k, x, z, ry, o) { PM17.chatPhone(k, own(k, x, z, ry, o), nums(o)); void A; },
  ring_waves(A, k, x, z, ry, o) { PM17.ringWaves(k, own(k, x, z, ry, o), nums(o)); void A; },
  flood_water(A, k, x, z, ry, o) { PM17.floodWater(k, own(k, x, z, ry, o), nums(o)); void A; },
  flood_kitchen(A, k, x, z, ry, o) { PM17.floodKitchen(k, own(k, x, z, ry, o), nums(o)); void A; },
  fridge_pov(A, k, x, z, ry, o) { PM17.fridgePov(k, own(k, x, z, ry, o), nums(o)); void A; },
  float_junk(A, k, x, z, ry, o) { PM17.floatJunk(k, own(k, x, z, ry, o), nums(o)); void A; },
  gold_fish(A, k, x, z, ry, o) { PM17.goldFish(k, own(k, x, z, ry, o), nums(o)); void A; },
  rescue_boat(A, k, x, z, ry, o) { PM17.rescueBoat(k, own(k, x, z, ry, o), nums(o)); void A; },
  float_sofa(A, k, x, z, ry, o) { PM17.floatSofa(k, own(k, x, z, ry, o), nums(o)); void A; },
  house_full(A, k, x, z, ry, o) { PM17.houseFull(k, own(k, x, z, ry, o), nums(o)); void A; },
  empty_cockpit(A, k, x, z, ry, o) { PM17.emptyCockpit(k, own(k, x, z, ry, o), nums(o)); void A; },
  idea_bulb(A, k, x, z, ry, o) { PM17.ideaBulb(k, own(k, x, z, ry, o), nums(o)); void A; },
  splash_run(A, k, x, z, ry, o) { PM17.splashRun(k, own(k, x, z, ry, o), nums(o)); void A; },
  burn_city(A, k, x, z, ry, o) { PM17.burnCity(k, own(k, x, z, ry, { bg: true, ...o }), nums(o)); void A; },
  speed_road(A, k, x, z, ry, o) { PM17.speedRoad(k, own(k, x, z, ry, o), nums(o)); void A; },
  card_shield(A, k, x, z, ry, o) { PM17.cardShield(k, own(k, x, z, ry, o), nums(o)); void A; },
  closed_doors(A, k, x, z, ry, o) { PM17.closedDoors(k, own(k, x, z, ry, o), nums(o)); void A; },
  heart_monitor(A, k, x, z, ry, o) { PM17.heartMonitor(k, own(k, x, z, ry, o), nums(o)); void A; },
  // los doce del 28-12-2026 (Pieces18.ts…)
  panel(A, k, x, z, ry, o) { PM18.panel(k, own(k, x, z, ry, o), nums(o)); void A; },
  falling(A, k, x, z, ry, o) { PM18.falling(k, own(k, x, z, ry, o), nums(o)); void A; },
  striped_couch(A, k, x, z, ry, o) { PM18.stripedCouch(k, own(k, x, z, ry, o), nums(o)); void A; },
  couch_back(A, k, x, z, ry, o) { PM18.couchBack(k, own(k, x, z, ry, o), nums(o)); void A; },
  sand_mound(A, k, x, z, ry, o) { PM18.sandMound(k, own(k, x, z, ry, o), nums(o)); void A; },
  couch_town(A, k, x, z, ry, o) { PM18.couchTown(k, own(k, x, z, ry, o), nums(o)); void A; },
  pizza_pan(A, k, x, z, ry, o) { PM18.pizzaPan(k, own(k, x, z, ry, o), nums(o)); void A; },
  chairs_up(A, k, x, z, ry, o) { PM18.chairsUp(k, own(k, x, z, ry, o), nums(o)); void A; },
  moody_eyes(A, k, x, z, ry, o) { PM18.moodyEyes(k, own(k, x, z, ry, o), nums(o)); void A; },
  microscope(A, k, x, z, ry, o) { PM18.microscope(k, own(k, x, z, ry, o), nums(o)); void A; },
  scope_view(A, k, x, z, ry, o) { PM18.scopeView(k, own(k, x, z, ry, o), nums(o)); void A; },
  pizza_boom(A, k, x, z, ry, o) { PM18.pizzaBoom(k, own(k, x, z, ry, o), nums(o)); void A; },
  boom_hole(A, k, x, z, ry, o) { PM18.crater(k, own(k, x, z, ry, o), nums(o)); void A; },
  shampoo_big(A, k, x, z, ry, o) { PM18.shampooBig(k, own(k, x, z, ry, o), nums(o)); void A; },
  gray_bin(A, k, x, z, ry, o) { PM18.grayBin(k, own(k, x, z, ry, o), nums(o)); void A; },
  bubbles(A, k, x, z, ry, o) { PM18.bubbles(k, own(k, x, z, ry, o), nums(o)); void A; },
  foam_sea(A, k, x, z, ry, o) { PM18.foamSea(k, own(k, x, z, ry, o), nums(o)); void A; },
  xray_lane(A, k, x, z, ry, o) { PM18.xrayLane(k, own(k, x, z, ry, o), nums(o)); void A; },
  xray_screen(A, k, x, z, ry, o) { PM18.xrayScreen(k, own(k, x, z, ry, o), nums(o)); void A; },
  fluff_ball(A, k, x, z, ry, o) { PM18.fluffBall(k, own(k, x, z, ry, o), nums(o)); void A; },
  gate_hall(A, k, x, z, ry, o) { PM18.gateHall(k, own(k, x, z, ry, o), nums(o)); void A; },
  hotel_front(A, k, x, z, ry, o) { PM18.hotelFront(k, own(k, x, z, ry, o), nums(o)); void A; },
  glam_hair(A, k, x, z, ry, o) { PM18.glamHair(k, own(k, x, z, ry, o), nums(o)); void A; },
  /** El toro mecánico con su jinete encima: `rider` = opciones de `actor` (el gesto, `seq`…); sin `rider`, vacío. */
  mech_bull(A, k, x, z, ry, o) { const g = own(k, x, z, ry, o), S = PM20.mechBull(k, g, { ...nums(o), legs: !!o.rider && o.rider.who === undefined }); if (!o.rider || !A.setActor) return; const w = o.rider, seq = w.seq ?? [{ t: 0, pose: w.pose ?? "raise_hand", mood: w.mood ?? "happy", prop: w.prop ?? "beer_mug" }], q1 = k.group(0, w.y ?? -0.56, 0, S), q2 = k.group(0, 0, 0, q1), e = A.setActor(k, String(w.who ?? "hero"), { ...w, seq, fx: 0.5 }); if (!e) return; e.root.removeFromParent(); q2.add(e.root); e.root.userData.noLegs = true; play(k, q1, q2, e, 0, 0, 0, { ...w, y: 0, seq }); const y0 = w.y ?? -0.56; k.ups.push(() => { q1.position.y = y0; }); },
  real_bull(A, k, x, z, ry, o) { PM20.realBull(k, own(k, x, z, ry, o), nums(o)); void A; },
  car_wash(A, k, x, z, ry, o) { PM20.carWash(k, own(k, x, z, ry, o), nums(o)); void A; },
  canyon(A, k, x, z, ry, o) { PM20.canyon(k, own(k, x, z, ry, o), nums(o)); void A; },
  day_night(A, k, x, z, ry, o) { PM20.dayNight(k, own(k, x, z, ry, o), nums(o)); void A; },
  bar_roof(A, k, x, z, ry, o) { PM20.barRoof(k, own(k, x, z, ry, o), nums(o)); void A; },
  brick_wall(A, k, x, z, ry, o) { PM20.brickWall(k, own(k, x, z, ry, o), nums(o)); void A; },
  beer_full(A, k, x, z, ry, o) { PM20.beerFull(k, own(k, x, z, ry, o), { look: A.heroLook(), ...nums(o) }); void A; },
  flower_row(A, k, x, z, ry, o) { PM20.flowerRow(k, own(k, x, z, ry, o), nums(o)); void A; },
  rodeo_rail(A, k, x, z, ry, o) { PM20.rodeoRail(k, own(k, x, z, ry, o), nums(o)); void A; },
  wall_outlet(A, k, x, z, ry, o) { PM20.wallOutlet(k, own(k, x, z, ry, o), nums(o)); void A; },
  ceiling_hole(A, k, x, z, ry, o) { PM20.ceilingHole(k, own(k, x, z, ry, o), nums(o)); void A; },
  suitcase_sled(A, k, x, z, ry, o) { PM21.suitcaseSled(k, own(k, x, z, ry, o), nums(o)); void A; },
  splash_ring(A, k, x, z, ry, o) { PM21.splashRing(k, own(k, x, z, ry, o), nums(o)); void A; },
  thought_cloud(A, k, x, z, ry, o) { PM21.thoughtCloud(k, own(k, x, z, ry, o), nums(o)); void A; },
  suit_duck(A, k, x, z, ry, o) { PM21.suitDuck(k, own(k, x, z, ry, o), nums(o)); void A; },
  wet_drops(A, k, x, z, ry, o) { PM21.drops(k, own(k, x, z, ry, o), nums(o)); void A; },
  blank_building(A, k, x, z, ry, o) { PM21.blankBuilding(k, own(k, x, z, ry, o), nums(o)); void A; },
  gala_stage(A, k, x, z, ry, o) { PM21.galaStage(k, own(k, x, z, ry, o), nums(o)); void A; },
  gala_table(A, k, x, z, ry, o) { PM21.galaTable(k, own(k, x, z, ry, o), nums(o)); void A; },
  hide_bush(A, k, x, z, ry, o) { PM21.hideBush(k, own(k, x, z, ry, o), nums(o)); void A; },
  sleepy_house(A, k, x, z, ry, o) { PM21.sleepyHouse(k, own(k, x, z, ry, o), nums(o)); void A; },
  wall_plungers(A, k, x, z, ry, o) { const g = own(k, x, z, ry, o); g.userData.air = true; PM21.wallPlungers(k, g, nums(o)); void A; },
  peekers(A, k, x, z, ry, o) { PM21.peekers(k, own(k, x, z, ry, { ...o, y: 0 }) /* la altura la pone la propia pieza: contada dos veces, los invitados escondidos salían pegados al techo */, nums(o)); void A; },
  scream_stair(A, k, x, z, ry, o) { PM21.screamStair(k, own(k, x, z, ry, o), nums(o)); void A; },
  portrait_frame(A, k, x, z, ry, o) { PM21.portraitFrame(k, own(k, x, z, ry, o), nums(o)); void A; },
  grandma_cake(A, k, x, z, ry, o) { PM21.grandmaCake(k, own(k, x, z, ry, o), nums(o)); void A; },
  sun_gap(A, k, x, z, ry, o) { PM21.sunGap(k, own(k, x, z, ry, o), nums(o)); void A; },
  key_wreath(A, k, x, z, ry, o) { PM21.keyWreath(k, own(k, x, z, ry, o), nums(o)); void A; },
  jingle(A, k, x, z, ry, o) { PM21.jingle(k, own(k, x, z, ry, o), nums(o)); void A; },
  snowfall(A, k, x, z, ry, o) { PM21.snowfall(k, own(k, x, z, ry, o), nums(o)); void A; },
  snack_cloud(A, k, x, z, ry, o) { PM21.snackCloud(k, own(k, x, z, ry, o), nums(o)); void A; },
  grandma_face(A, k, x, z, ry, o) { PM21.grandmaFace(k, own(k, x, z, ry, o), nums(o)); void A; },
  open_window(A, k, x, z, ry, o) { PM21.openWindow(k, own(k, x, z, ry, o), nums(o)); void A; },
  van_bench(A, k, x, z, ry, o) { PM22.vanBench(k, own(k, x, z, ry, o), nums(o)); void A; },
  kerb_road(A, k, x, z, ry, o) { PM22.curbStreet(k, own(k, x, z, ry, o), nums(o)); void A; },
  paper_bag(A, k, x, z, ry, o) { PM22.paperBag(k, own(k, x, z, ry, o), nums(o)); void A; },
  chest_sticker(A, k, x, z, ry, o) { PM22.chestSticker(k, own(k, x, z, ry, o), nums(o)); void A; },
  bunk_big(A, k, x, z, ry, o) { PM22.bunkBig(k, own(k, x, z, ry, o), nums(o)); void A; },
  lectern(A, k, x, z, ry, o) { PM22.lectern(k, own(k, x, z, ry, o), nums(o)); void A; },
  hat_drop(A, k, x, z, ry, o) { PM22.hatDrop(k, own(k, x, z, ry, o), nums(o)); void A; },
  land_dust(A, k, x, z, ry, o) { PM22.landDust(k, own(k, x, z, ry, o), nums(o)); void A; },
  cooler_box(A, k, x, z, ry, o) { PM22.coolerBox(k, own(k, x, z, ry, o), nums(o)); void A; },
  soup_pot(A, k, x, z, ry, o) { PM22.soupPot(k, own(k, x, z, ry, o), nums(o)); void A; },
  sand_bucket(A, k, x, z, ry, o) { PM22.sandBucket(k, own(k, x, z, ry, o), nums(o)); void A; },
  nose_crab(A, k, x, z, ry, o) { PM22.noseCrab(k, own(k, x, z, ry, o), nums(o)); void A; },
  bandaid(A, k, x, z, ry, o) { PM22.bandAid(k, own(k, x, z, ry, o), nums(o)); void A; },
  flip_flops(A, k, x, z, ry, o) { PM22.flipFlops(k, own(k, x, z, ry, o), nums(o)); void A; },
  sand_arch(A, k, x, z, ry, o) { PM22.sandArch(k, own(k, x, z, ry, o), nums(o)); void A; },
  sand_wall(A, k, x, z, ry, o) { PM22.sandWall(k, own(k, x, z, ry, o), nums(o)); void A; },
  sick_desk(A, k, x, z, ry, o) { PM22.sickDesk(k, own(k, x, z, ry, o), nums(o)); void A; },
  van_front(A, k, x, z, ry, o) { PM22.vanFront(k, own(k, x, z, ry, o), nums(o)); void A; },
  family_van(A, k, x, z, ry, o) { PM22.familyVan(k, own(k, x, z, ry, o), nums(o)); void A; },
  count_up(A, k, x, z, ry, o) { PM22.countUp(k, own(k, x, z, ry, o), nums(o)); void A; },
  mirror_eyes(A, k, x, z, ry, o) { PM22.mirrorEyes(k, own(k, x, z, ry, o), nums(o)); void A; },
  town_bus(A, k, x, z, ry, o) { PM22.townBus(k, own(k, x, z, ry, o), nums(o)); void A; },
  balloon_ropes(A, k, x, z, ry, o) { PM22.balloonRopes(k, own(k, x, z, ry, o), nums(o)); void A; },
  shoe_soup(A, k, x, z, ry, o) { PM22.shoeSoup(k, own(k, x, z, ry, o), nums(o)); void A; },
  seagull(A, k, x, z, ry, o) { PM22.seagull(k, own(k, x, z, ry, o), nums(o)); void A; },
  sand_hospital(A, k, x, z, ry, o) { PM22.sandHospital(k, own(k, x, z, ry, o), nums(o)); void A; },
  tide(A, k, x, z, ry, o) { PM22.tide(k, own(k, x, z, ry, o), nums(o)); void A; },
  surf_wave(A, k, x, z, ry, o) { PM22.surfWave(k, own(k, x, z, ry, o), nums(o)); void A; },
  /** Lo que cuelga de la pared en un plano puesto a mano (WallHand.ts): `items` = [[qué, x, y, ancho, alto, giro, opciones]…]. Se dibuja como fondo; `story: true`, como historia. */
  wall_art(A, k, x, z, ry, o) { PM23.wallHand(k, own(k, x, z, ry, { bg: !o.story, ...o }), has("clean_frame") && ROOM ? { ...o, room: ROOM.seed, about: ROOM.desc } : o); void A; },
  bar_front(A, k, x, z, ry, o) { PM23.barFront(k, own(k, x, z, ry, o), nums(o)); void A; },
  motel_front(A, k, x, z, ry, o) { PM23.motelFront(k, own(k, x, z, ry, { bg: true, ...o }), nums(o)); void A; },
  drop_hero(A, k, x, z, ry, o) { PM23.dropHero(k, own(k, x, z, ry, o), o); void A; },
  chair_stack(A, k, x, z, ry, o) { PM23.chairStack(k, own(k, x, z, ry, o), nums(o)); void A; },
  stuff_fountain(A, k, x, z, ry, o) { PM23.stuffFountain(k, own(k, x, z, ry, o), nums(o)); void A; },
  pinch_hand(A, k, x, z, ry, o) { PM23.pinchHand(k, own(k, x, z, ry, o), { look: A.heroLook(), ...nums(o) }); },
  foam_slope(A, k, x, z, ry, o) { PM23.foamSlope(k, own(k, x, z, ry, o), nums(o)); void A; },
  spy_paper(A, k, x, z, ry, o) { PM23.spyPaper(k, own(k, x, z, ry, o), o); void A; },
  flashes(A, k, x, z, ry, o) { PM23.flashes(k, own(k, x, z, ry, o), nums(o)); void A; },
  spot_cone(A, k, x, z, ry, o) { PM37.spotBeam(k, own(k, x, z, ry, { bg: true, ...o }), nums(o)); void A; },
  fall_frame(A, k, x, z, ry, o) { PM23.fallFrame(k, own(k, x, z, ry, o), nums(o)); void A; },
  bird_nest(A, k, x, z, ry, o) { PM23.birdNest(k, own(k, x, z, ry, o), nums(o)); void A; },
  dome_light(A, k, x, z, ry, o) { PM23.domeLight(k, own(k, x, z, ry, o), nums(o)); void A; },
  // la casa que acaba en castillo (28-12-2026, Pieces24.ts)
  moat_home(A, k, x, z, ry, o) { PM24.moatHome(k, own(k, x, z, ry, o), o); void A; },
  moat_gator(A, k, x, z, ry, o) { PM24.moatGator(k, own(k, x, z, 0, o), { ...o, ry: o.turn }); void A; void ry; },
  row_boat(A, k, x, z, ry, o) { PM24.rowBoat(k, own(k, x, z, ry, o), nums(o)); void A; },
  gator_crate(A, k, x, z, ry, o) { PM24.gatorCrate(k, own(k, x, z, ry, o), o); void A; },
  mixer(A, k, x, z, ry, o) { PM24.mixer(k, own(k, x, z, ry, o), o); void A; },
  wake(A, k, x, z, ry, o) { PM24.wake(k, own(k, 0, 0, 0, {}), o); void A; void x; void z; void ry; },
  cottage(A, k, x, z, ry, o) { PM28.cottage(k, own(k, x, z, ry, o), o); void A; },
  lots(A, k, x, z, ry, o) { PM28.lots(k, own(k, x, z, ry, o), o); void A; },
  trebuchet(A, k, x, z, ry, o) { PM28.trebuchet(k, own(k, x, z, ry, o), o); void A; },
  fly_thing(A, k, x, z, ry, o) { const g = own(k, x, z, ry, o); g.userData.what = String(o.what ?? ""); PM28.flyThing(k, g, o); void A; },
  pilot_dog(A, k, x, z, ry, o) { PM28.pilotDog(k, own(k, x, z, ry, o), o); void A; },
  cloud_run(A, k, x, z, ry, o) { PM28.cloudRun(k, own(k, x, z, ry, o), o); void A; },
  gate_deck(A, k, x, z, ry, o) { PM28.gateDeck(k, own(k, x, z, ry, o)); void A; },
  seat(A, k, x, z, ry, o) { const s = buildSeat((c: number, e?: number) => A.T(c, e), o.kind ?? "chair", o.wide ?? 1); s.visible = true; own(k, x, z, ry, o).add(s); },   // un asiento suelto para un `actor` sentado (30-12-2026): lawn, throne, office, armchair…
  push_cart(A, k, x, z, ry, o) { PM28.pushCart(k, own(k, x, z, ry, o)); void A; },
  flat_tv(A, k, x, z, ry, o) { PM28.flatTv(k, own(k, x, z, ry, o)); void A; },
  rug_flat(A, k, x, z, ry, o) { PM28.rugFlat(k, own(k, x, z, ry, o), o); void A; },
  empty_marks(A, k, x, z, ry, o) { PM28.emptyMarks(k, own(k, x, z, ry, o)); void A; },
  finger_press(A, k, x, z, ry, o) { PM28.fingerPress(k, own(k, x, z, ry, o), o); void A; },
  walk_dog(A, k, x, z, ry, o) { PM28.walkDog(k, own(k, x, z, ry, o), o); void A; },
  lap_blanket(A, k, x, z, ry, o) { const g = own(k, x, z, ry, o); g.userData.lap = true; CUTE.lapBlanket(A, k, g, x, z, o); },
  bingo_wall(A, k, x, z, ry, o) { PM29.bingoWall(k, own(k, x, z, ry, o), o); void A; },
  bingo_cage(A, k, x, z, ry, o) { PM29.bingoCage(k, own(k, x, z, ry, o)); void A; },
  mob_scooter(A, k, x, z, ry, o) { PM29.mobScooter(k, own(k, x, z, ry, o), o); void A; },
  hall_run(A, k, x, z, ry, o) { PM29.hallRun(k, own(k, x, z, ry, o), o); void A; },
  pudding_big(A, k, x, z, ry, o) { PM29.puddingBig(k, own(k, x, z, ry, o), o); void A; },
  lunch_fridge(A, k, x, z, ry, o) { PM29.lunchFridge(k, own(k, x, z, ry, o), o); void A; },
  chain_sandwich(A, k, x, z, ry, o) { PM29.chainSandwich(k, own(k, x, z, ry, o), o); void A; },
  lunch_case(A, k, x, z, ry, o) { PM29.lunchCase(k, own(k, x, z, ry, o), o); void A; },
  laser_net(A, k, x, z, ry, o) { PM29.laserNet(k, own(k, x, z, ry, o), o); void A; },
  lunch_bank(A, k, x, z, ry, o) { PM29.lunchBank(k, own(k, x, z, ry, o), o); void A; },
  vault_room(A, k, x, z, ry, o) { PM29.vaultRoom(k, own(k, x, z, ry, o), o); void A; },
  cctv_wall(A, k, x, z, ry, o) { PM29.cctvWall(k, own(k, x, z, ry, o)); void A; },
  lake_dock(A, k, x, z, ry, o) { PM29.lakeDock(k, own(k, x, z, ry, o), o); void A; },
  fold_seat(A, k, x, z, ry, o) { PM29.foldSeat(k, own(k, x, z, ry, o), o); void A; },
  hot_plate(A, k, x, z, ry, o) { const g = own(k, x, z, ry, o); PM30.hotPlate(k, g, o); void A; },
  boil_glass(A, k, x, z, ry, o) { const g = own(k, x, z, ry, o); PM30.boilGlass(k, g, o); void A; },
  air_table(A, k, x, z, ry, o) { const g = own(k, x, z, ry, o); PM30.airTable(k, g, o); void A; },
  city_under(A, k, x, z, ry, o) { const g = own(k, x, z, ry, o); PM30.cityUnder(k, g, o); void A; },
  sky_window(A, k, x, z, ry, o) { const g = own(k, x, z, ry, o); PM30.skyWindow(k, g, o); void A; },
  boss_desk(A, k, x, z, ry, o) { const g = own(k, x, z, ry, o); PM30.bossDesk(k, g, o); void A; },
  desk_phone(A, k, x, z, ry, o) { const g = own(k, x, z, ry, o); PM30.deskPhone(k, g, o); void A; },
  desk_drawer(A, k, x, z, ry, o) { const g = own(k, x, z, ry, o); PM30.deskDrawer(k, g, o); void A; },
  boat_trailer(A, k, x, z, ry, o) { const g = own(k, x, z, ry, o); PM30.boatTrailer(k, g, o); void A; },
  stock_board(A, k, x, z, ry, o) { const g = own(k, x, z, ry, o); PM30.stockBoard(k, g, o); void A; },
  boss_portrait(A, k, x, z, ry, o) { const g = own(k, x, z, ry, o); PM30.bossPortrait(k, g, o); void A; },
  pillow_pile(A, k, x, z, ry, o) { PM31.pillowPile(k, own(k, x, z, ry, o), o); void A; },
  truck_home(A, k, x, z, ry, o) { PM31.truckHome(k, own(k, x, z, ry, o), o); void A; },
  one_drawer(A, k, x, z, ry, o) { PM31.oneDrawer(k, own(k, x, z, ry, o), o); void A; },
  fancy_pool(A, k, x, z, ry, o) { PM31.fancyPool(k, own(k, x, z, ry, o), o); void A; },
  truck_bed(A, k, x, z, ry, o) { PM31.truckBed(k, own(k, x, z, ry, o), o); void A; },
  new_locks(A, k, x, z, ry, o) { PM31.newLocks(k, own(k, x, z, ry, o), o); void A; },
  blister(A, k, x, z, ry, o) { PM31.blister(k, own(k, x, z, ry, o), o); void A; },
  car_up(A, k, x, z, ry, o) { const q = k.car(C(o, "c", 0xd6262e), x, z, ry, false, o.style ?? "compact"); q.g.position.y = o.y ?? 0; Object.assign(q.g.userData, { air: true, decor: true, near: true, story: true }); if (o.bob) k.ups.push((t: number) => { q.g.position.y = (o.y ?? 0) + 0.03 * Math.sin(t * 5); q.g.rotation.z = 0.02 * Math.sin(t * 3.3); }); },   // un coche en alto: en la losa del salón o en brazos de Big Dave (29-12-2026)
  star_sky(A, k, x, z, ry, o) { PM31.starSky(k, own(k, x, z, ry, o), o); void A; },
  wheel_roll(A, k, x, z, ry, o) { PM31.wheelRoll(k, own(k, x, z, ry, o), o); void A; },
  cal87(A, k, x, z, ry, o) { PM31.cal87(k, own(k, x, z, ry, o), o); void A; },
  big_weights(A, k, x, z, ry, o) { PM31.bigWeights(k, own(k, x, z, ry, o), o); void A; },
  casket_top(A, k, x, z, ry, o) { PM32.casketTop(k, own(k, x, z, ry, o), o); void A; },
  casket_side(A, k, x, z, ry, o) { PM32.casketSide(k, own(k, x, z, ry, o), o); void A; },
  funeral_app(A, k, x, z, ry, o) { PM32.funeralApp(k, own(k, x, z, ry, o), o); void A; },
  gold_litter(A, k, x, z, ry, o) { PM32.goldLitter(k, own(k, x, z, ry, o), o); void A; },
  big_pyramid(A, k, x, z, ry, o) { PM32.bigPyramid(k, own(k, x, z, ry, o), o); void A; },
  tomb_wall(A, k, x, z, ry, o) { PM32.tombWall(k, own(k, x, z, ry, o), o); void A; },
  stone_door(A, k, x, z, ry, o) { PM32.stoneDoor(k, own(k, x, z, ry, o), o); void A; },
  dark_eyes(A, k, x, z, ry, o) { PM32.darkEyes(k, own(k, x, z, ry, o), o); void A; },
  dm_phone(A, k, x, z, ry, o) { PM32.dmPhone(k, own(k, x, z, ry, o), o); void A; },
  jewel_box(A, k, x, z, ry, o) { PM32.jewelBox(k, own(k, x, z, ry, o), o); void A; },
  chapel_doors(A, k, x, z, ry, o) { PM32.chapelDoors(k, own(k, x, z, ry, o), o); void A; },
  wrist_watch(A, k, x, z, ry, o) { PM32.wristWatch(k, own(k, x, z, ry, o), o); void A; },
  bed_top(A, k, x, z, ry, o) { CUTE.bedTop(A, k, own(k, x, z, ry, o), o); tuckArms(k, () => true); },
  phone_guest(A, k, x, z, ry, o) { PM32.phoneGuest(k, own(k, x, z, ry, o), o); void A; },
  dog_phone(A, k, x, z, ry, o) { PM32.dogPhone(k, own(k, x, z, ry, o), o); void A; },
  bone_bit(A, k, x, z, ry, o) { PM32.boneBit(k, own(k, x, z, ry, o), o); void A; },
  black_out(A, k, x, z, ry, o) { PM32.blackOut(k, own(k, x, z, ry, o), o); void A; },
  grocery_cart(A, k, x, z, ry, o) { PM34.groceryCart(k, own(k, x, z, ry, o), o); void A; },
  facade4(A, k, x, z, ry, o) { PM34.facade4(k, own(k, x, z, ry, o), o); void A; },
  drunk_note(A, k, x, z, ry, o) { PM34.drunkNote(k, own(k, x, z, ry, o), o); void A; },
  big_photo(A, k, x, z, ry, o) { PM34.bigPhoto(k, own(k, x, z, ry, o), o); void A; },
  sock_bag(A, k, x, z, ry, o) { PM34.sockBag(k, own(k, x, z, ry, o), o); void A; },
  big_binder(A, k, x, z, ry, o) { PM34.bigBinder(k, own(k, x, z, ry, o), o); void A; },
  dumb_chart(A, k, x, z, ry, o) { PM34.dumbChart(k, own(k, x, z, ry, o), o); void A; },
  binder_page(A, k, x, z, ry, o) { PM34.binderPage(k, own(k, x, z, ry, o), o); void A; },
  tiny_report(A, k, x, z, ry, o) { PM34.tinyReport(k, own(k, x, z, ry, o), o); void A; },
  tv_show(A, k, x, z, ry, o) { PM36.tvShow(k, own(k, x, z, ry, o), o); void A; },
  grape_bowl(A, k, x, z, ry, o) { PM36.grapeBowl(k, own(k, x, z, ry, o), o); void A; },
  undies_on(A, k, x, z, ry, o) { PM36.undiesOn(k, own(k, x, z, ry, o), o); void A; },
  year_line(A, k, x, z, ry, o) { PM36.yearLine(k, own(k, x, z, ry, o), o); void A; },
  ship_box(A, k, x, z, ry, o) { PM36.shipBox(k, own(k, x, z, ry, o), o); void A; },
  rope_line(A, k, x, z, ry, o) { PM36.ropeLine(k, own(k, x, z, ry, o), o); void A; },
  list_paper(A, k, x, z, ry, o) { PM36.listPaper(k, own(k, x, z, ry, o), o); void A; },
  sash_on(A, k, x, z, ry, o) { PM36.sashOn(k, own(k, x, z, ry, o), o); void A; },
  under_bed(A, k, x, z, ry, o) { PM36.underBed(k, own(k, x, z, ry, o), o); void A; },
  goat(A, k, x, z, ry, o) { PM36.goat(k, own(k, x, z, ry, o), o); void A; },
  vacuum_pal(A, k, x, z, ry, o) { PM36.vacuumPal(k, own(k, x, z, ry, o), o); void A; },
  couch_pal(A, k, x, z, ry, o) { PM36.couchPal(k, own(k, x, z, ry, o), o); void A; },
  bear_pal(A, k, x, z, ry, o) { PM36.bearPal(k, own(k, x, z, ry, o), o); void A; },
  violin_on(A, k, x, z, ry, o) { PM36.violinOn(k, own(k, x, z, ry, o), o); void A; },
  stache_on(A, k, x, z, ry, o) { PM36.stacheOn(k, own(k, x, z, ry, o), o); void A; },
  mannequin(A, k, x, z, ry, o) { PM36.mannequin(k, own(k, x, z, ry, o), o); void A; },
  cheek_balls(A, k, x, z, ry, o) { PM36.cheekBalls(k, own(k, x, z, ry, o), o); void A; },
  table_top(A, k, x, z, ry, o) { PM36.tableTop(k, own(k, x, z, ry, o), o); void A; },
  bucket_pour(A, k, x, z, ry, o) { PM36.bucketPour(k, own(k, x, z, ry, o), o); void A; },
  moon_big(A, k, x, z, ry, o) { PM36.moonBig(k, own(k, x, z, ry, o), o); void A; },
  sandwich_tower(A, k, x, z, ry, o) { PM36.sandwichTower(k, own(k, x, z, ry, o), o); void A; },
  sandwich_grave(A, k, x, z, ry, o) { PM36.sandwichGrave(k, own(k, x, z, ry, o), o); void A; },
  book_cover(A, k, x, z, ry, o) { PM36.bookCover(k, own(k, x, z, ry, o), o); void A; },
  port_hole(A, k, x, z, ry, o) { PM36.portHole(k, own(k, x, z, ry, o), o); void A; },
  rocket_up(A, k, x, z, ry, o) { PM36.rocketUp(k, own(k, x, z, ry, o), o); void A; },
  rocket_seat(A, k, x, z, ry, o) { PM36.rocketSeat(k, own(k, x, z, ry, o), o); void A; },
  photo_frame(A, k, x, z, ry, o) { PM36.photoFrame(k, own(k, x, z, ry, o), o); void A; },
  one_glass(A, k, x, z, ry, o) { PM36.oneGlass(k, own(k, x, z, ry, o), o); void A; },
  sign_board(A, k, x, z, ry, o) { PM36.signBoard(k, own(k, x, z, ry, o), o); void A; },
  no_monday(A, k, x, z, ry, o) { PM36.noMonday(k, own(k, x, z, ry, o), o); void A; },
  empty_pole(A, k, x, z, ry, o) { PM36.emptyPole(k, own(k, x, z, ry, o), o); void A; },
  lights_wrap(A, k, x, z, ry, o) { PM36.lightsWrap(k, own(k, x, z, ry, o), o); void A; },
  balcony(A, k, x, z, ry, o) { PM36.balcony(k, own(k, x, z, ry, o), o); void A; },
  fare_app(A, k, x, z, ry, o) { PM36.fareApp(k, own(k, x, z, ry, o), o); void A; },
  spin_door(A, k, x, z, ry, o) { PM36.spinDoor(k, own(k, x, z, ry, o), o); void A; },
  post_office(A, k, x, z, ry, o) { PM36.postOffice(k, own(k, x, z, ry, o), o); void A; },
  price_scale(A, k, x, z, ry, o) { PM36.priceScale(k, own(k, x, z, ry, o), o); void A; },
  big_stamp(A, k, x, z, ry, o) { PM36.bigStamp(k, own(k, x, z, ry, o), o); void A; },
  box_wall(A, k, x, z, ry, o) { PM36.boxWall(k, own(k, x, z, ry, o), o); void A; },
  lamp_pal(A, k, x, z, ry, o) { PM36.lampPal(k, own(k, x, z, ry, o), o); void A; },
  cal_leaf(A, k, x, z, ry, o) { PM36.calLeaf(k, own(k, x, z, ry, o), o); void A; },
  miss_note(A, k, x, z, ry, o) { PM36.missNote(k, own(k, x, z, ry, o), o); void A; },
  truck_back(A, k, x, z, ry, o) { PM36.truckBack(k, own(k, x, z, ry, o), o); void A; },
  vip_tub(A, k, x, z, ry, o) { PM36.vipTub(k, own(k, x, z, ry, o), o); void A; },
  wall_window(A, k, x, z, ry, o) { PM36.wallWindow(k, own(k, x, z, ry, o), o); void A; },
  chimney_top(A, k, x, z, ry, o) { PM36.chimneyTop(k, own(k, x, z, ry, o), o); void A; },
  floor_mess(A, k, x, z, ry, o) { PM36.floorMess(k, own(k, x, z, ry, o), o); void A; },
  dust_shape(A, k, x, z, ry, o) { PM36.dustShape(k, own(k, x, z, ry, o), o); void A; },
  no_stairs(A, k, x, z, ry, o) { PM36.noStairs(k, own(k, x, z, ry, o), o); void A; },
  shower_box(A, k, x, z, ry, o) { PM36.showerBox(k, own(k, x, z, ry, o), o); void A; },
  pizza_perp(A, k, x, z, ry, o) { PM36.pizzaPerp(k, own(k, x, z, ry, o), o); void A; },
  race_bib(A, k, x, z, ry, o) { PM36.raceBib(k, own(k, x, z, ry, o), o); void A; },
  bed_town(A, k, x, z, ry, o) { PM36.bedTown(k, own(k, x, z, ry, o), o); void A; },
  dog_bunker(A, k, x, z, ry, o) { PM36.dogBunker(k, own(k, x, z, ry, o), o); void A; },
  good_sticker(A, k, x, z, ry, o) { PM36.goodSticker(k, own(k, x, z, ry, o), o); void A; },
  year_cake(A, k, x, z, ry, o) { PM36.yearCake(k, own(k, x, z, ry, o), o); void A; },
  food_fight(A, k, x, z, ry, o) { PM36.foodFight(k, own(k, x, z, ry, o), o); void A; },
  zebra_cross(A, k, x, z, ry, o) { PM36.zebraCross(k, own(k, x, z, ry, o), o); void A; },
  fire_window(A, k, x, z, ry, o) { PM36.fireWindow(k, own(k, x, z, ry, o), o); void A; },
  bar_row(A, k, x, z, ry, o) { PM36.barRow(k, own(k, x, z, ry, o), o); void A; },
  share_blanket(A, k, x, z, ry, o) { const g = own(k, x, z, ry, o); g.userData.lap = true; PM38.shareBlanket(A, k, g, o); },
  burrito_wrap(A, k, x, z, ry, o) { const g = own(k, x, z, ry, o); g.userData.lap = true; PM38.burritoWrap(A, k, g, o); },
  blanket_pie(A, k, x, z, ry, o) { PM38.blanketPie(k, own(k, x, z, ry, o), o); void A; },
  two_climates(A, k, x, z, ry, o) { PM38.twoClimates(k, own(k, x, z, ry, o), o); void A; },
  season_sign(A, k, x, z, ry, o) { PM38.seasonSign(k, own(k, x, z, ry, o), o); void A; },
  white_flag(A, k, x, z, ry, o) { PM38.whiteFlag(k, own(k, x, z, ry, o), o); void A; },
  blanket_heap(A, k, x, z, ry, o) { PM38.blanketHeap(A, k, own(k, x, z, ry, o), o); },
  blanket_cape(A, k, x, z, ry, o) { const g = own(k, x, z, ry, o); g.userData.lap = true; PM38.blanketCape(A, k, g, o); },
  frost_bit(A, k, x, z, ry, o) { PM38.frostBit(k, own(k, x, z, ry, o), o); void A; },
  blanket_tag(A, k, x, z, ry, o) { const g = own(k, x, z, ry, o); g.userData.lap = true; PM38.blanketTag(A, k, g, o); },
  blanket_fold(A, k, x, z, ry, o) { PM38.blanketFold(A, k, own(k, x, z, ry, o), o); },
  glow_eyes(A, k, x, z, ry, o) { PM38.glowEyes(k, own(k, x, z, ry, o), o); void A; },
  tiny_purse(A, k, x, z, ry, o) { PM38.tinyPurse(A, k, own(k, x, z, ry, o), o); },
  waffle_size(A, k, x, z, ry, o) { PM38.waffleSize(k, own(k, x, z, ry, o), o); void A; },
  mega_umbrella(A, k, x, z, ry, o) { PM38.megaUmbrella(A, k, own(k, x, z, ry, o), o); },
  roast_turkey(A, k, x, z, ry, o) { PM38.roastTurkey(k, own(k, x, z, ry, o), o); void A; },
  feast_table(A, k, x, z, ry, o) { PM38.feastTable(k, own(k, x, z, ry, o), o); void A; },
  loose_plug(A, k, x, z, ry, o) { PM38.loosePlug(k, own(k, x, z, ry, o), o); void A; },
  purse_inside(A, k, x, z, ry, o) { PM38.purseInside(A, k, own(k, x, z, ry, o), o); },
  cab_meter(A, k, x, z, ry, o) { PM38.cabMeter(k, own(k, x, z, ry, o), o); void A; },
  /** SALE DE AHÍ DENTRO (1-1-2027, el bolso del que sale un taxi): monta la pieza `of` con sus opciones `with` y la saca de `from` [x, y, z] en `at`, de nada a su tamaño, en `T` segundos y con rebote. Sirve con cualquier pieza del kit. */
  pop_out(A, k, x, z, ry, o) { const n = k.s.children.length; PROPS[String(o.of)]?.(A, k, x, z, ry, o.with ?? {}); const L = k.s.children.slice(n) as O[], F = (o.from ?? [0, 1.1, 0.4]) as number[], Q = L.map((c) => ({ c, p: c.position.clone(), s: c.scale.clone() })); L.forEach((c) => { Object.assign(c.userData, { air: true, near: true, story: true, suelto: true }); });
    k.ups.push(() => { const u = Math.min(1, Math.max(0, (BEAT.bt - when(o.at)) / (o.T ?? 0.42))), e = 1 - Math.pow(1 - u, 3), b = u < 1 ? 1 + 0.2 * Math.sin(u * Math.PI) : 1 + 0.05 * Math.exp(-(BEAT.bt - when(o.at) - (o.T ?? 0.42)) * 7) * Math.sin((BEAT.bt - when(o.at)) * 26); Q.forEach(({ c, p, s }) => { c.visible = u > 0; const k0 = Math.max(0.02, e * b); c.position.set(F[0] + (p.x - F[0]) * e, F[1] + (p.y - F[1]) * e + (o.arc ?? 0.5) * Math.sin(e * Math.PI), F[2] + (p.z - F[2]) * e); c.scale.set(s.x * k0, s.y * k0 * (u < 1 ? 1 : 2 - b), s.z * k0); }); }); },
  chip_kevin(A, k, x, z, ry, o) { PM38.chipKevin(A, k, own(k, x, z, ry, o), o); },
  chip_floor(A, k, x, z, ry, o) { PM38.chipFloor(A, k, own(k, x, z, ry, o), o); },
  dispatch_desk(A, k, x, z, ry, o) { PM38.dispatchDesk(k, own(k, x, z, ry, o), o); void A; },
  two_paws(A, k, x, z, ry, o) { PM38.twoPaws(k, own(k, x, z, ry, o), o); void A; },
  trash_tank(A, k, x, z, ry, o) { PM38.trashTank(A, k, own(k, x, z, ry, o), o); },
  hill_road(A, k, x, z, ry, o) { PM38.hillRoad(k, own(k, x, z, ry, o), o); void A; },
  can_bottom(A, k, x, z, ry, o) { PM38.canBottom(k, own(k, x, z, ry, o), o); void A; },
  pedal_cut(A, k, x, z, ry, o) { PM38.pedalCut(k, own(k, x, z, ry, o), o); void A; },
  big_steps(A, k, x, z, ry, o) { PM38.bigSteps(k, own(k, x, z, ry, o), o); void A; },
  bowling_rain(A, k, x, z, ry, o) { PM38.bowlingRain(k, own(k, x, z, ry, o), o); void A; },
  paint_dump(A, k, x, z, ry, o) { PM38.paintDump(k, own(k, x, z, ry, o), o); void A; },
  pillow_fort(A, k, x, z, ry, o) { PM38.pillowFort(A, k, own(k, x, z, ry, o), o); },
  steel_pipe(A, k, x, z, ry, o) { PM38.steelPipe(k, own(k, x, z, ry, o), o); void A; },
  hand_mirror(A, k, x, z, ry, o) { PM38.handMirror(k, own(k, x, z, ry, o), o); void A; },
  jack_house(A, k, x, z, ry, o) { PM39.jackHouse(k, own(k, x, z, ry, o), o); void A; },
  base_room(A, k, x, z, ry, o) { PM39.baseRoom(k, own(k, x, z, ry, o), o); void A; },
  chalk_window(A, k, x, z, ry, o) { PM39.chalkWindow(k, own(k, x, z, ry, o), o); void A; },
  rope_bucket(A, k, x, z, ry, o) { PM39.ropeBucket(k, own(k, x, z, ry, o), o); void A; },
  lease_line(A, k, x, z, ry, o) { PM39.leaseLine(k, own(k, x, z, ry, o), o); void A; },
  cash_bucket(A, k, x, z, ry, o) { PM39.cashBucket(k, own(k, x, z, ry, o), o); void A; },
  earth_cut(A, k, x, z, ry, o) { PM39.earthCut(k, own(k, x, z, ry, o), o); void A; },
  stone_head(A, k, x, z, ry, o) { PM39.stoneHead(k, own(k, x, z, ry, o), o); void A; },
  earth_hole(A, k, x, z, ry, o) { PM39.earthHole(k, own(k, x, z, ry, o), o); void A; },
  big_auger(A, k, x, z, ry, o) { PM39.bigAuger(k, own(k, x, z, ry, o), o); void A; },
  tunnel_fall(A, k, x, z, ry, o) { PM39.tunnelFall(k, own(k, x, z, ry, o), o); void A; },
  pocket_burrito(A, k, x, z, ry, o) { PM39.pocketBurrito(k, own(k, x, z, ry, o), o); void A; },
  rope_toss(A, k, x, z, ry, o) { PM39.ropeToss(k, own(k, x, z, ry, o), o); void A; },
  ear_pull(A, k, x, z, ry, o) { PM39.earPull(k, own(k, x, z, ry, o), o); void A; },
  slip_paws(A, k, x, z, ry, o) { PM39.slipPaws(k, own(k, x, z, ry, o), o); void A; },
  earring_palm(A, k, x, z, ry, o) { PM39.earringPalm(k, own(k, x, z, ry, o), o); void A; },
  foot_gear(A, k, x, z, ry, o) { PM39.footGear(k, own(k, x, z, ry, o), o); void A; },
  box_gloves(A, k, x, z, ry, o) { PM39.boxGloves(k, own(k, x, z, ry, o), o); void A; },
  bus_tail(A, k, x, z, ry, o) { PM39.busTail(k, own(k, x, z, ry, o), o); void A; },
  fly_cap(A, k, x, z, ry, o) { PM39.flyCap(k, own(k, x, z, ry, o), o); void A; },
  slope_run(A, k, x, z, ry, o) { PM39.slopeRun(k, own(k, x, z, ry, o), o); void A; },
  bus_cord(A, k, x, z, ry, o) { PM39.busCord(k, own(k, x, z, ry, o), o); void A; },
  roof_tower(A, k, x, z, ry, o) { PM40.roofTower(k, own(k, x, z, ry, o), o); void A; },
  breakfast(A, k, x, z, ry, o) { PM40.breakfast(k, own(k, x, z, ry, o), o); void A; },
  coin_leg(A, k, x, z, ry, o) { PM40.coinLeg(k, own(k, x, z, ry, o), o); void A; },
  plate_shade(A, k, x, z, ry, o) { PM40.plateShade(k, own(k, x, z, ry, o), o); void A; },
  tower_foot(A, k, x, z, ry, o) { PM40.towerFoot(k, own(k, x, z, ry, o), o); void A; },
  grave_cut(A, k, x, z, ry, o) { PM40.graveCut(k, own(k, x, z, ry, o), o); void A; },
  dig_claw(A, k, x, z, ry, o) { PM40.digClaw(k, own(k, x, z, ry, o), o); void A; },
  hammock(A, k, x, z, ry, o) { PM40.hammock(k, own(k, x, z, ry, o), o); void A; },
  cloud_floor(A, k, x, z, ry, o) { PM40.cloudFloor(k, own(k, x, z, ry, o), o); void A; },
  coin_toss(A, k, x, z, ry, o) { PM40.coinToss(k, own(k, x, z, ry, o), o); void A; },
  shade_veil(A, k, x, z, ry, o) { PM40.shadeVeil(k, own(k, x, z, ry, o), o); void A; },
  coffin_bench(A, k, x, z, ry, o) { PM40.coffinBench(k, own(k, x, z, ry, o), o); void A; },
  pipe_end(A, k, x, z, ry, o) { PM40.pipeEnd(k, own(k, x, z, ry, o), o); void A; },
  popcorn_tub(A, k, x, z, ry, o) { PM40.popcornTub(k, own(k, x, z, ry, o), o); void A; },
  dig_rig(A, k, x, z, ry, o) { PM40.digRig(k, own(k, x, z, ry, o), o); void A; },
  lock_hatch(A, k, x, z, ry, o) { PM40.lockHatch(k, own(k, x, z, ry, o), o); void A; },
  paint_drips(A, k, x, z, ry, o) { PM39.paintDrips(k, own(k, x, z, ry, o), o); void A; },
  mess_heap(A, k, x, z, ry, o) { PM40.messHeap(k, own(k, x, z, ry, o), o); void A; },
  dad_steps(A, k, x, z, ry, o) { PM40.dadSteps(k, own(k, x, z, ry, o), o); void A; },
  tv_off(A, k, x, z, ry, o) { PM40.tvOff(k, own(k, x, z, ry, o), o); void A; },
  ring_bell(A, k, x, z, ry, o) { PM40.ringBell(k, own(k, x, z, ry, o), o); void A; },
  floor_bed(A, k, x, z, ry, o) { PM39.floorBed(k, own(k, x, z, ry, o), o); void A; },
  garden_chair(A, k, x, z, ry, o) { PM39.gardenChair(k, own(k, x, z, ry, o), o); void A; },
  long_lease(A, k, x, z, ry, o) { PM39.longLease(k, own(k, x, z, ry, o), o); void A; },
  sign_hook(A, k, x, z, ry, o) { PM39.signHook(k, own(k, x, z, ry, o), o); void A; },
  bill_wrap(A, k, x, z, ry, o) { PM39.billWrap(k, own(k, x, z, ry, o), o); void A; },
  giant_key(A, k, x, z, ry, o) { PM39.giantKey(k, own(k, x, z, ry, o), o); void A; },
  porch_chair(A, k, x, z, ry, o) { PM39.porchChair(k, own(k, x, z, ry, o), o); void A; },
  climb_sky(A, k, x, z, ry, o) { PM39.climbSky(k, own(k, x, z, ry, o), o); void A; },
  db_meter(A, k, x, z, ry, o) { PM39.dbMeter(k, own(k, x, z, ry, o), o); void A; },
  sound_rings(A, k, x, z, ry, o) { PM39.soundRings(k, own(k, x, z, ry, o), o); void A; },
  two_floors(A, k, x, z, ry, o) { PM39.twoFloors(k, own(k, x, z, ry, o), o); void A; },
  glass_blast(A, k, x, z, ry, o) { PM39.glassBlast(k, own(k, x, z, ry, o), o); void A; },
  hush_cannon(A, k, x, z, ry, o) { PM39.hushCannon(k, own(k, x, z, ry, o), o); void A; },
  ear_bud(A, k, x, z, ry, o) { PM39.earBud(k, own(k, x, z, ry, o), o); void A; },
  last_floor(A, k, x, z, ry, o) { PM39.lastFloor(k, own(k, x, z, ry, o), o); void A; },
  house_boom(A, k, x, z, ry, o) { PM39.houseBoom(k, own(k, x, z, ry, o), o); void A; },
  space_wall(A, k, x, z, ry, o) { PM39.starSky(k, own(k, x, z, ry, o), o); void A; },
  slap_slipper(A, k, x, z, ry, o) { PM39.slapSlipper(k, own(k, x, z, ry, o), o); void A; },
  paw_watch(A, k, x, z, ry, o) { PM39.pawWatch(k, own(k, x, z, ry, o), o); void A; },
  jump_ruler(A, k, x, z, ry, o) { PM39.jumpRuler(k, own(k, x, z, ry, o), o); void A; },
  half_burrito(A, k, x, z, ry, o) { PM39.halfBurrito(k, own(k, x, z, ry, o), o); void A; },
  paw_up(A, k, x, z, ry, o) { PM39.pawUp(k, own(k, x, z, ry, o), o); void A; },
  sink_block(A, k, x, z, ry, o) { PM39.sinkBlock(k, own(k, x, z, ry, o), o); void A; },
  window_sill(A, k, x, z, ry, o) { PM39.windowSill(k, own(k, x, z, ry, o), o); void A; },
  ruin_yard(A, k, x, z, ry, o) { PM39.ruinYard(k, own(k, x, z, ry, o), o); void A; },
  bath_door(A, k, x, z, ry, o) { PM41.bathDoor(k, own(k, x, z, ry, o), o); void A; },
  feet_meter(A, k, x, z, ry, o) { PM41.feetMeter(k, own(k, x, z, ry, o), o); void A; },
  passport_page(A, k, x, z, ry, o) { PM41.passportPage(k, own(k, x, z, ry, o), o); void A; },
  dryer_pal(A, k, x, z, ry, o) { PM41.dryerPal(k, own(k, x, z, ry, o), o); void A; },
  laundry_nook(A, k, x, z, ry, o) { PM41.laundryNook(k, own(k, x, z, ry, o), o); void A; },
  bus_door(A, k, x, z, ry, o) { PM41.busDoor(k, own(k, x, z, ry, o), o); void A; },
  rear_window(A, k, x, z, ry, o) { PM41.rearWindow(k, own(k, x, z, ry, o), o); void A; },
  iron_car(A, k, x, z, ry, o) { PM41.ironCar(k, own(k, x, z, ry, o), o); void A; },
  mom_van(A, k, x, z, ry, o) { PM41.momVan(k, own(k, x, z, ry, o), o); void A; },
  roll_by(A, k, x, z, ry, o) { PM41.rollBy(k, own(k, x, z, ry, o), o); void A; },
  stop_light(A, k, x, z, ry, o) { PM41.stopLight(k, own(k, x, z, ry, o), o); void A; },
  fly_slipper(A, k, x, z, ry, o) { PM41.flySlipper(k, own(k, x, z, ry, o), o); void A; },
  brake_close(A, k, x, z, ry, o) { PM41.brakeClose(k, own(k, x, z, ry, o), o); void A; },
  lost_box(A, k, x, z, ry, o) { PM41.lostBox(k, own(k, x, z, ry, o), o); void A; },
  board_carry(A, k, x, z, ry, o) { PM41.boardCarry(k, own(k, x, z, ry, o), o); void A; },
  iron_stand(A, k, x, z, ry, o) { PM41.ironStand(k, own(k, x, z, ry, o), o); void A; },
  gnome(A, k, x, z, ry, o) { PM42.gnome(k, own(k, x, z, ry, o), o); void A; },
  dream_car(A, k, x, z, ry, o) { PM42.dreamCar(k, own(k, x, z, ry, o), o); void A; },
  car_den(A, k, x, z, ry, o) { PM42.carDen(k, own(k, x, z, ry, o), o); void A; },
  neon_track(A, k, x, z, ry, o) { PM42.neonTrack(k, own(k, x, z, ry, o), o); void A; },
  dream_front(A, k, x, z, ry, o) { PM42.dreamFront(k, own(k, x, z, ry, o), o); void A; },
  loop_cut(A, k, x, z, ry, o) { PM42.loopCut(k, own(k, x, z, ry, o), o); void A; },
  lux_garage(A, k, x, z, ry, o) { PM42.luxGarage(k, own(k, x, z, ry, o), o); void A; },
  plot_cut(A, k, x, z, ry, o) { PM42.plotCut(k, own(k, x, z, ry, o), o); void A; },
  shovel_rock(A, k, x, z, ry, o) { PM42.shovelRock(k, own(k, x, z, ry, o), o); void A; },
  roll_house(A, k, x, z, ry, o) { PM42.rollHouse(k, own(k, x, z, ry, o), o); void A; },
  big_lake(A, k, x, z, ry, o) { PM42.bigLake(k, own(k, x, z, ry, o), o); void A; },
  swim_duck(A, k, x, z, ry, o) { PM42.swimDuck(k, own(k, x, z, ry, o), o); void A; },
  mega_flamingo(A, k, x, z, ry, o) { PM42.megaFlamingo(k, own(k, x, z, ry, o), o); void A; },
  moon_window(A, k, x, z, ry, o) { PM42.moonWindow(k, own(k, x, z, ry, o), o); void A; },
  fridge_fish(A, k, x, z, ry, o) { PM42.fridgeFish(k, own(k, x, z, ry, o), o); void A; },
  fling_thing(A, k, x, z, ry, o) { PM42.flingThing(k, own(k, x, z, ry, o), o); void A; },
  wood_tub(A, k, x, z, ry, o) { PM42.woodTub(k, own(k, x, z, ry, o), o); void A; },
  home_brain(A, k, x, z, ry, o) { PM42.homeBrain(k, own(k, x, z, ry, o), o); void A; },
  flip_kitchen(A, k, x, z, ry, o) { PM42.flipKitchen(k, own(k, x, z, ry, o), o); void A; },
  float_pair(A, k, x, z, ry, o) { PM42.floatPair(k, own(k, x, z, ry, o), o); void A; },
  moon_field(A, k, x, z, ry, o) { PM42.moonField(k, own(k, x, z, ry, o), o); void A; },
  flat_stack(A, k, x, z, ry, o) { PM43.flatStack(k, own(k, x, z, ry, o), o); void A; },
  jack_big(A, k, x, z, ry, o) { PM43.jackBig(k, own(k, x, z, ry, o), o); void A; },
  low_ceil(A, k, x, z, ry, o) { PM43.lowCeil(k, own(k, x, z, ry, o), o); void A; },
  bell_baby(A, k, x, z, ry, o) { PM43.bellBaby(k, own(k, x, z, ry, o), o); void A; },
  saw_closet(A, k, x, z, ry, o) { PM43.sawCloset(k, own(k, x, z, ry, o), o); void A; },
  walk_light(A, k, x, z, ry, o) { PM43.walkLight(k, own(k, x, z, ry, o), o); void A; },
  cream_truck(A, k, x, z, ry, o) { PM43.creamTruck(k, own(k, x, z, ry, o), o); void A; },
  snail_go(A, k, x, z, ry, o) { PM43.snailGo(k, own(k, x, z, ry, o), o); void A; },
  squeak_shoes(A, k, x, z, ry, o) { PM43.squeakShoes(k, own(k, x, z, ry, o), o); void A; },
  walker_go(A, k, x, z, ry, o) { PM43.walkerGo(k, own(k, x, z, ry, o), o); void A; },
  snack_counter(A, k, x, z, ry, o) { PM43.snackCounter(k, own(k, x, z, ry, o), o); void A; },
  vanilla_candle(A, k, x, z, ry, o) { PM43.vanillaCandle(k, own(k, x, z, ry, o), o); void A; },
  kick_scooter(A, k, x, z, ry, o) { PM43.kickScooter(k, own(k, x, z, ry, o), o); void A; },
  race_bike(A, k, x, z, ry, o) { PM43.raceBike(k, own(k, x, z, ry, o), o); void A; },
  peloton(A, k, x, z, ry, o) { PM43.peloton(k, own(k, x, z, ry, o), o); void A; },
  little_stick(A, k, x, z, ry, o) { PM43.littleStick(k, own(k, x, z, ry, o), o); void A; },
  bike_bell(A, k, x, z, ry, o) { PM43.bikeBell(k, own(k, x, z, ry, o), o); void A; },
  grawlix(A, k, x, z, ry, o) { PM43.grawlix(k, own(k, x, z, ry, o), o); void A; },
  yard_line(A, k, x, z, ry, o) { PM44.yardLine(k, own(k, x, z, ry, o), o); void A; },
  inch_shift(A, k, x, z, ry, o) { PM44.inchShift(k, own(k, x, z, ry, o), o); void A; },
  post_pull(A, k, x, z, ry, o) { PM44.postPull(k, own(k, x, z, ry, o), o); void A; },
  growl_hole(A, k, x, z, ry, o) { PM44.growlHole(k, own(k, x, z, ry, o), o); void A; },
  yard_paper(A, k, x, z, ry, o) { PM44.yardPaper(k, own(k, x, z, ry, o), o); void A; },
  yard_window(A, k, x, z, ry, o) { PM44.yardWindow(k, own(k, x, z, ry, o), o); void A; },
  jet_lift(A, k, x, z, ry, o) { PM44.jetLift(k, own(k, x, z, ry, o), o); void A; },
  town_below(A, k, x, z, ry, o) { PM44.townBelow(k, own(k, x, z, ry, o), o); void A; },
  pie_app(A, k, x, z, ry, o) { PM44.pieApp(k, own(k, x, z, ry, o), o); void A; },
  star_row(A, k, x, z, ry, o) { PM44.starRow(k, own(k, x, z, ry, o), o); void A; },
  grave_garden(A, k, x, z, ry, o) { PM44.graveGarden(k, own(k, x, z, ry, o), o); void A; },
  pie_splat(A, k, x, z, ry, o) { PM44.pieSplat(k, own(k, x, z, ry, o), o); void A; },
  lasagna_dish(A, k, x, z, ry, o) { PM44.lasagnaDish(k, own(k, x, z, ry, o), o); void A; },
  big_pie(A, k, x, z, ry, o) { PM44.bigPie(k, own(k, x, z, ry, o), o); void A; },
  frogs(A, k, x, z, ry, o) { PM44.frogs(k, own(k, x, z, ry, o), o); void A; },
  candle_sea(A, k, x, z, ry, o) { PM44.candleSea(k, own(k, x, z, ry, o), o); void A; },
  moto_crate(A, k, x, z, ry, o) { PM44.motoCrate(k, own(k, x, z, ry, o), o); void A; },
  iceland_view(A, k, x, z, ry, o) { PM44.icelandView(k, own(k, x, z, ry, o), o); void A; },
  face_bus(A, k, x, z, ry, o) { PM44.faceBus(k, own(k, x, z, ry, o), o); void A; },
  door_gap(A, k, x, z, ry, o) { PM44.doorGap(k, own(k, x, z, ry, o), o); void A; },
  cash_split(A, k, x, z, ry, o) { PM44.cashSplit(k, own(k, x, z, ry, o), o); void A; },
  ex_list(A, k, x, z, ry, o) { PM44.exList(k, own(k, x, z, ry, o), o); void A; },
  // ---- los seis vídeos de anoche (réplica del vídeo de Luis del 1-1-2027, Pieces45.ts)
  messy_room(A, k, x, z, ry, o) { PM45.messyRoom(k, own(k, x, z, ry, o), nums(o)); void A; },
  club_bar(A, k, x, z, ry, o) { PM45.clubBar(k, own(k, x, z, ry, o), o); void A; },
  pee_arc(A, k, x, z, ry, o) { PM45.peeArc(k, own(k, x, z, ry, o), o); void A; },
  club_door(A, k, x, z, ry, o) { PM45.clubDoor(k, own(k, x, z, ry, o), o); void A; },
  taco_stand(A, k, x, z, ry, o) { PM45.tacoStand(k, own(k, x, z, ry, o), o); void A; },
  card_reader(A, k, x, z, ry, o) { const look = A.heroLook(); PM45.cardReader(k, own(k, x, z, ry, o), { ...o, hand: look.hand, sleeve: look.sleeve }); },
  round_about(A, k, x, z, ry, o) { PM45.roundAbout(k, own(k, x, z, ry, o), nums(o)); void A; },
  /** `legs`: cuándo cae él de cabeza en el maletero (desde ahí, solo se le ven las patas pataleando); 0 o menos, ya está dentro */
  cab_back(A, k, x, z, ry, o) { const g = own(k, x, z, ry, o); PM45.cabBack(k, g, o); if (o.legs === undefined) return; const L = k.group(0, 1.02, -0.3, g), r = k.group(0, 0, 0, L); r.rotation.z = Math.PI; r.position.y = 0.74; const e = A.setActor?.(k, String(o.who ?? "hero"), { pose: "run", mood: "shock", fx: 0.5 }); if (!e) return; e.root.removeFromParent(); r.add(e.root); e.run(0);
    k.ups.push((t: number) => { const u = BEAT.bt - when(o.legs), v = Math.min(1, Math.max(0, 1 + u / 0.3)), f = u < 0 ? 1 - v * v : 0, b = u > 0 ? Math.exp(-u * 7) * Math.cos(u * 20) : 0; L.visible = v > 0; L.position.set(-1.5 * f, 1.02 + 1.75 * Math.sin(Math.PI * 0.5 * f) - 0.1 * b, -0.3 + 0.5 * f); L.rotation.set(0.86 - 0.5 * f + 0.05 * Math.sin(t * 8.3), 0, 0.9 * f + 0.1 * Math.sin(t * 5.1)); r.rotation.y = 0.22 * Math.sin(t * 6.3); e.run(t); }); },
  // ---- se apunta a buscarse a sí mismo (réplica del vídeo de Luis del 2-1-2027, Pieces46.ts)
  night_woods(A, k, x, z, ry, o) { PM46.nightWoods(k, own(k, x, z, ry, o), o); void A; },
  drawn_pine(A, k, x, z, ry, o) { PM46.drawnPine(k, own(k, x, z, ry, o), 0, 0, o.s ?? 1.8, C(o, "c", 0x2f7a62), o.i ?? 0); void A; },
  big_trunk(A, k, x, z, ry, o) { PM46.bigTrunk(k, own(k, x, z, ry, o), nums(o)); void A; },
  onoma_pop(A, k, x, z, ry, o) { PM46.onomaPop(k, own(k, x, z, ry, o), o); void A; },
  soft_glow(A, k, x, z, ry, o) { PM46.softGlow(k, own(k, x, z, ry, o), nums(o)); void A; },
  lamp_flare(A, k, x, z, ry, o) { PM46.lampFlare(k, own(k, x, z, ry, o), o); void A; },
  light_beam(A, k, x, z, ry, o) { PM46.lightBeam(k, own(k, x, z, ry, o), nums(o)); void A; },
  ray_burst(A, k, x, z, ry, o) { PM46.rayBurst(k, own(k, x, z, ry, o), o); void A; },
  big_horn(A, k, x, z, ry, o) { PM46.bigHorn(k, own(k, x, z, ry, o), o); void A; },
  rock_lift(A, k, x, z, ry, o) { PM46.rockLift(k, own(k, x, z, ry, o), nums(o)); void A; },
  signup_sheet(A, k, x, z, ry, o) { PM46.signupSheet(k, own(k, x, z, ry, o), o); void A; },
  missing_poster(A, k, x, z, ry, o) { PM46.missingPoster(k, own(k, x, z, ry, o), o); void A; },
  ranger_ring(A, k, x, z, ry, o) { PM46.rangerRing(k, own(k, x, z, ry, o), o); void A; },
  bear_open(A, k, x, z, ry, o) { PM46.bearOpen(k, own(k, x, z, ry, o), o); void A; },
  pant_tug(A, k, x, z, ry, o) { PM46.pantTug(k, own(k, x, z, ry, o), nums(o)); void A; },
  mission_room(A, k, x, z, ry, o) { PM46.missionRoom(k, own(k, x, z, ry, o), o); void A; },
  sat_view(A, k, x, z, ry, o) { PM46.satView(k, own(k, x, z, ry, o), o); void A; },
  lighter_up(A, k, x, z, ry, o) { const g = own(k, x, z, ry, o); g.scale.setScalar(o.s ?? 1.5); PM46.lighter(k, g); void A; },
  sad_puff(A, k, x, z, ry, o) { PM46.sadPuff(k, own(k, x, z, ry, o), o); void A; },
  torch_at(A, k, x, z, ry, o) { PM46.torchAt(k, own(k, x, z, ry, o), o); void A; },
  torch_front(A, k, x, z, ry, o) { PM46.torchFront(k, own(k, x, z, ry, o), o); void A; },
  chase_ring(A, k, x, z, ry, o) { PM46.chaseRing(k, own(k, x, z, ry, o), o); void A; },
  loose_hat(A, k, x, z, ry, o) { PM46.looseHat(k, own(k, x, z, ry, o), o); void A; },
  saw_trunk(A, k, x, z, ry, o) { PM46.sawTrunk(k, own(k, x, z, ry, o), o); void A; },
  trees_fall(A, k, x, z, ry, o) { PM46.treesFall(k, own(k, x, z, ry, o), o); void A; },
  stump_field(A, k, x, z, ry, o) { PM46.stumpField(k, own(k, x, z, ry, o), o); void A; },
  sock_casket(A, k, x, z, ry, o) { PM46.sockCasket(k, own(k, x, z, ry, o), o); void A; },
  hug_rock(A, k, x, z, ry, o) { PM46.hugRock(k, own(k, x, z, ry, o), o); void A; },
  our_earl(A, k, x, z, ry, o) { PM46.ourEarl(k, own(k, x, z, ry, o), o); void A; },
  debt_wreath(A, k, x, z, ry, o) { PM46.debtWreath(k, own(k, x, z, ry, o), o); void A; },
  hats_up(A, k, x, z, ry, o) { PM46.hatsUp(k, own(k, x, z, ry, o), o); void A; },
  // ---- «Cambio de planes» (2-1-2027, el tercer vídeo que mandó Luis; Pieces47.ts): la cinta de la caja, la caja XXL, el techo del súper, la puerta de ella por fuera y por dentro, la pared del padre y el apretón
  checkout_belt(A, k, x, z, ry, o) { PM47.checkoutBelt(k, own(k, x, z, ry, o), { skin: A.heroLook().hand, ...o }); },
  xxl_box(A, k, x, z, ry, o) { PM47.xxlBox(k, own(k, x, z, ry, o), nums(o)); void A; },
  store_top(A, k, x, z, ry, o) { PM47.storeTop(k, own(k, x, z, ry, o), nums(o)); void A; },
  date_porch(A, k, x, z, ry, o) { PM47.datePorch(k, own(k, x, z, ry, o), o); void A; },
  doorway_in(A, k, x, z, ry, o) { PM47.doorwayIn(k, own(k, x, z, ry, o), o); void A; },
  dad_wall(A, k, x, z, ry, o) { PM47.dadWall(k, own(k, x, z, ry, o), o); void A; },
  hand_crush(A, k, x, z, ry, o) { PM47.handCrush(k, own(k, x, z, ry, o), o); void A; },
  sore_hand(A, k, x, z, ry, o) { PM47.soreHand(k, own(k, x, z, ry, o), { skin: A.heroLook().hand, ...o }); },
  date_roses(A, k, x, z, ry, o) { PM47.roses(k, own(k, x, z, ry, o), nums(o)); void A; },
  hoodie_hall(A, k, x, z, ry, o) { PM35.hoodieHall(k, own(k, x, z, ry, o), o); void A; },
  one_hoodie(A, k, x, z, ry, o) { PM35.oneHoodie(k, own(k, x, z, ry, o), o); void A; },
  peep_hole(A, k, x, z, ry, o) { PM35.peepHole(k, own(k, x, z, ry, o), o); void A; },
  street_sign(A, k, x, z, ry, o) { PM35.streetSign(k, own(k, x, z, ry, o), o); void A; },
  pup_arms(A, k, x, z, ry, o) { CUTE.pupsInArms(k, own(k, x, z, ry, o), o); void A; },
  hoodie_rack(A, k, x, z, ry, o) { PM35.hoodieRack(k, own(k, x, z, ry, o), o); void A; },
  lone_hanger(A, k, x, z, ry, o) { PM35.loneHanger(k, own(k, x, z, ry, o), o); void A; },
  forklift(A, k, x, z, ry, o) { PM35.forklift(k, own(k, x, z, ry, o), o); void A; },
  door_in(A, k, x, z, ry, o) { PM35.doorIn(k, own(k, x, z, ry, o), o); void A; },
  barricade(A, k, x, z, ry, o) { PM35.barricade(k, own(k, x, z, ry, o), o); void A; },
  rug_man(A, k, x, z, ry, o) { PM35.rugFlat(k, own(k, x, z, ry, o), o); void A; },
  mirror_frame(A, k, x, z, ry, o) { PM35.mirrorFrame(k, own(k, x, z, ry, o), o); void A; },
  papel_row(A, k, x, z, ry, o) { PM35.papelRow(k, own(k, x, z, ry, o), o); void A; },
  plate_tower(A, k, x, z, ry, o) { PM35.plateTower(k, own(k, x, z, ry, o), o); void A; },
  guitar_held(A, k, x, z, ry, o) { PM35.guitarHeld(k, own(k, x, z, ry, o), o); void A; },
  ice_tub(A, k, x, z, ry, o) { PM35.iceTub(k, own(k, x, z, ry, o), o); void A; },
  curtain_wrap(A, k, x, z, ry, o) { PM35.curtainWrap(k, own(k, x, z, ry, o), o); void A;   // quien va envuelto en ella y solo está de pie, con los brazos dentro: le salía la mano a través de la tela (30-12-2026)
    tuckArms(k, (q) => Math.hypot(q.position.x - x, q.position.z - z) < 0.12); },
  squeaky_toy(A, k, x, z, ry, o) { PM35.squeakyToy(k, own(k, x, z, ry, o), o); void A; },
  pan_fall(A, k, x, z, ry, o) { PM35.panFall(k, own(k, x, z, ry, o), o); void A; },
  pie_dish(A, k, x, z, ry, o) { PM35.pieDish(k, own(k, x, z, ry, o), o); void A; },
  god_paper(A, k, x, z, ry, o) { PM35.godPaper(k, own(k, x, z, ry, o), o); void A; },
  mahjong_table(A, k, x, z, ry, o) { PM34.mahjongTable(k, own(k, x, z, ry, o), o); void A; },
  tile_hand(A, k, x, z, ry, o) { PM34.tileHand(k, own(k, x, z, ry, o), o); void A; },
  tile_scatter(A, k, x, z, ry, o) { PM34.tileScatter(k, own(k, x, z, ry, o), o); void A; },
  domino_row(A, k, x, z, ry, o) { PM34.dominoRow(k, own(k, x, z, ry, o), o); void A; },
  lantern_row(A, k, x, z, ry, o) { PM34.lanternRow(k, own(k, x, z, ry, o), o); void A; },
  lantern_street(A, k, x, z, ry, o) { PM34.lanternStreet(k, own(k, x, z, ry, o), o); void A; },
  big_watch(A, k, x, z, ry, o) { PM34.bigWatch(k, own(k, x, z, ry, o), o); void A; },
  fish_stand(A, k, x, z, ry, o) { PM34.fishStand(k, own(k, x, z, ry, o), o); void A; },
  bun_shelf(A, k, x, z, ry, o) { PM34.bunShelf(k, own(k, x, z, ry, o), o); void A; },
  truck_seat(A, k, x, z, ry, o) { PM34.truckSeat(k, own(k, x, z, ry, o), o); void A; },
  dog_case(A, k, x, z, ry, o) { PM34.dogCase(k, own(k, x, z, ry, o), o); void A; },
  wave_screen(A, k, x, z, ry, o) { PM34.waveScreen(k, own(k, x, z, ry, o), o); void A; },
  before_after(A, k, x, z, ry, o) { PM34.beforeAfter(k, own(k, x, z, ry, o), o); void A; },
  vent_tunnel(A, k, x, z, ry, o) { PM34.ventTunnel(k, own(k, x, z, ry, o), o); void A; },
  safe_nest(A, k, x, z, ry, o) { PM34.safeNest(k, own(k, x, z, ry, o), o); void A; },
  big_digits(A, k, x, z, ry, o) { PM34.bigDigits(k, own(k, x, z, ry, o), o); void A; },
  framed_texts(A, k, x, z, ry, o) { PM34.framedTexts(k, own(k, x, z, ry, o), o); void A; },
  party_wall(A, k, x, z, ry, o) { PM34.partyWall(k, own(k, x, z, ry, o), o); void A; },
  fine_tape(A, k, x, z, ry, o) { PM34.fineTape(k, own(k, x, z, ry, o), o); void A; },
  avo_bin(A, k, x, z, ry, o) { PM34.avoBin(k, own(k, x, z, ry, o), o); void A; },
  pea_freezer(A, k, x, z, ry, o) { PM34.peaFreezer(k, own(k, x, z, ry, o), o); void A; },
  cereal_box(A, k, x, z, ry, o) { PM34.cerealBox(k, own(k, x, z, ry, o), o); void A; },
  mop_bucket(A, k, x, z, ry, o) { PM34.mopBucket(k, own(k, x, z, ry, o), o); void A; },
  dog_tag(A, k, x, z, ry, o) { PM34.dogTag(k, own(k, x, z, ry, o), o); void A; },
  wedding_cake(A, k, x, z, ry, o) { PM34.weddingCake(k, own(k, x, z, ry, o), o); void A; },
  rocker(A, k, x, z, ry, o) { PM34.rocker(k, own(k, x, z, ry, o), o); void A; },
  shop_app(A, k, x, z, ry, o) { PM34.shopApp(k, own(k, x, z, ry, o), o); void A; },
  kayak(A, k, x, z, ry, o) { PM34.kayak(k, own(k, x, z, ry, o), o); void A; },
  duck_sea(A, k, x, z, ry, o) { PM34.duckSea(k, own(k, x, z, ry, o), o); void A; },
  couch_horse(A, k, x, z, ry, o) { PM34.couchHorse(k, own(k, x, z, ry, o), o); void A; },
  photo_post(A, k, x, z, ry, o) { PM34.photoPost(k, own(k, x, z, ry, o), o); void A; },
  truck_feed(A, k, x, z, ry, o) { PM34.truckFeed(k, own(k, x, z, ry, o), o); void A; },
  white_board(A, k, x, z, ry, o) { PM34.whiteBoard(k, own(k, x, z, ry, o), o); void A; },
  thumb_xray(A, k, x, z, ry, o) { PM34.thumbXray(k, own(k, x, z, ry, o), o); void A; },
  heart_button(A, k, x, z, ry, o) { PM34.heartButton(k, own(k, x, z, ry, o), o); void A; },
  typing_screen(A, k, x, z, ry, o) { PM34.typingScreen(k, own(k, x, z, ry, o), o); void A; },
  thermo_big(A, k, x, z, ry, o) { PM33.thermoBig(k, own(k, x, z, ry, o), o); void A; },
  wall_prints(A, k, x, z, ry, o) { PM33.wallPrints(k, own(k, x, z, ry, o), o); void A; },
  sweater_pile(A, k, x, z, ry, o) { PM33.sweaterPile(k, own(k, x, z, ry, o), o); void A; },
  long_beard(A, k, x, z, ry, o) { PM33.longBeard(k, own(k, x, z, ry, o), o); void A; },
  poll_phone(A, k, x, z, ry, o) { PM33.pollPhone(k, own(k, x, z, ry, o), o); void A; },
  vote_hall(A, k, x, z, ry, o) { PM33.voteHall(k, own(k, x, z, ry, o), o); void A; },
  pass_screen(A, k, x, z, ry, o) { PM33.passScreen(k, own(k, x, z, ry, o), o); void A; },
  cat_loaf(A, k, x, z, ry, o) { PM33.catLoaf(k, own(k, x, z, ry, o), o); void A; },
  room_fire(A, k, x, z, ry, o) { PM33.roomFire(k, own(k, x, z, ry, o), o); void A; },
  bag_one(A, k, x, z, ry, o) { PM33.bagOne(k, own(k, x, z, ry, o), o); void A; },
  bag_cabinet(A, k, x, z, ry, o) { PM33.bagCabinet(k, own(k, x, z, ry, o), o); void A; },
  bag_chain(A, k, x, z, ry, o) { PM33.bagChain(k, own(k, x, z, ry, o), o); void A; },
  bag_world(A, k, x, z, ry, o) { PM33.bagWorld(k, own(k, x, z, ry, o), o); void A; },
  suspect_wall(A, k, x, z, ry, o) { PM33.heightWall(k, own(k, x, z, ry, o), o); void A; },
  safe_big(A, k, x, z, ry, o) { PM33.safeBig(k, own(k, x, z, ry, o), o); void A; },
  glow_door(A, k, x, z, ry, o) { PM33.glowDoor(k, own(k, x, z, ry, o), o); void A; },
  pass_flip(A, k, x, z, ry, o) { PM33.passFlip(k, own(k, x, z, ry, o), o); void A; },
  good_bag(A, k, x, z, ry, o) { PM33.goodBag(k, own(k, x, z, ry, o), o); void A; },
  bowl_lanes(A, k, x, z, ry, o) { PM29.bowlLanes(k, own(k, x, z, ry, o), o); void A; },
  name_tag(A, k, x, z, ry, o) { PM29.nameTag(k, own(k, x, z, ry, o), o); void A; },
  chin_bits(A, k, x, z, ry, o) { PM29.chinBits(k, own(k, x, z, ry, o), o); void A; },
  button_pop(A, k, x, z, ry, o) { PM29.buttonPop(k, own(k, x, z, ry, o), o); void A; },
  rods_up(A, k, x, z, ry, o) { PM29.rodsUp(k, own(k, x, z, ry, o), o); void A; },
  curb_stand(A, k, x, z, ry, o) { PM28.curbStand(k, own(k, x, z, ry, o), o); void A; },
  pop_stand(A, k, x, z, ry, o) { PM28.popStand(k, own(k, x, z, ry, o), o); void A; },
  room_window(A, k, x, z, ry, o) { PM28.roomWindow(k, own(k, x, z, ry, o), o); void A; },
  kitchen_cart(A, k, x, z, ry, o) { PM28.kitchenCart(k, own(k, x, z, ry, o), o); void A; },
  bare_lot(A, k, x, z, ry, o) { PM28.bareLot(k, own(k, x, z, ry, o), o); void A; },
  bell_plate(A, k, x, z, ry, o) { PM28.bellPlate(k, own(k, x, z, ry, o), o); void A; },
  casserole(A, k, x, z, ry, o) { PM28.casserole(k, own(k, x, z, ry, o), o); void A; },
  puck_table(A, k, x, z, ry, o) { PM28.puckTable(k, own(k, x, z, ry, o), o); void A; },
  two_shakers(A, k, x, z, ry, o) { PM28.twoShakers(k, own(k, x, z, ry, o)); void A; },
  kitchen_door(A, k, x, z, ry, o) { PM28.kitchenDoor(k, own(k, x, z, ry, o), o); void A; },
  run_world(A, k, x, z, ry, o) { PM27.runWorld(k, own(k, x, z, ry, o), o); void A; },
  run_crowd(A, k, x, z, ry, o) { PM27.runCrowd(k, own(k, x, z, ry, o), o, A); },
  horde(A, k, x, z, ry, o) { PM27.horde(k, own(k, x, z, ry, o), o); void A; },
  gallop(A, k, x, z, ry, o) { PM27.gallop(k, own(k, x, z, ry, o), o); void A; },
  sloth(A, k, x, z, ry, o) { PM27.sloth(k, own(k, x, z, ry, o), o); void A; },
  cake_run(A, k, x, z, ry, o) { PM27.cakeRun(k, own(k, x, z, ry, o), o); void A; },
  tank_run(A, k, x, z, ry, o) { PM27.tankRun(k, own(k, x, z, ry, o), o); void A; },
  speed_sign(A, k, x, z, ry, o) { PM27.speedSign(k, own(k, x, z, ry, o), o); void A; },
  gym_front(A, k, x, z, ry, o) { PM27.gymFront(k, own(k, x, z, ry, o), o); void A; },
  news_room(A, k, x, z, ry, o) { PM27.newsRoom(k, own(k, x, z, ry, o), o); void A; },
  step_watch(A, k, x, z, ry, o) { PM27.stepWatch(k, own(k, x, z, ry, o), o); void A; },
  globe_run(A, k, x, z, ry, o) { PM27.globeRun(k, own(k, x, z, ry, o), o); void A; },
  milk_rings(A, k, x, z, ry, o) { PM27.milkRings(k, own(k, x, z, ry, o), o); void A; },
  napkin(A, k, x, z, ry, o) { PM26.napkin(k, own(k, x, z, ry, o), o); void A; },
  bank_front(A, k, x, z, ry, o) { PM26.bankFront(k, own(k, x, z, ry, o), o); void A; },
  bank_room(A, k, x, z, ry, o) { PM26.bankRoom(k, own(k, x, z, ry, o), o); void A; },
  big_check(A, k, x, z, ry, o) { PM26.bigCheck(k, own(k, x, z, ry, o), o); void A; },
  napkin_tower(A, k, x, z, ry, o) { PM26.napkinTower(k, own(k, x, z, ry, o), o); void A; },
  desk_farm(A, k, x, z, ry, o) { PM26.deskFarm(k, own(k, x, z, ry, o), o); void A; },
  napkin_truck(A, k, x, z, ry, o) { PM26.napkinTruck(k, own(k, x, z, ry, o), o); void A; },
  idea_stage(A, k, x, z, ry, o) { PM26.ideaStage(k, own(k, x, z, ry, o), o); void A; },
  crowd_sea(A, k, x, z, ry, o) { PM26.crowdSea(k, own(k, x, z, ry, o), o, A); },
  beer_fridge(A, k, x, z, ry, o) { PM26.beerFridge(k, own(k, x, z, ry, o), o); void A; },
  napkin_stand(A, k, x, z, ry, o) { PM26.napkinStand(k, own(k, x, z, ry, o), o); void A; },
  carpet_red(A, k, x, z, ry, o) { PM26.carpetRed(k, own(k, x, z, ry, o), o); void A; },
  roof_sign(A, k, x, z, ry, o) { PM26.roofSign(k, own(k, x, z, ry, o), o); void A; },
  mugs(A, k, x, z, ry, o) { PM26.mugs(k, own(k, x, z, ry, o), o); void A; },
  card_home(A, k, x, z, ry, o) { PM25.cardHome(k, own(k, x, z, ry, o), o); void A; },
  box_street(A, k, x, z, ry, o) { const g = k.group(x, 0, z); g.rotation.y = ry; g.userData.decor = true; g.userData.air = true; PM25.boxStreet(k, g, o); void A; },
  rat(A, k, x, z, ry, o) { PM25.rat(k, own(k, x, z, ry, o), o); void A; },
  flute_cut(A, k, x, z, ry, o) { PM25.fluteCut(k, own(k, x, z, ry, o), o); void A; },
  cam_word(A, k, x, z, ry, o) { PM24.camWord(k, own(k, 0, 0, 0, {}), o); void A; void x; void z; void ry; },
  news_bar(A, k, x, z, ry, o) { PM22.newsBar(k, own(k, x, z, ry, o), nums(o)); void A; },
  hover_foot(A, k, x, z, ry, o) { PM21.hoverFoot(k, own(k, x, z, ry, o), { look: A.heroLook(), ...nums(o) }); },
  foam_trail(A, k, x, z, ry, o) { PM18.foamTrail(k, own(k, x, z, ry, o), nums(o)); void A; },
  arm_in(A, k, x, z, ry, o) { PM19.armIn(k, own(k, x, z, ry, o), { look: A.heroLook(), ...nums(o) }); },
  terms_page(A, k, x, z, ry, o) { PM19.termsPage(k, own(k, x, z, ry, o), nums(o)); void A; },
  terms_roll(A, k, x, z, ry, o) { PM19.termsRoll(k, own(k, x, z, ry, o), nums(o)); void A; },
  horse(A, k, x, z, ry, o) { PM19.horse(k, own(k, x, z, ry, o), nums(o)); void A; },
  wave_sea(A, k, x, z, ry, o) { PM19.waveSea(k, own(k, x, z, ry, o), nums(o)); void A; },
  cookie_ship(A, k, x, z, ry, o) { PM19.cookieShip(k, own(k, x, z, ry, o), nums(o)); void A; },
  cookie_raft(A, k, x, z, ry, o) { PM19.cookieRaft(k, own(k, x, z, ry, o), nums(o)); void A; },
  page_mountain(A, k, x, z, ry, o) { PM19.pageMountain(k, own(k, x, z, ry, o), nums(o)); void A; },
  recliner(A, k, x, z, ry, o) { PM19.recliner(k, own(k, x, z, ry, o), nums(o)); void A; },
  boat_tv(A, k, x, z, ry, o) { PM19.boatTv(k, own(k, x, z, ry, o), nums(o)); void A; },
  boat_spot(A, k, x, z, ry, o) { PM19.boatSpot(k, own(k, x, z, ry, o), nums(o)); void A; },
  hook_line(A, k, x, z, ry, o) { PM19.hookLine(k, own(k, x, z, ry, o), nums(o)); void A; },
  wall_mark(A, k, x, z, ry, o) { PM19.wallMark(k, own(k, x, z, ry, o), nums(o)); void A; },
  brain_cap(A, k, x, z, ry, o) { PM19.brainCap(k, own(k, x, z, ry, o), nums(o)); void A; },
  webs(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); Object.assign(g.userData, { air: true, decor: true }); PM19.webs(k, g, (o.L ?? [[0, 1, 0, 0.3]]) as number[][]); void A; },
  tv_remote_big(A, k, x, z, ry, o) { PM19.tvRemote(k, own(k, x, z, ry, o), nums(o)); void A; },
  big_eye(A, k, x, z, ry, o) { PM19.bigEye(k, own(k, x, z, ry, o), nums(o)); void A; },
  brain_scan(A, k, x, z, ry, o) { PM19.brainScan(k, own(k, x, z, ry, o), nums(o)); void A; },
  pasta_plate(A, k, x, z, ry, o) { PM19.pastaPlate(k, own(k, x, z, ry, o), nums(o)); void A; },
  food_barrow(A, k, x, z, ry, o) { PM19.foodBarrow(k, own(k, x, z, ry, o), nums(o)); void A; },
  stuck_door(A, k, x, z, ry, o) { PM19.stuckDoor(k, own(k, x, z, ry, o), nums(o)); void A; },
  gravy_drip(A, k, x, z, ry, o) { PM19.gravyDrip(k, own(k, x, z, ry, o), nums(o)); void A; },
  truck_guest(A, k, x, z, ry, o) { PM19.truckGuest(k, own(k, x, z, ry, o), nums(o)); void A; },
  dog_family(A, k, x, z, ry, o) { PM19.dogFamily(k, own(k, x, z, ry, o), nums(o)); void A; },
  meatball_grid(A, k, x, z, ry, o) { PM19.meatballGrid(k, own(k, x, z, ry, o), nums(o)); void A; },
  meat_hold(A, k, x, z, ry, o) { PM19.meatball(k, own(k, x, z, ry, o), 0, 0, 0, o.r ?? 0.11); void A; },
  big_dog(A, k, x, z, ry, o) { PM19.bigDog(k, own(k, x, z, ry, o), nums(o)); void A; },
  drop_fork(A, k, x, z, ry, o) { PM19.dropFork(k, own(k, x, z, ry, { ...o, y: 0 }) /* la altura la pone la pieza: contada dos veces, el tenedor se quedaba a la altura de la cara */, nums(o)); void A; },
  rung_ladder(A, k, x, z, ry, o) { PM19.rungLadder(k, own(k, x, z, ry, o), nums(o)); void A; },
  slice_cloud(A, k, x, z, ry, o) { PM19.sliceCloud(k, own(k, x, z, ry, o), nums(o)); void A; },
  road_plate(A, k, x, z, ry, o) { PM19.roadPlate(k, own(k, x, z, ry, o), nums(o)); void A; },
  twin_houses(A, k, x, z, ry, o) { PM19.twinHouses(k, own(k, x, z, ry, o), nums(o)); void A; },
  /** Una pieza del kit torcida o medio hundida: `of` = cuál, `rz`, `rx` = cuánto se inclina, `y` = cuánto sube o baja, `with` = sus opciones. */
  tilt(A, k, x, z, ry, o) { const n = k.s.children.length; PROPS[String(o.of)]?.(A, k, x, z, ry, o.with ?? {}); k.s.children.slice(n).forEach((c: O) => { c.rotation.order = "YXZ"; c.rotation.z = o.rz ?? 0; c.rotation.x = o.rx ?? 0; c.position.y += o.y ?? 0; c.userData.air = true; c.userData.near = true; if (o.story) c.userData.story = true; }); },
  /** LA CÁMARA DE ESTE PLANO, PUESTA A MANO (26-12-2026, recreación del viral de la fila: cenital de la ciudad, a ras de suelo, por encima del hombro…). Con `insert: "plano"` en el beat y el protagonista como pieza
   *  (`actor` con `who: "hero"`), la cámara mira a (x, `y`, z) desde `d` metros, girada `ry` y `pitch` (positivo = desde arriba). `to` = {x, y, z, ry, pitch, d}: adónde llega en `T` segundos; `cuts` = [{t, x, y, z, ry, pitch, d}…]: salta de un sitio a otro dentro del mismo plano (montaje rápido); `still`: clavada; `fov`. */
  plano(A, k, x, z, ry, o) { const f = k.group(x, o.y ?? 1.1, z); Object.assign(f.userData, { air: true, decor: true, near: true, plano: true, dist: o.d ?? 6, ...(o.fov ? { fov: o.fov } : {}), ...(o.depth ? { depth: o.depth } : {}), ...(o.still ? { still: true } : {}), ...(o.roll ? { roll: o.roll } : {}) /* la cámara torcida: el golpe, el susto, el dolor (2-1-2027) */, ...(o.cuts ? { cortes: () => (o.cuts as O[]).map((c) => when(c.t)) } : {}) }); k.focus = f; const a = [x, o.y ?? 1.1, z, ry, o.pitch ?? 0.08, o.d ?? 6], b = o.to ? [o.to.x ?? a[0], o.to.y ?? a[1], o.to.z ?? a[2], o.to.ry ?? a[3], o.to.pitch ?? a[4], o.to.d ?? a[5]] : a;
    const set = (q: number[]) => { f.position.set(q[0], q[1], q[2]); f.rotation.set(-q[4], q[3], o.roll ?? 0, "YXZ"); f.userData.dist = q[5]; }, put = (w: number) => set(a.map((v, i) => v + (b[i] - v) * w)); put(0); const all: number[][] = [a, b]; const go = (u: () => void) => { f.userData.place = u; k.ups.push(u); }; /* `place`: la cámara, donde está en ESTE instante; quien la mira al recorrer el plano (Toon3D.span) la veía donde la dejó el último fotograma dibujado y el cuerpo quedaba un centímetro más allá según en qué trozo del vídeo se empezara (31-12-2026) */ f.userData.turn = (ry: number) => { all.forEach((q) => { q[3] = ry; }); put(0); }; f.userData.yaw = () => all[0][3]; /* de qué lado está el público (play) */ f.userData.rise = o.rise !== false && Math.abs(o.pitch ?? 0.08) < 0.4; /* el conjunto, en la parte de la pantalla que se ve (Rise.ts); mirando desde arriba, no */ /* de tres cuartos (Stage.turnCamera) */ if (o.via) { /* `via` [[cuándo, {x, y, z, ry, pitch, d}]…]: la cámara pasa por esos puntos sin pararse, como un dron (28-12-2026) */ const V: [unknown, number[]][] = [[0, a]]; (o.via as [unknown, O][]).forEach(([t, c]) => { const p = V[V.length - 1][1]; V.push([t, [c.x ?? p[0], c.y ?? p[1], c.z ?? p[2], c.ry ?? p[3], c.pitch ?? p[4], c.d ?? p[5]]]); }); all.push(...V.map(([, q]) => q)); go(() => { const T = V.map(([t]) => when(t)), n = V.length, u = Math.min(T[n - 1], Math.max(0, BEAT.bt)); let i = 0; while (i < n - 2 && u >= T[i + 1]) i++; const h = Math.max(0.01, T[i + 1] - T[i]), w = (u - T[i]) / h, w2 = w * w, w3 = w2 * w, vel = (j: number, c: number) => { if (j <= 0 || j >= n - 1) return 0; const s0 = (V[j][1][c] - V[j - 1][1][c]) / Math.max(0.01, T[j] - T[j - 1]), s1 = (V[j + 1][1][c] - V[j][1][c]) / Math.max(0.01, T[j + 1] - T[j]); return s0 * s1 <= 0 ? 0 : (2 * s0 * s1) / (s0 + s1); }; set(a.map((_, c) => (2 * w3 - 3 * w2 + 1) * V[i][1][c] + (w3 - 2 * w2 + w) * h * vel(i, c) + (3 * w2 - 2 * w3) * V[i + 1][1][c] + (w3 - w2) * h * vel(i + 1, c))); }); } else if (o.cuts) { const L = (o.cuts as O[]).map((c) => [c.x ?? a[0], c.y ?? a[1], c.z ?? a[2], c.ry ?? a[3], c.pitch ?? a[4], c.d ?? a[5]]); all.push(...L); go(() => { let i = -1; (o.cuts as O[]).forEach((c, j) => { if (BEAT.bt >= when(c.t)) i = j; }); f.userData.cut = i + 1; /* lo mira el ensayo: un corte pedido no es un salto */ if (i < 0) { if (o.to) put(Math.min(1, Math.max(0, BEAT.bt / (o.T ?? 1.2)))); else set(a); return; } /* tras el corte, la cámara sigue entrando un poco: quieta del todo parecía una foto */ const q = [...L[i]]; q[5] *= 1 - 0.045 * Math.min(2, BEAT.bt - when((o.cuts as O[])[i].t)); set(q); }); } else if (o.to) go(() => { const u = Math.min(1, Math.max(0, (BEAT.bt - (o.at ?? 0)) / (o.T ?? 1.2))); put(o.lin ? u : u * u * (3 - 2 * u)); });
    if (o.face && k.s) { /* `face`: primerísimo plano que no suelta los ojos: quien va fumado se balancea un palmo y gira la cabeza, y a un metro se le iba uno del cuadro (2-1-2027) */ const s = k.s, P = new A.THREE.Vector3(), Q = new A.THREE.Vector3(); let who: O | null = null, face: O | null = null; k.ups.push(() => { if (!face) { s.traverse((m: O) => { if (!who && Array.isArray(m.userData.home)) who = m; }); who?.traverse((m: O) => { if (!face && m.geometry?.userData?.face) face = m; }); } if (!face || !who) return; const [a1, b1] = face.geometry.userData.face.eyes as number[][]; face.updateWorldMatrix(true, false); P.set(a1[0], a1[1], a1[2]).applyMatrix4(face.matrixWorld).add(Q.set(b1[0], b1[1], b1[2]).applyMatrix4(face.matrixWorld)).multiplyScalar(0.5); if (!place0) put(0); else place0(); f.position.x += P.x - (who.userData.home as number[])[0]; }); const place0 = f.userData.place as (() => void) | undefined; } void A; },
  actor(A, k, x, z, ry, o) { if (o.seq && has("clean_frame")) o = { ...o, seq: seatedSteps(o.seq as O[]) }; const g = G(k, x, z, ry, o.who === "cat" || o.who === "dog" ? "animal" : o.y || (o.s ?? 1) > 1.24 || (o.s ?? 1) < 0.75 || LOOSE.has(String(o.pose)) || !!o.seq || !!o.hat || !!o.ghost || o.tail || KIDS.has(String(o.who)) ? "mascot" : "person");   /* más de 1,24 = grandullón de dibujos («two big guys»): sin el tope de estatura de la gente */ g.userData.air = true; g.userData.suelto = looseActor(o); const steps = [o, ...((o.seq ?? []) as O[])], sits = steps.some((v) => v.pose === "sit" || v.seat) && !steps.some((v) => (v.y ?? 0) < -0.3) /* a quien se traga el sofá, no */; if ((o.s ?? 1) > 1.24) g.userData.big = true; if (!o.y) g.userData.touch = { x: 0, y: 1.05 * (o.s ?? 1), z: 0 }; const q = k.group(0, o.y ?? 0, 0, g); if (o.s) q.scale.setScalar(o.s); nearHim(k, g, o, x, z); if (o.keep) g.userData.near = true; /* keep: es parte del gag aunque él pase por delante (la familia del sofá) */ if (o.focus) { const f = k.group(o.fx ?? 0, o.fy ?? 1.2, o.fw ? 0 : 0.3, g); if (o.fw) f.rotation.y = -ry; /* fw: la cámara no gira con él (de espaldas: se le ve la cola) */ f.userData.dist = o.fd ?? 3.6; k.focus = f; } if (o.go || o.gox) g.userData.going = true; if (o.go) { g.userData.near = true; k.ups.push(() => { g.position.z = z + o.go * BEAT.bt; }); } if (o.gox) { g.userData.near = true; k.ups.push(Object.assign(() => { g.position.x = (o.near !== undefined && BEAT.on ? BEAT.x + o.near * BEAT.close : x) + o.gox * BEAT.bt; }, { near: true })); } /* gox: se va andando de lado (con heading, hacia donde mira) */ if (!A.setActor || !k.s) return; const e = A.setActor(k, String(o.who ?? "dad"), { ...(o.pose === "point" && o.near && o.pair === undefined ? { pair: o.near < 0 ? 1 : -1, gap: Math.abs(o.near) } : {}) /* quien está a su lado le señala a él, no hacia fuera del plano (26-12-2026) */, ...o, fx: (((x * 7.3 + z * 3.1) % 1) + 1) % 1 }); if (!e) return; e.root.userData.home = [x, z]; if (has("clean_frame") && !o.y && !o.go && !o.gox && !o.ghost && !o.rock && o.legs !== false && o.who !== "cat" && o.who !== "dog") { const D = floorDown(o, x, z, ry); if (D.length) g.userData.tumba = D; else if (String((o.seq as O[] | undefined)?.[0]?.pose ?? o.pose) === "pull" && !o.paw && (!o.prop || o.prop === "none") && !steps.some((v) => v.to)) g.userData.tira = true;  const T = steps.find((v) => v.pose === "pull" && v.pair && v.gap && !v.paw && (!v.prop || v.prop === "none")); if (T) g.userData.tiraDe = { pair: T.pair, gap: T.gap, dz: T.dz ?? 0 }; }   /* quien acaba en el suelo: cómo y dónde queda lo decide Lying.ts con el sitio ya montado */ if (steps.every((v) => ["stand", "shiver", undefined].includes(v.pose as string) && !v.prop)) e.root.userData.quieto = true; if (sits) e.root.userData.sits = true; if (!sits && !o.go && !o.gox && o.legs !== false && has("clean_frame") && (o.seq ? (o.seq as O[]) : [o]).every((v) => (v.pose === "stand" || SEAT_IN.has(String(v.pose))) && !v.to && v.y === undefined && v.seat !== false)) e.root.userData.canSit = true; if (o.legs === false) e.root.userData.noLegs = true; if (o.boxed) e.root.userData.boxed = true; /* boxed: metido en algo, la cola no se ve */ if (has("clean_frame") && o.legs !== false && !sits && !o.go && !o.gox && !o.hop && !o.rock && !o.ghost && o.y === undefined && steps.every((v) => v.y === undefined && !/^(lie|sleep|fall|hang|climb|fly|float|crawl)$/.test(String(v.pose)))) g.userData.pisa = [[x, z], ...steps.slice(1).flatMap((v) => (v.to ? [v.to] : []))]; if (has("clean_frame") && o.legs !== false && !sits && !o.go && !o.gox && !o.hop && !o.rock && !o.ghost && (o.y ?? 0) > 0.5 && (o.s ?? 1) <= 1.3 && steps.every((v) => (v.y === undefined || v.y === o.y) && !/^(lie|sleep|fall|hang|climb|fly|float|crawl|swim)$/.test(String(v.pose)))) { g.userData.pisa = [[x, z], ...steps.flatMap((v) => (v.to ? [v.to] : []))]; g.userData.alto = true; } /* subido a algo con la altura a ojo: si los pies quedan hundidos en el techo del camión, encima (1-1-2027) */   /* de pie en el suelo: si ahí hay una tarima, encima de ella (Footing.ts) */ e.root.removeFromParent(); const R = [o, ...((o.seq ?? []) as O[])].some((v) => v.rz !== undefined || v.rx !== undefined || v.spin) ? k.group(0, o.py ?? 0.85, 0, q) : null; if (R) { R.rotation.order = "YXZ"; k.group(0, -(o.py ?? 0.85), 0, R).add(e.root); if (!o.seq) k.ups.push(() => { R.rotation.set(o.rx ?? 0, 0, (o.rz ?? 0) + (o.spin ?? 0) * BEAT.bt); }); else R.rotation.set(o.rx ?? 0, 0, o.rz ?? 0); } else q.add(e.root); /* rz / rx / spin: el cuerpo entero inclinado o dando vueltas alrededor de la barriga (rodar, flotar, resbalar tumbado; 28-12-2026) */ if (o.legs === false) e.root.userData.noLegs = true; if (o.load) PM16.bagLoad(k, q, o.load === true ? {} : o.load); /* cargado de bolsas de la compra (27-12-2026) */ if (o.ghost) { const f = k.group(0, 0, 0, q); f.add(e.root); PM14.ghostly(k, f, e.root, o.ghost === true ? {} : o.ghost); }   /* flota y acaba en cola (26-12-2026) */ if (o.hop) { const y0 = o.y ?? 0; k.ups.push(() => { let h = 0; for (const a of o.hop as unknown[]) { const u = (BEAT.bt - when(a)) / 0.34; if (u > 0 && u < 1) h = Math.max(h, 0.2 * Math.sin(u * Math.PI)); } g.position.y = h; void y0; }); } /* hop: da un bote en esos segundos (golpes en la pared) */ if (o.rock) k.ups.push((t: number) => { g.position.y = PM14.floatY(t); }); /* rock: va encima de la cama que flota */ const does = (steps.some((v) => v.do)) ? () => { let i = 0; steps.slice(1).forEach((v, j) => { if (BEAT.bt >= when(v.t)) i = j + 1; }); const d = String(steps[i].do ?? (i ? "" : o.do ?? "")); if (d) { const u = e.root.userData; stunt(d, e.root, u.steady?.q ?? u.seated, k.s, BEAT.bt); } } : null;   // `do`: lo que hace con el cuerpo entero (Stunts.ts)
    if (o.seq) { play(k, g, q, e, x, z, ry, o, R); if (does) k.ups.push(does); return; } const rate = o.rate ?? 1, digs = o.pose === "use" && o.prop === "spade"; e.run(0); k.ups.push((t: number) => e.run(o.still !== undefined ? o.still + 0.004 * Math.sin(t * 40) : digs ? BEAT.bt * rate + (o.ph ?? 0) * 1.25 : t * rate)); if (does) k.ups.push(does);   /* rate: más deprisa (cava como un loco). Quien cava va con el reloj del plano y con su `ph` (0–1), el mismo de su tierra y de su sonido */ /* still: congelado en ese instante (la manzana entera mirando al nuevo) */ if (o.lights && A.dressLights) k.ups.push((t: number) => A.dressLights(e.root, t));   /* luces de Navidad enrolladas (26-12-2026: «he plugs us in») */ if (o.tail) { const b = k.mesh(new A.THREE.TorusGeometry(0.262, 0.026, 8, 30), 0x8a5a30, 0, 0.8, 0, 0.01, q); b.rotation.x = Math.PI / 2; PX.coonTail(k, q, 0.3, 0.8, -0.12, 0.92, true); } },   // `tail`: cola postiza de mapache atada con un cinturón
  santa_couch(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "sofa"); g.userData.busy = !o.empty; const c = C(o, "c", 0x3a7a8a), d = A.shade(c, 0.86);   // Papá Noel dormido a pierna suelta (24-12-2026): el del reparto, tumbado, con la barriga que sube y baja y su burbuja
    k.box(2.7, 0.34, 0.95, d, 0, 0.21, 0, 0.09, g); [-0.62, 0.62].forEach((q) => k.box(1.2, 0.2, 0.86, c, q, 0.46, 0.03, 0.09, g)); k.box(2.7, 0.66, 0.24, c, 0, 0.72, -0.4, 0.1, g); [-1.32, 1.32].forEach((q) => { k.box(0.26, 0.66, 0.98, d, q, 0.36, 0, 0.1, g); }); [-1.2, 1.2].forEach((a) => [-0.36, 0.36].forEach((b) => k.cyl(0.035, 0.025, 0.08, 0x3a2414, a, 0.04, b, g, 8))); if (o.empty) return;
    const rl = k.group(0, 0, 0, g), m = k.group(0.62, 0.6, 0.06, rl), e = A.setActor?.(k, "santa", { pose: "lie", mood: "dead", fx: 0.3 }); if (!e) return; g.userData.touch = { x: -0.46, y: 0.84, z: 0.16, front: 0.56, feet: 1 }; g.userData.roll = rl; m.rotation.y = Math.PI / 2; e.root.removeFromParent(); m.add(e.root); e.run(0);
    const bu = new A.THREE.Mesh(new A.THREE.SphereGeometry(0.09, 16, 12), new A.THREE.MeshBasicMaterial({ color: 0xdff2ff, transparent: true, opacity: 0.55, depthWrite: false })); g.add(bu); const Z = [0, 1, 2].map(() => { const l = k.group(0, 0, 0, g); l.userData.air = true; k.box(0.18, 0.045, 0.03, 0xffffff, 0, 0.08, 0, 0.008, l); k.box(0.18, 0.045, 0.03, 0xffffff, 0, -0.08, 0, 0.008, l); const dg = k.box(0.2, 0.045, 0.03, 0xffffff, 0, 0, 0, 0.008, l); dg.rotation.z = 0.82; return l; });
    k.ups.push((t: number) => { e.run(t); const u = 0.5 + 0.5 * Math.sin(t * 2.4); m.scale.set(1, 1 + 0.045 * u, 1); bu.position.set(-0.62, 1.0, 0.3); bu.scale.setScalar(0.35 + 0.95 * u); Z.forEach((l: O, i: number) => { const v = (t * 0.45 + i / 3) % 1; l.position.set(-0.8 - 0.62 * v + 0.08 * Math.sin(v * 9), 1.16 + 0.62 * v, 0.3); l.scale.setScalar((0.5 + 0.8 * v) * Math.min(1, (1 - v) / 0.16)); l.visible = v < 0.97; }); }); /* se quedan debajo del titular y se van encogiendo, no de golpe */ if (o.focus) { const f = k.group(-0.25, 1.0, 0.3, g); f.userData.dist = 4.6; k.focus = f; } },
  popcorn_oven(A, k, x, z, ry, o) { const g = glows(G(k, x, z, ry, "counter"), 1.5, 1.25, 0.4); nearHim(k, g, o, x, z); k.box(1.5, 0.9, 0.65, 0x8a5a34, 0, 0.45, 0, 0.02, g); k.box(1.6, 0.06, 0.72, 0xe8e4da, 0, 0.93, 0, 0.02, g); [-0.38, 0.38].forEach((q) => { k.box(0.68, 0.72, 0.03, 0xa06a3e, q, 0.46, 0.33, 0.02, g); k.ball(0.03, 0xc8ccd4, q * 0.3, 0.6, 0.36, g); });   // microondas con las palomitas estallando y el reloj (24-12-2026)
    const m = k.group(0, 0.96, 0, g); k.box(1.12, 0.66, 0.5, 0x2a2d36, 0, 0.33, 0, 0.04, m); const win = k.box(0.72, 0.5, 0.02, 0xffc860, -0.15, 0.33, 0.255, 0.02, m); (win.material as O).emissive = new A.THREE.Color(0xffa030); (win.material as O).emissiveIntensity = 0.7; const bag = k.box(0.3, 0.2, 0.05, 0xf8f4ea, -0.15, 0.22, 0.28, 0.04, m); k.box(0.31, 0.05, 0.055, 0xd6262e, -0.15, 0.22, 0.281, 0.01, m);
    const l = A.label(k, [o.time ?? "0:59"], 0.24, 0.13, "#0a140c", o.time === "0:01" ? "#ff4a3a" : "#4aff8a", 0, 0, 0); if (l) { l.removeFromParent(); l.position.set(0.41, 0.5, 0.262); m.add(l); } for (let i = 0; i < 9; i++) k.box(0.05, 0.035, 0.02, 0x8a909c, 0.34 + (i % 3) * 0.07, 0.36 - Math.floor(i / 3) * 0.06, 0.255, 0.006, m);
    const P = [...Array(10)].map(() => { const q = k.group(0, 0, 0, m); [[0, 0], [0.025, 0.015], [-0.02, 0.022]].forEach(([a, b]) => k.ball(0.026, 0xfff4cc, a, b, 0, q)); return q; }); k.ups.push((t: number) => { const j = o.time === "DONE" ? 0 : 1; bag.scale.set(1 + 0.06 * j * Math.sin(t * 31), 1.15 + 0.1 * j * Math.sin(t * 23), 1); m.position.x = 0.008 * j * Math.sin(t * 50); P.forEach((q, i) => { const u = (t * 1.5 + i * 0.137) % 1; q.visible = !!j; q.position.set(-0.15 + 0.3 * Math.sin(i * 2.7) * u, 0.3 + 0.9 * u * (1 - u) - 0.12 * u, 0.29); }); });
    if (o.focus) { const f = k.group(0.06, 1.42, 0.25, g); f.userData.dist = 2.95; k.focus = f; } },
/** Papel que se lee (Papers.ts): `of` note | receipt | letter | fine | list. En la mano solo se ve en el plano de detalle; con `on` (fridge, door, wall…) queda pegado ahí. */
  paper(A, k, x, z, ry, o) { const of = (o.of in PAPERS ? o.of : "note") as Paper, tx = (Array.isArray(o.text) ? o.text : [o.text ?? "*READ THIS"]).map(String), look = A.heroLook(), extra = { title: o.title, stamp: o.stamp, seed: 1 + seedAt(x, z) };
    if (o.on) { const s = o.s ?? 0.62, g = G(k, x, z, ry, "decor"), m = paperMesh(of, tx, { ...extra, flat: true }), q = k.group(0, o.y ?? 1.45, 0.012, g); g.userData.air = true; m.scale.setScalar(s); q.add(m); q.rotation.z = 0.05 * Math.sin(1 + seedAt(x, z));
      const top = PAPERS[of].h * s / 2 - 0.02; if (o.on === "fridge") { const b = k.ball(0.026, 0xe23b3b, 0, top - 0.015, 0.016, q); b.scale.z = 0.5; } else for (const a of [-1, 1]) { const t = k.box(0.075, 0.03, 0.004, 0xe8dcae, a * PAPERS[of].w * s * 0.38, top + 0.012, 0.01, 0.001, q); t.rotation.z = -a * 0.5; }
      if (o.focus) { const f = k.group(0, (o.y ?? 1.45) + 0.045, 0.02, g); f.userData.dist = 1.6 * s * (PAPERS[of].w / 0.5) + 0.12; k.focus = f; } return; }
    const g = G(k, x, Math.max(z, 0.7), ry, "prop"), y = o.y ?? 1.5, h = k.group(0, y, 0, g); g.userData.air = true; g.userData.onlyInsert = true; heldPaper(k as Parameters<typeof heldPaper>[0], h, of, tx, { hand: C(o, "skin", look.hand), arm: C(o, "skin", look.arm), sleeve: C(o, "sleeve", look.sleeve) }, extra);
    k.ups.push(Object.assign(() => { g.visible = BEAT.insert; }, { near: true })); g.visible = false; const f = k.group(0, y + 0.05, 0, g); f.userData.dist = 1.72; k.focus = f; },
  gift_note(A, k, x, z, ry, o) { PROPS.paper(A, k, x, z, ry, { of: "note", focus: true, text: ((o.text ?? ["YOU'RE HIRED", "FOREVER", "- SANTA"]) as string[]).map((q, i) => (i === 1 ? `*${q}` : q)) }); },
  traffic_jam(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "vehicle"); const C0 = [0xd6262e, 0x2a6ad6, 0xf4f4f2, 0xffc21a, 0x2a8a4a, 0x8a4ad6, 0x3a3f4a, 0xf28a2a]; const n = o.n ?? 6, rows = o.rows ?? 5;   // atasco: filas de coches hasta el horizonte, con las luces y dando botes de rabia
    const cs: O[] = []; for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { const q = k.group((i - (n - 1) / 2) * 2.35 + (r % 2 ? 0.5 : -0.3), 0, -r * 4.6, g); const c = C0[(i * 3 + r * 5) % 8]; if (r < 2 && Math.abs(q.position.x) < 4.4 - 1.2 * r) { const h = k.group(0, 0, 0, q), body = k.group(0, 0, 0, h); h.rotation.y = -Math.PI / 2; buildCar(k, h as never, body as never, c, anyCar(i * 5 + r * 3), { seed: i + r }); body.userData.p = i * 1.7 + r; if (r === 0 && Math.abs(q.position.x) < 2.6) cs.push(body); continue; } k.box(1.7, 0.55, 3.6, c, 0, 0.62, 0, 0.16, q); k.box(1.45, 0.55, 1.9, c, 0, 1.12, -0.2, 0.16, q); k.box(1.3, 0.38, 0.05, 0x7ab8e8, 0, 1.14, 0.76, 0.03, q); [-0.6, 0.6].forEach((a) => { k.ball(0.13, 0xfff3b0, a, 0.66, 1.8, q); [-1.1, 1.1].forEach((b) => { const w = k.cyl(0.3, 0.3, 0.2, 0x1d1d22, a * 1.35, 0.3, b, q, 14); w.rotation.z = Math.PI / 2; }); }); k.box(0.7, 0.12, 0.04, 0x2a2a30, 0, 0.52, 1.82, 0.01, q); }   // solo se menean los de delante: los de detrás se funden en una malla (24-12-2026: 42 coches moviéndose llevaron el render a más de una hora)
    k.ups.push((t: number) => cs.forEach((q) => { q.position.y = 0.05 * Math.max(0, Math.sin(t * 6 + q.userData.p)); q.rotation.z = 0.012 * Math.sin(t * 9 + q.userData.p); })); },
  dinner_plate(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "rug"); g.userData.decor = true; nearHim(k, g, o, x, z); const s = o.s ?? 1; k.cyl(1.25 * s, 1.15 * s, 0.05, 0xffffff, 0, 0.025, 0, g, 40); k.cyl(0.95 * s, 0.95 * s, 0.012, 0xe4e8f0, 0, 0.055, 0, g, 40);   // plato gigante plano: él encima como guarnición
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = (0.98 + 0.14 * ((i * 7) % 5) / 5) * s; if (i % 3) k.ball(0.055, 0x5ac04a, Math.cos(a) * r, 0.08, Math.sin(a) * r, g); else { const q = k.box(0.12, 0.06, 0.12, 0xf28a2a, Math.cos(a) * r, 0.08, Math.sin(a) * r, 0.02, g); q.rotation.y = a; } } },
  smoke_alarm(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "sign"); g.userData.air = true; const y = o.y ?? 2.55, s = o.s ?? 1, b = k.group(0, y, 0, g); b.scale.setScalar(s);   // detector de humo con cara de guasa; pita cuando el beat lleva fx: chirp (24-12-2026)
    // redibujado (26-12-2026: de cerca era un polígono con dos bolas): carcasa torneada con su escalón, rejilla alrededor, botón de prueba, piloto con halo, y cara de listo con párpados y sonrisa torcida
    const sd = new A.THREE.Mesh(new A.THREE.CircleGeometry(0.4, 40), new A.THREE.MeshBasicMaterial({ color: 0x10142a, transparent: true, opacity: 0.18, depthWrite: false })); sd.position.set(0.035, -0.06, -0.012); sd.userData.noInk = true; b.add(sd);
    const sh = PO.turn(k, b, [[0, 0], [0.37, 0], [0.378, 0.03], [0.36, 0.056], [0.305, 0.068], [0.29, 0.084], [0.281, 0.112], [0.264, 0.134], [0, 0.145]], 0xf6f2e6, 0, 0, 0, 72, 0.02); sh.rotation.x = Math.PI / 2; PO.face(k, b, 0.26, 0.006, 0xf6f2e6, 0, 0, 0.1435, 72, 0);
    const lip = new A.THREE.Mesh(new A.THREE.RingGeometry(0.3015, 0.3068, 96), new A.THREE.MeshBasicMaterial({ color: 0x857a5c })); lip.position.z = 0.0695; lip.userData.noInk = true; b.add(lip);   // el filo del escalón, dibujado: a la línea de tinta le salía a puntos
    for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI * 2; if (Math.abs(((a + Math.PI / 4 + Math.PI) % (Math.PI * 2)) - Math.PI) < 0.17) continue; const v = k.box(0.036, 0.013, 0.012, 0x7d7768, Math.cos(a) * 0.332, Math.sin(a) * 0.332, 0.062, 0.005, b); v.rotation.z = a; v.castShadow = false; }
    const bt = PO.face(k, b, 0.04, 0.02, 0xe2dac6, 0, -0.205, 0.146, 32, 0.012); void bt; [-0.012, 0.012].forEach((dy) => { const l = k.box(0.03, 0.006, 0.006, 0x8a8371, 0, -0.205 + dy, 0.158, 0.002, b); l.castShadow = false; });
    [-1, 1].forEach((sd2) => { const w = k.ball(0.074, 0xffffff, sd2 * 0.098, 0.05, 0.146, b); w.scale.set(1, 1.08, 0.42); k.ball(0.032, 0x1d1d22, sd2 * 0.098 + 0.014, 0.03, 0.172, b).scale.z = 0.5; k.ball(0.01, 0xffffff, sd2 * 0.098 + 0.004, 0.046, 0.186, b).castShadow = false;
      const lid = k.mesh(new A.THREE.SphereGeometry(0.081, 28, 12, 0, Math.PI * 2, 0, Math.PI * 0.4), 0xe9e2cf, sd2 * 0.098, 0.052, 0.146, 0.014, b); lid.scale.set(1, 1.06, 0.5); lid.rotation.z = sd2 * 0.2;
      const e = PO.cut(k, b, [[-0.07, -0.012], [0, 0.016], [0.07, 0.006], [0.066, 0.03], [0, 0.044], [-0.072, 0.012]], 0.02, 0x4a453c, sd2 * 0.1, sd2 > 0 ? 0.158 : 0.15, 0.15, 0.006, 0.008); e.scale.x = sd2; e.rotation.z = sd2 * 0.16; });
    const smirk = PO.pipe(k, b, [[-0.088, -0.078, 0.147], [-0.04, -0.105, 0.152], [0.03, -0.104, 0.152], [0.096, -0.062, 0.147]], 0.0095, 0x2a2024, 24, 0); k.ball(0.014, 0x2a2024, 0.1, -0.058, 0.147, b).castShadow = false; k.ball(0.0095, 0x2a2024, -0.088, -0.078, 0.147, b).castShadow = false;
    const mo = k.group(0, -0.108, 0.146, b); k.ball(0.06, 0x3a1418, 0, 0, 0, mo).scale.z = 0.3; const tg = k.ball(0.036, 0xe8566a, 0, -0.022, 0.012, mo); tg.scale.set(1.1, 0.6, 0.35); const tt = k.box(0.07, 0.018, 0.012, 0xffffff, 0, 0.034, 0.016, 0.005, mo); tt.castShadow = false;
    const led = k.mesh(new A.THREE.SphereGeometry(0.021, 16, 12), 0xff2d2d, 0.234, -0.234, 0.07, 0.006, b, 1), halo = new A.THREE.Mesh(new A.THREE.CircleGeometry(0.034, 28), new A.THREE.MeshBasicMaterial({ color: 0xff4a3a, transparent: true, opacity: 0.4, depthWrite: false, blending: A.THREE.AdditiveBlending, toneMapped: false })); halo.position.set(0.234, -0.234, 0.082); halo.userData.noInk = true; b.add(halo);
    const M = new A.THREE.MeshBasicMaterial({ color: 0xff3b30, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false }); const rings = [0, 1, 2].map(() => { const r = new A.THREE.Mesh(new A.THREE.TorusGeometry(0.42, 0.018, 6, 36), M.clone()); r.position.z = 0.05; b.add(r); return r; });
    const tag = A.label(k, ["CHIRP!"], 0.56, 0.2, "#ff3b30", "#ffffff", 0, 0, 0); if (tag) { tag.removeFromParent(); tag.userData.air = true; tag.position.set(0, -0.5, 0.12); tag.rotation.z = -0.1; b.add(tag); }
    k.ups.push(Object.assign(() => { const u = ALARM.bt - 0.12, on = u > 0 && u < 0.75; mo.visible = on; smirk.visible = !on; mo.scale.setScalar(on ? 1.05 + 0.3 * Math.exp(-u * 5) : 1); (halo.material as O).opacity = on ? 0.75 : 0.22 + 0.2 * Math.max(0, Math.sin(u * 5)); led.visible = true; b.scale.setScalar(s * (on ? 1 + 0.22 * Math.exp(-u * 7) : 1)); b.rotation.z = on ? 0.14 * Math.sin(u * 60) * Math.exp(-u * 6) : 0;
      rings.forEach((r, i) => { const v = u * 1.7 - i * 0.18; r.visible = v > 0 && v < 1; r.scale.setScalar(1 + 1.5 * Math.max(0, v)); (r.material as O).opacity = 0.8 * (1 - Math.max(0, v)); }); if (tag) { tag.visible = u > 0 && u < 1.1; tag.scale.setScalar(Math.min(1, Math.max(0.01, u * 9)) * (1 + 0.15 * Math.exp(-u * 8))); } }, { near: true }));
    if (o.focus) { const f = k.group(0, y - 0.03 * s, 0, g); f.userData.dist = Math.max(o.fd ?? 2.7, 2.6 * s); k.focus = f; } },
  battery_pile(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); nearHim(k, g, o, x, z); const n = o.n ?? 70; for (let i = 0; i < n; i++) { const lv = Math.floor(Math.pow(i / n, 1.6) * 6), r = (1.0 - lv * 0.15) * Math.sqrt(((i * 0.618) % 1)), a = i * 2.4; const q = k.group(Math.cos(a) * r * 1.2, 0.07 + lv * 0.13, Math.sin(a) * r * 0.7, g); q.rotation.set(1.4 + (i % 3) * 0.1, a, i % 2 ? 0.4 : -0.3);
      k.cyl(0.062, 0.062, 0.26, i % 3 ? 0x1d1d22 : 0x2a8a4a, 0, 0, 0, q, 10); k.cyl(0.064, 0.064, 0.09, 0xf2a42a, 0, 0.09, 0, q, 10); k.cyl(0.022, 0.022, 0.03, 0xd8dade, 0, 0.145, 0, q, 8); } },
  alarm_xray(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "screen"); g.userData.air = true; const y = o.y ?? 1.85; k.box(2.0, 2.5, 0.12, 0x3a3f4a, 0, y, 0, 0.04, g); k.box(1.8, 2.3, 0.02, 0x0c1f33, 0, y, 0.07, 0.01, g);   // radiografía en su caja de luz, con el detector dentro de la barriga
    const bn = 0xcfeaff; k.ball(0.27, bn, 0, y + 0.82, 0.08, g).scale.z = 0.12; [-0.1, 0.1].forEach((dx) => k.ball(0.06, 0x0c1f33, dx, y + 0.84, 0.115, g).scale.set(1, 1.2, 0.3)); k.box(0.16, 0.05, 0.02, 0x0c1f33, 0, y + 0.68, 0.115, 0.01, g);
    k.box(0.07, 1.25, 0.03, bn, 0, y - 0.05, 0.09, 0.02, g); for (let i = 0; i < 4; i++) [-1, 1].forEach((sd) => { const r = k.mesh(new A.THREE.TorusGeometry(0.36 - Math.abs(i - 1) * 0.03, 0.026, 6, 16, Math.PI * 0.9), bn, 0, y + 0.42 - i * 0.16, 0.09, 0.004, g); r.scale.set(sd, 0.45, 0.3); r.rotation.z = sd > 0 ? -1.3 : 1.3; });
    [-1, 1].forEach((sd) => { k.ball(0.17, bn, sd * 0.2, y - 0.78, 0.085, g).scale.set(1.1, 0.8, 0.15); const a = k.box(0.06, 0.85, 0.02, bn, sd * 0.6, y + 0.1, 0.09, 0.02, g); a.rotation.z = sd * 0.16; });
    PROPS.smoke_alarm(A, k, x, z + 0.12, ry, { y: y - 0.36, s: 0.95, side: 1 }); if (o.focus) { const f = k.group(0, y, 0.1, g); f.userData.dist = 3.9; k.focus = f; } },
  tree_grad(A, k, x, z, ry, o) { PROPS.tree_kid(A, k, x, z, ry, { ...o, s: o.s ?? 1.7, grad: true }); },   // el abeto ya mayor, con birrete
  tree_lawyer(A, k, x, z, ry, o) { PROPS.tree_kid(A, k, x, z, ry, { ...o, s: o.s ?? 1.8, tie: true }); },   // el abeto abogado, con corbata
  pyramid(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "building"); const s = o.s ?? 1; const m = k.mesh(new A.THREE.ConeGeometry(4.2 * s, 5 * s, 4), o.c ?? 0xdcae62, 0, 2.5 * s, 0, 0.02, g); m.rotation.y = Math.PI / 4;   // pirámide con hiladas (24-12-2026)
    for (let i = 1; i < 6; i++) { const r = 4.2 * s * (1 - i / 6) * 1.415 + 0.03; k.box(r, 0.04 * s, r, 0xb88a44, 0, (5 * s * i) / 6, 0, 0.004, g); } },
  dune(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "hill"); const s = o.s ?? 1; k.ball(1, o.c ?? 0xe6bd74, 0, 0, 0, g).scale.set(6 * s, 1.15 * s, 2.6 * s); k.ball(1, 0xf0cd8a, 1.8 * s, 0, 0.7 * s, g).scale.set(4 * s, 0.8 * s, 2 * s); },
  camel(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "animal"); const s = o.s ?? 1, b = k.group(0, 0, 0, g); b.scale.setScalar(s); const c = 0xc8955a, d = 0xa87642;   // camello que mastica y le sigue con la cabeza
    k.ball(0.55, c, 0, 1.35, 0, b).scale.set(1.45, 0.85, 0.75); k.ball(0.36, d, -0.05, 1.85, 0, b).scale.set(1, 1.05, 0.75);
    [[-0.5, 0.2], [-0.5, -0.2], [0.5, 0.2], [0.5, -0.2]].forEach(([xx, zz]) => { PO.beastLeg(k, b, xx, 1.12, zz, 1.12, 0.17, c, null, 0.86); k.ball(0.12, d, xx, 0.07, zz, b).scale.y = 0.6; });
    const n = k.group(0.68, 1.45, 0, b); const nk = k.cyl(0.13, 0.18, 0.85, c, 0.16, 0.32, 0, n); nk.rotation.z = -0.42; const h = k.group(0.36, 0.78, 0, n); k.ball(0.2, c, 0, 0, 0, h).scale.set(1.15, 0.95, 0.9); const mz = k.ball(0.15, 0xe0b680, 0.22, -0.06, 0, h); mz.scale.set(1.25, 0.8, 0.9);
    [0.14, -0.14].forEach((zz) => { k.ball(0.06, 0xffffff, 0.06, 0.09, zz, h); k.ball(0.03, 0x1d1d22, 0.09, 0.09, zz * 1.3, h); k.ball(0.05, d, -0.1, 0.18, zz, h); });
    k.ups.push((t: number) => { mz.position.y = -0.06 + 0.02 * Math.sin(t * 7); n.rotation.z = still() * 0.05 * Math.sin(t * 1.7); h.rotation.y = still() * 0.35 * Math.sin(t * 0.9); }); turnsTo(k, h, 1.1); },
  toaster(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); g.userData.decor = true; const y = o.y ?? 0.92; PC.toaster(k, g, y, !!o.toast); void A;   // tostadora en la encimera (24-12-2026)
    if (o.focus) { const f = k.group(0, y + 0.27, 0, g); f.userData.dist = 1.7; k.focus = f; } },
  /** Primer plano: su mano con el móvil (PhoneHand.ts). `screen`: flash, dead, chat (`msgs`), call o text (`text`, `bg`). */
  phone_hand(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); g.userData.air = true; const y = o.y ?? 1.3, look = A.heroLook(), h = k.group(0, y, 0, g); h.rotation.set(-0.08, 0, 0.05);
    phoneInHand(k, h, { screen: o.screen ?? (o.dead ? "dead" : "flash"), text: o.text, msgs: o.msgs, bg: o.bg, hand: C(o, "skin", look.hand), sleeve: C(o, "sleeve", look.sleeve), coon: look.coon }); const f = k.group(0, y + 0.06, 0, g); f.userData.dist = 2.4; k.focus = f; },
  trace_screen(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "screen"); g.userData.air = true; const w = o.w ?? 4.2, h = o.h ?? 2.2, y = o.y ?? 2.0, red = !!o.house;   // pantalla de rastreo del 911: dianas, rejilla y TRACING CALL / INSIDE THE HOUSE
    k.box(w + 0.2, h + 0.2, 0.12, 0x15151a, 0, y, 0, 0.03, g); k.box(w, h, 0.02, red ? 0x3a0a10 : 0x0a2a3a, 0, y, 0.07, 0.005, g);
    for (let i = 1; i < 6; i++) { k.box(w, 0.01, 0.005, red ? 0x8a1a2a : 0x1a6a8a, 0, y - h / 2 + i * h / 6, 0.085, 0.001, g); k.box(0.01, h, 0.005, red ? 0x8a1a2a : 0x1a6a8a, -w / 2 + i * w / 6, y, 0.085, 0.001, g); }
    const rings = [0.25, 0.5, 0.75].map((r) => { const m = k.mesh(new A.THREE.TorusGeometry(r, 0.015, 6, 40), red ? 0xff3b30 : 0x4ad8ff, red ? 0 : 0.6, red ? y + 0.05 : y - (has("clean_frame") ? 0.42 : 0.1), 0.09, 0.001, g); if (red && r > 0.6) m.visible = false; return m; });
    const lb = A.label(k, [red ? "INSIDE THE HOUSE" : "TRACING CALL... 97%"], red ? w * 0.94 : w * 0.4, red ? 0.26 : 0.32, red ? "#d6262e" : "#0a2a3a", red ? "#ffffff" : "#4ad8ff", x + Math.sin(ry) * 0.1, red ? y - h / 2 + 0.4 : y + h / 2 - (has("clean_frame") ? 0.62 : 0.3) /* con el cuadro más cerrado se salía por arriba (27-12-2026) */, z + Math.cos(ry) * 0.1, ry); if (lb) lb.userData.air = true;
    k.ups.push((t: number) => rings.forEach((m, i) => m.scale.setScalar(0.6 + ((t * 0.8 + i / 3) % 1) * 0.8)));
    if (red) { const hs = k.group(0, y + 0.05, 0.1, g); k.box(0.34, 0.26, 0.02, 0xffffff, 0, -0.05, 0, 0.01, hs); const rf = k.mesh(new A.THREE.CylinderGeometry(0.001, 0.3, 0.2, 3), 0xffffff, 0, 0.18, 0, 0.01, hs); rf.rotation.y = 0; rf.scale.z = 0.08; k.box(0.08, 0.14, 0.02, 0xd6262e, 0, -0.11, 0.012, 0.003, hs); k.ups.push((t: number) => { hs.scale.setScalar(1 + 0.12 * Math.sin(t * 9)); }); }   // la casa que parpadea en el centro de la diana
    if (o.focus) { const f = k.group(0, y + (red ? 0.25 : 0), 0.1, g); f.userData.dist = red ? 3.9 : 4.0; k.focus = f; } },
  night_window(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "window"); g.userData.air = true;   // de noche, la ventana de noche: cristal oscuro con luna (24-12-2026)
    if (has("cel_look")) { const R = ROOM, at = (R?.win ?? []).find((v) => Math.abs(v - x) < 0.9), hole = at !== undefined; if (hole) g.position.x = at!; nightWindow(k, g, { hole, snow: R?.snow, cloth: R?.cloth, dz: R ? R.z0 + 0.155 - z : 0 }); return; }
    const m = new A.THREE.Mesh(new A.THREE.PlaneGeometry(1.56, 1.36), new A.THREE.MeshBasicMaterial({ color: 0x0b1433, transparent: true, opacity: 0.8, depthWrite: false })); m.position.set(0, 1.75, 0); g.add(m);
    const mo = new A.THREE.Mesh(new A.THREE.CircleGeometry(0.13, 20), new A.THREE.MeshBasicMaterial({ color: 0xfff4c8 })); mo.position.set(-0.35, 2.1, 0.01); g.add(mo); },
  lid_fridge(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "appliance"); g.userData.near = true; g.userData.air = true; const d = P9.openFridge(A, k, g, C(o, "c", 0xf4f6f8), false, true); [0.51, 0.96, 1.41].forEach((y, r) => [-0.2, 0.2].forEach((dx, i) => PX.lidBox(k, g, r === 1 && i === 1 ? 0x2a6ad6 : 0xd6262e, 0.78, dx, y, 0.1))); const s = [0, 1, 2].map((j) => { const q = k.ball(0.03, 0xffffff, 0.2 + [-0.14, 0.15, 0.03][j], 0.96 + [0.2, 0.1, 0.27][j], 0.36, g); q.material = A.T(0xffffff, 1); q.castShadow = false; return q; }); const T = o.at ?? 0.25; k.ups.push((t: number) => { const u = o.open ? 1 : Math.min(1, Math.max(0, (BEAT.bt - T) / 0.4)), e = u * u * (3 - 2 * u); d.rotation.y = -0.02 - 1.9 * e; s.forEach((q, j) => { const v = Math.max(0, Math.sin(t * 5 + j * 2.1)); q.scale.set(0.35 * v + 0.01, 2.2 * v + 0.01, 0.35); }); }); PV.focus(k, g, { fy: 1.12, ...o }, 1.12, 2.9, 0.2); },   // la nevera de los táperes (26-12-2026): se abre y, entre las tapas rojas, una azul
  open_fridge(A, k, x, z, ry, o) { const g = glows(G(k, x, z, ry, "appliance"), 2.6, 1, 0.7, "cool"), d = P9.openFridge(A, k, g, C(o, "c", 0xf4f6f8), !!o.empty);   // nevera abierta (24-12-2026; por dentro, Pieces9.ts): luz y comida que se reconoce; `empty`: casi vacía
    if (o.fall !== undefined) k.ups.push((t: number) => { const u = BEAT.bt - o.fall, v = Math.min(1, Math.max(0, u / 0.42)), b = u > 0.42 ? 0.05 * Math.abs(Math.sin((u - 0.42) * 15)) * Math.exp(-(u - 0.42) * 8) : 0; d.rotation.x = -(Math.PI / 2 - 0.03) * (v * v - b); d.rotation.z = u < 0 && u > -0.3 ? 0.02 * Math.sin(t * 50) : 0; d.position.y = 0.05 * v; });   // se desencaja y se cae de plano (25-12-2026)
    if (o.focus) { const f = k.group(0, 1.05, 0.2, g); f.userData.dist = 3.2; k.focus = f; } },
  chopper_fleet(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "sky"); g.userData.air = true;   // nueve helicópteros con sus focos (24-12-2026; 25-12: con cabina, cola, patines y aspas de verdad)
    const cs: [number, number][] = [[0xf4f4f2, 0xd6262e], [0x3a5aa8, 0xffffff], [0xd6262e, 0xffffff], [0xf2c82a, 0x23262f], [0xf4f4f2, 0x2f6fe0], [0x3a8a5a, 0xffffff], [0x3a5aa8, 0xffc62e], [0xe88a2a, 0xffffff], [0xf4f4f2, 0x3a8a5a]];
    cs.forEach(([c, c2], i) => { const r = Math.floor(i / 3), cc = i % 3, h = k.group((cc - 1) * 2.05 + (r % 2 ? 0.3 : -0.1), 9.2 - r * 1.95 + (cc % 2) * 0.35, (r % 2) * 0.5, g); h.scale.setScalar(0.43); h.rotation.y = cc === 2 ? Math.PI - 0.5 : -0.5; const { rot, tr } = PZ.chopper(A, k, h, c, c2, undefined);
      const bm = new A.THREE.Mesh(new A.THREE.ConeGeometry(1.1, 6, 18, 1, true), new A.THREE.MeshBasicMaterial({ color: 0xfff6c8, transparent: true, opacity: 0.13, depthWrite: false, side: A.THREE.DoubleSide })); bm.position.set(0, -3.9, 0); const bp = k.group(0, 0, 0, h); bp.add(bm);
      const y0 = h.position.y, x0 = h.position.x; k.ups.push((t: number) => { rot.rotation.y = t * 24 + i; tr.rotation.z = t * 31 + i; h.position.set(x0 + 0.12 * Math.sin(t * 1.3 + i * 1.7), y0 + 0.14 * Math.sin(t * 2.1 + i * 2.3), h.position.z); h.rotation.z = 0.06 * Math.sin(t * 1.6 + i); bp.rotation.z = 0.35 * Math.sin(t * 1.4 + i * 1.1); }); });
    if (o.focus) { const f = k.group(0, 8.2, 0, g); f.userData.dist = 14; k.focus = f; } },
  warship(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "vehicle"); P9.warship(A, k, g, String(o.num ?? "9"));   // barco de guerra subido a un camión gigante (parodia, sin insignias reales) + cartel NO WATER? NO PROBLEM
    for (let i = 0; i < 16; i++) k.ball(0.08, [0xff3b30, 0xffd23a, 0x3ad06a, 0x2a8af6][i % 4], -7 + i * 0.95, 4.86 + 0.07 * Math.sin(i * 1.57), 1.95, g);
    if (o.sign !== false) { const sg = k.group(-6.0, 0, 2.9, g); k.box(0.1, 2.2, 0.1, 0x5a3a20, -1.0, 1.1, 0, 0.01, sg); k.box(0.1, 2.2, 0.1, 0x5a3a20, 1.0, 1.1, 0, 0.01, sg);
      A.label(k, ["NO WATER?", "NO PROBLEM"], 2.4, 1.1, "#ffd23a", "#1d1d22", x + Math.sin(ry) * 3.0 + Math.cos(ry) * -6.0, 2.0, z + Math.cos(ry) * 3.0 - Math.sin(ry) * -6.0, ry); } },
  // sitios básicos (25-12-2026; Pieces9.ts): gasolinera, aeropuerto, ferretería, garaje, caravanas y cuarto del bebé
  gas_canopy(A, k, x, z, ry, o) { P9.gasCanopy(A, k, G(k, x, z, ry, "building"), C(o, "c", 0xe0302e), String(o.text ?? "GAS")); },
  airliner(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "vehicle"); g.scale.setScalar(o.s ?? 1); P9.airliner(A, k, g, C(o, "c", 0x2f6fe0)); },
  control_tower(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "building"); g.scale.setScalar(o.s ?? 1); P9.controlTower(A, k, g); },
  windsock(A, k, x, z, ry, o) { P9.windsock(k, G(k, x, z, ry, "pole")); void A; void o; },
  paint_cans(A, k, x, z, ry, o) { P9.paintCans(k, G(k, x, z, ry, "pile"), o.n ?? 4); void A; },
  lumber(A, k, x, z, ry, o) { P9.lumber(k, G(k, x, z, ry, "shelf"), o.w ?? 2.4); void A; },
  workbench(A, k, x, z, ry, o) { P9.workbench(A, k, G(k, x, z, ry, "table"), o.w ?? 1.9); },
  flamingo(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); nearHim(k, g, o, x, z); P9.flamingo(k, g, o.s ?? 1); void A; },
  teddy(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); nearHim(k, g, o, x, z); P9.teddy(A, k, g, o.s ?? 1, !!o.blocks); },
  subway_car(A, k, x, z, ry, o) { const g = k.group(x, 0, z); g.rotation.y = ry; g.userData.air = true; P9.subwayCar(A, k, g, C(o, "c", 0x2f6fe0), String(o.map ?? "DOWNTOWN")); },
  dino(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "statue"); g.scale.setScalar(o.s ?? 1); P9.dino(A, k, g, String(o.text ?? "T. REX")); },
  baby_mobile(A, k, x, z, ry, o) { const g = k.group(x, o.y ?? 2.45, z); g.rotation.y = ry; g.userData.air = true; P9.babyMobile(k, g); void A; },
  finish_arch(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "pole"); const w = o.w ?? 9, h = o.h ?? 4.6;   // arco de meta de la maratón (24-12-2026): dos torres hinchables y la pancarta FINISH
    [-1, 1].forEach((sd) => { k.box(0.7, h, 0.7, 0x2a6ad6, sd * w / 2, h / 2, 0, 0.12, g); k.ball(0.45, 0x2a6ad6, sd * w / 2, h, 0, g); });
    k.box(w, 1.2, 0.5, 0x2a6ad6, 0, h - 0.4, 0, 0.1, g); if (o.text !== "" || has("clean_frame")) A.label(k, [o.text || "FINISH"], has("clean_frame") ? Math.min(w * 0.8, 4.3) : w * 0.8, 0.95, "#2a6ad6", "#ffffff", x + Math.sin(ry) * 0.27, h - 0.4, z + Math.cos(ry) * 0.27, ry);
    k.box(w, 0.02, 0.5, 0xffffff, 0, 0.012, 0.6, 0.002, g); for (let i = 0; i < 18; i++) k.box(w / 18 - 0.02, 0.021, 0.25, i % 2 ? 0x1d1d22 : 0xffffff, -w / 2 + (i + 0.5) * w / 18, 0.013, 0.6, 0.001, g); },
  great_wall(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "wall"); const n = o.n ?? 14, st = 0xb8a98a, dk = 0x8a7a5e;   // muralla de piedra que serpentea por las colinas con torres y almenas
    for (let i = 0; i < n; i++) { const zz = -i * 4.2, xx = Math.sin(i * 0.55) * 3.2, yy = Math.max(0, i - 2) * 0.55, seg = k.group(xx, yy, zz, g); seg.rotation.y = Math.cos(i * 0.55) * 0.5;
      k.box(3.2, 2.6, 4.4, st, 0, 1.3, 0, 0.08, seg); k.box(3.4, 0.12, 4.5, dk, 0, 2.62, 0, 0.02, seg); for (let j = 0; j < 5; j++) [-1, 1].forEach((sd) => k.box(0.28, 0.45, 0.5, st, sd * 1.55, 2.9, -1.8 + j * 0.9, 0.03, seg));
      if (i % 5 === 2) { k.box(4.2, 4.2, 4.2, st, 0, 2.1, 0, 0.08, seg); k.box(4.4, 0.4, 4.4, dk, 0, 4.4, 0, 0.03, seg); for (let j = 0; j < 4; j++) k.box(0.5, 0.5, 0.5, st, -1.8 + j * 1.2, 4.85, 2.0, 0.03, seg); k.box(1.0, 1.6, 0.1, 0x3a3020, 0, 1.0, 2.12, 0.02, seg); }
      if (yy > 0) k.box(3.4, yy, 4.5, 0x6a8a4a, 0, yy / 2 - yy, 0, 0.05, seg); } },
  wall_walk(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "wall"); const w = o.w ?? 60, st = 0xb8a98a, dk = 0x8a7a5e;   // encima de la muralla (24-12-2026): pretil con almenas al fondo, él corre por el camino de ronda
    k.box(w, 0.75, 0.5, st, 0, 0.375, 0, 0.03, g); k.box(w, 0.08, 0.62, dk, 0, 0.78, 0, 0.02, g);
    for (let i = 0; i * 1.7 < w; i++) { const m = k.box(1.0, 0.6, 0.5, i % 2 ? st : 0xaf9f80, -w / 2 + 0.6 + i * 1.7, 1.1, 0, 0.04, g); void m; } },
  brick_burst(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "wall"); const w = o.w ?? 8, h = o.h ?? 3.6, br = 0xb0502e, mo = 0xd8c8b0;   // pared de ladrillo con un agujero con forma de persona y ladrillos que salen volando
    const hx = 0, hw = 1.3, hb = 0.6, ht = 2.4; const bw = 0.5, bh = 0.24; let i = 0;
    for (let r = 0; r * bh < h; r++) for (let c2 = -w / 2 + (r % 2) * bw / 2; c2 < w / 2; c2 += bw, i++) { const cy = r * bh + bh / 2; if (Math.abs(c2 - hx) < hw / 2 && cy > hb && cy < ht) continue; k.box(bw - 0.03, bh - 0.03, 0.3, i % 7 ? br : 0x9a4026, c2, cy, 0, 0.01, g); }
    k.box(w, h, 0.25, mo, 0, h / 2, -0.06, 0.01, g); const hm = new A.THREE.Mesh(new A.THREE.CircleGeometry(0.78, 9), new A.THREE.MeshBasicMaterial({ color: 0x0b1228 })); hm.scale.y = 1.35; hm.position.set(hx, 1.35, 0.17); g.add(hm);   // mortero detrás y el boquete: se ve la noche
    const bits = [...Array(o.n ?? 22)].map((_, j) => { const b = k.box(0.42, 0.2, 0.26, j % 3 ? br : 0x9a4026, 0, 0, 0, 0.01, g); b.userData.v = [(Math.sin(j * 2.3)) * 2.2, 2.5 + (j % 5) * 0.6, 3.2 + (j % 4) * 0.8]; return b; });
    const dust = [...Array(10)].map((_, j) => { return puff(g, j, 0.25 + (j % 3) * 0.1, 0xe2d4bc); });
    k.ups.push((t: number) => { const u = o.done ? 1.6 : o.loop ? t % 1.6 : Math.min(t, 1.6); bits.forEach((b, j) => { const v = b.userData.v as number[], tt = Math.min(u, 0.9 + (j % 4) * 0.15);
        b.position.set(hx + v[0] * tt * 0.6, Math.max(0.1, 1.5 + v[1] * tt - 4.9 * tt * tt), 0.2 + v[2] * tt * 0.6); b.rotation.set(tt * 6 + j, tt * 4, tt * 3); });
      dust.forEach((d, j) => { const tt = Math.min(u, 1.2); d.position.set(hx + Math.sin(j * 1.7) * (0.4 + tt), 0.8 + (j % 4) * 0.4 + tt * 0.5, 0.3 + tt * 1.2); d.scale.setScalar(Math.max(0.001, 1.1 * Math.sin(Math.PI * Math.min(1, u / 1.1 + 0.08)))); d.visible = u < 1.0; }); }); },   // el polvo se deshace (antes quedaban bolas enormes tapando la pared)
  ladder(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "pole"); const h = o.h ?? 2.6, al = 0xc8ccd4;   // escalera de tijera de aluminio
    [-1, 1].forEach((sd) => { [-0.28, 0.28].forEach((xx) => { const r = k.box(0.05, h, 0.05, al, xx, h / 2, sd * 0.32, 0.01, g); r.rotation.x = -sd * 0.13; }); });
    for (let i = 1; i < 7; i++) k.box(0.56, 0.04, 0.1, 0x8a8e96, 0, (i * h) / 7, 0.32 - (i * 0.32) / 7 + 0.02, 0.01, g); k.box(0.62, 0.06, 0.3, 0xd6262e, 0, h, 0, 0.01, g); },
  alarm_car(A, k, x, z, ry, o) { const g = k.car(C(o, "c", 0x2a6ad6), x, z, ry, !!o.truck).g;   // coche con la alarma saltando (23-12-2026): intermitentes naranjas y ondas sobre el techo
    const on = o.alarm !== false, lights = [[2.17, 0.62, 0.72], [2.17, 0.62, -0.72], [-2.17, 0.62, 0.72], [-2.17, 0.62, -0.72], [0.9, 0.85, 0.91], [0.9, 0.85, -0.91]].map(([lx, ly, lz]) => k.ball(0.11, 0xffa020, lx, ly, lz, g));
    const air = k.group(x, 1.75, z); air.userData.air = true; air.rotation.y = ry;   // ondas de la sirena: en el aire, no cuentan como alto del coche
    const waves = [0, 1, 2].map((i) => { const w = k.mesh(new A.THREE.TorusGeometry(0.35 + i * 0.28, 0.035, 6, 20, Math.PI * 0.8), i % 2 ? 0xff3b30 : 0xffd23a, -0.2, i * 0.12, 0, 0.01, air); w.rotation.set(0, Math.PI / 2, Math.PI * 0.1); return w; });
    k.ups.push((t: number) => { const b = on && Math.floor(t * 5) % 2 === 0; lights.forEach((l) => l.scale.setScalar(b ? 1.4 : 0.6)); waves.forEach((w, i) => { const ph = ((t * 1.6 + i / 3) % 1); w.scale.setScalar(on ? 0.7 + ph * 0.9 : 0.001); }); }); },
  mega_house(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "building"); g.scale.setScalar(o.s ?? 1); const W = o.w ?? 16, D = 8, H = 7.6, WH = 0xf4f2ec;   // casa enorme y blanca del vecino, con columnas y LLENA de luces de Navidad (parodia: ni águila ni bandera ni el edificio real)
    k.box(W, H, D, WH, 0, H / 2, 0, 0.1, g); k.box(W + 0.6, 0.5, D + 0.6, 0xd8d6d0, 0, H + 0.25, 0, 0.05, g); const rf = k.box(W - 1, 1.4, D - 1, 0x5a6a7a, 0, H + 1.1, 0, 0.2, g); void rf;
    k.box(W * 0.55, 0.35, 3.2, 0xe4e2dc, 0, 0.18, D / 2 + 1.5, 0.03, g); k.box(W * 0.55 - 0.8, 0.35, 2.6, 0xe4e2dc, 0, 0.5, D / 2 + 1.3, 0.03, g);   // escalinata
    const cols = 6, cw = W * 0.5; for (let i = 0; i < cols; i++) { const cx = -cw / 2 + (i * cw) / (cols - 1); k.cyl(0.32, 0.36, 6.4, WH, cx, 3.5, D / 2 + 2.4, g, 16); k.box(0.8, 0.3, 0.8, 0xe4e2dc, cx, 6.85, D / 2 + 2.4, 0.03, g); }
    k.box(cw + 1.4, 0.6, 3.0, WH, 0, 7.2, D / 2 + 1.5, 0.05, g); const ped = k.cyl(cw / 2 + 0.9, cw / 2 + 0.9, 2.9, WH, 0, 7.5, D / 2 + 1.5, g, 3); ped.rotation.x = Math.PI / 2; ped.rotation.z = Math.PI / 2; ped.scale.set(0.42, 1, 1); ped.position.y = 7.5 + 0.0;
    for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { const wx = -W / 2 + 1.3 + i * ((W - 2.6) / 5); if (Math.abs(wx) < cw / 2 && r === 0 && Math.abs(wx) < 1.2) continue; k.box(1.1, 1.7, 0.08, 0xffe08a, wx, 2.0 + r * 3.3, D / 2 + 0.03, 0.02, g); k.box(1.25, 0.12, 0.14, 0xd8d6d0, wx, 1.1 + r * 3.3, D / 2 + 0.06, 0.01, g); }
    k.box(1.6, 2.8, 0.1, 0x2a4a3a, 0, 1.4, D / 2 + 0.05, 0.03, g); k.mesh(new A.THREE.TorusGeometry(0.42, 0.12, 8, 20), 0x2e7a3e, 0, 2.0, D / 2 + 0.14, 0.01, g);
    k.mesh(new A.THREE.TorusGeometry(1.2, 0.3, 10, 28), 0x2e7a3e, 0, 7.6, D / 2 + 3.05, 0.01, g); k.ball(0.25, 0xd6262e, 0, 6.5, D / 2 + 3.1, g);   // corona gigante en el frontón
    const COL = [0xff3b30, 0x3ad06a, 0xffd23a, 0x2a8af6, 0xf28ab8], bulbs: { m: { scale: { setScalar(v: number): void } }; i: number }[] = []; let bi = 0;
    const bulb = (bx: number, by: number, bz: number) => { const m = k.ball(0.09, COL[bi % 5], bx, by, bz, g); bulbs.push({ m, i: bi++ }); };
    for (let i = 0; i <= 44; i++) bulb(-W / 2 - 0.3 + (i * (W + 0.6)) / 44, H + 0.02, D / 2 + 0.32);   // cornisa
    for (let i = 0; i <= 24; i++) { const f = i / 24, bx = (f - 0.5) * (cw + 1.6), by = 7.55 + (1 - Math.abs(f - 0.5) * 2) * 1.35; bulb(bx, by, D / 2 + 3.05); }   // frontón
    for (let c = 0; c < cols; c++) { const cx = -cw / 2 + (c * cw) / (cols - 1); for (let i = 0; i < 14; i++) { const a = i * 1.1; bulb(cx + Math.cos(a) * 0.4, 0.5 + i * 0.44, D / 2 + 2.4 + Math.sin(a) * 0.4); } }   // espiral en cada columna
    for (let i = 0; i <= 30; i++) bulb(-W / 2 + (i * W) / 30, 4.05, D / 2 + 0.12);   // entre plantas
    k.ups.push((t: number) => { const ph = Math.floor(t * 3); bulbs.forEach(({ m, i }) => m.scale.setScalar((i + ph) % 3 === 0 ? 0.55 : 1.25)); });
    void A; },
  ice_hole(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop");   // agujero de pesca en el hielo (23-12-2026): agua oscura, bloques de hielo alrededor y cubo
    const w = k.cyl(0.42, 0.42, 0.02, 0x0e2a4a, 0, 0.012, 0, g, 28); void w; k.mesh(new A.THREE.TorusGeometry(0.44, 0.06, 8, 28), 0xe8f4fb, 0, 0.03, 0, 0.01, g).rotation.x = Math.PI / 2;
    [[0.7, 0.2], [-0.6, 0.45], [0.2, -0.75]].forEach(([dx, dz], i) => { const c = k.box(0.22, 0.12, 0.18, 0xdff0fa, dx, 0.06, dz, 0.03, g); c.rotation.y = i; });
    if (o.rod) { const bite = !!o.bite, SG = o.rod === "left" ? -1 : 1, hold = k.group(0.78 * SG, 0, 0.1, g), RA = 0.55 * SG; k.box(0.12, 0.25, 0.12, 0x5a3a20, 0, 0.12, 0, 0.02, hold);   // caña en su soporte, sobre el agujero; con bite se dobla y tiembla
      const rg = k.group(0, 0.22, 0, hold); rg.rotation.z = RA; k.cyl(0.02, 0.035, 1.5, 0x6a3a1e, 0, 0.75, 0, rg, 10); const rl = k.cyl(0.06, 0.06, 0.06, 0xc9c9cf, 0.05 * SG, 0.2, 0, rg, 14); rl.rotation.x = Math.PI / 2;
      const tipX = -1.5 * Math.sin(RA), tipY = 0.22 + 1.5 * Math.cos(RA); const ln = k.cyl(0.006, 0.006, tipY, 0xf4f4f2, tipX, tipY / 2, 0, hold, 4); void ln;
      const bob = k.ball(0.06, 0xd6262e, tipX, 0.05, 0, hold); if (o.focus) { const f = k.group(0.78 * SG + tipX, 0.25, 0.1, g); f.userData.dist = 2.4; k.focus = f; }   // insert: el flotador quieto en el agujero
      if (bite) { [0.5, 0.75].forEach((r) => k.mesh(new A.THREE.TorusGeometry(r * 0.5, 0.015, 6, 24), 0xbfe6ff, 0.78 * SG + tipX, 0.03, 0.1, 0.01, g).rotation.x = Math.PI / 2);
        k.ups.push((t: number) => { rg.rotation.z = RA + SG * (0.15 + 0.1 * Math.sin(t * 22)); bob.position.y = 0.0 + 0.05 * Math.sin(t * 17); }); } }
    if (!o.nobucket) { k.cyl(0.15, 0.12, 0.3, 0xd6262e, -0.85, 0.15, -0.2, g, 14); k.cyl(0.155, 0.155, 0.02, 0x9a1a22, -0.85, 0.3, -0.2, g, 14); } },
  ice_tent(A, k, x, z, ry, o) { PZ.iceHut(A, k, G(k, x, z, ry, "booth"), C(o, "c", 0x2a6ad6), seedAt(x, z)); },   // caseta de pesca en el hielo
  shark(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "mascot"); const s = o.s ?? 1, b = k.group(0, 0, 0, g); b.scale.setScalar(s);   // tiburón blanco de dibujos (23-12-2026)
    const swim = o.mode === "swim", burst = o.mode !== "buddy" && !swim, body = k.group(0, burst ? 1.0 : swim ? 0.05 : 0.55, 0, b); if (burst) body.rotation.z = 0.85;   // swim: nadando, medio hundido, se ve la aleta   // de perfil, morro arriba a la derecha: se ven los dientes
    const tm = k.ball(0.55, 0x7a8a9a, 0, 0, 0, body); tm.scale.set(1.9, 0.85, 0.8); const bel = k.ball(0.5, 0xf4f4f2, 0.05, -0.16, 0.05, body); bel.scale.set(1.8, 0.62, 0.78);
    const fin = k.cyl(0, 0.3, 0.55, 0x6a7a8a, -0.1, 0.62, 0, body, 4); fin.scale.z = 0.25;
    const tail = k.group(-1.05, 0, 0, body); const t1 = k.cyl(0, 0.28, 0.6, 0x6a7a8a, 0, 0.25, 0, tail, 4); t1.scale.z = 0.25; t1.rotation.z = -0.6; const t2 = k.cyl(0, 0.24, 0.5, 0x6a7a8a, 0, -0.22, 0, tail, 4); t2.scale.z = 0.25; t2.rotation.z = Math.PI + 0.6;
    [-1, 1].forEach((sd) => { const pf = k.cyl(0, 0.22, 0.5, 0x6a7a8a, 0.2, -0.35, sd * 0.35, body, 4); pf.scale.z = 0.3; pf.rotation.x = sd * 1.1; });
    const mo = burst ? 0.26 : 0.05, near = 0.37;   // boca, dientes, ojo y agallas en el lado que ve la cámara (de perfil)
    [near, -near].forEach((zz) => { k.box(0.42, mo + 0.04, 0.05, 0x7a1222, 0.84, -0.17, zz, 0.02, body);
      for (let i = 0; i < 6; i++) { const xx = 0.66 + i * 0.07; const tu = k.cyl(0, 0.03, 0.08, 0xffffff, xx, -0.17 + mo / 2 - 0.02, zz * 1.04, body, 3); tu.rotation.z = Math.PI;
        k.cyl(0, 0.03, 0.08, 0xffffff, xx, -0.17 - mo / 2 + 0.02, zz * 1.04, body, 3); } });
    [near - 0.02, -near + 0.02].forEach((zz) => { const sc = Math.sign(zz); k.ball(0.1, 0xffffff, 0.68, 0.14, zz, body).scale.set(1, 1, 0.5); k.ball(0.05, 0x1d1d22, 0.71, 0.13, zz + sc * 0.04, body);
      const br = k.box(0.2, 0.035, 0.03, 0x1d1d22, 0.68, 0.27, zz + sc * 0.02, 0.01, body); br.rotation.z = burst ? -0.45 : 0.2;
      for (let i = 0; i < 3; i++) { const gl = k.box(0.025, 0.24, 0.02, 0x4a5a6a, 0.36 - i * 0.08, -0.02, zz * 1.02, 0.01, body); gl.rotation.z = 0.15; } });
    if (!burst && !swim) { const hat = k.group(0.55, 0.5, 0, body); k.ball(0.26, 0xd6262e, 0, 0, 0, hat).scale.set(1, 0.7, 1); k.ball(0.09, 0xf4f4f2, 0, 0.2, 0, hat); k.cyl(0.27, 0.27, 0.08, 0xf4f4f2, 0, -0.07, 0, hat, 16);   // gorro de lana
      const mg = k.group(0.95, -0.22, 0.46, body); k.cyl(0.08, 0.07, 0.17, 0xd6262e, 0, 0, 0, mg, 14); k.cyl(0.075, 0.075, 0.01, 0xfff2cf, 0, 0.085, 0, mg, 14); }   // su taza de ponche
    if (burst && o.mug) { const mg = k.group(0.15, 1.45, -0.62, b); k.cyl(0.11, 0.09, 0.22, 0xd6262e, 0, 0, 0, mg, 14); k.cyl(0.1, 0.1, 0.01, 0xfff2cf, 0, 0.11, 0, mg, 14); const hd = k.mesh(new A.THREE.TorusGeometry(0.06, 0.018, 6, 14), 0xd6262e, 0.11, 0, 0, 0.01, mg); void hd; }   // la taza de ponche que le ha dado Rocco
    if (burst) { k.cyl(0.62, 0.62, 0.02, 0x0e2a4a, 0, 0.012, 0, b, 28); k.mesh(new A.THREE.TorusGeometry(0.64, 0.07, 8, 28), 0xe8f4fb, 0, 0.03, 0, 0.01, b).rotation.x = Math.PI / 2; }   // su propio agujero en el hielo
    if (burst) { const sp = k.group(0, 0.05, 0, b); for (let i = 0; i < 12; i++) { const a = i * 0.52; const d = k.ball(0.07 + 0.03 * (i % 3), 0xbfe6ff, Math.sin(a) * 0.65, 0.1 + 0.15 * (i % 4), Math.cos(a) * 0.5, sp); d.scale.y = 1.6; } }   // salpicadura de agua y hielo
    k.ups.push((t: number) => { body.position.y = (burst ? 1.0 : swim ? 0.05 : 0.55) + (burst ? 0.06 : 0.02) * Math.sin(t * (burst ? 5 : 1.8)); if (swim) body.rotation.y = 0.12 * Math.sin(t * 6); if (o.race) b.position.x = x + 3.4 * (typeof o.race === "number" ? o.race : 1) * Math.max(0, t - 0.12) + 0.35 * Math.sin(t * 2.2); });   // race: nada a la par de quien corre (24-12-2026)
  },
  nacho_cop(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "mascot"); const s = o.s ?? 1, body = k.group(0, 0, 0, g); body.scale.setScalar(s);
    const tri = new A.THREE.Shape(); tri.moveTo(0, 0.72); tri.quadraticCurveTo(0.06, 0.74, 0.58, -0.52); tri.quadraticCurveTo(0, -0.6, -0.58, -0.52); tri.quadraticCurveTo(-0.06, 0.74, 0, 0.72);
    const chipM = (A.T(0xf2a83a) as { clone: () => O }).clone(); chipM.side = A.THREE.DoubleSide;
    const chip = new A.THREE.Mesh(new A.THREE.ExtrudeGeometry(tri, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 }), chipM);
    chip.position.set(0, 1.05, -0.05); chip.castShadow = true; body.add(chip);   // triángulo de nacho de cara a la cámara
    [[-0.22, 1.18], [0.18, 0.92], [0.05, 1.32], [-0.1, 0.8]].forEach(([dx, dy], i) => k.ball(0.05 + 0.02 * (i % 2), 0xc8341a, dx, dy, 0.065, body));   // especias
    [[-0.2, 1.3, 0.07], [0.18, 1.22, 0.06], [0.02, 1.4, 0.055]].forEach(([dx, dy, r]) => { const d = k.ball(r, 0xffcf3a, dx, dy, 0.07, body); d.scale.set(1, 1.7, 0.45); });   // queso que gotea
    [-0.14, 0.14].forEach((e) => { k.ball(0.085, 0xffffff, e, 1.12, 0.09, body); k.ball(0.04, 0x1d1d22, e + 0.01, 1.11, 0.16, body); });
    const brow = o.bride ? 0 : 1; if (brow) [-1, 1].forEach((sd) => { const b = k.box(0.14, 0.025, 0.02, 0x1d1d22, sd * 0.14, 1.24, 0.12, 0.005, body); b.rotation.z = sd * 0.3; });
    k.box(0.16, 0.025, 0.02, 0x8a2a1a, 0, 0.94, 0.1, 0.005, body);
    [-0.13, 0.13].forEach((sd) => { k.cyl(0.035, 0.035, 0.55, 0xf2a83a, sd, 0.28, 0, body, 8); k.box(0.12, 0.06, 0.18, 0x1d1d22, sd, 0.03, 0.04, 0.02, body); });
    const arms = [-1, 1].map((sd) => { const a = k.group(sd * 0.36, 1.0, 0, body); k.cyl(0.03, 0.03, 0.42, 0xf2a83a, 0, -0.2, 0, a, 8); k.ball(0.05, 0xffffff, 0, -0.42, 0, a); a.rotation.z = sd * 0.5; return a; });
    if (o.bride) {   // velo, tiara y ramo
      const v = new A.THREE.Mesh(new A.THREE.ConeGeometry(0.42, 0.9, 18, 1, true), new A.THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, side: A.THREE.DoubleSide, depthWrite: false })); v.position.set(0, 1.35, -0.08); body.add(v);
      k.cyl(0.14, 0.14, 0.04, 0xf2f2f2, 0, 1.72, 0, body, 16); k.ball(0.11, 0xff7ab4, 0.38, 0.6, 0.1, body); k.ball(0.07, 0xffffff, 0.3, 0.66, 0.12, body);
    } else {   // gorra de policía con placa
      k.cyl(0.17, 0.15, 0.1, 0x1d2a5a, 0, 1.7, 0, body, 18); k.cyl(0.2, 0.2, 0.04, 0x1d2a5a, 0, 1.76, 0, body, 18); k.box(0.22, 0.02, 0.12, 0x1d1d22, 0, 1.66, 0.14, 0.005, body);
      glow(A, k.box(0.06, 0.06, 0.02, 0xffd23a, 0, 1.71, 0.16, 0.005, body), 0xffd23a, 0.6); glow(A, k.box(0.07, 0.08, 0.02, 0xffd23a, -0.2, 1.05, 0.1, 0.005, body), 0xffd23a, 0.5);
    }
    const ph = x * 1.7 + z; k.ups.push((t: number) => { body.rotation.z = 0.05 * Math.sin(t * 3 + ph); arms.forEach((a, i) => (a.rotation.z = (i ? 1 : -1) * (0.5 + 0.25 * Math.sin(t * 5 + ph + i)))); }); },
  // ---- «one more beer» (Earl, 18-12-2026): lata o botella con cara, brazos, casco y botas que marcha y saluda (ejército de cervezas; sin marcas ni letras)
  beer_soldier(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "mascot"); const s = o.s ?? 1, body = k.group(0, 0, 0, g); body.scale.setScalar(s);
    const c = C(o, "c", 0xd8a21a), c2 = C(o, "c2", 0xf4f0e0), bottle = !!o.bottle, gen = !!o.general;
    if (bottle) { k.cyl(0.25, 0.25, 0.75, c, 0, 1.2, 0, body, 20); k.cyl(0.1, 0.25, 0.3, c, 0, 1.72, 0, body, 20); k.cyl(0.095, 0.1, 0.26, c, 0, 1.99, 0, body, 14); k.cyl(0.11, 0.11, 0.05, 0xc8c8d0, 0, 2.15, 0, body, 14); k.cyl(0.255, 0.255, 0.22, c2, 0, 1.2, 0, body, 20); }
    else { k.cyl(0.3, 0.3, 0.95, c, 0, 1.15, 0, body, 22); k.cyl(0.3, 0.26, 0.05, 0xc8c8d0, 0, 1.65, 0, body, 22); k.cyl(0.26, 0.3, 0.05, 0xc8c8d0, 0, 0.65, 0, body, 22); k.cyl(0.305, 0.305, 0.24, c2, 0, 1.15, 0, body, 22); k.box(0.1, 0.02, 0.07, 0xd0d0d8, 0.08, 1.69, 0, 0.005, body); }
    const fy = bottle ? 1.5 : 1.4, fr = bottle ? 0.25 : 0.3, fz = fr - 0.02;
    [-1, 1].forEach((sd) => { k.ball(0.09, 0xffffff, sd * 0.12, fy, fz, body); k.ball(0.045, 0x1d1d22, sd * 0.12 + 0.01, fy - 0.01, fz + 0.07, body); const b = k.box(0.15, 0.03, 0.02, 0x1d1d22, sd * 0.13, fy + 0.13, fz + 0.04, 0.005, body); b.rotation.z = sd * 0.32; });
    k.box(0.17, 0.03, 0.02, 0x7a2a1a, 0, fy - 0.15, fz + 0.04, 0.005, body);
    const hc = gen ? 0xf2c21a : 0x5a6a2a, hy = bottle ? 2.2 : 1.74;   // casco (general: dorado con penacho)
    const helm = k.ball(0.27, hc, 0, hy, 0, body); helm.scale.set(1, 0.7, 1); k.cyl(0.3, 0.3, 0.04, A.shade(hc, 0.8), 0, hy - 0.06, 0, body, 22);
    if (gen) { k.ball(0.07, 0xd6262e, 0, hy + 0.22, 0, body); [-1, 1].forEach((sd) => k.box(0.2, 0.06, 0.1, 0xf2c21a, sd * 0.3, bottle ? 1.75 : 1.6, 0, 0.02, body)); } else glow(A, k.box(0.07, 0.07, 0.02, 0xffd23a, 0, hy - 0.02, 0.27, 0.005, body), 0xffd23a, 0.5);
    const legs = [-1, 1].map((sd) => { const l = k.group(sd * 0.14, 0.66, 0, body); k.cyl(0.04, 0.04, 0.58, c2, 0, -0.29, 0, l, 8); k.box(0.14, 0.08, 0.24, 0x1d1d22, 0, -0.62, 0.05, 0.02, l); return l; });
    const sh = bottle ? 1.35 : 1.3;
    const arms = [-1, 1].map((sd) => { const a = k.group(sd * (bottle ? 0.27 : 0.32), sh, 0, body); k.cyl(0.035, 0.035, 0.45, c2, 0, -0.22, 0, a, 8); k.ball(0.06, 0xffffff, 0, -0.46, 0, a); return a; });
    const ph = x * 1.9 + z * 0.7; k.ups.push((t: number) => { const w = t * 6 + ph, sw = o.still ? 0 : 1;
      body.rotation.z = 0.04 * Math.sin(w) * sw; legs.forEach((l, i) => (l.rotation.x = Math.sin(w + i * Math.PI) * 0.5 * sw));
      arms[0].rotation.z = -0.25 - 0.1 * Math.sin(w); arms[1].rotation.z = 2.4 + 0.15 * Math.sin(w * 0.5 + ph); }); },
  // lámpara de lava de pie (1,4 m): pie metálico, cristal violeta y burbujas que suben y bajan
  lava_lamp(A, k, x, z, ry, o) { PM.lavaLamp(A, k, glows(G(k, x, z, ry, "lamp"), 1.1, 0.9, 0.1, "lamp"), C(o, "c", 0xb03ad0)); },
  // humo de colores (violeta y verde) que flota y gira despacio, siempre por detrás del personaje
  haze(A, k, x, z, ry, o) { const g = k.group(x, 0, z); g.userData.air = true; const n = o.n ?? 16, w = o.w ?? 7;
    const puffs = Array.from({ length: n }, (_, i) => { const m = new A.THREE.Mesh(puffGeo(i, 0.35 + 0.35 * ((i * 37) % 5) / 5), new A.THREE.MeshBasicMaterial({ color: [0xb07ae0, 0x7ad08a, 0xd0a0ff][i % 3], transparent: true, opacity: 0.13, depthWrite: false }));
      m.position.set(-w / 2 + (i + 0.5) * w / n, 2.2 + (i % 3) * 0.5, -((i * 53) % 7) / 7 * 2); g.add(m); return m; });
    k.ups.push((t: number) => puffs.forEach((m, i) => { m.position.x += 0; m.position.y = 2.2 + (i % 3) * 0.5 + 0.25 * Math.sin(t * 0.5 + i); m.scale.setScalar(1 + 0.15 * Math.sin(t * 0.7 + i * 1.3)); })); void ry; },
  // luces de sirena que entran por la ventana: dos focos rojo y azul que se alternan (colgados en la pared, de adorno)
  cop_lights(A, k, x, z, ry, o) { if (has("clean_frame") && !ROOM) return;   // en la calle ya destellan las del coche: dos bolas de color en el aire no se sabía qué eran (26-12-2026)
    const g = k.group(x, o.y ?? 2.4, z); g.userData.air = true; g.rotation.y = ry;
    if (has("clean_frame")) { const D = [[0xff3a3a, -0.55], [0x3a7aff, 0.55]].map(([c, dx]) => { const m = new A.THREE.Mesh(new A.THREE.CircleGeometry(0.85, 40), new A.THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false })); m.position.x = dx; m.userData.noInk = true; g.add(m); return m; }); k.ups.push((t: number) => { const a = Math.floor(t * 5) % 2 === 0; D[0].visible = a; D[1].visible = !a; }); return; }   // en una sala, el destello redondo que entra de fuera
    const r = glow(A, k.ball(0.2, 0xff2a2a, -0.4, 0, 0, g), 0xff2a2a, 1), b = glow(A, k.ball(0.2, 0x2a6aff, 0.4, 0, 0, g), 0x2a6aff, 1);
    const off = A.T(0x3a3e46); const rOn = r.material, bOn = b.material;
    k.ups.push((t: number) => { const a = Math.floor(t * 5) % 2 === 0; r.material = a ? rOn : off; b.material = a ? off : bOn; }); },
  police_car(A, k, x, z, ry) { A.policeCar(k, x, z, ry, Math.round(Math.abs(x))); },
  // alce de dibujo (2,1 m a la cruz con la cornamenta)
  moose(A, k, x, z, ry) { PC.moose(k, G(k, x, z, ry, "animal")); void A; },
  // arco de boda blanco con flores (para pasar por debajo)
  wedding_arch(A, k, x, z, ry, o) { PZ.weddingArch(k, G(k, x, z, ry, "arch"), o.w ?? 2.6, seedAt(x, z)); void A; },
  // ---- «hammered at a wedding» (Rocco, 18-12-2026): tarta de bodas con cara y lámpara de araña con cara (novia con velo si `bride`, en un pie)
  face_cake(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "mascot"), b = k.group(0, 0, 0, g); b.scale.setScalar(o.s ?? 1); PM.faceCake(A, k, b); const ph = x * 1.3 + z; k.ups.push((t: number) => { b.rotation.z = 0.035 * Math.sin(t * 3 + ph); }); },
  chandelier(A, k, x, z, ry, o) { const bride = !!o.bride; const g = bride ? G(k, x, z, ry, "mascot") : k.group(x, 0, z); if (!bride) { g.userData.air = true; g.rotation.y = ry; }
    const y0 = bride ? 1.1 : (o.y ?? 3.0), b = k.group(0, y0, 0, g); b.scale.setScalar(o.s ?? 1);
    if (bride) k.cyl(0.04, 0.09, y0 - 0.3, 0x8a8e96, 0, -(y0 - 0.3) / 2 - 0.3, 0, b, 10); else k.cyl(0.015, 0.015, 1.2, 0x3a3e46, 0, 0.85, 0, b, 6);
    k.cyl(0.1, 0.1, 0.3, 0xd8b04a, 0, 0, 0, b, 12); k.ball(0.45, 0xffe8a0, 0, 0.35, 0, b).scale.set(1, 0.7, 1);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; const cx = Math.cos(a) * 0.55, cz = Math.sin(a) * 0.55; k.cyl(0.012, 0.012, 0.5, 0xd8b04a, cx / 2, 0.15, cz / 2, b, 6).rotation.z = 0; k.cyl(0.04, 0.04, 0.16, 0xfafafa, cx, 0.6, cz, b, 8); glow(A, k.ball(0.05, 0xffd23a, cx, 0.74, cz, b), 0xffd23a, 0.9); k.ball(0.05, 0xcdf0ff, cx, 0.0, cz, b); }
    [-0.14, 0.14].forEach((e) => { k.ball(0.09, 0xffffff, e, 0.4, 0.4, b); k.ball(0.045, 0x1d1d22, e, 0.4, 0.47, b); }); k.box(0.2, 0.035, 0.02, 0x8a2a3a, 0, 0.22, 0.42, 0.005, b);
    if (bride) { const v = new A.THREE.Mesh(new A.THREE.ConeGeometry(0.6, 1.3, 18, 1, true), new A.THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, side: A.THREE.DoubleSide, depthWrite: false })); v.position.set(0, 0.3, -0.05); b.add(v); k.ball(0.09, 0xff7ab4, 0.65, -0.3, 0.2, b); }
    const ph = x + z; k.ups.push((t: number) => { b.rotation.z = 0.06 * Math.sin(t * 1.6 + ph); }); void ry; },
  // ---- «cooked on zaza at the airport» (Rocco, 18-12-2026): cacahuete piloto con cara, gorra y alas; saca pecho y saluda
  peanut_pilot(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "mascot"); const s = o.s ?? 1, b = k.group(0, 0, 0, g); b.scale.setScalar(s);
    const shell = 0xd8a868; const lo = k.ball(0.34, shell, 0, 0.6, 0, b); lo.scale.set(1, 1.15, 0.85); const hi = k.ball(0.28, shell, 0, 1.2, 0, b); hi.scale.set(1, 1.1, 0.85);
    [[-0.12, 0.5], [0.15, 0.7], [-0.08, 0.95], [0.1, 1.35]].forEach(([dx, dy]) => k.ball(0.03, 0xb88848, dx, dy, 0.27, b));
    [-0.1, 0.1].forEach((e) => { k.ball(0.075, 0xffffff, e, 1.25, 0.21, b); k.ball(0.035, 0x1d1d22, e + 0.01, 1.25, 0.27, b); }); k.box(0.14, 0.025, 0.02, 0x7a3a1a, 0, 1.1, 0.24, 0.005, b);
    k.cyl(0.26, 0.3, 0.12, 0x1f3a7a, 0, 1.47, 0, b, 16); k.box(0.34, 0.03, 0.2, 0x1d1d22, 0, 1.42, 0.2, 0.005, b); k.ball(0.04, 0xffd23a, 0, 1.5, 0.27, b);
    [-1, 1].forEach((sd) => { k.box(0.16, 0.05, 0.02, 0xffd23a, sd * 0.2, 0.85, 0.25, 0.004, b).rotation.z = sd * 0.4; k.cyl(0.04, 0.04, 0.3, 0x5a5a62, sd * 0.12, 0.15, 0, b, 8); k.box(0.14, 0.05, 0.2, 0x1d1d22, sd * 0.12, 0.02, 0.05, 0.01, b); });
    const arms = [-1, 1].map((sd) => { const a = k.group(sd * 0.34, 0.8, 0, b); k.cyl(0.03, 0.03, 0.36, shell, 0, -0.18, 0, a, 8); k.ball(0.05, 0xffffff, 0, -0.38, 0, a); a.rotation.z = sd * 0.6; return a; });
    const ph = x * 1.1 + z; k.ups.push((t: number) => { b.rotation.z = 0.05 * Math.sin(t * 2.6 + ph); arms.forEach((a, i) => (a.rotation.z = (i ? 1 : -1) * (0.6 + 0.35 * Math.sin(t * 4 + ph + i)))); }); },
  // ---- «hammered at the office holiday party» (Rocco, 18-12-2026): fotocopiadora jefa con cara, corbata y corona; cuenco de ponche con cara; grapadora novia con velo
  copier_boss(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "mascot"); const s = o.s ?? 1, b = k.group(0, 0, 0, g); b.scale.setScalar(s);
    const c = C(o, "c", 0xc8ccd4);
    k.box(1.0, 0.95, 0.72, c, 0, 0.5, 0, 0.04, b); k.box(1.04, 0.1, 0.76, 0x8a909c, 0, 1.02, 0, 0.03, b); k.box(0.86, 0.04, 0.6, 0x7ad0ff, 0, 1.09, 0, 0.005, b);
    k.box(0.5, 0.14, 0.02, 0x1d2a3a, 0.18, 0.92, 0.37, 0.005, b); glow(A, k.box(0.44, 0.09, 0.02, 0x5aff9a, 0.18, 0.92, 0.385, 0.005, b), 0x5aff9a, 0.6);
    [-1, 1].forEach((sd) => { k.ball(0.1, 0xffffff, sd * 0.2, 0.62, 0.36, b); k.ball(0.05, 0x1d1d22, sd * 0.2 + 0.01, 0.61, 0.44, b); const br = k.box(0.18, 0.035, 0.02, 0x1d1d22, sd * 0.2, 0.78, 0.37, 0.005, b); br.rotation.z = -sd * 0.35; });
    k.box(0.26, 0.04, 0.02, 0x7a1a2a, 0, 0.38, 0.375, 0.005, b);
    k.box(0.12, 0.5, 0.02, 0xd6262e, 0, 0.1, 0.375, 0.005, b); k.box(0.16, 0.1, 0.02, 0xd6262e, 0, 0.32, 0.375, 0.005, b);
    k.cyl(0.3, 0.22, 0.2, 0xffd23a, 0, 1.2, 0, b, 5); [-0.24, 0, 0.24].forEach((dx) => k.ball(0.05, 0xffd23a, dx, 1.34, 0, b));
    const arms = [-1, 1].map((sd) => { const a = k.group(sd * 0.52, 0.9, 0, b); k.cyl(0.04, 0.04, 0.5, 0x8a909c, 0, -0.25, 0, a, 8); k.ball(0.07, 0xffffff, 0, -0.52, 0, a); return a; });
    const paper = k.box(0.5, 0.01, 0.35, 0xffffff, 0, 1.12, 0.1, 0.002, b);
    const ph = x * 1.3 + z; k.ups.push((t: number) => { b.rotation.z = 0.03 * Math.sin(t * 2.2 + ph); arms[0].rotation.z = -0.3 - 0.2 * Math.sin(t * 4 + ph); arms[1].rotation.z = 0.3 + 0.2 * Math.sin(t * 4 + ph + 1); paper.position.y = 1.12 + 0.05 * Math.abs(Math.sin(t * 3 + ph)); }); },
  punch_bowl(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "mascot"); const s = o.s ?? 1, b = k.group(0, 0, 0, g); b.scale.setScalar(s);
    k.box(1.4, 0.8, 0.8, 0xf2f2f2, 0, 0.4, 0, 0.03, b); k.box(1.44, 0.04, 0.84, 0xd6262e, 0, 0.82, 0, 0.01, b);
    const bowl = k.ball(0.55, 0xc8e8ff, 0, 1.12, 0, b); bowl.scale.set(1, 0.7, 1); const pu = k.ball(0.5, 0xe0245a, 0, 1.2, 0, b); pu.scale.set(1, 0.5, 1);
    [-1, 1].forEach((sd) => { k.ball(0.09, 0xffffff, sd * 0.16, 1.05, 0.5, b); k.ball(0.045, 0x1d1d22, sd * 0.16 + 0.01, 1.04, 0.57, b); const br = k.box(0.16, 0.03, 0.02, 0x1d1d22, sd * 0.16, 1.2, 0.52, 0.005, b); br.rotation.z = -sd * 0.3; });
    k.box(0.2, 0.04, 0.02, 0x7a1a2a, 0, 0.88, 0.5, 0.005, b);
    [-0.5, -0.3, 0.3, 0.5].forEach((dx, i) => { k.cyl(0.05, 0.04, 0.1, 0xffffff, dx, 0.89, 0.25 + (i % 2) * 0.1, b, 10); });
    const ladle = k.group(0.3, 1.2, 0.1, b); k.cyl(0.015, 0.015, 0.6, 0x9a9aa2, 0.2, 0.2, 0, ladle, 6).rotation.z = -0.7; k.ball(0.07, 0xc8c8d0, 0.42, 0.42, 0, ladle);
    const ph = x + z * 0.7; k.ups.push((t: number) => { pu.position.y = 1.2 + 0.03 * Math.sin(t * 5 + ph); ladle.rotation.z = 0.2 * Math.sin(t * 3 + ph); }); },
  stapler_pal(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "mascot"); const s = o.s ?? 1, b = k.group(0, 0, 0, g); b.scale.setScalar(s);
    const c = C(o, "c", 0xd6262e);
    k.box(1.1, 0.28, 0.34, c, 0, 0.14, 0, 0.04, b); const top = k.group(0.5, 0.3, 0, b); k.box(1.1, 0.16, 0.32, A.shade(c, 0.85), -0.5, 0.08, 0, 0.05, top); k.box(1.0, 0.04, 0.3, 0x2a2a30, -0.5, 0.2, 0, 0.01, top);
    [-1, 1].forEach((sd) => { k.ball(0.07, 0xffffff, -0.5 + sd * 0.2, 0.16, 0.17, top); k.ball(0.035, 0x1d1d22, -0.5 + sd * 0.2 + 0.01, 0.15, 0.23, top); });
    k.box(0.18, 0.03, 0.02, 0x1d1d22, -0.5, 0.05, 0.17, 0.005, top);
    const veil = new A.THREE.Mesh(new A.THREE.ConeGeometry(0.5, 0.7, 16, 1, true), new A.THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, side: A.THREE.DoubleSide, depthWrite: false })); veil.position.set(-0.1, 0.55, 0); b.add(veil);
    k.ball(0.06, 0xff7ab4, 0.4, 0.4, 0.2, b);
    const ph = x * 0.9 + z; k.ups.push((t: number) => { top.rotation.z = 0.12 * Math.max(0, Math.sin(t * 4 + ph)); b.rotation.z = 0.04 * Math.sin(t * 2 + ph); }); },
  // ---- «cooked on zaza on a first date» (Earl, 19-12-2026 00:00): galleta de la fortuna con cara, piernas y papelito; vela con fantasma
  cookie_pal(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "mascot"); const s = o.s ?? 1, b = k.group(0, 0, 0, g); b.scale.setScalar(s);
    const dough = 0xe8b050; const half = k.ball(0.42, dough, 0, 0.78, 0, b); half.scale.set(1.15, 0.8, 0.7); const fold = k.ball(0.3, 0xc8903a, 0, 0.82, 0.12, b); fold.scale.set(0.7, 0.9, 0.5);
    k.box(0.5, 0.05, 0.02, 0xa8702a, 0, 0.8, 0.3, 0.005, b);
    [-0.13, 0.13].forEach((e) => { k.ball(0.075, 0xffffff, e, 0.92, 0.28, b); k.ball(0.036, 0x1d1d22, e + 0.01, 0.92, 0.34, b); });
    k.box(0.16, 0.03, 0.02, 0x7a3a1a, 0, 0.7, 0.34, 0.005, b); k.box(0.5, 0.2, 0.01, 0xffffff, 0, 0.5, 0.22, 0.002, b);
    [-1, 1].forEach((sd) => { k.cyl(0.04, 0.04, 0.3, 0xc8903a, sd * 0.16, 0.2, 0, b, 8); k.box(0.14, 0.05, 0.2, 0x1d1d22, sd * 0.16, 0.03, 0.05, 0.01, b); });
    if (o.bride) { const v = new A.THREE.Mesh(new A.THREE.ConeGeometry(0.55, 1.1, 18, 1, true), new A.THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, side: A.THREE.DoubleSide, depthWrite: false })); v.position.set(0, 0.95, -0.05); b.add(v); k.ball(0.08, 0xff7ab4, 0.55, 0.4, 0.2, b); }
    const arms = [-1, 1].map((sd) => { const a = k.group(sd * 0.5, 0.66, 0, b); k.cyl(0.03, 0.03, 0.3, dough, 0, -0.15, 0, a, 8); k.ball(0.05, 0xffffff, 0, -0.32, 0, a); a.rotation.z = sd * 0.5; return a; });
    const ph = x * 0.9 + z; k.ups.push((t: number) => { b.rotation.z = 0.06 * Math.sin(t * 2.2 + ph); arms.forEach((a, i) => (a.rotation.z = (i ? 1 : -1) * (0.5 + 0.3 * Math.sin(t * 3.4 + ph + i)))); }); },
  ghost_candle(A, k, x, z, ry, o) { const g = glows(G(k, x, z, ry, "mascot"), 1.6, 1.2, 0); const s = o.s ?? 1, b = k.group(0, 0, 0, g); b.scale.setScalar(s);
    k.cyl(0.16, 0.18, 0.7, 0xf6ecd0, 0, 0.35, 0, b, 20); k.cyl(0.26, 0.28, 0.05, 0xd8a838, 0, 0.03, 0, b, 20);
    const f = glow(A, k.ball(0.07, 0xffc41a, 0, 0.82, 0, b), 0xffc41a, 1.0); f.scale.set(0.8, 1.7, 0.8);
    const gh = k.group(0, 1.35, 0, b); const hd = k.ball(0.3, 0xffffff, 0, 0.1, 0, gh); hd.scale.set(1, 1.1, 0.9);
    const sheet = new A.THREE.Mesh(new A.THREE.ConeGeometry(0.34, 0.6, 20, 1, true), new A.THREE.MeshBasicMaterial({ color: 0xf4f8ff, transparent: true, opacity: 0.8, side: A.THREE.DoubleSide, depthWrite: false })); sheet.position.set(0, -0.2, 0); gh.add(sheet);
    [-0.1, 0.1].forEach((e) => { k.ball(0.06, 0x1d1d22, e, 0.14, 0.24, gh); }); const mo = k.ball(0.06, 0x1d1d22, 0, -0.04, 0.26, gh); mo.scale.set(0.8, 1.3, 0.4);
    const ph = x + z; k.ups.push((t: number) => { f.scale.set(0.8 + 0.08 * Math.sin(t * 11), 1.7 + 0.25 * Math.sin(t * 8), 0.8); gh.position.y = 1.35 + 0.08 * Math.sin(t * 2.4 + ph); gh.rotation.z = 0.12 * Math.sin(t * 1.8 + ph); }); },
};
