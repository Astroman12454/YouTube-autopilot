/** LO QUE TIENE DELANTE, EN SUS MANOS (30-12-2026, visto en «Leaving a Mexican party»: la torre de platos con el bebé encima, las guitarras de los mariachis y el perro «en brazos» flotaban
 *  delante de quien los llevaba, que tenía los brazos caídos o cruzados). En un plano puesto a mano las cosas se colocan por coordenadas y nadie las cogía: había que escribir a mano dónde va
 *  cada mano (`paw`). Ahora, si algo suelto en el aire queda en brazos de alguien, sus manos van a ello, en cada fotograma y se mueva lo que se mueva:
 *   · lo que se lleva por debajo (platos, tartas), con las palmas debajo; lo demás, por los lados; una bolsa, por el asa; la guitarra, una mano en los trastes y otra en las cuerdas;
 *   · si lo tiene a un lado, la mano de ese lado va debajo y la otra lo sujeta por el canto.
 *  Todo sale de dónde están él y la cosa en ESE fotograma (nada de memoria: GitHub dibuja a trozos). Quien ya lleva `paw` u otra cosa en la mano se queda como está.
 *  En un sitio suelto: `"free": true` en la pieza la deja en el aire. Pruebas: test_manos_30dic.py. */
import * as THREE from "three";
import { armLengths, armShot, handTo } from "./Gestures";
import { HANDS as LIMBS, pinHand, type Grip } from "./Limbs";
import { hardBox } from "./Rise";

type O = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), sm = (u: number) => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v); }, clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** Lo que flota porque es así: rótulos, humo, salpicaduras, lo que va pegado a la ropa o a la cara, lo que vuela o nada. */
export const AIRY = /spray|name_tag|circle|web|rope|cloud|flip|idea|brain|sticker|nose|bandaid|news_bar|breath|count|confetti|splash|wave|float|panel|nest|slow_pop|xray|frame|suit_|drum|gull|watch|badge|light|lamp|balloon|smoke$|mist|fog|ghost|bubble|note|star|heart|zzz|spark|arrow|mark|text|words|sign|banner|row$|bird|butterfly|bee|snow|rain|fire|flame|glow|beam|ray|shine|sun|moon|wall|window|door|shelf|seat|chair|table|bed|sofa|car|truck|bus|bike|train|plane|boat|head|face|hand|arm|leg|foot|crowd|cast|run/;
/** Lo que solo tiene sentido en brazos o en la mano: se coge aunque el gesto sea estar de pie. */
export const CARRIED = /_held$|^plate_|_plate$|_cake$|^cake|^pie_|^pup_|pilot_dog|_bag$|^bag_one|bag_chain|blister|hoodie$|_box$|_case$|_jar$|bucket$|parcel|basket|_tower$|teddy|bouquet|trophy$|^arm_tv/;
const UNDER = /plate|cake|pie|tray|tower|bowl|pancake/, BAG = /_bag$|^bag_/, ANY = new Set(["cradle", "hug", "hold", "give"]), CALM = new Set(["stand", "talk", "look", "stare", "sit", "nod", "shake_head", "plead", "walk", "run", "laugh"]);
type Act = { pose?: string; from?: string; bt?: number; busy?: boolean; paw?: boolean };
type Loose = { kind: string; g: O; pts: THREE.Vector3[]; bands: THREE.Vector3[][] };
type Spot = { p: THREE.Vector3; to: Grip; palm: THREE.Vector3; pole: THREE.Vector3 };
type Body = { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number };

