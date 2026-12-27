/** ELENCO DE LOS NÚMEROS (25-12-2026, hoja de las 35 acciones con el acabado de serie). El juez, el cura, los policías o los bomberos eran figurantes: movían un solo
 *  brazo, no tenían cara de nada y, como todos se construían en el mismo punto y su piel se sorteaba con el sitio, salían SIEMPRE iguales. Ahora son gente del
 *  reparto: la misma cara que gesticula, manos con dedos, los gestos de todos y lo que llevan bien cogido, y cada uno distinto. Aquí van la ropa de cada papel y qué
 *  hace en cada paso; el cuerpo lo hace Toon3D (stageActor). */
import * as THREE from "three";
import { slab, softShape } from "./Cars";
import { handTo } from "./Gestures";
import { holdBoth } from "./Hold2";
import { HANDS, pinHand, type Grip } from "./Limbs";
import { onTrunk, patch, stick, trunkGeo, type Trunk } from "./Wear";
import { fine } from "./Hd";
import { has } from "./upgrades";

/* eslint-disable @typescript-eslint/no-explicit-any */
type O = Record<string, any>;
type P = THREE.Object3D;
type Arm = { sh: THREE.Object3D; el: THREE.Object3D };
export type StageBody = { root: P; torso: P; head: P; trunk: Trunk; LA: Arm; RA: Arm };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), INK = 0x1d1d22, GOLD = 0xf2c84a, WHITE = 0xf6f6f2;
const hash = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 9973; return h; };

const FEM = new Set(["bride", "date", "guest_dress", "suit_dress", "mourner_dress", "reporter", "attendant", "rocker_dress", "nurse", "barista", "doctor", "cashier", "granny"]), EITHER = new Set(["soldier", "grad", "firefighter", "athlete", "crew"]);
/** Ropa y rasgos de un papel. `i`: puesto dentro del número (dos invitados nunca son iguales). `base`: gente de los grupos (Toon3D.crowdSpec). */
export function stageSpec(costume: string, i: number, base: (seed: number, kind: string) => O): O {
  const fem = FEM.has(costume) || (EITHER.has(costume) && i % 2 === 1); let s = 5 + (hash(costume) % 60) + 17 * i; while (!!base(s, "").lashes !== fem) s++;
  if (costume === "cop") return base(s, "police");
  const q = (a: number[], j = 0) => a[(hash(costume) + i + j) % a.length], sp: O = { ...base(s, ""), stripe: undefined, hoodie: false, top2: undefined, coat: undefined, tie: undefined, skirt: fem && !EITHER.has(costume) };
  if (sp.hairC === 0xb8b8b8 || sp.hairC === 0xe8e8e8) sp.hairC = q([0x1d1414, 0x3a2214, 0x6a4a22, 0xa87a3a, 0xd8b060, 0x8a2a1a], 2);   // canas, solo quien las pide su papel
  if (sp.stache) sp.stache = sp.hairC;
  const tidy = () => { if (sp.hair === "spiky" || sp.hair === "long") sp.hair = "short"; }, suit = (c: number, tie?: number) => { tidy(); Object.assign(sp, { coat: c, top: 0xf4f4f2, bottom: c, tie, shoes: INK }); };
  switch (costume) {
    case "priest": tidy(); Object.assign(sp, { top: 0x23242c, bottom: 0x1b1c22, glasses: true }); break;
    case "bride": Object.assign(sp, { top: 0xfbfbfb, bottom: 0xf3f3f8, hair: "bun", earrings: 0xf6f2e8, pearls: true, shoes: WHITE, glasses: false, lips: "#c8406a" }); break;
    case "guest": suit(q([0x3f5f92, 0x5d4d70, 0x4a6b58, 0x7a5236]), q([0xc8202a, 0xe0a030, 0x2a6ad6], 1)); break;
    case "guest_dress": { const c = q([0xe0608a, 0x35a88a, 0xe8963a, 0x8a62d0]); Object.assign(sp, { top: c, bottom: c, earrings: 0xffd23a }); break; }
    case "date": Object.assign(sp, { top: 0xd6262e, bottom: 0xd6262e, hair: "long", hairC: 0x3a2214, earrings: 0xffd23a, lips: "#c0283a", glasses: false }); break;
    case "waiter": tidy(); Object.assign(sp, { top: 0xf4f4f2, bottom: INK, apron: 0x23242c, glasses: false }); break;
    case "boss": suit(0x3a3e46, 0xc8202a); Object.assign(sp, { hair: "bald", hairC: 0x8a8a8a, glasses: true, stache: undefined, belly: 1.16 }); break;
    case "doctor": Object.assign(sp, { top: 0x6ac0d8, bottom: 0x6ac0d8, coat: 0xf6f6f4, long: true, steth: true, skirt: false, hair: "bun", glasses: true, shoes: WHITE }); break;
    case "cashier": Object.assign(sp, { top: 0xd6262e, bottom: 0x2a2a35, skirt: false, apron: 0x2a6ad6, tag: true, hair: "ponytail", glasses: false }); break;
    case "granny": Object.assign(sp, { h: 1.58, top: 0xe8d8f0, top2: 0x8a5ab0, bottom: 0x8a5ab0, skirt: true, hair: "bun", hairC: 0xe8e8e8, glasses: true, pearls: true, belly: 1.05, lips: "#c8607a" }); break;
    case "judge": Object.assign(sp, { top: 0xf4f4f2, coat: 0x23242c, long: true, bottom: 0x2c2d36, hair: "bald", hairC: 0xdcdcdc, stache: 0xdcdcdc, glasses: true, belly: 1.2 }); break;
    case "suit": suit(0x343a48, 0xc8202a); break;
    case "suit_dress": Object.assign(sp, { coat: 0x343a48, top: 0xf2e8d8, bottom: 0x343a48, glasses: true, hair: sp.hair === "short" ? "bun" : sp.hair }); break;
    case "mourner": suit(0x23242c, 0x15161c); break;
    case "mourner_dress": Object.assign(sp, { top: 0x23242c, coat: 0x23242c, bottom: 0x2c2d36 }); break;
    case "nurse": Object.assign(sp, { top: 0x5fc0c8, bottom: 0x5fc0c8, skirt: false, steth: true, hair: sp.hair === "long" ? "ponytail" : sp.hair }); break;
    case "dean": Object.assign(sp, { coat: 0x2a2b36, long: true, top: 0xf4f4f2, tie: 0x8a2a2a, bottom: 0x2c2d36, hair: "short", hairC: 0xc8c8c8, stache: 0xc8c8c8, glasses: true }); break;
    case "grad": Object.assign(sp, { coat: 0x2a50b4, long: true, top: 0xf4f4f2, bottom: 0x2a3a5a }); if (sp.hair === "bun" || sp.hair === "spiky" || (!fem && sp.hair === "long")) sp.hair = "short"; break;
    case "tux": suit(0x1f2028); sp.stache = sp.stache ?? undefined; break;
    case "reporter": Object.assign(sp, { coat: 0x2a6ad6, top: 0xf4f4f2, bottom: 0x2a6ad6, hair: "long", earrings: 0xffd23a, glasses: false }); break;
    case "crew": Object.assign(sp, { top: 0x565b66, bottom: 0x2a2a35, hat: "cap", hatC: 0x2a2b33, skirt: false, hair: fem ? "ponytail" : "short" }); break;
    case "rocker": Object.assign(sp, { top: 0xf4f4f2, coat: 0x2c2a33, bottom: 0x3a4a6a, hair: "spiky", glasses: false }); break;
    case "rocker_dress": Object.assign(sp, { top: 0x8a2ad6, bottom: 0x2c2a33, hair: "spiky", hairC: 0xe0408a, earrings: 0xc9ced6 }); break;
    case "athlete": Object.assign(sp, { top: 0x2456c0, bottom: 0x1c3f90, skirt: false, glasses: false }); break;
    case "referee": Object.assign(sp, { top: 0xf4f4f2, bottom: INK, hat: "cap", hatC: 0x23242c, glasses: false, hair: "short" }); break;
    case "trainer": Object.assign(sp, { top: 0xd6262e, bottom: 0x2a2a35, hair: "bald", glasses: false, belly: 1.05 }); break;
    case "landlord": Object.assign(sp, { top: 0xe8dcc0, top2: 0x8a6a3a, bottom: 0x4a4a52, hair: "bald", hairC: 0xa8a8a8, stache: 0xa8a8a8, glasses: true, belly: 1.28 }); break;
    case "attendant": Object.assign(sp, { coat: 0x27407e, top: 0xf4f4f2, bottom: 0x27407e, hair: "bun", glasses: false, lips: "#c0283a" }); break;
    case "champ": Object.assign(sp, { top: 0xf2c030, bottom: 0x2a2a30, hair: "spiky", stache: sp.hairC, glasses: false, belly: 1.32 }); break;
    case "barista": Object.assign(sp, { top: 0x33363f, bottom: 0x2a2a35, skirt: false, apron: 0x2a7a50, hat: "cap", hatC: 0x2a7a50, tag: true, hair: sp.hair === "bun" ? "ponytail" : sp.hair }); break;
    case "firefighter": Object.assign(sp, { top: 0xf2c030, coat: 0xc08f3e, bottom: 0xa87a32, skirt: false, glasses: false, hair: fem ? "ponytail" : "short" }); break;
    case "soldier": Object.assign(sp, { top: 0x5b6f3e, bottom: 0x4c5d33, skirt: false, hat: "cap", hatC: 0x43542f, glasses: false, hair: fem ? "ponytail" : "crop" }); break;
    default: break;
  }
  return sp;
}

