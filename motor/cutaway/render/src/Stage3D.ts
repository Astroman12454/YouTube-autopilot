/* ============================================================================================
 * Acciones narradas en 3D (Luis, 19-12-2026: «hay veces que las acciones que se narran no se ven exactamente; si se casa un tío
 * debería aparecer un cura, las dos personas y la acción de casarse… al detalle, en cambios de plano, cambios de cámara»).
 * Campo del beat `"stage": "wedding"` (o `"wedding:kiss"` para un paso concreto). Monta alrededor del protagonista, en el escenario
 * del beat, a la gente de la acción (con su ropa y su objeto en la mano: cura con libro y anillos, novia con ramo, policía con
 * esposas…), sus piezas (arco de flores, estrado, ataúd…) y la anima por pasos (votos → anillos → beso). Cada paso tiene su plano:
 * wide (todos), two (protagonista y pareja) o detail (el objeto de la acción de cerca). Sin paso escrito, el beat recorre los pasos
 * con cortes. Los datos (sitios relativos, pasos, palabras de la narración que la piden) están en stages.json.
 * Nada por delante del protagonista; lo del escenario que estorbe al montaje se oculta mientras dura (nunca se atraviesa).
 * ========================================================================================== */
import * as THREE from "three";
import { stageYaw } from "./StageCast";
import { coffin, flowerStand, monitor, register, xray } from "./Pieces6";
import data from "./stages.json";
import { has } from "./upgrades";

/* eslint-disable @typescript-eslint/no-explicit-any */
type O = Record<string, any>;
export type StageStep = { n: string; shot: "wide" | "two" | "detail"; focus?: string; hero?: { pose?: string; mood?: string; prop?: string; /** qué caída es (Spills.ts), si el guion no la dice */ spill?: string };
  roles?: Record<string, string>; burst?: string; heart?: boolean; lights?: string; with?: string[]; see?: StageSee;
  /** Quién cambia de sitio en este paso (la novia, pegada a él en el beso): [x, z, giro], como en `roles`. */ at?: Record<string, [number, number, number]> };
/** Piezas de la acción que caben enteras en el cuadro: cuál, medio ancho y, si es más alta que la gente (una canasta), su alto (m). */
export type StageSee = [number, number, number?][];
export type StageRole = { at: [number, number, number]; costume: string; hold?: string; chest?: string; sit?: boolean; y?: number };
export type StageDef = { desc: string; triggers: string[]; alt?: O[]; pieces: [string, number, number, number, O][]; roles: Record<string, StageRole>; steps: StageStep[]; see?: StageSee };
export const STAGES = (data as unknown as { stages: Record<string, StageDef> }).stages;

/** Paso que toca: el escrito («boda:beso») o, sin paso, los pasos repartidos por el beat (≥ 0,9 s cada uno; siempre acaba en el último). */
export function stageStep(spec: string, bt: number, bd: number): { def: StageDef; step: StageStep; i: number; sbt: number } | null {
  const [kind, want] = spec.split(":"); const def = STAGES[kind]; if (!def) return null;
  if (want) { const i = Math.max(0, def.steps.findIndex((s) => s.n === want)); return { def, step: def.steps[i], i, sbt: bt }; }
  const n = Math.max(1, Math.min(def.steps.length, Math.floor(Math.max(bd, 0.9) / 0.9)));
  const pick = n >= def.steps.length ? def.steps.map((_, i) => i) : n === 1 ? [def.steps.length - 1] : [...Array(n)].map((_, j) => Math.round((j * (def.steps.length - 1)) / (n - 1)));
  const seg = Math.max(bd, 0.9) / n, j = Math.min(n - 1, Math.max(0, Math.floor(bt / seg)));
  return { def, step: def.steps[pick[j]], i: pick[j], sbt: bt - j * seg };
}