/** Lo que cuelga de lo que se lleva (el cable de la tele, con su enchufe) no es lo que se lleva: contándolo, la tele «tocaba el suelo» y nadie le ponía las manos (1-1-2027, «Dad real quick»). */
function dangling(g: O): Set<O> {
  const out = new Set<O>(), L: { o: O; b: THREE.Box3; s: number; cord: boolean }[] = []; g.traverse((o: O) => { if (!o.isMesh || !o.visible || o.isInstancedMesh || o.userData.outline) return; const kids = o.children; o.children = []; const b = hardBox(o); o.children = kids; if (b.isEmpty()) return; L.push({ o, b, s: Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z), cord: o.geometry?.type === "TubeGeometry" && (o.geometry.parameters?.radius ?? 1) < 0.03 }); });
  if (!L.some((q) => q.cord)) return out; const most = Math.max(0, ...L.filter((q) => !q.cord).map((q) => q.s)), low = Math.min(9, ...L.filter((q) => !q.cord && q.s > 0.3 * most).map((q) => q.b.min.y)); if (most <= 0) return out;
  for (const q of L) if (q.cord ? q.b.min.y < low - 0.08 : q.s <= 0.3 * most && q.b.max.y < low) out.add(q.o); return out;
}
const bulk = (g: O): THREE.Box3 => { const no = dangling(g); if (!no.size) return hardBox(g); no.forEach((o) => { o.visible = false; }); const b = hardBox(g); no.forEach((o) => { o.visible = true; }); return b; };
/** La pieza en sus propias medidas (sin el giro ni el sitio donde la han puesto): su caja y lo que ocupa a cada altura (un perrito es más ancho por las orejas que por la tripa, y ahí es donde se le coge). */
const BANDS = 8;
function own(g: O): { pts: THREE.Vector3[]; bands: THREE.Vector3[][] } | null {
  const p = g.position.clone(), r = g.rotation.clone(), s = g.scale.clone(); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.set(1, 1, 1); g.updateMatrixWorld(true); const no = dangling(g), all = bulk(g), big = 0.16 * Math.max(all.max.x - all.min.x, all.max.y - all.min.y, all.max.z - all.min.z), M: O[] = [], b = new THREE.Box3(), one = new THREE.Box3();
  g.traverse((o: O) => { if (!o.isMesh || !o.visible || o.isInstancedMesh || !o.geometry?.attributes?.position || no.has(o)) return; const kids = o.children; o.children = []; hardBox(o, one); o.children = kids; if (one.isEmpty() || Math.max(one.max.x - one.min.x, one.max.y - one.min.y, one.max.z - one.min.z) < big) return; M.push(o); b.union(one); });   // sin lo menudo: los papelillos que vuelan alrededor de la bolsa no son la bolsa
  const L: THREE.Box3[] = Array.from({ length: BANDS }, () => new THREE.Box3()), q = V(0, 0, 0), h = Math.max(1e-3, b.max.y - b.min.y);
  const T = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)], add = (y: number, x: number, z: number) => { const i = Math.floor(((y - b.min.y) / h) * BANDS); if (i >= 0 && i <= BANDS) L[Math.min(BANDS - 1, i)].expandByPoint(q.set(x, y, z)); };
  M.forEach((o) => { const at = o.geometry.attributes.position; const m = o.matrixWorld as THREE.Matrix4, ix = o.geometry.index, n = (ix ? ix.count : at.count) / 3, step = Math.max(1, Math.floor(n / 3000));
    for (let f = 0; f < n; f += step) { for (let c = 0; c < 3; c++) T[c].fromBufferAttribute(at, ix ? ix.getX(3 * f + c) : 3 * f + c).applyMatrix4(m); T.forEach((v) => add(v.y, v.x, v.z));
      for (let c = 0; c < 3; c++) { const u = T[c], v = T[(c + 1) % 3], lo = Math.min(u.y, v.y), hi = Math.max(u.y, v.y); if (hi - lo < h / BANDS) continue; for (let i = 0; i < BANDS; i++) { const y = b.min.y + ((i + 0.5) / BANDS) * h; if (y > lo && y < hi) { const k = (y - u.y) / (v.y - u.y); add(y, u.x + (v.x - u.x) * k, u.z + (v.z - u.z) * k); } } } } });
  g.position.copy(p); g.rotation.copy(r); g.scale.copy(s); g.updateMatrixWorld(true); if (b.isEmpty()) return null; const eight = (c: THREE.Box3) => [c.min.x, c.max.x].flatMap((x) => [c.min.y, c.max.y].flatMap((y) => [c.min.z, c.max.z].map((z) => V(x, y, z))));
  // si a esa altura no hay nada, como lo más cercano que haya
  const full = L.map((c, i) => { for (let d = 0; d < BANDS; d++) for (const j of [i - d, i + d]) if (L[j] && !L[j].isEmpty() && L[j].max.x - L[j].min.x > 0.02) return L[j]; return b; }); return { pts: eight(b), bands: full.map((c) => eight(c)) };
}
const boxIn = (pts: THREE.Vector3[], M: THREE.Matrix4): Body => { const b = new THREE.Box3(), q = V(0, 0, 0); for (const p of pts) b.expandByPoint(q.copy(p).applyMatrix4(M)); return { x0: b.min.x, x1: b.max.x, y0: b.min.y, y1: b.max.y, z0: b.min.z, z1: b.max.z }; };