// ------------------------------------------------------------------ lo que distingue a cada papel, cosido al cuerpo
const lathe = (pts: [number, number][], seg = 36) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(0.0005, r), y)), seg);
const tube = (pts: THREE.Vector3[], r: number, closed = false, seg = 28) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), seg, r, 8, closed);
function decal(torso: P, T: Trunk, txt: string, fg: string, edge: string, y0: number, y1: number, w: number) {
  const cv = document.createElement("canvas"); cv.width = cv.height = 256; fine(cv); const c = cv.getContext("2d")!; c.font = "900 210px Montserrat, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.lineWidth = 24; c.strokeStyle = edge; c.fillStyle = fg; const m = c.measureText(txt).width || 200; c.translate(128, 138); c.scale(Math.min(1, 220 / m), 1); c.strokeText(txt, 0, 0); c.fillText(txt, 0, 0);
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; const q = new THREE.Mesh(patch(T, (v) => [y0 + (y1 - y0) * v, -w, w], 0.012, 10, 10), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false })); q.userData.noInk = true; q.renderOrder = 2; torso.add(q);
}
/** `k`: constructor de piezas (Kit). Devuelve el sombrero que hay que ponerle (Cartoon.hatPass), si lleva. */
export function dressStage(k: O, m: StageBody, costume: string, i: number): string | undefined {
  const { torso, head, trunk: T } = m, over = 0.026, F = (x: number, y: number, lift: number) => onTrunk(T, Math.asin(Math.max(-0.95, Math.min(0.95, x / (T.sx * T.r(y))))), y, lift).p;
  const bow = (c: number, y = 0.595) => { const g = k.group(0, 0, 0, torso); [-1, 1].forEach((s) => { const w = k.mesh(slab(softShape([[0, -0.014, 0.004], [0.078, -0.044, 0.016], [0.078, 0.044, 0.016], [0, 0.014, 0.004]]), 0.03, 0.01), c, 0, 0, 0, 0.008, g); w.scale.x = s; (w.material as THREE.Material).side = THREE.DoubleSide; }); k.box(0.03, 0.036, 0.036, c, 0, 0, 0.004, 0.01, g); stick(g, T, 0, y, 0.034); };
  switch (costume) {
    case "priest": stick(k.box(0.085, 0.055, 0.02, 0xffffff, 0, 0, 0, 0.008, torso), T, 0, 0.61, 0.006); return undefined;
    case "bride": {   // vestido hasta el suelo, con su vuelo, y velo
      const b = T.sx * T.r(0.09), w = k.mesh(lathe(([[b * (has("clean_frame") ? 1.01 : 0.98), 0.1], [b * (has("clean_frame") ? 1.1 : 1.04), 0.02], [0.27, -0.16], [0.36, -0.42], [0.45, -0.68], [0.455, -0.712], [0.43, -0.715]] as [number, number][]).reverse() /* de abajo arriba: al revés, la tela miraba hacia dentro y la falda salía gris */, 40), 0xf8f8fc, 0, 0, 0, 0.02, torso); w.scale.z = 0.86; (w.material as THREE.Material).side = THREE.DoubleSide; const s = k.mesh(new THREE.TorusGeometry(b * 1.0, 0.018, 8, 36), 0xe9c9d8, 0, 0.095, 0, 0.004, torso); s.rotation.x = Math.PI / 2; s.scale.y = 0.84;
      if (has("clean_frame")) { m.root.userData.noLegs = true; m.root.traverse((o: THREE.Object3D) => { if (o.userData.skirt) o.visible = false; }); }   // debajo no se ve nada: al ponerse de puntillas para el beso asomaban la rodilla y el zapato a través de la tela (27-12-2026)
      return "veil"; }
    case "waiter": bow(INK); return undefined;
    case "judge": [[0.33, 0.052], [0.41, 0.062], [0.49, 0.07]].forEach(([y, w], j) => k.mesh(patch(T, (v) => [y + 0.115 * v, -w * (1 - 0.35 * v), w * (1 - 0.35 * v)], 0.026 + 0.012 * (2 - j), 8, 6), 0xffffff, 0, 0, 0, 0.012, torso)); return undefined;   // chorrera
    case "dean": case "grad": k.mesh(patch({ ...T }, (v) => [0.26 + 0.34 * v, 0.03 + 0.02 * v, 0.085 + 0.02 * v], 0.036, 4, 10), costume === "dean" ? 0xb8862a : GOLD, 0, 0, 0, 0.006, torso); k.mesh(patch({ ...T }, (v) => [0.26 + 0.34 * v, -0.085 - 0.02 * v, -0.03 - 0.02 * v], 0.036, 4, 10), costume === "dean" ? 0xb8862a : GOLD, 0, 0, 0, 0.006, torso); return "grad";   // estola
    case "tux": bow(0x17181e); [0.42, 0.33].forEach((y) => { const p = F(0, y, 0.006); k.ball(0.013, INK, p.x, p.y, p.z, torso); }); return undefined;
    case "athlete": decal(torso, T, String(7 + 5 * i), "#ffffff", "#132f70", 0.22, 0.52, 0.145); return undefined;
    case "champ": decal(torso, T, "1", "#ffffff", "#7a4a10", 0.2, 0.5, 0.15); return undefined;
    case "referee": for (let j = -2; j <= 2; j++) k.mesh(patch(T, (v) => [0.05 + 0.58 * v, j * 0.088 - 0.02, j * 0.088 + 0.02], 0.006, 2, 14), INK, 0, 0, 0, 0, torso); return undefined;
    case "trainer": { const c = F(0, 0.36, 0.03); k.mesh(tube([F(-0.1, 0.62, 0.012), F(-0.07, 0.48, 0.014), c, F(0.07, 0.48, 0.014), F(0.1, 0.62, 0.012)], 0.008), 0x2a6ad6, 0, 0, 0, 0.003, torso); const w = k.cyl(0.034, 0.034, 0.036, 0xc9ced6, c.x, c.y - 0.025, c.z + 0.01, torso, 18); w.rotation.x = Math.PI / 2; k.box(0.05, 0.026, 0.034, 0xc9ced6, c.x + 0.032, c.y - 0.008, c.z + 0.01, 0.008, torso); return undefined; }
    case "attendant": { k.mesh(trunkGeo({ ...T, y0: 0.575, y1: 0.645 }, 0.034, 30, 5), RED, 0, 0, 0, 0.012, torso); const g = k.group(0, 0, 0, torso); [-1, 1].forEach((s) => { const w = k.mesh(slab(softShape([[0, -0.012, 0.004], [0.075, -0.06, 0.012], [0.09, 0.02, 0.012], [0, 0.014, 0.004]]), 0.02, 0.007), RED, 0, 0, 0, 0.008, g); w.scale.x = s; (w.material as THREE.Material).side = THREE.DoubleSide; }); stick(g, T, 0.09, 0.585, 0.05); return undefined; }
    case "firefighter": {
      const L: Trunk = { ...T, r: (y) => T.r(y) + 0.0 }; [[0.12, 0.185], [0.42, 0.485]].forEach(([a, b]) => { k.mesh(trunkGeo({ ...L, y0: a, y1: b }, over + 0.008, 36, 3), 0xf4e84a, 0, 0, 0, 0.004, torso); k.mesh(trunkGeo({ ...L, y0: a + 0.02, y1: b - 0.02 }, over + 0.013, 36, 2), 0xe6eaf0, 0, 0, 0, 0, torso); });
      const h = k.group(0, 0.42, -0.005, head); h.rotation.x = -0.1; const brim = k.mesh(lathe([[0.27, 0], [0.4, -0.02], [0.425, 0], [0.41, 0.022], [0.27, 0.04]], 44), RED, 0, 0, 0, 0.022, h), p = brim.geometry.attributes.position; for (let j = 0; j < p.count; j++) { const z = p.getZ(j), r = Math.hypot(p.getX(j), z); if (r > 0.3) { const back = Math.max(0, -z / r); p.setZ(j, z * (1 + 0.3 * back)); p.setY(j, p.getY(j) - 0.09 * back * back); } } p.needsUpdate = true; brim.geometry.computeVertexNormals();
      const d = k.mesh(new THREE.SphereGeometry(0.29, 30, 14, 0, Math.PI * 2, 0, Math.PI / 2), RED, 0, 0.01, 0, 0.024, h); d.scale.set(1, 0.95, 1.06); [-0.62, 0, 0.62].forEach((a) => { const r = k.mesh(new THREE.TorusGeometry(0.29, 0.018, 8, 26, Math.PI), 0xa81820, 0, 0.01, 0, 0.004, h); r.rotation.y = Math.PI / 2 + a; r.scale.set(1.05, 0.97, 1); });
      const s = k.mesh(slab(softShape([[-0.075, -0.05, 0.02], [0, -0.09, 0.02], [0.075, -0.05, 0.02], [0.07, 0.07, 0.03], [-0.07, 0.07, 0.03]]), 0.02, 0.008), GOLD, 0, 0.13, 0.305, 0.012, h); s.rotation.x = -0.22; return undefined; }
    case "soldier": { stick(k.box(0.09, 0.036, 0.012, 0xd8c890, 0, 0, 0, 0.004, torso), T, -0.09, 0.45, 0.006); [-0.1, 0.1].forEach((x) => k.mesh(patch(T, (v) => [0.36 + 0.07 * v, x - 0.045, x + 0.045], 0.01, 4, 4), 0x4f6135, 0, 0, 0, 0.006, torso)); return undefined; }
    default: return undefined;
  }
}
const RED = 0xd6262e;