// ------------------------------------------------------------------ vestuario (figurantes de KitSets + complementos)
const COSTUMES: Record<string, { o: O; acc?: string[] }> = {
  priest: { o: { c: "#1d1d22", pants: "#1d1d22", style: "short", beard: false, glasses: false }, acc: ["collar"] },
  bride: { o: { dress: true, c: "#ffffff", veil: true, style: "long" } },
  guest: { o: { c: "#3a5a8a", pants: "#2a2a35" }, acc: ["tie"] },
  guest_dress: { o: { dress: true, c: "#d86a8a" } },
  date: { o: { dress: true, c: "#d6262e", style: "long" } },
  waiter: { o: { c: "#f4f4f2", pants: "#1d1d22", beard: false }, acc: ["bowtie"] },
  cop: { o: { c: "#23305a", pants: "#1a2444", cap: true, capC: "#1a2444" }, acc: ["badge"] },
  judge: { o: { c: "#111114", pants: "#111114", glasses: true, style: "bald" }, acc: ["jabot"] },
  suit: { o: { c: "#2a2a35", pants: "#2a2a35" }, acc: ["tie"] },
  suit_dress: { o: { dress: true, c: "#2a2a35", glasses: true } },
  boss: { o: { c: "#2a2a35", pants: "#2a2a35", glasses: true, style: "bald" }, acc: ["tie"] },
  mourner: { o: { c: "#1d1d22", pants: "#1d1d22" }, acc: ["tie_black"] },
  mourner_dress: { o: { dress: true, c: "#1d1d22" } },
  doctor: { o: { c: "#f4f4f2", pants: "#6ab0d8" }, acc: ["steth"] },
  nurse: { o: { c: "#6ac0c8", pants: "#6ac0c8" } },
  dean: { o: { c: "#1d1d22", pants: "#1d1d22", glasses: true, hair: false }, acc: ["mortarboard"] },
  grad: { o: { c: "#1d3a8a", pants: "#1d3a8a", hair: false }, acc: ["mortarboard"] },
  cashier: { o: { c: "#d6262e", pants: "#2a2a35", cap: true, capC: "#d6262e" }, acc: ["tag"] },
  tux: { o: { c: "#111114", pants: "#111114", beard: false }, acc: ["shirtfront", "bowtie"] },
  reporter: { o: { dress: true, c: "#2a6ad6" } },
  crew: { o: { c: "#3a3a40", pants: "#2a2a35", cap: true, capC: "#1d1d22" } },
  rocker: { o: { c: "#1d1d22", pants: "#2a3a5a", style: "spiky" } },
  rocker_dress: { o: { dress: true, c: "#8a2ad6", style: "puff" } },
  athlete: { o: { c: "#1d3a8a", pants: "#1d3a8a", style: "short", fixedSize: false }, acc: ["number"] },
  referee: { o: { c: "#f4f4f2", pants: "#111114", cap: true, capC: "#111114" }, acc: ["stripes"] },
  trainer: { o: { c: "#d6262e", pants: "#2a2a35", style: "bald" }, acc: ["whistle"] },
  landlord: { o: { c: "#8a6a3a", pants: "#4a4a52", glasses: true, style: "bald", beard: true }, acc: ["tie"] },   // el «jefe final» del vídeo de las setas: casero con chaqueta de punto
  attendant: { o: { dress: true, c: "#1d2a5a", style: "bun" }, acc: ["scarf"] },
  granny: { o: { dress: true, c: "#8a5ab0", style: "bun", hairC: "#e8e8e8", glasses: true, skin: "#f0c8b0" } },   // la abuela del pickleball (como Grandma June)
  champ: { o: { c: "#f2c84a", pants: "#1d1d22", style: "spiky", beard: true, glasses: false }, acc: ["number"] },   // el campeón del concurso de comer
  barista: { o: { c: "#2a6a4a", pants: "#2a2a35", cap: true, capC: "#2a6a4a", beard: false }, acc: ["tag"] },
  firefighter: { o: { c: "#b8904a", pants: "#b8904a", beard: false, glasses: false }, acc: ["reflect", "fire_helmet"] },   // bomberos (23-12-2026, prueba de Earl del pavo)
  soldier: { o: { c: "#4a5a32", pants: "#4a5a32", cap: true, capC: "#3a4a28", fixedSize: true, beard: false, glasses: false }, acc: ["badge"] },
};
export const STAGE_COSTUMES = Object.keys(COSTUMES);

type KitLike = O & { ups: ((t: number) => void)[] };
type Ctx = { newKit: () => KitLike; piece: (kind: string, k: KitLike, x: number, z: number, ry: number, o: O) => void; T: (c: number, e?: number) => THREE.Material;
  actor?: (k: KitLike, costume: string, hold: string | undefined, n: number, sit: boolean, acts: string[]) => StageActor | null };
/** Actor del reparto vestido para el papel (Toon3D.stageActor); sin él, la figura sencilla de KitSets. */
type StageActor = { root: THREE.Object3D; item: THREE.Object3D | null; look?: O; hands?: O[]; act: (a: string, t: number, sbt: number, ph: number, yaw: number, X: number, Y: number, Z: number, gap?: number) => void };