const RAY = new THREE.Raycaster(), DOWN = V(0, -1, 0);
/** ¿Se apoya en algo? Cinco rayos hacia abajo desde su base: una caja ancha (los jardines de una calle, con sus setos) no es una mesa. */
function rests(b: THREE.Box3, rest: { g: O; b: THREE.Box3 }[]): boolean {
  const c = b.getCenter(V(0, 0, 0)), w = b.max.x - b.min.x, d = b.max.z - b.min.z, L: THREE.Mesh[] = []; for (const s of rest) if (s.b.max.y > b.min.y - 0.11 && s.b.min.y < b.min.y + 0.05 && s.b.min.x < b.max.x && s.b.max.x > b.min.x && s.b.min.z < b.max.z && s.b.max.z > b.min.z) s.g.traverse((o: O) => { if (o.isMesh && o.visible) L.push(o); });
  RAY.near = 0; RAY.far = 0.17; return L.length > 0 && [[0, 0], [-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]].some(([u, v]) => { RAY.set(V(c.x + u * w, b.min.y + 0.06, c.z + v * d), DOWN); return RAY.intersectObjects(L, false).length > 0; });
}
/** Lo que está suelto en el aire en un sitio recién montado: ni en el suelo, ni encima de nada, ni parte del decorado. */
export function looseIn(scene: O): Loose[] {
  scene.updateMatrixWorld(true); const all = (scene.children as O[]).filter((g) => g.visible && g.userData.pieza && g.userData.pieza !== "actor" && g.userData.pieza !== "plano").map((g) => ({ kind: String(g.userData.pieza), g, b: CARRIED.test(String(g.userData.pieza)) ? bulk(g) : hardBox(g) })).filter((q) => !q.b.isEmpty()), out: Loose[] = [];
  for (const q of all) { if (AIRY.test(q.kind) && !CARRIED.test(q.kind) && q.kind !== "fly_thing" || q.g.userData.free || q.g.userData.fondo) continue; const { min, max } = q.b; if (max.x - min.x > (CARRIED.test(q.kind) ? 1.8 : 1.4) || max.z - min.z > 1.2 || max.y - min.y > 2 || min.y < 0.16 || min.y > 2.4) continue;
    if (rests(q.b, all.filter((s) => s !== q))) continue; const o = own(q.g); if (o) out.push({ kind: q.kind, g: q.g, ...o }); }
  return out;
}

