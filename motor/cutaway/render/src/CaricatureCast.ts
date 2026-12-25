/** CARICATURAS CON EL CUERPO DEL REPARTO (25-12-2026, hoja de los ocho tipos con el acabado de serie). El turista, el tejano o la «Karen» eran una bola enorme con una
 *  cabecita y dos brazos que salían de cualquier parte: parecían de otra serie. Ahora son gente de la misma serie, un poco más grandes que él, y se les conoce por la
 *  ropa: camisa de flores, sombrero, hebilla, gorra del revés, cinta del pelo, cámara al cuello… Aquí van la ropa y lo que hacen; el cuerpo lo hace Toon3D. */
import * as THREE from "three";
import { slab, softShape } from "./Cars";
import type { StageBody } from "./StageCast";
import { onTrunk, patch, stick, type Trunk } from "./Wear";

/* eslint-disable @typescript-eslint/no-explicit-any */
type O = Record<string, any>;
const INK = 0x1d1d22, GOLD = 0xf2c84a;
/** Ropa y rasgos. `tint`: color de la camiseta que pide el guion («fan:2e8b3a»). */
export function carSpec(type: string, tint?: number): O {
  const S: Record<string, O> = {
    tourist: { h: 1.82, skin: 0xf6b8a0, top: tint ?? 0x2aa8c8, bottom: 0xc8b48a, shoes: 0x8a5a3a, belly: 1.34, hair: "short", hairC: 0x8a6a4a },
    texan: { h: 1.92, skin: 0xe8b090, top: tint ?? 0xc83a3a, bottom: 0x3a5a8a, shoes: 0x6a3a1a, belly: 1.36, hair: "short", hairC: 0x6a4a2a, stache: 0x6a4a2a },
    frat: { h: 1.9, skin: 0xf0c0a0, top: tint ?? 0xf4f4f2, bottom: 0x7a8a9a, shoes: 0xf4f4f2, belly: 1.08, hair: "short", hairC: 0xb08848, hat: "cap_back", hatC: 0x2a4a8a, tank: true },
    karen: { h: 1.78, skin: 0xf4d0b8, top: 0xf4f4f2, top2: tint ?? 0xb48ac8, bottom: 0x2a2a3a, shoes: INK, belly: 1.08, hair: "short", hairC: 0xe8c060, lashes: true, lips: "#b83a5a", earrings: GOLD },
    gymbro: { h: 1.92, skin: 0xd8a080, top: tint ?? 0x26262c, bottom: 0x4a4a54, shoes: 0xf4f4f2, belly: 1.22, hair: "crop", hairC: 0x3a2a1a, tank: true },
    fan: { h: 1.82, skin: 0xf0c0a0, top: tint ?? 0x2e8b3a, bottom: 0x3a5a8a, shoes: 0xf4f4f2, belly: 1.32, hair: "spiky", hairC: 0x5a3a1a },
    florida: { h: 1.8, skin: 0xf08a70, top: tint ?? 0xff7a3a, bottom: 0x3a6ab0, shoes: 0xffd23a, belly: 1.3, hair: "long", hairC: 0x9a6a32, stache: 0x9a6a32 },
    influencer: { h: 1.8, skin: 0xe8c0a0, top: tint ?? 0xff7ab4, bottom: 0xf4f4f2, skirt: true, shoes: 0xf4f4f2, belly: 0.9, hair: "long", hairC: 0x3a2214, lashes: true, lips: "#d0406a", earrings: GOLD },
  };
  return S[type] ?? S.tourist;
}
/** Qué hace, con qué cara, qué lleva en la mano y qué se pone. */
export const CAR_ACT: Record<string, { pose: string; mood: string; prop?: string; hat?: string; talk?: boolean }> = {
  tourist: { pose: "wave", mood: "happy", hat: "sunglasses", talk: true }, texan: { pose: "cross_arms", mood: "smug", hat: "cowboy", talk: true }, frat: { pose: "cheer", mood: "happy", prop: "cup", hat: "sunglasses", talk: true },
  karen: { pose: "point", mood: "angry", talk: true }, gymbro: { pose: "flex", mood: "smug" }, fan: { pose: "cheer", mood: "happy", prop: "foam_finger", talk: true }, florida: { pose: "dance", mood: "happy", prop: "cup", hat: "sunglasses" },
  influencer: { pose: "phone", mood: "love", prop: "smartphone", hat: "sunglasses", talk: true },
};
const flowerGeo = (r: number) => { const s = new THREE.Shape(), N = 40; for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, q = r * (0.7 + 0.3 * Math.cos(a * 5)); if (i) s.lineTo(q * Math.cos(a), q * Math.sin(a)); else s.moveTo(q, 0); } return new THREE.ShapeGeometry(s, 1); };
/** Estampado de flores por toda la camisa, pegado al cuerpo. */
function flowers(k: O, torso: THREE.Object3D, T: Trunk, petal: number, heart: number) {
  const g = flowerGeo(0.052), c = new THREE.CircleGeometry(0.016, 14); let n = 0;
  for (let row = 0; row < 5; row++) for (let i = 0; i < 9; i++) { const f = ((i + (row % 2) * 0.5) / 9) * Math.PI * 2 - Math.PI, y = 0.1 + row * 0.115, { p, n: nr } = onTrunk(T, f, y, 0.007); const q = k.group(p.x, p.y, p.z, torso) as THREE.Object3D; q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), nr); q.rotateZ(n++ * 1.3);
    [k.mesh(g, petal, 0, 0, 0, 0, q), k.mesh(c, heart, 0, 0, 0.003, 0, q)].forEach((m: THREE.Mesh) => { m.userData.noInk = true; m.castShadow = false; }); }
}
/** Lo que le distingue, cosido al cuerpo y a la cabeza. */
export function dressCar(k: O, m: StageBody, type: string, sp: O) {
  const { torso, head, trunk: T } = m;
  const strap = (c: number, y: number) => { const F = (x: number, yy: number) => onTrunk(T, Math.asin(Math.max(-0.95, Math.min(0.95, x / (T.sx * T.r(yy))))), yy, 0.014).p; k.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([F(-0.12, 0.62), F(-0.1, 0.5), F(-0.045, y), F(0.045, y), F(0.1, 0.5), F(0.12, 0.62)]), 30, 0.011, 8), c, 0, 0, 0, 0.004, torso); };
  if (type === "tourist" || type === "florida") flowers(k, torso, T, type === "tourist" ? 0xffd23a : 0x3ad06a, type === "tourist" ? 0xff7040 : 0xfff2a0);
  if (type === "tourist") {   // sombrero de pescador y cámara colgada
    const h = k.group(0, 0.44, -0.005, head); h.rotation.x = -0.08; const lathe = (pts: [number, number][]) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 40);
    k.mesh(lathe([[0.27, 0], [0.292, 0.0], [0.27, 0.13], [0.235, 0.175], [0.001, 0.19]]), 0xf4efe0, 0, 0, 0, 0.022, h); k.mesh(lathe([[0.28, 0.035], [0.4, -0.055], [0.405, -0.04], [0.29, 0.06]]), 0xeae2cc, 0, 0, 0, 0.018, h); k.mesh(lathe([[0.288, 0.03], [0.294, 0.035], [0.286, 0.085], [0.28, 0.085]]), 0x2aa8c8, 0, 0, 0, 0, h);
    strap(INK, 0.32); const c = k.group(0, 0, 0, torso); k.box(0.17, 0.115, 0.07, 0x2c2e36, 0, 0, 0, 0.018, c); k.box(0.06, 0.03, 0.05, 0x2c2e36, 0, 0.068, 0, 0.01, c); const l = k.cyl(0.042, 0.042, 0.05, 0x4a4e5a, 0, -0.005, 0.055, c, 20); l.rotation.x = Math.PI / 2; const v = k.cyl(0.03, 0.03, 0.01, 0x8fd0ff, 0, -0.005, 0.083, c, 18); v.rotation.x = Math.PI / 2; k.ball(0.009, 0xff4a3a, 0.06, 0.04, 0.036, c); stick(c, T, 0, 0.27, 0.05); }
  if (type === "texan") {   // canesú con ribete, corbata de cordón y hebilla del tamaño de un plato
    [-1, 1].forEach((s) => k.mesh(patch(T, (v) => [0.44 + 0.16 * v, s * (0.045 + 0.02 * (1 - v)), s * (0.17 - 0.06 * v)].map((x, i) => (i ? x : x)) as [number, number, number], 0.01, 6, 8), 0xf4f0e2, 0, 0, 0, 0.008, torso)); const b = k.group(0, 0, 0, torso); k.ball(0.022, 0xc9ced6, 0, 0, 0, b); [-0.012, 0.012].forEach((x) => { const c = k.cyl(0.005, 0.005, 0.13, INK, x, -0.075, 0, b, 6); c.rotation.z = x * 6; }); stick(b, T, 0, 0.575, 0.02);
    const q = k.group(0, 0, 0, torso), d = k.mesh(new THREE.SphereGeometry(0.095, 28, 14), GOLD, 0, 0, 0, 0.012, q) as THREE.Mesh; d.scale.set(1.25, 0.85, 0.22); const st = k.mesh(slab(softShape(Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.024 : 0.055; return [r * Math.cos(a), r * Math.sin(a), 0.004] as [number, number, number]; })), 0.012, 0.004), 0xc88a1a, 0, 0, 0.022, 0, q); void st; stick(q, T, 0, 0.055, 0.035); }
  if (type === "gymbro") { const b = k.mesh(new THREE.TorusGeometry(0.278, 0.03, 12, 44), 0xd6262e, 0, 0.42, -0.004, 0.014, head) as THREE.Mesh; b.rotation.x = Math.PI / 2 - 0.08; b.scale.set(1, 0.97, 1.25); }
  if (type === "fan") {   // dorsal y cara pintada
    const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d")!; x.font = "900 210px Montserrat, Arial"; x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round"; x.lineWidth = 26; x.strokeStyle = "#1d1d22"; x.fillStyle = "#ffffff"; x.strokeText("1", 128, 138); x.fillText("1", 128, 138); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
    const q = new THREE.Mesh(patch(T, (v) => [0.16 + 0.34 * v, -0.16, 0.16], 0.012, 10, 10), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false })); q.userData.noInk = true; q.renderOrder = 2; torso.add(q);
    [-1, 1].forEach((s) => [0, 1].forEach((j) => { const e = k.mesh(new THREE.SphereGeometry(0.03, 14, 8), j ? 0xffffff : sp.top, s * 0.165, 0.205 - j * 0.035, 0.212 - 0.002 * j, 0, head) as THREE.Mesh; e.scale.set(1.35, 0.42, 0.3); e.rotation.y = s * 0.66; e.userData.noInk = true; })); }
}