function accessory(k: KitLike, g: THREE.Object3D, a: string) {
  const f = 0.165;
  if (a === "collar") k.box(0.09, 0.06, 0.02, 0xffffff, 0, 1.345, f + 0.02, 0.005, g);
  else if (a === "jabot") { k.box(0.12, 0.12, 0.02, 0xffffff, 0, 1.3, f + 0.02, 0.01, g); }
  else if (a === "tie" || a === "tie_black") { k.box(0.065, 0.34, 0.02, a === "tie" ? 0xc8282e : 0x111114, 0, 1.16, f + 0.03, 0.01, g); k.box(0.08, 0.06, 0.03, a === "tie" ? 0xc8282e : 0x111114, 0, 1.34, f + 0.02, 0.01, g); }
  else if (a === "bowtie") [-0.05, 0.05].forEach((x) => k.box(0.07, 0.05, 0.03, 0x111114, x, 1.345, f + 0.03, 0.01, g));
  else if (a === "badge") k.ball(0.035, 0xf2c84a, -0.1, 1.22, f + 0.02, g);
  else if (a === "tag") k.box(0.09, 0.045, 0.015, 0xffffff, 0.1, 1.22, f + 0.02, 0.005, g);
  else if (a === "shirtfront") k.box(0.12, 0.3, 0.015, 0xffffff, 0, 1.2, f + 0.015, 0.005, g);
  else if (a === "steth") { [-0.08, 0.08].forEach((x) => k.box(0.02, 0.26, 0.02, 0x3a3a40, x, 1.2, f + 0.03, 0.005, g)); k.cyl(0.035, 0.035, 0.015, 0xc8ccd4, 0.08, 1.06, f + 0.04, g, 14).rotation.x = Math.PI / 2; }
  else if (a === "mortarboard") { k.cyl(0.2, 0.2, 0.1, 0x111114, 0, 1.76, 0, g, 16); k.box(0.46, 0.03, 0.46, 0x111114, 0, 1.82, 0, 0.005, g); k.box(0.02, 0.18, 0.02, 0xf2c84a, 0.2, 1.74, 0.12, 0.005, g); }
  else if (a === "number") { k.box(0.16, 0.2, 0.015, 0xffffff, 0, 1.18, f + 0.015, 0.004, g); k.box(0.05, 0.14, 0.012, 0x1d3a8a, 0, 1.18, f + 0.025, 0.003, g); }
  else if (a === "stripes") for (let i = -2; i <= 2; i++) k.box(0.045, 0.42, 0.012, 0x111114, i * 0.085, 1.13, f + 0.01, 0.003, g);
  else if (a === "whistle") { k.box(0.01, 0.2, 0.01, 0x2a6ad6, 0, 1.25, f + 0.02, 0.002, g); k.box(0.05, 0.03, 0.03, 0xc8ccd4, 0, 1.14, f + 0.03, 0.006, g); }
  else if (a === "scarf") { k.box(0.14, 0.06, 0.03, 0xd6262e, 0, 1.34, f + 0.02, 0.01, g); k.box(0.05, 0.12, 0.02, 0xd6262e, 0.04, 1.27, f + 0.025, 0.01, g); }
  else if (a === "book") k.box(0.2, 0.26, 0.05, 0x5a1a1a, -0.13, 1.08, f + 0.04, 0.01, g);
  else if (a === "reflect") { [1.02, 1.3].forEach((y) => k.box(0.4, 0.045, 0.02, 0xf2e84a, 0, y, f + 0.012, 0.004, g)); k.box(0.36, 0.035, 0.015, 0xd8dce4, 0, 1.02, f + 0.024, 0.003, g); }
  else if (a === "fire_helmet") { const hm = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshToonMaterial({ color: 0xd6262e })); hm.position.set(0, 1.74, 0); hm.scale.set(1.05, 0.9, 1.15); g.add(hm);
    k.cyl(0.25, 0.27, 0.03, 0xd6262e, 0, 1.72, -0.03, g, 20); k.box(0.07, 0.09, 0.02, 0xf2c84a, 0, 1.81, 0.17, 0.006, g); }
}