// ------------------------------------------------------------------ lo que llevan
/** Lo que ya sabe llevar todo el mundo (Toon3D.commonProps), con su agarre y su manera de comerlo o beberlo. */
export const STAGE_PROP: Record<string, string> = { ringbox: "ring", book: "book", drumstick: "drumstick", notepad: "notepad", clipboard: "notepad", folder: "notepad", diploma: "diploma", mic: "mic", trophy: "trophy", cup: "cup", burger: "burger", paddle: "paddle", hotdog: "hotdog" };
export type StageItem = { o: P; way: "hand" | "swing" | "both" | "strap" };
/** Lo demás, dibujado aquí. `swing`: gira con el brazo (mazo, manguera); `both`: con las dos manos; `strap`: colgado del cuerpo. */
export function stageItem(k: O, m: StageBody, hold: string | undefined): StageItem | null {
  if (!hold || STAGE_PROP[hold] || hold === "whistle") return null; const both = (way: "side" | "under", at: number) => { const g = k.group(0, 0, 0, m.RA.el); g.userData.way = [way, at]; return g; };
  if (hold === "tray") { const g = both("under", -1); k.mesh(lathe([[0.001, 0], [0.2, 0], [0.225, 0.02], [0.215, 0.026], [0.19, 0.012], [0.001, 0.012]], 34), 0xc9ced6, 0, 0, 0, 0.012, g); const d = k.mesh(new THREE.SphereGeometry(0.16, 30, 14, 0, Math.PI * 2, 0, Math.PI / 2), 0xe4e8ee, 0, 0.014, 0, 0.014, g); d.scale.y = 0.82; k.ball(0.022, GOLD, 0, 0.16, 0, g); return { o: g, way: "both" }; }
  if (hold === "box") { const g = both("side", -0.5); k.box(0.5, 0.36, 0.16, 0xf2c030, 0, 0, 0, 0.02, g); k.box(0.34, 0.2, 0.012, 0x23324a, 0, 0.03, 0.082, 0.02, g); k.box(0.3, 0.165, 0.012, 0x4aa8e8, 0, 0.03, 0.088, 0.012, g); k.box(0.2, 0.04, 0.012, RED, 0, -0.125, 0.084, 0.008, g); return { o: g, way: "both" }; }
  if (hold === "baby") { const g = both("under", -1); g.userData.rock = true; const b = k.mesh(new THREE.CapsuleGeometry(0.1, 0.16, 8, 20), 0xf4f7ff, 0, 0.1, 0, 0.016, g); b.rotation.z = Math.PI / 2 - 0.12; const h = k.ball(0.098, 0xf2c8a8, -0.16, 0.13, 0.03, g); void h; k.mesh(new THREE.SphereGeometry(0.11, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), 0xffc0d4, -0.17, 0.14, 0.0, 0.012, g).rotation.set(-0.5, 0, 0.5); [-0.045, 0.035].forEach((x) => k.ball(0.011, INK, -0.165 + x, 0.14, 0.122, g)); k.mesh(new THREE.TorusGeometry(0.02, 0.005, 6, 12, Math.PI), INK, -0.168, 0.105, 0.122, 0, g).rotation.z = Math.PI; k.mesh(tube([V(0.02, 0.2, 0.02), V(0.03, 0.12, 0.1), V(0.03, 0.03, 0.06)], 0.012), 0xffc0d4, 0, 0, 0, 0.004, g); return { o: g, way: "both" }; }
  if (hold === "guitar") {   // guitarra eléctrica en bandolera
    const g = k.group(0, 0, 0, m.torso); k.mesh(slab(softShape([[-0.2, -0.13, 0.1], [0.02, -0.16, 0.09], [0.19, -0.12, 0.09], [0.16, 0.0, 0.05], [0.2, 0.13, 0.07], [0.04, 0.085, 0.06], [-0.18, 0.15, 0.1], [-0.24, 0.02, 0.09]]), 0.055, 0.02), RED, 0, 0, 0, 0.016, g); k.mesh(slab(softShape([[-0.12, -0.08, 0.04], [0.08, -0.09, 0.04], [0.1, 0.03, 0.03], [-0.08, 0.06, 0.04]]), 0.012, 0.004), WHITE, 0, 0, 0.033, 0.006, g);
    k.box(0.5, 0.05, 0.035, 0x7a4a26, 0.38, 0, 0.02, 0.01, g); k.box(0.5, 0.04, 0.012, 0x33241a, 0.38, 0, 0.042, 0.004, g); k.mesh(slab(softShape([[0, -0.035, 0.01], [0.15, -0.055, 0.02], [0.17, 0.02, 0.02], [0, 0.035, 0.01]]), 0.03, 0.01), 0x7a4a26, 0.62, 0, 0.02, 0.01, g); [-0.06, 0.02].forEach((x) => k.box(0.025, 0.09, 0.014, INK, x, 0, 0.044, 0.004, g)); [-0.012, 0, 0.012].forEach((y) => k.cyl(0.0018, 0.0018, 0.78, 0xe8eaf0, 0.24, y, 0.052, g, 5).rotation.z = Math.PI / 2);
    return { o: g, way: "strap" }; }
  const g = k.group(0, -0.305, 0, m.RA.el), h = k.group(0, 0, 0, g);
  if (hold === "bouquet") { k.mesh(lathe([[0.012, -0.17], [0.022, -0.16], [0.03, 0], [0.085, 0.1], [0.07, 0.105], [0.001, 0.06]], 20), 0xf4f7ff, 0, 0, 0, 0.012, h); for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.1 * Math.sqrt(i / 11); k.mesh(new THREE.IcosahedronGeometry(0.052, 1), [0xff7aa8, 0xffffff, 0xffd23a, 0xff3a6a, 0xc88aff][i % 5], Math.cos(a) * r, 0.15 - 0.3 * r, Math.sin(a) * r, 0.008, h); } for (let i = 0; i < 6; i++) { const a = i * 1.05, l = k.mesh(new THREE.ConeGeometry(0.03, 0.12, 6), 0x3a9a4a, Math.cos(a) * 0.12, 0.09, Math.sin(a) * 0.12, 0.006, h); l.rotation.set(Math.sin(a) * 1.0, 0, -Math.cos(a) * 1.0); } return { o: g, way: "hand" }; }
  if (hold === "receipt") { const c = new THREE.CatmullRomCurve3([V(0, 0.09, 0.02), V(0, 0, 0.04), V(0.01, -0.22, 0.05), V(0.02, -0.46, 0.09), V(0.0, -0.66, 0.2)]), pts = c.getPoints(20), pos: number[] = [], idx: number[] = []; pts.forEach((p, j) => { pos.push(p.x - 0.05, p.y, p.z, p.x + 0.05, p.y, p.z); if (j) { const a = 2 * j; idx.push(a - 2, a, a - 1, a - 1, a, a + 1); } }); const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); q.setIndex(idx); q.computeVertexNormals(); const s = k.mesh(q, 0xffffff, 0, 0, 0, 0, h); (s.material as THREE.Material).side = THREE.DoubleSide; for (let j = 0; j < 9; j++) { const p = c.getPoint(0.1 + 0.095 * j); k.box(j % 3 ? 0.065 : 0.04, 0.008, 0.004, 0x6a7080, p.x, p.y, p.z + 0.004, 0.001, h); } return { o: g, way: "hand" }; }
  if (hold === "pinkslip") { const s = k.box(0.24, 0.16, 0.012, 0xff8ab8, 0, 0.09, 0.03, 0.004, h); void s; [0.12, 0.085, 0.05].forEach((y, j) => k.box(j ? 0.17 : 0.1, 0.012, 0.004, 0x8a2a56, 0, y, 0.039, 0.001, h)); return { o: g, way: "hand" }; }
  if (hold === "phone") { k.box(0.105, 0.21, 0.02, 0x1d1d22, 0, 0.07, 0.03, 0.012, h); k.box(0.09, 0.18, 0.006, 0x7fd0ff, 0, 0.07, 0.018, 0.006, h); k.cyl(0.011, 0.011, 0.006, 0x565b66, -0.03, 0.145, 0.042, h, 12).rotation.x = Math.PI / 2; k.ball(0.008, 0xff3b30, 0.03, 0.15, 0.041, h); return { o: g, way: "hand" }; }   // grabando: el objetivo hacia quien graba
  if (hold === "ketchup") { k.mesh(lathe([[0.001, -0.12], [0.075, -0.12], [0.082, -0.1], [0.082, 0.12], [0.05, 0.19], [0.03, 0.21], [0.001, 0.21]], 22), RED, 0, 0, 0, 0.014, h); k.mesh(lathe([[0.034, 0.2], [0.036, 0.235], [0.012, 0.33], [0.001, 0.33]], 16), WHITE, 0, 0, 0, 0.01, h); k.box(0.1, 0.1, 0.02, WHITE, 0, 0.01, 0.075, 0.012, h); return { o: g, way: "hand" }; }
  if (hold === "cuffs") { [-0.062, 0.062].forEach((x) => { const r = k.mesh(new THREE.TorusGeometry(0.055, 0.013, 10, 26), 0xc9ced6, x, -0.03, 0.03, 0.008, h); void r; }); k.mesh(tube([V(-0.02, 0, 0.03), V(0, 0.015, 0.03), V(0.02, 0, 0.03)], 0.009), 0xaab0ba, 0, 0, 0, 0.004, h); return { o: g, way: "hand" }; }
  if (hold === "gavel") { k.cyl(0.018, 0.022, 0.32, 0x8a5228, 0, 0.12, 0.0, h, 12); const q = k.mesh(lathe([[0.001, -0.1], [0.058, -0.1], [0.062, -0.085], [0.05, -0.07], [0.05, 0.07], [0.062, 0.085], [0.058, 0.1], [0.001, 0.1]], 24), 0x6a3a1a, 0, 0.3, 0, 0.014, h); q.rotation.x = Math.PI / 2; h.rotation.x = Math.PI / 2; return { o: g, way: "swing" }; }
  if (hold === "hose") {   // la lanza de latón apunta hacia delante y la manguera cae al suelo; `jet`: el chorro
    const q = k.mesh(lathe([[0.001, -0.12], [0.042, -0.12], [0.047, 0.02], [0.034, 0.07], [0.052, 0.2], [0.043, 0.205], [0.001, 0.19]], 22), 0xd8a030, 0, 0, 0, 0.012, h); q.rotation.x = Math.PI * 0.4; k.mesh(tube([V(0, -0.035, -0.1), V(0.01, -0.1, -0.2), V(0.05, -0.4, -0.2), V(0.12, -0.8, -0.12), V(0.3, -1.02, 0.02), V(0.62, -1.06, 0.1)], 0.04, false, 26), 0xd6453a, 0, 0, 0, 0.012, h);
    const jet = k.group(0, 0.06, 0.2, h); jet.userData.jet = true; const arc = (r0: number, r1: number, c: number, e: number) => { const P = new THREE.CatmullRomCurve3([V(0, 0, 0), V(0, 0.24, 0.55), V(0, 0.28, 1.15), V(0, 0.02, 1.7), V(0, -0.5, 2.1)]), G = new THREE.TubeGeometry(P, 26, 1, 12), a = G.attributes.position as THREE.BufferAttribute, C = P.getSpacedPoints(26); for (let i = 0; i < a.count; i++) { const j = Math.min(26, Math.floor(i / 13)), w = r0 + (r1 - r0) * (j / 26) * (1 + 0.16 * Math.sin(j * 1.9)), c0 = C[j]; a.setXYZ(i, c0.x + (a.getX(i) - c0.x) * w, c0.y + (a.getY(i) - c0.y) * w, c0.z + (a.getZ(i) - c0.z) * w); } G.computeVertexNormals(); return k.mesh(G, c, 0, 0, 0, e, jet); };
    arc(0.03, 0.12, 0x7fd0f6, 0.014); arc(0.02, 0.075, 0xe8f8ff, 0).position.set(0, 0.045, 0.02); jet.visible = false; return { o: g, way: "hand" }; }
  if (hold === "dumbbell") { h.scale.setScalar(1.45); k.cyl(0.017, 0.017, 0.2, 0xc9ced6, 0, 0, 0, h, 12).rotation.z = Math.PI / 2; [-1, 1].forEach((s) => { const w = k.mesh(lathe([[0.001, -0.045], [0.07, -0.045], [0.082, -0.03], [0.082, 0.03], [0.07, 0.045], [0.001, 0.045]], 24), 0x33363e, s * 0.12, 0, 0, 0.014, h); w.rotation.z = Math.PI / 2; }); return { o: g, way: "swing" }; }
  g.removeFromParent(); return null;
}