/** A quien ya lo tiene cogido con su propio gesto (abraza la sudadera contra el pecho) no se le mueven las manos: se mira al montar el sitio, con las dos a menos de 5 cm en dos momentos. */
export function already(scene: O, cast: O[], loose: Loose[], at: (u: number) => void): Set<string> {
  const n = new Map<string, number>(), T = [0.9, 2.4]; for (const u of T) { at(u); scene.updateMatrixWorld(true); cast.forEach((root, i) => loose.forEach((q, j) => { if (UNDER.test(q.kind) || q.kind === "guitar_held" || !q.g.visible || root.userData.act?.pose === "cradle" /* sin nada en la mano se las lleva al pecho: eso no es cogerlo */) return; const b = hardBox(q.g), A = (root.userData.arms ?? []) as O[]; if (A.length === 2 && A.every((a) => a?.sh && b.distanceToPoint(handOf(a)) < 0.05)) n.set(`${i}|${j}`, (n.get(`${i}|${j}`) ?? 0) + 1); })); }
  return new Set([...n].filter(([, c]) => c === T.length).map(([k]) => k));
}
const handOf = (A: O): THREE.Vector3 => A.sh.parent.localToWorld(armShot(A).hand.clone());
/** Cuánto lo tiene en brazos (0–1): delante o a un lado, a su alcance y a la altura de las manos. `y`: la de sus hombros. Todo en las medidas de él, con su frente hacia +z. */
export function within(b: Body, y: number, any: boolean): number {
  const cx = (b.x0 + b.x1) / 2, hw = (b.x1 - b.x0) / 2, gap = Math.max(0, Math.abs(cx) - hw), far = any ? 0.52 : 0.48; if (b.z1 < 0.12) return 0;
  return (1 - sm((gap - far) / 0.12)) * (1 - sm((b.z0 - 0.58) / 0.14)) * sm((b.y0 - (y - 1.14)) / 0.16) * (1 - sm((b.y0 - y - 0.2) / 0.16)) * sm((b.y1 - (y - 0.66)) / 0.16);
}
const IN = (sd: number) => V(-sd, 0.15, 0), UP = V(0, 1, 0), LOW = V(0.9, -0.8, -0.15), WIDE = V(1, -0.5, -0.1);
/** CÓMO SE COGE, decidido UNA vez por persona y cosa al montar el sitio: en cada fotograma el cuerpo se mece un par de centímetros, y si se decidiera allí la mano saltaría de un agarre a otro (medido el 31-12: hasta 47 cm). */
export type Plan = { way: "bag" | "front" | "low" | "flank"; sd: number; hold: ["side" | "near" | "under", "side" | "near" | "under"]; both: boolean };
type Set2 = { kind: string; b: Body; S: [THREE.Vector3, THREE.Vector3]; reach: number; at: (u: number) => Body; /** una tele, un cuadro: ancho y de dos dedos de fondo */ thin?: boolean };
const mid = (b: Body) => ({ cx: (b.x0 + b.x1) / 2, hw: (b.x1 - b.x0) / 2, zc: (b.z0 + b.z1) / 2, hd: (b.z1 - b.z0) / 2, h: b.y1 - b.y0 });
const level = ({ b, S, at }: Set2, u: number, hi: number) => { const { h } = mid(b), y0 = (S[0].y + S[1].y) / 2, y = clamp(b.y0 + u * h, Math.max(b.y0 + 0.04, y0 - 0.6), Math.max(b.y0 + 0.05, Math.min(b.y1 - 0.04, y0 - hi))); return { y, w: at((y - b.y0) / Math.max(1e-3, h)) }; };
const sideAt = (q: Set2, sd: number) => { const { y, w } = level(q, mid(q.b).h > 0.5 ? 0.3 : 0.45, 0.1); return V(sd < 0 ? w.x0 - 0.025 : w.x1 + 0.025, y, (w.z0 + w.z1) / 2); };
const flankAt = (q: Set2, sd: number) => { const { y, w } = level(q, 0.52, 0.06); return V((sd > 0 ? w.x0 : w.x1) + sd * Math.min(0.1, 0.25 * (w.x1 - w.x0)), y, w.z1 + 0.02); };
const rimAt = (q: Set2, sd: number) => { const { cx, hw, h } = mid(q.b), y0 = (q.S[0].y + q.S[1].y) / 2; return V(cx - sd * hw + sd * Math.min(0.05, hw * 0.3), clamp(q.b.y0 + 0.42 * h, y0 - 0.5, y0 - 0.02), q.b.z1 + 0.025); };
export function planOf(q: Set2, hug: boolean): Plan {
  const { cx, hw, h } = mid(q.b), can = (p: THREE.Vector3, sd: number) => p.distanceTo(q.S[sd < 0 ? 0 : 1]) <= q.reach, under = UNDER.test(q.kind), sd = Math.sign(cx) || 1;
  if (BAG.test(q.kind) && !hug) { const s = cx < -0.05 ? -1 : 1; if (can(V(cx, q.b.y1 - 0.03, mid(q.b).zc), s)) return { way: "bag", sd: s, hold: ["side", "side"], both: false }; }
  if (Math.abs(cx) < 0.14 + 0.45 * hw) return { way: "front", sd, hold: ([-1, 1] as const).map((s) => (under ? "under" : can(sideAt(q, s), s) ? "side" : h > 0.4 && !q.thin ? "near" : "under")) as Plan["hold"], both: true };
  return under ? { way: "low", sd, hold: ["under", "under"], both: h > 0.2 && can(rimAt(q, sd), -sd) } : { way: "flank", sd, hold: ["side", "side"], both: can(flankAt(q, sd), -sd) };
}
/** Dónde va cada mano (medidas de él): [izquierda, derecha]; `null`, la que se queda con su gesto. `S`: sus dos hombros; `at(u)`: lo que ocupa la cosa a esa altura (0 abajo, 1 arriba). */
export function grips(q: Set2, P: Plan): [Spot | null, Spot | null] {
  const { b } = q, { cx, hw, zc, hd } = mid(b), out: [Spot | null, Spot | null] = [null, null], sd = P.sd, set = (s: number, p: THREE.Vector3, to: Grip, palm: THREE.Vector3, pole: THREE.Vector3) => { p.z = Math.max(0.2, p.z); out[s < 0 ? 0 : 1] = { p, to, palm, pole }; };
  if (P.way === "bag") set(sd, V(cx, b.y1 - 0.03, zc), "fist", IN(sd), LOW);   // por el asa
  else if (P.way === "front") for (const s of [-1, 1]) { const how = P.hold[s < 0 ? 0 : 1];
    if (how === "side") set(s, sideAt(q, s), "claw", IN(s), WIDE);
    else if (how === "near") { const n = level(q, 0.45, 0.08); set(s, V((n.w.x0 + n.w.x1) / 2 + s * Math.min(0.17, 0.3 * (n.w.x1 - n.w.x0)), n.y, n.w.z0 + 0.03), "flat", V(0, 0, 1), LOW); }   // por la cara que da a él, si no llega a rodearlo
    else set(s, UNDER.test(q.kind) ? V(cx + s * clamp(0.62 * hw, 0.09, 0.3), b.y0 - 0.035, zc + 0.1 * hd) : V(cx + s * clamp(0.6 * hw, 0.1, 0.42), b.y0 - 0.035, zc), "flat", UP, LOW); }   // lo que va en bandeja, y lo ancho y bajo, por debajo
  else if (P.way === "low") {   // a un lado y por debajo: la mano de ese lado, tan dentro como llegue, y la otra por el canto
    const far = V(cx - sd * 0.02, b.y0 - 0.035, zc), rim = V(cx - sd * hw + sd * 0.07, b.y0 - 0.035, zc * 0.8), at = (u: number) => rim.clone().lerp(far, u), S = q.S[sd < 0 ? 0 : 1]; let lo = 0, hi = 1; if (at(1).distanceTo(S) > q.reach) { for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (at(m).distanceTo(S) > q.reach) hi = m; else lo = m; } } else lo = 1;
    set(sd, at(lo), "flat", UP, LOW); if (P.both) set(-sd, rimAt(q, sd), "flat", V(sd * 0.3, 0, -1), LOW);
  } else {   // a un lado y de cuerpo entero (el perro que sujetan entre dos): una mano por el costado que tiene más cerca y la otra por delante
    const l = level(q, 0.34, 0.12); set(sd, V((sd > 0 ? l.w.x0 : l.w.x1) - sd * 0.02, l.y, (l.w.z0 + l.w.z1) / 2), "claw", V(sd, 0.2, 0), LOW); if (P.both) set(-sd, flankAt(q, sd), "flat", V(sd * 0.3, 0, -1), LOW);
  }
  return out;
}
/** La guitarra (Pieces35.guitarHeld: el mástil, hacia −x): los trastes y las cuerdas, en las medidas de la pieza. */
const guitar = (g: O, T: O, t: number, x: number): [Spot, Spot] => { const q = g.children[0] ?? g; q.updateWorldMatrix(true, false); const at = (a: number, b: number, c: number) => T.worldToLocal(q.localToWorld(V(a, b, c))) as THREE.Vector3, s = Math.sin(t * 9 + x), slide = 0.05 * Math.sin(t * 1.7 + x);
  const neck = at(-0.44 + slide, -0.035, 0.03), rasp = at(0.03, 0.075 * s, 0.12), left = neck.x < rasp.x; const a: Spot = { p: neck, to: "grip", palm: V(0.2, 0.9, 0.3), pole: V(1, -0.8, -0.1) }, b: Spot = { p: rasp, to: "soft", palm: V(left ? -0.3 : 0.3, 0, -1), pole: V(1, -0.3, 0) }; return left ? [a, b] : [b, a]; };