/** Objeto en la mano del brazo que gesticula (tamaño de dibujo animado, como los del protagonista). */
function holdItem(k: KitLike, hand: THREE.Object3D, kind: string, T: Ctx["T"]) {
  const h = k.group(0.06, -0.52, 0.14, hand); h.scale.setScalar(1.45);
  if (kind === "ringbox") { k.box(0.1, 0.07, 0.09, 0xc8283a, 0, 0, 0, 0.02, h); k.box(0.1, 0.012, 0.08, 0xf4f4f2, 0, 0.04, 0, 0.004, h);
    // el anillo de pie (se ve desde delante y desde arriba) con su piedra que brilla
    for (const rot of [0, Math.PI / 2]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 10, 22), T(0xf2c84a, 0.45)); r.position.set(0, 0.085, 0); r.rotation.y = rot; h.add(r); }
    const gem = new THREE.Mesh(new THREE.SphereGeometry(0.024, 16, 12), T(0xcfeeff, 0.6)); gem.position.y = 0.135; h.add(gem); }
  else if (kind === "bouquet") { k.cyl(0.03, 0.05, 0.22, 0x3a8a3a, 0, -0.06, 0, h, 10); [0xff7aa8, 0xffffff, 0xffd23a, 0xff3a6a, 0xc88aff].forEach((c, i) => k.ball(0.055, c, 0.06 * Math.sin(i * 1.3), 0.08 + 0.02 * (i % 2), 0.06 * Math.cos(i * 1.3), h)); }
  else if (kind === "book") k.box(0.2, 0.26, 0.05, 0x5a1a1a, 0, 0, 0.02, 0.01, h);
  else if (kind === "hose") { k.cyl(0.035, 0.035, 0.3, 0x1d1d22, 0, -0.06, 0, h, 10); k.cyl(0.03, 0.045, 0.12, 0xc89a3a, 0, 0.14, 0, h, 10); }   // manguera con boquilla de latón
  else if (kind === "drumstick") { k.cyl(0.015, 0.015, 0.08, 0xf4ecd8, 0, -0.05, 0, h, 8); k.ball(0.055, 0xa8642a, 0, 0.03, 0, h).scale.set(1, 1.35, 1); }   // muslo de pavo
  else if (kind === "cuffs") [-0.05, 0.05].forEach((x) => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 8, 18), T(0xc8ccd4, 0.2)); r.position.set(x, 0, 0); h.add(r); });
  else if (kind === "notepad" || kind === "clipboard" || kind === "folder") { k.box(0.2, 0.27, 0.02, kind === "folder" ? 0xd8b04a : 0xa8743a, 0, 0, 0, 0.01, h); k.box(0.17, 0.22, 0.005, 0xffffff, 0, -0.01, 0.012, 0.002, h); }
  else if (kind === "pinkslip") k.box(0.2, 0.12, 0.008, 0xff8ab0, 0, 0, 0, 0.003, h);
  else if (kind === "receipt") { k.box(0.09, 0.62, 0.004, 0xffffff, 0, -0.25, 0, 0.002, h); }
  else if (kind === "diploma") { k.cyl(0.03, 0.03, 0.26, 0xfaf6e8, 0, 0, 0, h, 12).rotation.z = Math.PI / 2; k.cyl(0.033, 0.033, 0.03, 0xc8282e, 0, 0, 0, h, 12).rotation.z = Math.PI / 2; }
  else if (kind === "gavel") { k.cyl(0.015, 0.015, 0.25, 0x6a3a1a, 0, 0, 0, h, 8); const hd = k.cyl(0.045, 0.045, 0.14, 0x6a3a1a, 0, 0.13, 0, h, 12); hd.rotation.z = Math.PI / 2; }
  else if (kind === "baby") { const b = k.ball(0.11, 0xf6f2e8, 0, 0.02, 0, h); b.scale.set(1, 1.6, 1); k.ball(0.075, 0xf2c8a0, 0, 0.2, 0.02, h); k.ball(0.04, 0xf6f2e8, 0, 0.27, -0.02, h); }
  else if (kind === "tray") { k.cyl(0.17, 0.17, 0.015, 0xc8ccd4, 0, 0.05, 0, h, 20); const d = k.ball(0.12, 0xdde2ea, 0, 0.06, 0, h); d.scale.y = 0.75; }
  else if (kind === "mic") { k.cyl(0.02, 0.016, 0.16, 0x1d1d22, 0, 0, 0, h, 10); k.ball(0.04, 0x3a3a40, 0, 0.1, 0, h); k.box(0.07, 0.05, 0.06, 0x2a6ad6, 0, 0.03, 0, 0.01, h); }
  else if (kind === "trophy") { k.box(0.1, 0.04, 0.1, 0x6a4a2a, 0, -0.04, 0, 0.01, h); k.cyl(0.018, 0.025, 0.07, 0xf2c84a, 0, 0.02, 0, h, 10); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.035, 0.12, 16, 1, true), T(0xf2c84a, 0.25)); c.position.y = 0.11; h.add(c); }
  else if (kind === "guitar") { const b = k.ball(0.15, 0xc84a2a, 0, -0.05, 0.05, h); b.scale.set(1, 1.25, 0.4); k.box(0.04, 0.42, 0.03, 0x3a2a1a, 0, 0.25, 0.05, 0.01, h); h.rotation.z = 1.1; }
  else if (kind === "cup") { k.cyl(0.045, 0.036, 0.13, 0xd6262e, 0, 0, 0, h, 14); }
  else if (kind === "whistle") { k.box(0.06, 0.035, 0.035, 0xc8ccd4, 0, 0, 0.02, 0.008, h); }
  else if (kind === "dumbbell") { const bar = k.cyl(0.015, 0.015, 0.3, 0xb8bcc4, 0, 0, 0, h, 8); bar.rotation.z = Math.PI / 2; [-0.13, 0.13].forEach((x) => { const w = k.cyl(0.06, 0.06, 0.05, 0x1d1d22, x, 0, 0, h, 14); w.rotation.z = Math.PI / 2; }); }
  else if (kind === "burger") { [[0.07, 0.03, 0xd89a4a, 0.04], [0.075, 0.025, 0x6a3a1a, 0.01], [0.075, 0.01, 0x6ac04a, -0.005], [0.07, 0.025, 0xd89a4a, -0.025]].forEach(([r, hh, c, y]) => k.cyl(r, r, hh, c, 0, y, 0, h, 16)); }
  else if (kind === "paddle") { k.cyl(0.018, 0.018, 0.12, 0x1d1d22, 0, 0, 0, h, 8); const f = k.cyl(0.1, 0.1, 0.018, 0x2ab8b8, 0, 0.16, 0, h, 22); f.rotation.x = Math.PI / 2; f.scale.set(1, 1, 1.2); const rim = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.012, 8, 24), T(0xf4f4f2)); rim.position.y = 0.16; rim.scale.y = 1.2; h.add(rim); }
  else if (kind === "hotdog") { const bun = k.cyl(0.035, 0.035, 0.2, 0xe0a860, 0, 0, 0, h, 12); bun.scale.set(1.25, 1, 0.8); k.cyl(0.022, 0.022, 0.23, 0xb8442a, 0, 0, 0.022, h, 10); k.box(0.012, 0.18, 0.008, 0xf2c82a, 0, 0, 0.045, 0.004, h); }
  else if (kind === "box") { k.box(0.32, 0.22, 0.12, 0xf2c84a, 0, 0, 0.04, 0.02, h); k.box(0.2, 0.12, 0.005, 0x2a6ad6, 0, 0.01, 0.105, 0.003, h); }
  return h;
}