// ------------------------------------------------------------------ qué hace en cada paso
const STERN = new Set(["cop", "judge", "boss", "landlord", "trainer", "referee", "soldier"]), BOTH = new Set(["tray", "box", "baby"]);
export type StageDo = { pose: string; mood: string; talk?: boolean; prop?: string; march?: boolean };
/** La acción de un papel, con los gestos del reparto. `hold`: lo que lleva (lo que no sabe coger todo el mundo lo pone stageHands). */
export function stageDo(a: string, costume: string, hold?: string): StageDo {
  const prop = hold ? STAGE_PROP[hold] : undefined, stern = STERN.has(costume), big = BOTH.has(hold ?? "") || hold === "guitar" || hold === "hose", full = !!hold && hold !== "whistle";   // `big`: tiene las dos manos ocupadas
  switch (a) {
    case "talk": return { pose: big ? "stand" : "talk", mood: stern ? "angry" : "neutral", talk: true, prop };
    case "raise": return costume === "referee" ? { pose: "cheer", mood: "happy", talk: true } : costume === "trainer" ? { pose: "scream", mood: "angry", talk: true } : { pose: full ? "stand" : "cheer", mood: "happy", talk: true, prop };
    case "touchdown": return { pose: "stand", mood: "happy", talk: true };   // los dos brazos rectos hacia arriba (27-12-2026: el árbitro celebraba a puñetazos en vez de señalar el ensayo)
    case "point": return { pose: big ? "stand" : "point", mood: stern ? "angry" : "neutral", talk: true, prop };
    case "clap": return { pose: big ? "stand" : full ? "cheer" : "clap", mood: "happy", prop };
    case "cheer": return { pose: big ? "stand" : "cheer", mood: "happy", talk: true, prop };
    case "cry": return { pose: big ? "stand" : prop ? "facepalm" : "cover", mood: "cry", prop };
    case "gasp": return { pose: big || prop && has("clean_frame") ? "stand" : "recoil", mood: "shock", prop };   // con el micro o el vaso en la mano, las manos a la cara eran un micro en el ojo (27-12-2026)
    case "kiss": return { pose: "kiss", mood: "love" };
    case "bang": case "lift": case "swing": return { pose: "stand", mood: costume === "granny" ? "smug" : "angry", talk: a === "bang", prop };
    case "read": return { pose: "stand", mood: "neutral", talk: costume === "priest", prop: prop ?? (hold ? undefined : "book") };
    case "write": return { pose: "write", mood: "neutral", prop: prop ?? "notepad" };
    case "mic": return { pose: "talk", mood: "happy", talk: true, prop: prop ?? "mic" };
    case "facepalm": return { pose: big ? "stand" : "facepalm", mood: "sad", prop };
    case "drink": return { pose: "drink", mood: "happy", prop: prop ?? "cup" };
    case "dance": return { pose: "dance", mood: "happy" };
    case "salute": return { pose: "salute", mood: "neutral" };
    case "block": return { pose: "cheer", mood: "angry" };
    case "eat": return { pose: "eat", mood: "happy", prop: prop ?? (costume === "firefighter" ? "drumstick" : "hotdog") };
    case "march": return { pose: "walk", mood: "neutral", march: true };
    case "stare": return { pose: full ? "stand" : "cross_arms", mood: "angry", prop };
    case "strum": return { pose: "stand", mood: "happy", talk: true };
    default: return { pose: "stand", mood: stern ? "angry" : "neutral", prop };
  }
}
/** Cuánto se vuelve hacia el protagonista en cada acción (0 = como lo coloca el montaje, 1 = de cara a él). Nunca tanto que deje de verse la cara. */
const FACE: Record<string, number> = { point: 0.5, gasp: 0.55, kiss: 1, mic: 0.6, swing: 0.6, stare: 0.9, talk: 0.25, cheer: 0.2, clap: 0.35, raise: 0.15 };
export function stageYaw(a: string, ry: number, dx: number, dz: number): number {
  const to = Math.atan2(dx, dz); let d = to - ry; d = Math.atan2(Math.sin(d), Math.cos(d)); const lim = a === "kiss" ? 1.2 : 0.92; return Math.max(-lim, Math.min(lim, ry + d * (FACE[a] ?? 0)));
}
const pin = (A: Arm, to: Grip, palm: THREE.Vector3, torso: P) => { const h = A.el.children.find((c) => HANDS.has(c)); if (h) { const d = palm.transformDirection(torso.matrixWorld); pinHand(h, { to, palm: [d.x, d.y, d.z] }); } };
const Q0 = new THREE.Quaternion(), UP = V(0, 1, 0), sm = (u: number) => { const x = Math.min(1, Math.max(0, u)); return x * x * (3 - 2 * x); };
/** Lo que el montaje pide a los brazos y los gestos del reparto no tienen (enseñar algo a la altura de la cara, sujetar la manguera con las dos). Antes de enderezar lo que lleva. */
export function stageArms(m: StageBody, hold: string | undefined, a: string, t: number, sbt: number, ph: number) {
  if (!hold || hold === "whistle" || BOTH.has(hold)) return; const { RA, LA, torso } = m, k = sm(sbt / 0.24);
  if (hold === "hose") { if (["eat", "drink", "clap", "cheer", "dance"].includes(a)) return; const kick = a === "raise" ? 0.012 * Math.sin(t * 37) : 0; torso.updateWorldMatrix(true, true);
    handTo(RA, V(0.2, 0.32 + kick, 0.44), 1, 1, V(1, -0.6, -0.2)); pin(RA, "grip", V(-1, 0, 0), torso); handTo(LA, V(0.12, 0.17 + kick, 0.28), -1, 1, V(1, -0.5, -0.2)); pin(LA, "grip", V(1, 0, 0), torso); return; }
  if (a !== "raise" || hold === "guitar") return; torso.updateWorldMatrix(true, true);   // «mira esto»: junto a la cara, y la otra mano en la cadera
  handTo(RA, V(0.42, 0.66 + 0.02 * Math.sin(t * 5 + ph), 0.34), 1, k, V(1, -0.7, -0.2)); pin(RA, "grip", V(-1, 0, 0), torso); handTo(LA, V(-0.27, 0.06, 0.1), -1, k, V(1, 0.15, -0.6)); pin(LA, "fist", V(1, 0, 0), torso);
}
/** Grabar con el móvil: en alto, a un lado de la cara, que se le vea mirar. */
export function filmArm(m: { torso: P; RA: Arm }, t: number) { m.torso.updateWorldMatrix(true, true); handTo(m.RA, V(0.4, 0.8 + 0.012 * Math.sin(t * 1.7), 0.46), 1, 1, V(1, -0.8, -0.1)); pin(m.RA, "grip", V(-1, 0, 0), m.torso); }
/** Leer: el libro delante del pecho, sujeto con las dos manos, y la cabeza baja. */
export function readArms(m: { torso: P; head: P; RA: Arm; LA: Arm }) { m.torso.updateWorldMatrix(true, true); handTo(m.RA, V(0.1, 0.36, 0.4), 1, 1, V(1, -0.7, -0.1)); pin(m.RA, "grip", V(-1, 0, 0), m.torso); handTo(m.LA, V(-0.09, 0.35, 0.38), -1, 1, V(1, -0.7, -0.1)); pin(m.LA, "flat", V(0.5, 0.6, 0), m.torso); m.head.rotation.x += 0.2; }
/** Lo que se hace con las manos después de colocar el cuerpo: el mazo que golpea, la guitarra, la pala, la pesa, lo que se lleva con las dos y los gestos de quien está sentado. */
export function stageHands(m: StageBody, it: StageItem | null, a: string, t: number, sbt: number, ph: number, yaw: number, sit = false) {
  const { RA, LA, torso, head } = m, k = sm(sbt / 0.22); torso.updateWorldMatrix(true, true);
  const to = (A: Arm, sd: number, x: number, y: number, z: number, g: Grip, palm: THREE.Vector3, pole = V(1, -0.6, -0.1)) => { handTo(A, V(x, y, z), sd, k, pole); pin(A, g, palm, torso); };
  if (a === "bang") { const u = (sbt * 2.4) % 1, d = u < 0.55 ? 1 - sm(u / 0.55) : sm((u - 0.55) / 0.13); handTo(RA, V(0.38 - 0.06 * d, 1.0 - 0.72 * d, 0.22 + 0.32 * d), 1, 1, V(1, -0.4, -0.2)); pin(RA, "fist", V(-1, 0, 0), torso); }
  if (a === "lift") { const c = sm(0.5 - 0.5 * Math.cos(t * 4 + ph)); handTo(RA, V(0.44, 0.1 + 0.62 * c, 0.3 + 0.04 * c), 1, 1, V(0.5, -1, -0.4)); pin(RA, "fist", V(-0.2, 1 - 1.2 * c, -0.4), torso); }
  if (a === "swing") { const u = ((t * 0.95 + ph) % 2) / 2, e = sm(Math.max(0, 1 - Math.abs(u - 0.5) / 0.16)); handTo(RA, V(0.56 - 0.5 * e, 0.6 + 0.14 * e, 0.14 + 0.44 * e), 1, 1, V(1, -0.6, -0.4)); torso.rotation.y += 0.3 - 0.6 * e; }
  if (a === "touchdown") { const up = 1.36 + 0.02 * Math.sin(t * 6 + ph); to(RA, 1, 0.56, up - 0.14, 0.12, "flat", V(-1, 0, 0), V(1, 0.1, -0.2)); to(LA, -1, -0.56, up - 0.14, 0.12, "flat", V(1, 0, 0), V(1, 0.1, -0.2)); }   // un poco abiertos: con esa cabeza, pegados eran dos orejas detrás de la gorra
  if (a === "read") head.rotation.x += 0.22;
  if (sit) {   // sentado: las piernas las pone la silla; los brazos cuentan lo que le pasa
    if (a === "facepalm") to(RA, 1, 0.05, 1.04, 0.42, "flat", V(0, 0, -1)); else if (a === "gasp") { to(LA, -1, -0.27, 0.8, 0.3, "open", V(1, 0.3, -0.4)); to(RA, 1, 0.27, 0.8, 0.3, "open", V(-1, 0.3, -0.4)); }
    else if (a === "cry") { to(LA, -1, -0.12, 1.04, 0.4, "flat", V(0.2, 0, -1)); to(RA, 1, 0.12, 1.04, 0.4, "flat", V(-0.2, 0, -1)); } else if (a === "talk") to(RA, 1, 0.44, 0.44 + 0.07 * Math.sin(t * 6 + ph), 0.36, "open", V(-0.3, 1, 0.3)); }
  if (!it) return; it.o.visible = !(a === "clap" && it.way === "hand") && a !== "dance" && a !== "salute" && a !== "eat" && !(a === "cry" && it.way !== "both"); if (!it.o.visible) return;
  if (it.way === "strap") {   // la bandolera deja el mástil hacia arriba: una mano en los trastes y la otra rasguea
    const z = onTrunk(m.trunk, 0, 0.2, 0.08).p.z; it.o.position.set(0.05, 0.27, z); it.o.scale.setScalar(1.14); it.o.rotation.set(0, 0, Math.PI - 0.42); const at = (x: number, y: number, dz: number) => V(x, y, dz).applyEuler(it.o.rotation).add(it.o.position);
    if (a !== "cheer") { handTo(RA, V(0.1, 0.27 + (a === "strum" ? 0.075 * Math.sin(t * 14 + ph) : 0), z + 0.085), 1, 1, V(1, -0.4, 0)); pin(RA, "soft", V(-0.3, 0, -1), torso); }
    handTo(LA, at(0.44 + 0.05 * Math.sin(t * 2.6 + ph), 0, 0.02), -1, 1, V(1, -0.8, -0.1)); pin(LA, "grip", V(0.35, 0.75, -0.5), torso); return; }
  if (it.way === "both") { const g = a === "raise" || a === "cheer" ? sm(sbt / 0.3) : 0, r = it.o.userData.rock ? 0.09 * Math.sin(t * 2.4) : 0; holdBoth(it.o, [LA, RA], head, [0, 0, 0], t, 0, r + (a === "gasp" || a === "cry" ? 0.14 * Math.sin(sbt * 26) * Math.exp(-sbt * 1.6) : 0), g); return; }
  if (it.way === "hand") {   // en la mano, siempre derecho y mirando a donde mira él
    it.o.parent!.updateWorldMatrix(true, false); it.o.parent!.getWorldQuaternion(Q0); it.o.quaternion.copy(Q0.invert()).multiply(new THREE.Quaternion().setFromAxisAngle(UP, yaw)); pin(RA, "grip", V(-1, 0, 0), torso);
    it.o.traverse((o) => { if (o.userData.jet) { o.visible = a === "raise" && sbt > 0.12; o.scale.setScalar(sm((sbt - 0.12) / 0.2) * (1 + 0.03 * Math.sin(t * 41)) + 1e-3); } }); }
}