const MINE = new THREE.Matrix4(), TO = new THREE.Matrix4();
const slim = (q: Loose) => { const b = new THREE.Box3().setFromPoints(q.pts), d = b.getSize(V(0, 0, 0)); return Math.min(d.x, d.z) < 0.14 && Math.max(d.x, d.z) > 0.5; };   // apoyando las palmas por detrás, los dedos salían por la pantalla
const bandAt = (q: Loose, M: THREE.Matrix4) => (u: number): Body => { const T = new THREE.Matrix4().multiplyMatrices(M, q.g.matrixWorld), x = clamp(u * BANDS - 0.5, 0, BANDS - 1), i = Math.floor(x), f = x - i, a = boxIn(q.bands[i], T), b = boxIn(q.bands[Math.min(BANDS - 1, i + 1)], T), m = (k: keyof Body) => a[k] + (b[k] - a[k]) * f; return { x0: m("x0"), x1: m("x1"), y0: m("y0"), y1: m("y1"), z0: m("z0"), z1: m("z1") }; };   // de una altura a la siguiente, sin escalón
export const __clutch = { off: false };
/** Un fotograma: a cada uno, lo que tenga más en brazos. Va después de los gestos y antes de que los brazos se aparten del cuerpo (Clear.ts). Primero quien lo abraza, lo mece o lo da; a quien solo está de pie al lado
 *  (el que recibe la tarta) no le toca si ya la lleva otro. */