/** Piezas propias de las acciones (las demás vienen del kit). Apoyadas en el suelo, a escala real. */
function ownPiece(k: KitLike, kind: string, x: number, z: number, ry: number, A: O): boolean {
  const G = (c: string) => { const g = k.solid(k.group(x, 0, z), c); g.rotation.y = ry; return g; };
  if (kind === "flowers") { flowerStand(k, G("plant")); return true; }
  if (kind === "coffin") { const g = G("prop"); coffin(k, g); k.focus = g; return true; }
  if (kind === "register") { const g = G("prop"); g.position.y = 1.06; g.userData.air = true; register(A, k, g); k.focus = undefined; return true; }
  if (kind === "riser") { const g = G("stage"); k.box(1.1, 0.5, 0.9, 0x5a3418, 0, 0.25, 0, 0.03, g); k.box(1.15, 0.04, 0.95, 0x7a4a2a, 0, 0.5, 0, 0.01, g); return true; }
  if (kind === "monitor") { monitor(A, k, G("pole"), 1.4); return true; }
  if (kind === "xray") { xray(A, k, G("board")); return true; }
  return false;
}

export type StageRoleObj = { id: string; g: THREE.Object3D; gesto: THREE.Object3D | null; item: THREE.Object3D | null; def: StageRole; legs: THREE.Object3D[]; sy: number; act?: StageActor["act"]; ry?: number; look?: O; hands?: O[] };
export type StageObj = { kind: string; root: THREE.Group; roles: StageRoleObj[]; pieces: { g: THREE.Object3D; def: [string, number, number, number, O]; focus?: THREE.Object3D }[];
  heart: THREE.Object3D | null; ups: ((t: number) => void)[]; partnerProp: THREE.Object3D | null };

/** Monta la acción (una vez por beat). partnerExt = el acompañante del guion ocupa el hueco de la pareja; partnerProp = una pieza del
 *  kit hace de pareja (casarse con un nacho). outdoor: piezas marcadas `out` solo en la calle. */
export function buildStage(kind: string, ctx: Ctx, opt: { outdoor: boolean; partnerExt: boolean; partnerProp?: string }): StageObj | null {
  const def = STAGES[kind]; if (!def) return null;
  const root = new THREE.Group(); root.name = `stage_${kind}`; root.userData.split = true;   /* sus piezas y su gente, una a una: si no, al acercarse la cámara al detalle «entraba» en la caja de la escena entera y desaparecía el juez (26-12-2026) */
  const k = ctx.newKit(); k.s = root;
  const pieces: StageObj["pieces"] = [];
  for (const p of def.pieces) {
    if (p[4]?.out && !opt.outdoor) continue;
    const n0 = root.children.length; k.focus = undefined;
    if (!ownPiece(k, p[0], 0, 0, 0, { T: ctx.T })) ctx.piece(p[0], k, 0, 0, 0, p[4] ?? {});
    const g = new THREE.Group(); root.children.slice(n0).forEach((c) => g.add(c)); g.userData.pieza = p[0]; root.add(g); pieces.push({ g, def: p, focus: k.focus as THREE.Object3D | undefined });   // 22-12-2026: el plano de detalle mira a lo que la pieza enseña (pantalla, timbre, plato), no al centro del mueble
  }
  const roles: StageRoleObj[] = [];
  let partnerProp: THREE.Object3D | null = null;
  for (const [id, r] of Object.entries(def.roles)) {
    if (id === "partner" && opt.partnerExt) continue;
    const n0 = root.children.length;
    if (id === "partner" && opt.partnerProp) {
      ctx.piece(opt.partnerProp, k, 0, 0, 0, {});
      const g = new THREE.Group(); root.children.slice(n0).forEach((c) => g.add(c)); root.add(g); partnerProp = g;
      roles.push({ id, g, gesto: null, item: null, def: r, legs: [], sy: 1 }); continue;
    }
    const n = roles.filter((q) => q.act && q.def.costume === r.costume).length, ac = ctx.actor?.(k, r.costume in COSTUMES ? r.costume : "guest", r.hold, n, !!r.sit, def.steps.map((s) => s.roles?.[id] ?? "hold"));
    if (ac) { roles.push({ id, g: ac.root, gesto: null, item: ac.item, def: r, legs: [], sy: ac.root.scale.y, act: ac.act, look: ac.look, hands: ac.hands }); continue; }
    const c = COSTUMES[r.costume] ?? COSTUMES.guest;
    ctx.piece("figure", k, 0, 0, 0, { ...c.o, still: true, sit: r.sit });
    const g = root.children[root.children.length - 1];
    for (const a of c.acc ?? []) accessory(k, g, a);
    if (r.chest) accessory(k, g, r.chest);
    const gesto = g.getObjectByName("gesto") ?? null;
    const item = gesto && r.hold ? holdItem(k, gesto, r.hold, ctx.T) : null;
    const legs = ["piernaL", "piernaR"].map((n) => g.getObjectByName(n)).filter(Boolean) as THREE.Object3D[];
    roles.push({ id, g, gesto, item, def: r, legs, sy: g.scale.y });
  }
  const hk = ctx.newKit(); hk.s = root; ctx.piece("heart", hk, 0, 0, 0, { y: 2.55, s: 0.75 });
  const heart = root.children[root.children.length - 1] ?? null;
  return { kind, root, roles, pieces, heart, ups: [...k.ups, ...hk.ups], partnerProp };
}

/** Coloca la acción alrededor del protagonista (X, Z del mundo). sx = 1 normal, −1 en espejo (si a la derecha no cabe); fz comprime la
 *  profundidad si la pared del fondo está cerca. Devuelve dónde queda cada papel (para el encuadre y el hueco de la pareja). */
export function placeStage(st: StageObj, X: number, Z: number, sx: number, fz: number, step?: StageStep) {
  const own = has("clean_frame") ? step?.at : undefined;
  const at = (dx: number, dz: number) => ({ X: X + sx * dx, Z: Z + dz * fz });
  for (const p of st.pieces) { const w = at(p.def[1], p.def[2]); p.g.position.set(w.X, 0, w.Z); p.g.rotation.y = sx * p.def[3]; }
  const slots: Record<string, { X: number; Z: number }> = {};
  for (const [id, r] of Object.entries(STAGES[st.kind].roles)) { const q = own?.[id] ?? r.at; slots[id] = at(q[0], q[1]); }
  for (const r of st.roles) { const w = slots[r.id]; r.g.position.set(w.X, 0, w.Z); r.ry = sx * (own?.[r.id] ?? r.def.at)[2]; r.g.rotation.set(0, r.ry, 0); r.g.userData.yaw = undefined; }
  return slots;
}

/** Cuánto hay que reflejar/comprimir para que quepa en la sala (pared del fondo a z0, paredes a ±hx). */
export function fitStage(kind: string, X: number, Z: number, room?: { hx: number; z0: number }) {
  const def = STAGES[kind]; if (!def || !room) return { sx: 1, fz: 1 };
  const xs = [...def.pieces.map((p) => p[1]), ...Object.values(def.roles).map((r) => r.at[0])], zs = [...def.pieces.map((p) => p[2]), ...Object.values(def.roles).map((r) => r.at[1])];
  const maxR = Math.max(...xs), minL = Math.min(...xs), deep = Math.min(...zs);
  const fitsR = X + maxR < room.hx - 0.5, fitsMirror = X - maxR > -room.hx + 0.5;
  const sx = fitsR || !fitsMirror || (X + maxR - room.hx) < (-(X - maxR) - room.hx) ? 1 : -1; void minL;
  const fz = deep < 0 ? Math.max(0.45, Math.min(1, (Z - (room.z0 + 0.55)) / -deep)) : 1;
  return { sx, fz };
}

const ease = (u: number) => { const x = Math.min(1, Math.max(0, u)); return x * x * (3 - 2 * x); };