export function clutch(cast: O[], loose: Loose[], t: number, has: Set<string>, plans: Map<string, { p: Plan; k: number }>, trying = false): void {
  if (__clutch.off) return;
  const taken = new Set<Loose>(); for (const [i, root] of cast.entries()) { root.userData.clutch = undefined; const act = root.userData.act as Act | undefined; if (act?.paw) loose.forEach((q) => { if (near(root, q)) taken.add(q); }); loose.forEach((q, j) => { if (has.has(`${i}|${j}`)) taken.add(q); }); }
  for (const any of [true, false]) for (const [i, root] of cast.entries()) {
    const arms = root.userData.arms as [O, O] | undefined, act = root.userData.act as Act | undefined, T = arms?.[0]?.sh?.parent as O; if (!T || !arms![1]?.sh || !act || act.busy || !root.visible || ANY.has(String(act.pose)) !== any) continue;
    T.updateWorldMatrix(true, false); MINE.copy(root.matrixWorld).invert(); TO.copy(T.matrixWorld).invert().multiply(root.matrixWorld);   // de sus medidas a las del tronco, que puede ir girado o inclinado
    const S = arms!.map((A) => (A.sh.position as THREE.Vector3).clone().applyMatrix4(T.matrixWorld).applyMatrix4(MINE)) as [THREE.Vector3, THREE.Vector3], on = (p: string | undefined, kind: string) => (ANY.has(String(p)) || CARRIED.test(kind) && CALM.has(String(p)) ? 1 : 0); let best = 0, it: Loose | null = null, box: Body | null = null;
    for (const [j, q] of loose.entries()) { if (!q.g.visible || has.has(`${i}|${j}`) || !any && taken.has(q)) continue; const now = on(act.pose, q.kind), was = act.from === undefined ? now : on(act.from, q.kind), k0 = was + (now - was) * sm((act.bt ?? 9) / 0.25); if (k0 <= 0) continue;
      q.g.updateWorldMatrix(true, false); const b = boxIn(q.pts, new THREE.Matrix4().multiplyMatrices(MINE, q.g.matrixWorld)), k = k0 * within(b, (S[0].y + S[1].y) / 2, any); if (k > best + 1e-6) { best = k; it = q; box = b; } }
    if (!it || best < 0.02) continue; root.userData.clutch = { kind: it.kind, k: best }; if (best > 0.5) taken.add(it); const [a, c] = armLengths(arms![0] as never), sc = T.getWorldScale(V(0, 0, 0)).x / (root.getWorldScale(V(0, 0, 0)).x || 1), key = `${i}|${loose.indexOf(it)}`, Q: Set2 = { kind: it.kind, b: box!, S, reach: (a + c) * 1.34 * sc, at: bandAt(it, MINE), thin: slim(it) };
    if (trying) { const had = plans.get(key); if (!had || best > had.k + 0.02) plans.set(key, { p: planOf(Q, act.pose === "hug" || act.pose === "cradle"), k: best }); }
    const G = it.kind === "guitar_held" ? guitar(it.g, root, t, it.g.position.x) : grips(Q, plans.get(key)?.p ?? planOf(Q, act.pose === "hug" || act.pose === "cradle"));
    ([-1, 1] as const).forEach((sd, n) => { const s = G[n], A = arms![n]; if (!s || A.sh.visible === false) return; handTo(A, s.p.clone().applyMatrix4(TO), sd, best, s.pole, 1, 1.42);
      if (best > 0.4) { const pw = s.palm.clone().transformDirection(root.matrixWorld); A.el.traverse((h: O) => { if (h.userData.handRig && LIMBS.has(h)) pinHand(h, { to: s.to, palm: [pw.x, pw.y, pw.z], big: 0.98 }); }); A.el.userData.held = true; } });
  }
}
/** LO QUE LLEVA NO LE TAPA LA CARA (1-1-2027; «Gary trae la tarta»: la tarta de dos pisos, a la altura de los ojos, y de él se veía un gorro): mirado desde la cámara, baja lo justo hasta la barbilla, con lo que lleve encima.
 *  Si ni pegado a la cintura deja ver la cara (una torre de platos más alta que él), se queda como la puso el guion: ese es el chiste. Devuelve cuánto baja cada cosa. */