/** Anima un paso: gestos de cada papel, el corazón y las piezas que se mueven. sbt = segundos desde que empezó el paso. */
export function animateStage(st: StageObj, step: StageStep, t: number, sbt: number, hero: { X: number; Z: number }) {
  st.ups.forEach((u) => u(t));
  if (st.heart) { st.heart.visible = !!step.heart; if (step.heart) { const ps = st.roles.find((r) => r.id === "partner")?.g.position; st.heart.position.set(((ps?.x ?? hero.X) + hero.X) / 2, 2.55 + 0.15 * ease(sbt / 0.4), ((ps?.z ?? hero.Z) + hero.Z) / 2); } }
  const e = ease(sbt / 0.35);
  st.roles.forEach((r, i) => {
    const a = step.roles?.[r.id] ?? "hold", ph = i * 1.3, g = r.g, G = r.gesto;
    if (r.act) { const { x, z } = g.position; r.act(a, t, sbt, ph, stageYaw(a, r.ry ?? 0, hero.X - x, hero.Z - z), x, r.def.y ?? 0, z, Math.hypot(hero.X - x, hero.Z - z)); return; }
    g.position.y = r.def.y ?? 0; g.rotation.x = 0; g.scale.y = r.sy * (1 + 0.012 * Math.sin(t * 2.1 + ph));
    r.legs.forEach((l) => { l.rotation.x = 0; });
    const face = (k = 1) => { const yaw = Math.atan2(hero.X - g.position.x, hero.Z - g.position.z); g.rotation.y += (yaw - g.rotation.y) * k; };
    const arm = (x: number, z = 0) => { if (G) { G.rotation.x = x * e; G.rotation.z = z * e; } };
    switch (a) {
      case "talk": arm(-0.7 - 0.25 * Math.sin(t * 6 + ph), 0.15); break;
      case "raise": arm(-1.45, 0.05); g.position.y += 0.04 * Math.abs(Math.sin(t * 5)); break;
      case "touchdown": arm(-3.05, 0.05); break;
      case "point": arm(-1.55, 0.25); face(0.5); break;
      case "clap": arm(-1.25 - 0.35 * Math.abs(Math.sin(t * 9 + ph)), -0.55); break;
      case "cheer": arm(-2.9, 0.15); g.position.y += 0.12 * Math.abs(Math.sin(t * 6 + ph)); break;
      case "cry": arm(-2.15, -0.75); g.rotation.x = 0.16; g.scale.y = r.sy * (1 + 0.02 * Math.sin(t * 14 + ph)); break;
      case "gasp": arm(-2.3, -0.75); g.rotation.x = -0.1; face(0.6); break;
      case "kiss": face(1); g.rotation.x = 0.22 * e; arm(-1.6, -0.4); break;
      case "bang": if (G) { const u = (sbt * 2.4) % 1; G.rotation.x = -1.95 + 1.15 * (u < 0.7 ? u / 0.7 : 1 - (u - 0.7) / 0.3); G.rotation.z = 0.15; } break;
      case "read": arm(-1.05, -0.25); g.rotation.x = 0.06; break;
      case "write": arm(-0.95 - 0.06 * Math.sin(t * 13), -0.35); break;
      case "mic": arm(-1.5, 0.45); face(0.7); break;
      case "facepalm": arm(-2.35, -0.8); g.rotation.x = 0.1; break;
      case "drink": { const u = ((t + ph) % 2.6) / 2.6, up = u < 0.2 ? u / 0.2 : u < 0.5 ? 1 : u < 0.65 ? 1 - (u - 0.5) / 0.15 : 0; if (G) { G.rotation.x = -0.4 - 1.7 * ease(up); G.rotation.z = -0.3 * up; } break; }
      case "dance": g.position.y += 0.06 * Math.abs(Math.sin(t * 7.5 + ph)); g.rotation.y += 0.35 * Math.sin(t * 3.75 + ph); arm(-2.2 - 0.5 * Math.sin(t * 7.5 + ph), 0.3);
        r.legs.forEach((l, j) => { l.rotation.x = (j ? -1 : 1) * 0.3 * Math.sin(t * 7.5 + ph); }); break;
      case "salute": arm(-2.45, -0.95); break;
      case "block": arm(-2.9, 0.2); g.position.y += 0.18 * Math.abs(Math.sin(t * 4 + ph)); break;   // salta con el brazo arriba
      case "lift": arm(-1.2 - 1.2 * (0.5 + 0.5 * Math.sin(t * 4 + ph)), 0.05); break;               // sube y baja la pesa
      case "eat": { const u = ((t * 1.7 + ph) % 1), up = u < 0.4 ? u / 0.4 : 1 - (u - 0.4) / 0.6; if (G) { G.rotation.x = -0.5 - 1.6 * ease(up); G.rotation.z = -0.35 * up; } g.rotation.x = 0.08; break; }
      case "march": { const s = Math.sin(t * 7); g.position.y += 0.04 * Math.abs(s); r.legs.forEach((l, j) => { l.rotation.x = (j ? -1 : 1) * 0.45 * s; }); arm(-0.4 * s); break; }
      case "swing": { const u = ((t * 0.95 + (i % 2) * 1.0) % 2) / 2, hit = Math.max(0, 1 - Math.abs(u - 0.5) / 0.16); face(0.8); if (G) { G.rotation.x = -0.9 - 1.5 * ease(hit); G.rotation.z = 0.35 - 0.6 * ease(hit); } g.position.y += 0.05 * ease(hit); break; }   // golpe de pala cuando llega la pelota
      case "stare": face(1); g.rotation.x = 0.2 * e; arm(-0.25, 0.5); g.position.x += 0.004 * Math.sin(t * 31 + ph); break;   // mirada fija, echado hacia delante
      case "strum": arm(-0.85 - 0.2 * Math.sin(t * 14 + ph), -0.55); g.position.y += 0.03 * Math.abs(Math.sin(t * 4)); break;
      default: arm(-0.55, 0.05);
    }
  });
}

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** Caja de lo que se ve de una pieza (sin lo apagado ni las sombras pintadas). */
function seenBox(o: THREE.Object3D): THREE.Box3 { const b = new THREE.Box3(), one = new THREE.Box3(); const walk = (m: THREE.Object3D) => { if (!m.visible || m.userData.blob) return; const q = m as THREE.Mesh; if (q.isMesh) { if (!q.geometry.boundingBox) q.geometry.computeBoundingBox(); b.union(one.copy(q.geometry.boundingBox!).applyMatrix4(q.matrixWorld)); } m.children.forEach(walk); }; walk(o); return b.isEmpty() ? b.setFromObject(o) : b; }
/** PLANO DE DETALLE de una acción (25-12-2026). Con quien enseña algo: de la cintura para arriba, de frente a él, con la cabeza entera por debajo del titular y lo que lleva en
 *  el cuadro. Con una pieza (la pantalla, el ataúd, la parrilla): entera. Antes apuntaba a medio camino entre la cara y el objeto a dos metros: la gorra debajo del titular, una
 *  pared marrón en vez del ataúd. La medida sale del sitio y la altura del actor, no de por dónde vaya la mano: el mazo sube y baja y la cámara no lo sigue a saltos. */
export function detailCam(c: THREE.PerspectiveCamera, target: THREE.Object3D, role: StageRoleObj | undefined, sbt: number, confine: (p: THREE.Vector3) => void): THREE.Vector3 {
  const b = seenBox(target), at = role ? V3(role.g.position.x, 0, role.g.position.z) : b.getCenter(V3()), d = c.position.clone().sub(at).setY(0); if (d.lengthSq() < 1e-4) d.set(0, 0, 1); d.normalize();
  if (role) { const ry = (role.g.userData.yaw as number | undefined) ?? role.g.rotation.y; d.add(V3(Math.sin(ry), 0, Math.cos(ry)).multiplyScalar(2)).normalize(); }
  const airy = has("clean_frame"), right = V3(d.z, 0, -d.x), tv = Math.tan((40 * Math.PI) / 360), h = ((role?.look?.h as number | undefined) ?? 1.72) * (role?.def.sit ? 0.76 : 1), y0 = role?.g.position.y ?? 0; let lo: number, hi: number, hw = 0.56, hd = 0.2;
  if (role) { lo = y0 + (role.def.sit ? 0.5 : (role.def.hold === "guitar" ? 0.33 : 0.44) * h); hi = y0 + h + 0.17; } else { const s = b.getSize(V3()); lo = b.min.y; hi = Math.max(b.max.y, b.min.y + 0.3); hw = (Math.abs(right.x) * s.x + Math.abs(right.z) * s.z) / 2 + 0.06; hd = (Math.abs(d.x) * s.x + Math.abs(d.z) * s.z) / 2; }
  const far = Math.min(6.5, Math.max(1.1, Math.max((hi - lo) / ((airy ? 0.64 : 0.6) * 2 * tv), hw / (0.92 * tv * c.aspect)) + hd)), dist = far * (1.05 - 0.05 * ease(sbt / 1.6)), C = V3(at.x, (hi + lo) / 2, at.z), mid = (airy ? 0.04 : 0.23) * tv * dist;   // el centro de lo que se enseña, a un 61 % de la altura: por debajo del titular; en pantalla limpia no hay titular y va centrado (el juez hablaba desde media pantalla para abajo)
  c.position.copy(C).addScaledVector(d, dist).add(V3(0.02 * Math.sin(sbt * 0.8), 0.1, 0)); confine(c.position); const real = Math.max(0.5, Math.hypot(c.position.x - C.x, c.position.z - C.z));
  c.fov = Math.min(64, (Math.atan((tv * dist) / real) * 360) / Math.PI); c.updateProjectionMatrix(); const look = V3(C.x, C.y + mid, C.z); c.lookAt(look); c.updateMatrixWorld(); return C;
}

/** Dónde mira el plano de detalle: el objeto en la mano del papel, o la pieza `piece:N`. */
export function stageFocus(st: StageObj, focus: string | undefined): THREE.Object3D | null {
  if (!focus) return null;
  if (focus.startsWith("piece:")) { const q = st.pieces[Number(focus.slice(6))]; return q?.focus ?? q?.g ?? null; }
  const r = st.roles.find((x) => x.id === focus); return r ? r.item ?? r.g : null;
}