export function faceFree(cast: O[], loose: Loose[], plans: Map<string, { p: Plan; k: number }>, eye: THREE.Vector3): [Loose, number][] {
  const out: [Loose, number][] = [];
  for (const [key, had] of plans) { const [i, j] = key.split("|").map(Number), root = cast[i], q = loose[j], hd = root?.userData.rig?.head as O; if (had.k < 0.5 || !hd || !q?.g.visible || q.kind === "guitar_held" || q.g.userData.free || out.some(([v]) => v === q)) continue;
    root.updateWorldMatrix(true, true); q.g.updateWorldMatrix(true, false); const C = hd.localToWorld(V(0, 0.05, 0.25)) as THREE.Vector3, b = boxIn(q.pts, q.g.matrixWorld), feet = (root.getWorldPosition(V(0, 0, 0)) as THREE.Vector3).y, D = C.clone().sub(eye).setY(0), L = D.length(); D.divideScalar(L || 1);
    const c = V((b.x0 + b.x1) / 2, 0, (b.z0 + b.z1) / 2).sub(V(eye.x, 0, eye.z)), along = c.dot(D), side = Math.abs(c.x * D.z - c.z * D.x), half = (Math.abs(D.z) * (b.x1 - b.x0) + Math.abs(D.x) * (b.z1 - b.z0)) / 2; if (along > L - 0.04 || along < 0.4 || side > half + 0.1) continue;
    const over = b.y1 - (eye.y + (C.y - eye.y) * (along / L)); if (over < 0.05 || over > b.y0 - feet - 0.5) continue; out.push([q, over]); }
  for (const [q, d] of out) { const b = boxIn(q.pts, q.g.matrixWorld); for (const v of loose) { if (v === q) continue; const w = boxIn(v.pts, v.g.matrixWorld); if (w.y0 > b.y1 - 0.12 && Math.min(w.x1, b.x1) > Math.max(w.x0, b.x0) && Math.min(w.z1, b.z1) > Math.max(w.z0, b.z0)) v.g.position.y -= d; } q.g.position.y -= d; q.g.updateMatrixWorld(true); }
  return out;
}
/** Con las manos puestas por el guion (`paw`), ¿están en ello? */
const near = (root: O, q: Loose): boolean => { const A = (root.userData.arms ?? []) as O[]; if (!q.g.visible || A.length !== 2) return false; q.g.updateWorldMatrix(true, true); const b = hardBox(q.g); return A.some((a) => { if (!a?.sh) return false; a.sh.parent.updateWorldMatrix(true, false); return b.distanceToPoint(handOf(a)) < 0.08; }); };
/** Lo que debería llevar alguien y nadie toca, en un sitio ya montado y en su postura: [cosa, quién lo tiene al lado, metros]. Para el control de los sitios nuevos (check_sets). */
export function unheldIn(scene: O, cast: O[], loose: Loose[]): [string, string, number][] {
  scene.updateMatrixWorld(true); const out: [string, string, number][] = [];
  for (const q of loose) { if (!CARRIED.test(q.kind) || !q.g.visible) continue; const b = hardBox(q.g); if (b.min.y > 1.7) continue; let near = 9, who = "", least = 9; for (const root of cast) { const arms = root.userData.arms as [O, O] | undefined; if (!arms?.[0]?.sh || !root.visible) continue; const p = V(0, 0, 0).setFromMatrixPosition(arms[0].sh.parent.matrixWorld), d = Math.hypot(Math.max(0, b.min.x - p.x, p.x - b.max.x), Math.max(0, b.min.z - p.z, p.z - b.max.z)); if (d < near) { near = d; who = String(root.userData.who ?? ""); } for (const A of arms) if (A?.sh) least = Math.min(least, b.distanceToPoint(handOf(A))); }
    if (near < 0.75 && least > 0.12) out.push([q.kind, who, least]); }
  return out;
}
