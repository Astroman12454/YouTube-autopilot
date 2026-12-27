import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { buildSeat, fitSeat } from "./Actions3D";
import { has } from "./upgrades";

/**
 * Multitud que hace lo que dice la frase (Luis, 22-12-2026: «se dice que toda la discoteca empezó a bailar y nadie empieza a bailar;
 * son ese tipo de cosas las que nos joden los vídeos»). Campo del beat `"crowd": "<acto>"` o `"<acto>:<n>"`: aparece gente alrededor y
 * detrás del protagonista (nunca delante, nunca encima de un mueble ni de otra persona) haciendo ese acto, mirándole.
 * Actos: dance, cheer, chant, stare, laugh, point, clap, panic, follow (conga detrás de él, manos en los hombros), lift (le llevan en
 * volandas: va tumbado encima de sus manos), sit_around (sentados en sillas alrededor: reuniones, clases) y lineup (rueda de
 * reconocimiento: en fila a sus lados, de frente, con gorra roja como la suya).
 */
/** SENTADOS A LA MESA, SOBRE UN COJÍN (23-12-2026, «la casa equivocada»: con la familia cenando, el jamón, las fuentes y las velas tapaban
 *  la boca y la nariz de quien quedaba detrás; los personajes son cabezones y, sentados, la cara les queda a la altura de lo que hay en
 *  la mesa). Quien se sienta en una silla con mesa a menos de TABLE_NEAR m sube TABLE_BOOST m, y debajo lleva un cojín de ese grosor. */
export const TABLE_BOOST = 0.22, TABLE_NEAR = 1.5;
export const NIB_RATE = 0.16, NIB_SHARE = 0.3, NIB_FOOD = ["cookie", "drumstick", "fry"];   // cada ~6 s, durante ~2 s, con qué
/** SENTADO DE VERDAD (25-12-2026, clase con alumnos): el que se sienta en una silla del sitio tenía la cadera por debajo del asiento (el cuerpo atravesaba la
 *  silla) y, si había mesa, iba sobre un bloque rojo de 22 cm que flotaba cuando la silla se había quitado por estar pegada al protagonista. Ahora los
 *  muslos se apoyan en el asiento, con un cojín fino si hay mesa (la cara queda igual de alta que antes), los pies cuelgan como en los dibujos y, si el
 *  sitio no tiene silla o está quitada, lleva la suya, a su medida. */
export const PAD = 0.1, THIGH = 0.085;
const HIPS = new WeakMap<THREE.Object3D, THREE.Object3D>(), HV = new THREE.Vector3();
/** Centro de la cadera ya sentada; `y` = por debajo de los muslos. */
function underHips(root: THREE.Object3D): THREE.Vector3 | null {
  if (!HIPS.has(root)) root.traverse((o) => { if (!HIPS.has(root) && o.userData.sitHip) HIPS.set(root, o); });
  const h = HIPS.get(root); if (!h?.parent) return null; root.updateWorldMatrix(true, true); h.parent.localToWorld(HV.set(0, h.position.y, h.position.z)); HV.y -= THIGH; return HV;
}
const shown = (o: THREE.Object3D | undefined) => { for (let q: THREE.Object3D | null | undefined = o; q; q = q.parent) if (!q.visible) return false; return !!o; };
export const CROWD_ACTS = ["dance", "cheer", "chant", "stare", "laugh", "point", "clap", "panic", "follow", "lift", "sit_around", "lineup", "vote", "offer", "flee", "sing", "sled", "cry"] as const;
// 23-12-2026 (Luis: «que todo lo que se dice aparezca»): vote = de pie a su alrededor levantando la mano (votaciones, reuniones), offer = de pie
// tendiéndole una taza (le traen chocolate, café…), flee = gritan y salen corriendo hacia los lados (de perfil, nunca de espaldas).
const ACT_BASE: Record<string, string> = { vote: "sit_around", offer: "stare", flee: "panic", sing: "stare", sled: "stare", cry: "stare" };   // sled: le persiguen en trineos a sus lados y detrás (en fila quedaban tapados por él), mirando hacia donde va (23-12-2026)   // sing: coro de pie a su alrededor con el cancionero (23-12-2026)   // votan de pie a su alrededor: sentados a la mesa no se veían las manos

const SKINS = [0xf2c8a0, 0xe0a878, 0xc68a5a, 0x8a5a3a, 0x5a3a24, 0xf6d6b8];
const HAIRS = [0x2a1a10, 0x5a3a1a, 0xc8a060, 0x1d1d22, 0x8a4a2a, 0xd8d8d8];
const TOPS = [0xd6262e, 0x2a6ad6, 0x3a9a4a, 0xffb02a, 0x8a4ac8, 0x2ab8b8, 0xe8508a, 0xf4f4f2, 0x3a3a40, 0x6a8ab8];
const LEGS = [0x2a3a5a, 0x3a3a40, 0x6a7a8a, 0x2a2a2e, 0x5a4a3a];
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const toon = (c: number) => new THREE.MeshToonMaterial({ color: c });

type Body = { g: THREE.Group; torso: THREE.Group; head: THREE.Group; armL: THREE.Group; armR: THREE.Group; legL: THREE.Group; legR: THREE.Group; mouth: THREE.Mesh; chair?: THREE.Group; cushion?: THREE.Mesh; ph: number; h: number };

function person(i: number, cap = false): Body {
  const g = new THREE.Group(), h = 0.92 + 0.16 * rnd(i + 1), ph = rnd(i) * 6.28;
  const top = toon(TOPS[Math.floor(rnd(i + 2) * TOPS.length)]), skin = toon(SKINS[Math.floor(rnd(i + 3) * SKINS.length)]);
  const hairM = toon(HAIRS[Math.floor(rnd(i + 4) * HAIRS.length)]), legM = toon(LEGS[Math.floor(rnd(i + 5) * LEGS.length)]), ink = toon(0x16141c);
  const mk = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, p: THREE.Object3D) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
  const leg = (sx: number) => { const l = new THREE.Group(); l.position.set(sx * 0.1, 0.82, 0); g.add(l);
    mk(new THREE.CapsuleGeometry(0.075, 0.6, 4, 10), legM, 0, -0.4, 0, l); mk(new THREE.BoxGeometry(0.13, 0.08, 0.24), ink, 0, -0.78, 0.04, l); return l; };
  const legL = leg(-1), legR = leg(1);
  const torso = new THREE.Group(); torso.position.y = 0.82; g.add(torso);
  const body = mk(new THREE.CapsuleGeometry(0.19, 0.38, 6, 14), top, 0, 0.3, 0, torso); body.scale.set(1, 1, 0.75);
  const head = new THREE.Group(); head.position.y = 0.78; torso.add(head);
  mk(new THREE.SphereGeometry(0.16, 16, 12), skin, 0, 0, 0, head);
  const hair = mk(new THREE.SphereGeometry(0.165, 14, 8, 0, Math.PI * 2, 0, Math.PI * (0.38 + 0.12 * rnd(i + 6))), hairM, 0, 0.02, -0.01, head); void hair;
  [-1, 1].forEach((s) => mk(new THREE.SphereGeometry(0.022, 8, 6), ink, s * 0.055, 0.03, 0.145, head));
  if (cap) { const red = toon(0xd02a2a); mk(new THREE.SphereGeometry(0.17, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), red, 0, 0.04, -0.005, head); const v = mk(new THREE.BoxGeometry(0.22, 0.025, 0.14), red, 0, 0.05, 0.16, head); void v; }
  const mouth = mk(new THREE.SphereGeometry(0.04, 10, 6), toon(0x431020), 0, -0.06, 0.14, head); mouth.scale.set(1, 0.3, 0.4);
  const arm = (sx: number) => { const a = new THREE.Group(); a.position.set(sx * 0.24, 0.55, 0); torso.add(a);
    mk(new THREE.CapsuleGeometry(0.055, 0.42, 4, 10), top, 0, -0.26, 0, a); mk(new THREE.SphereGeometry(0.06, 10, 8), skin, 0, -0.53, 0, a); return a; };
  const armL = arm(-1), armR = arm(1);
  g.scale.setScalar(h);
  return { g, torso, head, armL, armR, legL, legR, mouth, ph, h };
}

function chairFor(): THREE.Group {
  const c = new THREE.Group(), m = toon(0x3a3a40);
  const box = (w: number, hh: number, d: number, x: number, y: number, z: number) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), m); o.position.set(x, y, z); o.castShadow = true; c.add(o); };
  box(0.48, 0.06, 0.46, 0, 0.46, 0); box(0.48, 0.5, 0.05, 0, 0.74, -0.21); [[-0.2, -0.19], [0.2, -0.19], [-0.2, 0.19], [0.2, 0.19]].forEach(([x, z]) => box(0.04, 0.46, 0.04, x, 0.23, z));
  return c;
}
function sledFor(i: number): THREE.Group {   // trineo de madera con patines curvos y asiento a la altura de una silla (la pose sentada va a 0,46 m)
  const c = new THREE.Group(), wood = toon([0xc0302a, 0x2a6ad6, 0x2e8a4a, 0xd8a03a][i % 4]), run = toon(0x3a3a40);
  const box = (w: number, hh: number, d: number, x: number, y: number, z: number, m: THREE.Material) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), m); o.position.set(x, y, z); o.castShadow = true; c.add(o); return o; };
  box(0.56, 0.06, 1.05, 0, 0.43, 0.08, wood); box(0.56, 0.36, 0.05, 0, 0.62, -0.42, wood); box(0.6, 0.18, 0.05, 0, 0.5, 0.6, wood);
  [-0.26, 0.26].forEach((x) => { box(0.04, 0.03, 1.3, x, 0.03, 0.05, run); const cu = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.02, 6, 12, Math.PI), run); cu.rotation.y = Math.PI / 2; cu.position.set(x, 0.22, 0.7); c.add(cu);
    [-0.3, 0.1, 0.45].forEach((z) => box(0.035, 0.4, 0.035, x, 0.22, z, run)); });
  return c;
}

/** Cajas del escenario con las que la gente no puede chocar (sin suelo, alfombras, paredes lejanas ni lo que vuela). */
function obstacles(scene: THREE.Scene, skip: THREE.Object3D[]): { all: THREE.Box3[]; own: THREE.Box3[] } {
  const out: THREE.Box3[] = [], own: THREE.Box3[] = [], b = new THREE.Box3(), sz = new THREE.Vector3();
  const skipped = (o: THREE.Object3D) => { for (let p: THREE.Object3D | null = o; p; p = p.parent) { if (skip.includes(p) || p.userData.air || !p.visible) return true; } return false; };
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh || skipped(m)) return;
    b.setFromObject(m); if (b.isEmpty()) return; b.getSize(sz);
    if (sz.y < 0.15 || sz.x > 30 || sz.z > 30 || b.min.y > 2.0 || b.max.y < 0.1) return;
    const q = b.clone(); out.push(q);
    // las mallas FUNDIDAS (el zócalo de toda la sala, los marcos de las ventanas en una sola pieza) tienen una caja que ocupa media sala: no son un obstáculo, lo son sus piezas. Con
    // ellas, en los interiores no cabía nadie detrás de él y el grupo acababa a los lados, fuera de cuadro (25-12-2026: «the whole office» y se veían dos)
    if (!m.userData.merged) own.push(q);
  });
  return { all: out, own };
}

export type CrowdObj = { /** quién se nombra en esta frase (−1, nadie): saluda */ setMark: (i: number, at: number) => void; group: THREE.Group; act: string; lift: number; members?: ({ root: THREE.Object3D } | null)[]; update(on: boolean, X: number, Z: number, heading: number, t: number, bt: number, avoid: { x: number; z: number }[], jolt?: number, view?: CrowdView): void };
/** Cómo se ve el plano: `u(x, y, z)` = dónde cae un punto del mundo, de lado a lado (−1…1); `id` cambia cuando cambia el plano. */
export type CrowdView = { id: string; u: (x: number, y: number, z: number) => number };

type Member = { root: THREE.Object3D; after?: (deskY: number | undefined, t: number) => void; pose: (p: any, t: number, open: number, X: number, Z: number) => void };   // eslint-disable-line @typescript-eslint/no-explicit-any
/** Grupos de hasta DETAIL_MAX personas: cada uno es un personaje completo del reparto (cara, peinado, ropa), no un monigote. */
export const DETAIL_MAX = 24;
export const ROWS = { n: 6, z0: 1.5, dz: 0.8, dx: 0.62, half: 1.2, grow: 0.22 };   // filas de gente detrás del protagonista, dentro del encuadre (z0 1,5: a 1,25 quedaban pegados a su espalda)
export const SIDE_R0 = 0.86;
const SHOULDER = 0.86;   // en la misma fila, una cabeza entera de separación: con menos se montaban las caras (24-12-2026)
const PERSON_HALF = 0.34;   // medio ancho de alguien del reparto (la cabeza es lo más ancho)
const HEAD_HALF = 0.46;   // con el pelo y las orejas: lo que tiene que caber para que nadie salga con la cara cortada (27-12-2026)
/** La rueda de reconocimiento: a cuánto se ponen uno de otro. Juntos, tres caben enteros en el cuadro vertical (a 0,95 los de los lados salían partidos por el borde). */
export const LINEUP_DX = 0.84;
const ACT_POSE: Record<string, [string, string[]]> = {   // acto → pose y caras posibles (cada uno la suya)
  dance: ["dance", ["happy", "smug", "happy", "love", "happy"]], cheer: ["cheer", ["happy", "shock", "happy"]], chant: ["cheer", ["happy", "angry"]],
  stare: ["stand", ["shock", "confused", "disgust", "bored"]], laugh: ["laugh", ["happy"]], point: ["point", ["happy", "smug"]],
  clap: ["clap", ["happy", "smug"]], panic: ["panic", ["scared", "shock"]], follow: ["walk", ["happy", "love"]], lift: ["cheer", ["happy", "shock"]],
  sit_around: ["sit", ["bored", "confused", "smug", "bored"]], lineup: ["stand", ["bored", "angry", "confused"]],
  vote: ["sit", ["smug", "angry", "happy"]], offer: ["stand", ["sad", "happy"]], flee: ["run", ["scared", "shock"]], sing: ["stand", ["happy", "love", "happy"]], sled: ["sit", ["angry", "shock", "angry"]],
  cry: ["stand", ["cry", "cry", "sad", "cry"]],   // «everybody is crying»: antes salían celebrándolo (25-12-2026)
};

export function buildCrowd(scene: THREE.Scene, spec: string, skip: THREE.Object3D[], maker?: (i: number, j: number) => Member | null, /** la silla del sitio (Seats.ts) */ chair?: () => THREE.Group): CrowdObj | null {
  const [act0, nTxt, moodTxt] = spec.split(":");   // «acto:cuántos:cara»: la cara del grupo, cuando la historia la pide (25-12-2026: los invitados de una boda salían aburridos)
  if (!(CROWD_ACTS as readonly string[]).includes(act0)) return null;
  const act = ACT_BASE[act0] ?? act0, flee = act0 === "flee";
  // Nunca monigotes (revisión del 23-12-2026: «cheer:30» y «stare:30» en los vídeos de Rocco sacaban maniquíes sin cara al lado del
  // protagonista, porque por encima de DETAIL_MAX se pasaba a figuras simples). Con reparto disponible, el grupo se queda en
  // DETAIL_MAX personas y TODAS son personajes completos; la sensación de multitud la da el sitio (gradas, fondo), no los maniquíes.
  const n0 = Math.max(3, Math.min(40, Number(nTxt) || (act === "lift" ? 8 : act === "follow" ? 10 : act === "sit_around" ? 6 : 16)));
  const n = maker ? Math.min(n0, DETAIL_MAX) : n0;
  const group = new THREE.Group(); group.userData.air = true; group.userData.celExtra = true; scene.add(group);
  const detailed = !!maker && n <= DETAIL_MAX;
  const people = Array.from({ length: n }, (_, i) => { const p = person(i * 7 + act.length, act === "lineup"); if (!detailed) group.add(p.g); if (act === "sit_around") { p.chair = detailed ? chair?.() ?? buildSeat(toon) : chairFor(); group.add(p.chair); } if (act0 === "sled") { p.chair = sledFor(i); group.add(p.chair); } return p; });
  const members = detailed ? Array.from({ length: n }, (_, i) => { const m = maker!(i * 3 + act.length, i); if (m) { m.root.userData.s0 = m.root.scale.x; skip.push(m.root); } return m; }) : [];
  let rooms: THREE.Box3[] = [], solids: THREE.Box3[] = [];
  let boxes: ReturnType<typeof obstacles> | null = null, anchorKey = "", spots: { x: number; z: number; ok: boolean; seat?: boolean; face?: number; table?: boolean; top?: number; chair?: THREE.Object3D; desk?: number }[] = [];
  const PB = new THREE.Box3(), V0 = new THREE.Vector3(), V1 = new THREE.Vector3();
  const RAY = new THREE.Ray(), HIT = new THREE.Vector3();
  let hx = 0, hz = 0;
  const free = (x: number, z: number, r: number, others: { x: number; z: number }[]) => {
    if (rooms.some((rb) => x < rb.min.x + 0.45 || x > rb.max.x - 0.45 || z < rb.min.z + 0.45 || z > rb.max.z - 0.45)) return false;   // dentro de la sala
    PB.set(V0.set(x - r, 0.05, z - r), V1.set(x + r, 1.8, z + r));
    if (solids.some((bx) => bx.intersectsBox(PB))) return false;
    // que se le vea desde él: nada alto (pared, pantalla, estantería) entre él y el sitio; si no, quedaba al otro lado de la pared
    const dx = x - hx, dz = z - hz, d = Math.hypot(dx, dz);
    RAY.origin.set(hx, 1.2, hz); RAY.direction.set(dx / d, 0, dz / d);
    if (solids.some((bx) => bx.max.y - bx.min.y > 1.7 && bx.max.y > 1.9 && RAY.intersectBox(bx, HIT) && HIT.distanceTo(RAY.origin) < d)) return false;
    return !others.some((o) => Math.hypot(o.x - x, o.z - z) < 0.72);
  };
  const seats = (X: number, Z: number, taken: { x: number; z: number }[]) => {   // reunión, clase: en las sillas que ya tiene el sitio (las más cercanas)
      const C = new THREE.Vector3(), SZ = new THREE.Vector3(), BB = new THREE.Box3(), found: { x: number; z: number; f?: number; tab?: boolean; top: number; o: THREE.Object3D }[] = [], tables: { x: number; z: number; y: number }[] = [], S2 = new THREE.Vector3();
      scene.traverse((o) => {   // una silla = grupo pequeño (asiento + respaldo + patas) de ~0,45 × 0,95 m
        if ((o as THREE.Mesh).isMesh || o === group || o.children.length < 4) return;
        for (let q: THREE.Object3D | null = o; q; q = q.parent) if (q.userData.air || skip.includes(q) || !q.visible) return;   // ni personas ni objetos en el aire (las piernas de la gente parecían sillas), ni la silla quitada por estar pegada al protagonista (25-12-2026)
        BB.setFromObject(o); if (BB.isEmpty()) return; BB.getSize(SZ);
        if (SZ.y > 0.7 && SZ.y < 1.2 && BB.min.y < 0.12 && SZ.x > 0.3 && SZ.x < 0.85 && SZ.z > 0.3 && SZ.z < 0.85) { BB.getCenter(C);
          // hacia dónde mira la silla: del respaldo (la pieza más alta) al centro del asiento
          let top: THREE.Object3D | null = null, ty = -1; const PB2 = new THREE.Box3(), BC = new THREE.Vector3();
          o.children.forEach((ch) => { PB2.setFromObject(ch); if (!PB2.isEmpty() && PB2.max.y > ty) { ty = PB2.max.y; top = ch; } });
          let f: number | undefined; if (top) { PB2.setFromObject(top).getCenter(BC); const dx = C.x - BC.x, dz = C.z - BC.z; if (Math.hypot(dx, dz) > 0.08) f = Math.atan2(dx, dz); }
          let sy = 0.49; o.children.forEach((ch) => { PB2.setFromObject(ch); if (PB2.isEmpty()) return; PB2.getSize(S2); if (S2.x > 0.26 && S2.z > 0.26 && S2.y < 0.2 && PB2.max.y > 0.3 && PB2.max.y < 0.72) sy = PB2.max.y; });   // a qué altura tiene el asiento
          let tab = false; for (let q: THREE.Object3D | null = o.parent; q; q = q.parent) if (q.userData.kind === "table") tab = true;   // silla que forma parte de una mesa del decorado
          found.push({ x: C.x, z: C.z, f, tab, top: sy, o }); }
        else if (SZ.y > 0.55 && SZ.y < 0.95 && BB.min.y < 0.12 && Math.max(SZ.x, SZ.z) > 1.0) { BB.getCenter(C); let y = 0, ar = 0; const PB3 = new THREE.Box3(); o.children.forEach((ch) => { PB3.setFromObject(ch); if (PB3.isEmpty()) return; PB3.getSize(S2); if (S2.y < 0.2 && S2.x * S2.z > ar) { ar = S2.x * S2.z; y = PB3.max.y; } }); tables.push({ x: C.x, z: C.z, y: y || 0.75 }); }   // mesa
      });
      found.filter((c) => c.z < Z - 0.3 && Math.hypot(c.x - X, c.z - Z) < 7)
        // primero las sillas del otro lado de la mesa (miran hacia la cámara: se les ve la cara y lo que hacen), luego las de espaldas
        .sort((a, b) => (Math.cos(b.f ?? 0) > 0.3 ? 1 : 0) - (Math.cos(a.f ?? 0) > 0.3 ? 1 : 0) || Math.hypot(a.x - X, a.z - Z) - Math.hypot(b.x - X, b.z - Z))
        .forEach((c) => { if (spots.length >= n || taken.some((o) => Math.hypot(o.x - c.x, o.z - c.z) < 0.4)) return; taken.push(c);
          // sentado mirando a la mesa que tiene al lado, como en una reunión de verdad (Luis, 22-12-2026 09:55: «todos orientados a la mesa,
          // no mirando a cámara: el mundo le acompaña con normalidad»); sin mesa, hacia el centro del grupo
          const tb = tables.filter((tt) => Math.hypot(tt.x - c.x, tt.z - c.z) < 2.6).sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z))[0];
          spots.push({ x: c.x, z: c.z, ok: true, seat: true, top: c.top, chair: c.o, desk: tb?.y ?? (c.tab ? 0.75 : undefined), face: tb ? Math.atan2(tb.x - c.x, tb.z - c.z) : c.f, table: !!c.tab || (!!tb && Math.hypot(tb.x - c.x, tb.z - c.z) < TABLE_NEAR) }); });
  };
  const layout = (X: number, Z: number, avoid: { x: number; z: number }[], view?: CrowdView) => {
    hx = X; hz = Z;
    spots = []; const taken = avoid.map((a) => ({ ...a }));
    // CADA UNO, DONDE SE LE VE (24-12-2026, vídeo real de las palomitas: «a family is staring» y el padre estaba justo detrás de Rocco, con un brazo
    // asomando; a los de la izquierda los cortaba el borde y se quitaban). Las filas iban centradas en él, y él casi nunca está en el centro. Ahora
    // cada sitio se mira con la cámara del plano: dentro del cuadro, sin él ni su pareja delante y sin taparse unos a otros.
    const blk: { u: number; h: number }[] = [], span = (x: number, z: number, m: number) => { const u = view!.u(x, 1.3, z); return { u, h: Math.max(0.02, Math.abs(view!.u(x + m, 1.3, z) - u)) }; };
    const tidy = has("clean_frame"), whole = (q: { u: number; h: number }) => Math.abs(q.u) + (HEAD_HALF / PERSON_HALF) * q.h <= 0.985;
    const seen = (pass: number, x: number, z: number) => { const q = span(x, z, PERSON_HALF); if (tidy && pass < 3 ? !whole(q) : Math.abs(q.u) + 0.85 * q.h > 0.97) return null;
      const over = (b: { u: number; h: number }) => Math.max(0, Math.min(q.u + q.h, b.u + b.h) - Math.max(q.u - q.h, b.u - b.h)) / (2 * q.h);
      return blk.some((b, i) => over(b) > (i <= avoid.length ? [0.22, 0.4, 0.55, 0.55][pass] : [0.4, 0.78, 0.9, 0.9][pass])) ? null : q; };   // tercera vuelta: medio tapados por los de delante, como en cualquier grupo
    if (view) [{ x: X, z: Z }, ...avoid].forEach((a) => blk.push(span(a.x, a.z, 0.5)));
    if (act === "lift") {   // en volandas: debajo de él, en dos filas, pegados
      if (tidy) { const L = Math.min(n, 7); for (let i = 0; i < L; i++) { const back = i >= 3; spots.push({ x: X + (back ? i - 4.5 : i - 1) * (back ? 0.66 : 0.72), z: Z + (back ? -0.52 : 0.2), ok: true }); } return; }   // va tumbado de lado a lo ancho del cuadro: tres delante y cuatro detrás, a los huecos, con las cabezas sin montarse (27-12-2026)
      for (let i = 0; i < n; i++) { const x = X + (i % 4 - 1.5) * 0.48, z = Z + (i < 4 ? -0.32 : 0.32) - 0.1; spots.push({ x, z, ok: true }); }
      return;
    }
    if (act === "follow") return;   // la conga se coloca en cada fotograma detrás de él
    if (act === "lineup") {   // en fila a los dos lados, a su altura, de frente
      for (const inside of view ? [true, false] : [false]) { if (spots.length) break; for (const dz of [-0.1, 0.35, 0.7, -0.6]) {   // la fila a su altura; si choca con el mostrador, un poco más hacia la cámara (nunca delante de él)
        const row: { x: number; z: number }[] = [];
        for (let k = 1; row.length < n && k < 10; k++) for (const sd of [-1, 1]) { const x = X + sd * (tidy ? LINEUP_DX : 0.95) * k, z = Z + dz; if (row.length < n && (!inside || Math.abs(view!.u(x, 1.3, z)) < 0.86 || tidy && k === 1 /* el cuadro se abre hasta los dos de al lado */) && free(x, z, 0.24, [...taken, ...row])) row.push({ x, z }); }
        if (row.length >= Math.min(n, inside ? 2 : 4)) { row.forEach((r) => { taken.push(r); spots.push({ ...r, ok: true }); }); break; }
      } }
      return;
    }
    if (act === "sit_around") { seats(X, Z, taken); const good = new Set(spots.filter((s) => { if (!view) return true; const q = seen(1, s.x, s.z); if (q) blk.push(q); return !!q; })), inView = () => good.size;
      if (tidy && view) spots = spots.filter((s) => { const q = span(s.x, s.z, PERSON_HALF); return good.has(s) || whole(q) || Math.abs(q.u) > 1.35; });   // a quien el borde le parte la cara no se le sienta en ese plano (al que él tapa a medias, sí: «they're ALL at the table»)
      if (inView() >= Math.min(n, 3) || (view && [...good].filter((s) => Math.abs(view.u(s.x, 1.1, s.z)) < 0.85).length >= Math.min(n, 2))) return;   // sentados a su mesa (cena, reunión): cada uno en su sitio, el mismo en todos los planos
      // sillas del sitio fuera de cuadro (clase, 25-12-2026: de seis alumnos se veía a uno, de espaldas): los que falten se sientan en su propia silla detrás de él, donde se les ve
      if (view) { spots = spots.filter((s) => good.has(s) || Math.abs(view.u(s.x, 1.1, s.z)) < 0.97); for (const pass of [0, 1]) for (let row = 0; row < 4 && spots.length < n && inView() < Math.min(n, 5); row++) { const z = Z - 1.35 - row * 0.85;
        for (let i = 0; i < 41 && spots.length < n; i++) { const p = { x: X + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 0.16, z }, q = seen(pass, p.x, p.z); if (!q || taken.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < 0.8) || !free(p.x, p.z, 0.32, taken)) continue; taken.push(p); const sp = { ...p, ok: true }; spots.push(sp); good.add(sp); blk.push(q); } }
        if (inView() >= Math.min(n, 3)) return; } }
    // LA GENTE, DONDE SE VE (23-12-2026, vídeo real del apagón: «fifty angry neighbors» y en plano salían 3). El abanico de ±79° ponía a
    // casi todos a los lados, fuera del encuadre vertical (a su altura el plano mide ~2,5 m de ancho). Primero se llenan filas detrás
    // de él, del centro hacia fuera, dentro del pasillo que ve la cámara (se ensancha hacia el fondo); los que sobren van al abanico.
    if (view && act !== "sit_around") for (const pass of tidy ? [0, 1, 2, 3] : [0, 1, 2]) if (pass < 3 || spots.length < Math.min(n, 3)) for (let row = 0; row < ROWS.n + 2 && spots.length < n; row++) {
      const z = Z - 1.3 - row * 0.62, cand = [...Array(53)].map((_, i) => ({ x: X + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 0.13, z }));   // de cerca de él hacia fuera
      for (const p of cand) { if (spots.length >= n) break; const q = seen(pass, p.x, p.z); if (!q || !pass && taken.some((o) => Math.abs(o.z - p.z) < 0.45 && Math.abs(o.x - p.x) < SHOULDER) || !free(p.x, p.z, 0.26, taken)) continue; taken.push(p); spots.push({ ...p, ok: true }); blk.push(q); }
    }
    // SALA LLENA DE MUEBLES (25-12-2026, comedor, clase y sala de juntas: «the family cheers» y de seis se veía a uno; los demás, fuera del cuadro a los lados): los que no caben de
    // pie, sentados a la mesa o en su pupitre, si ahí se les ve.
    if (view && act !== "sit_around" && spots.length < Math.min(n, 5)) { const had = spots.length; seats(X, Z, taken); const more = spots.slice(had); spots = spots.slice(0, had);
      more.sort((a, b) => Math.abs(view.u(a.x, 1.1, a.z)) - Math.abs(view.u(b.x, 1.1, b.z))).forEach((s) => { const q = seen(1, s.x, s.z); if (q) { blk.push(q); spots.push(s); } }); }
    // CADA UNO EN SU LADO (26-12-2026: Otis y Loretta se cambiaban de sitio entre dos planos de la misma frase): los huecos salen según la cámara, pero el primero del grupo va siempre a su izquierda, el segundo a su derecha…
    { const seat = spots.filter((s) => s.seat), L = spots.filter((s) => !s.seat && s.x < X), R = spots.filter((s) => !s.seat && s.x >= X), out: typeof spots = []; while (L.length || R.length) { const [a, b] = out.length % 2 ? [R, L] : [L, R]; out.push((a.length ? a : b).shift()!); } spots = [...out, ...seat]; }
    if (view && spots.length >= Math.min(n, 3)) return;   // los que ya no caben en el cuadro no se ponen: ni se ven ni se pagan (25-12-2026)
    if (act !== "sit_around") for (let row = 0; row < ROWS.n && spots.length < n; row++) {
      const z = Z - ROWS.z0 - row * ROWS.dz, half = ROWS.half + ROWS.grow * row, off = row % 2 ? ROWS.dx / 2 : 0;
      for (let i = 0; off + i * ROWS.dx <= half && spots.length < n; i++) for (const sd of (off + i * ROWS.dx === 0 ? [1] : [-1, 1])) {
        const x = X + sd * (off + i * ROWS.dx);
        if (Math.abs(x - X) < 0.5 && row < 2) continue;   // justo detrás de él no se le vería
        if (spots.length < n && free(x, z, 0.26, taken)) { taken.push({ x, z }); spots.push({ x, z, ok: true }); }
      }
    }
    const r0 = act === "sit_around" ? 1.7 : 1.9;
    for (let ring = 0; ring < 8 && spots.length < n; ring++) {
      const r = r0 + ring * 0.75, k = Math.max(5, Math.round(r * 2.6));
      for (let j = 0; j < k && spots.length < n; j++) {
        const th = (-1.38 + (2.76 * (j + (ring % 2) * 0.5)) / (k - 1 || 1));   // 0 = justo detrás; ±1,38 = casi al lado
        const x = X + r * Math.sin(th), z = Z - r * Math.cos(th) - 0.2;
        if (z > Z - 0.45) continue;   // nunca delante ni al lado pegado
        if (Math.abs(x - X) < 0.9 && z > Z - 1.4) continue;   // ni pegado detrás de él
        if (!free(x, z, act === "sit_around" ? 0.32 : 0.26, taken)) continue;
        taken.push({ x, z }); spots.push({ x, z, ok: true });
      }
    }
    // sitio pequeño (piso diminuto, baño…): si detrás no cabe casi nadie, también a los lados, un poco por detrás de él (a su altura o delante salían de espaldas a cámara)
    // 23-12-2026 (vídeo real de Costco, «the sample ladies cheer»): a 1 m de él quedaban cortadas por el borde del vertical (a su altura
    // el plano mide ~2,5 m). Empiezan a SIDE_R0 y primero las de más atrás, que son las que caben enteras.
    if (spots.length < Math.min(n, 5)) for (let r = SIDE_R0; r < 4 && spots.length < n; r += 0.5) for (const sd of [-1, 1]) for (const dz of [-1.2, -0.75, -1.7, -0.4]) {
      const x = X + sd * r, z = Z + dz; if (spots.length < n && free(x, z, 0.24, taken)) { taken.push({ x, z }); spots.push({ x, z, ok: true }); } }
    if (spots.length < Math.min(n, 4) && act !== "lineup") seats(X, Z, taken);   // sala llena de muebles: la gente, sentada en las sillas
  };
  const update: CrowdObj["update"] = (on, X, Z, heading, t, bt, avoid, jolt = -1, view) => {
    group.visible = on; if (!on) { members.forEach((m) => { if (m) m.root.visible = false; }); return; }
    if (!boxes) { boxes = obstacles(scene, [group, ...skip]); const S = new THREE.Vector3();
      // la caja de la sala entera (paredes y techo en una pieza) no es un obstáculo: marca por dónde se puede estar
      rooms = boxes.all.filter((bx) => { bx.getSize(S); return S.x > 6 && S.z > 6 && X > bx.min.x && X < bx.max.x && Z > bx.min.z && Z < bx.max.z; });
      solids = boxes.own.filter((bx) => !rooms.includes(bx)); }
    const key = `${Math.round(X * 2)}|${Math.round(Z * 2)}|${view?.id ?? ""}`;
    if (key !== anchorKey) { anchorKey = key; layout(X, Z, avoid, view);
      if (view && has("clean_frame") && !flee && !["follow", "lift", "lineup"].includes(act)) {   // los que se pusieron «donde cupieran», solo si se les ve la cara entera (o si caen del todo fuera)
        const fits = spots.filter((s) => { const u = view.u(s.x, 1.3, s.z), h = Math.abs(view.u(s.x + HEAD_HALF, 1.3, s.z) - u); return Math.abs(u) + h <= 0.99; }); if (fits.length >= Math.min(n, 2)) spots = fits; } }
    const appear = flee ? 1 : Math.min(1, bt / 0.35), ease = appear * appear * (3 - 2 * appear);
    // al que se nombra se le ve: si su sitio cae fuera del plano (o en el borde), se lo cambia al que está mejor puesto (25-12-2026: «and your brother», y el hermano, a la derecha de la pantalla, fuera)
    let turn = spots; if (mark >= 0 && view && act !== "follow" && spots[mark]) { const u = (s: { x: number; z: number }) => Math.abs(view.u(s.x, 1.3, s.z)); const me = spots[mark], hid = spots.some((s, j) => j !== mark && s.ok && s.z > me.z + 0.2 && Math.abs(view.u(s.x, 1.3, s.z) - view.u(me.x, 1.3, me.z)) < 0.36);   /* …o si lo tapa otro que está delante */ if (hid || u(me) > 0.78) { let to = -1, far = 9; spots.forEach((s, j) => { if (j === mark || !s.ok || !!s.seat !== !!me.seat) return; const q = u(s); if (q > 0.32 && q < 0.78 && Math.abs(q - 0.58) < far) { far = Math.abs(q - 0.58); to = j; } }); if (to >= 0) { turn = spots.slice(); [turn[mark], turn[to]] = [turn[to], turn[mark]]; } } }
    people.forEach((p, i) => { const spots = turn;
      let x: number, z: number, ok = true;
      if (act === "follow") {   // conga: en fila detrás, siguiendo hacia donde va él, cada uno con su paso
        // la fila va hacia atrás de por donde viene, pero SIEMPRE hacia el fondo (nunca entre él y la cámara)
        let dx = -Math.sin(heading), dz = -Math.abs(Math.cos(heading)) - 0.45; const L = Math.hypot(dx, dz); dx /= L; dz /= L;
        const back = 0.8 * (i + 1), side = 0.15 * Math.sin(i * 1.7);
        x = X + dx * back - dz * side; z = Z + dz * back + dx * side;
        if (Math.abs(x - X) < 0.75 && z > Z - 0.9) z = Z - 0.9;   // el primero, bien detrás de él
        PB.set(V0.set(x - 0.22, 0.05, z - 0.22), V1.set(x + 0.22, 1.8, z + 0.22)); ok = !solids.some((bx) => bx.intersectsBox(PB));
      } else { const s = spots[i]; if (!s) { p.g.visible = false; if (p.chair) p.chair.visible = false; return; } x = s.x; z = s.z; 
        if (flee) { x += X - hx; z += Z - hz; const go = Math.max(0, bt - 0.25 - 0.06 * (i % 4)), sd = x >= X ? 1 : -1; x += sd * Math.min(1.0, go * 1.0); z -= Math.min(3.2, go * 2.6); } }   // en diagonal hacia el fondo: se alejan sin salirse del plano   // pegados a donde está él ahora y salen corriendo hacia su lado (sin salirse del plano)
      p.g.visible = ok && !detailed; const inSeat = !!spots[i]?.seat && shown(spots[i].chair); if (p.chair) p.chair.visible = ok && (act === "sit_around" || act0 === "sled") && !inSeat;   // la suya, solo si el sitio no tiene (o está quitada)
      const sf = act === "follow" ? undefined : spots[i]?.face;
      // bailando se emparejan (22-12-2026: «que cada uno baile distinto»): el que tiene al lado baila con él, medio girados el uno hacia el
      // otro (nunca de espaldas a cámara); los que se quedan solos bailan hacia Earl
      const pi = act === "dance" ? (i % 2 ? i - 1 : i + 1) : -1, pt = pi >= 0 ? spots[pi] : undefined;
      const lim = act === "dance" ? 0.85 : 1.2;   // bailando el tronco ya gira ±0,42: con más se veía la espalda
      const toHero = Math.atan2(X - x, Z - z), toMate = pt && Math.hypot(pt.x - x, pt.z - z) < 1.8 ? Math.atan2(pt.x - x, pt.z - z) : undefined;
      const face = flee ? (x >= X ? 1 : -1) * 2.2 : act === "follow" || act0 === "sled" ? heading : act === "lineup" ? 0 : act === "lift" && has("clean_frame") ? (Math.abs(x - X) < 0.2 ? 0 : 0.4 * Math.sign(X - x)) : sf ?? Math.max(-lim, Math.min(lim, toMate !== undefined ? toMate : toHero));   // de pie, nunca de espaldas a cámara (los de su lado miraban hacia el fondo)
      const ph = p.ph, sp = 0.9 + 0.25 * Math.sin(ph * 3);
      let y = 0, lean = 0, sway = 0, aL = 0.15, aR = 0.15, fL = 0, fR = 0, legA = 0, mouthO = 0.3;
      if (act === "dance") {
        y = 0.07 * Math.abs(Math.sin(t * 6 * sp + ph)); sway = 0.13 * Math.sin(t * 3 * sp + ph);
        const up = Math.floor(t * 1.1 + ph) % 2; aL = up ? 2.7 + 0.25 * Math.sin(t * 6 + ph) : 0.9; aR = up ? 0.9 : 2.7 + 0.25 * Math.sin(t * 6 + ph); legA = 0.25 * Math.sin(t * 6 * sp + ph); mouthO = 0.8;
      } else if (act === "cheer") { y = 0.1 * Math.max(0, Math.sin(t * 7 + ph)); aL = aR = 2.6 + 0.3 * Math.sin(t * 9 + ph); mouthO = 1.2; }
      else if (act === "chant") { const b = Math.max(0, Math.sin(t * 5.2)); aL = 0.2; aR = 2.0 + 0.8 * b; y = 0.04 * b; mouthO = 0.6 + 0.6 * b; }
      else if (act === "stare") { lean = -0.05; aL = aR = 0.1; mouthO = 0.15; }
      else if (act === "laugh") { lean = 0.22 + 0.06 * Math.sin(t * 15 + ph); fL = -1.15; aL = 0.4; fR = -1.45; aR = 0.2; mouthO = 1.3; }
      else if (act === "point") { fR = -1.5; aR = 0.1; aL = 0.15; mouthO = 0.9; }
      else if (act === "clap") { fL = fR = -1.2; aL = aR = -0.35 + 0.25 * Math.abs(Math.sin(t * 9 + ph)); }
      else if (act === "panic") { aL = 2.2 + 0.9 * Math.sin(t * 13 + ph); aR = 2.2 + 0.9 * Math.sin(t * 11 + ph + 2); y = 0.05 * Math.abs(Math.sin(t * 12 + ph)); mouthO = 1.4; }
      else if (act === "follow") { fL = fR = -1.35; aL = aR = 0.15; y = 0.06 * Math.abs(Math.sin(t * 5 + ph)); sway = 0.16 * Math.sin(t * 2.5 + i * 0.6); legA = 0.3 * Math.sin(t * 5 + i * 0.9); mouthO = 0.8; }
      else if (act === "lift") { aL = aR = 2.95 + 0.08 * Math.sin(t * 6 + ph); y = 0.03 * Math.sin(t * 4 + ph); mouthO = 1.0; }
      else if (act === "sit_around") { fL = fR = -0.6; aL = aR = 0.1; mouthO = 0.2; }
      else if (act === "lineup") { aL = aR = 0.08; lean = 0.02 * Math.sin(t * 1.3 + ph); mouthO = 0.1; }
      const sit = act === "sit_around" || !!spots[i]?.seat || act0 === "sled";
      p.g.position.set(x, y, z); p.g.rotation.set(0, face, 0); p.g.scale.setScalar(p.h * Math.max(0.001, ease * (1 + (flee ? 0 : 0.12) * Math.sin(Math.min(1, bt / 0.5) * Math.PI))));   // aparecen con un rebote
      if (sit && p.chair) { p.chair.position.set(x, 0, z); p.chair.rotation.y = face; p.chair.scale.setScalar(1); }
      p.torso.rotation.set(lean, 0, sway);
      p.armL.rotation.set(fL, 0, -aL); p.armR.rotation.set(fR, 0, aR);
      p.legL.rotation.x = sit ? -1.45 : legA; p.legR.rotation.x = sit ? -1.45 : -legA;
      p.head.rotation.set(act === "stare" ? -0.05 : 0, 0, act === "laugh" ? 0.15 * Math.sin(t * 7 + ph) : 0);
      p.mouth.scale.set(1, 0.25 + 0.45 * Math.min(1.4, mouthO) * (0.7 + 0.3 * Math.abs(Math.sin(t * 8 + ph))), 0.4);
      const boost = sit && spots[i]?.table ? TABLE_BOOST : 0;   // sentado a una mesa: sobre un cojín, para que la comida no le tape la cara
      if (sit) p.g.position.y = 0.46 + boost - 0.82 * p.g.scale.y;   // caderas a la altura del asiento
      if (boost && inSeat) { if (!p.cushion) { p.cushion = new THREE.Mesh(new RoundedBoxGeometry(0.4, PAD, 0.4, 3, 0.045), toon([0xb0202a, 0x2e7a3e, 0xd9a441][i % 3])); p.cushion.castShadow = true; group.add(p.cushion); }
        p.cushion.position.set(x, (spots[i].top ?? 0.49) + PAD / 2, z); p.cushion.rotation.y = face; }
      if (p.cushion) p.cushion.visible = !!boost && ok && inSeat;
      const m = members[i];
      if (m) {   // personaje completo: su pose y su cara, cada uno con su ritmo
        const [pz0, moods] = ACT_POSE[act0] ?? ACT_POSE[act] ?? ["stand", ["neutral"]], seated = sit, pz = act === "lift" && has("clean_frame") ? "hands_up" : pz0;   // lo llevan ellos: las dos manos arriba
        // el grupo se sobresalta con lo gordo que le pasa a él (caída, grito, golpe, lo que cae, un «take»): respingo y cara de susto,
        // cada uno con su retraso, y vuelve a lo suyo (22-12-2026: el mundo le acompaña)
        const jd = 0.08 + 0.05 * (i % 5), ju = jolt >= 0 ? (jolt - jd) / 1.3 : -1, jumpy = ju > 0 && ju < 1 && act !== "lift" && act !== "panic";
        const named = i === mark && !seated && !jumpy && ["stare", "point", "clap", "cheer", "laugh", "lineup"].includes(act) && markT < 1.9;   // al que se nombra («your mom») saluda: así se sabe quién es aunque la flecha no quepa debajo del titular (25-12-2026)
        const mood = jumpy ? (i % 3 === 0 ? "scared" : "shock") : moodTxt || moods[(i * 7 + 3) % moods.length];
        m.root.visible = ok;
        // vida entre ellos (22-12-2026): a ratos cada uno mira lo suyo, a ratos le mira a él y a ratos charla con el de al lado (gira la cabeza,
        // uno habla y el otro asiente), cada uno con su propio reloj: nunca todos a la vez
        let lookYaw: number | undefined, lookW = 0, chatOpen = 0;
        if (ok && !jumpy && act !== "follow" && act !== "lift" && act !== "lineup" && act !== "panic") {
          const per = 2.4 + 0.9 * ((i * 0.61) % 1), u = (t + i * 1.37) / per, sg = Math.floor(u), fr = u - sg;
          const hsh = (() => { const v = Math.sin((i + 1) * 12.9898 + sg * 78.233) * 43758.5453; return v - Math.floor(v); })();
          const w = Math.max(0, Math.min(1, fr / 0.18, (1 - fr) / 0.18)), wE = w * w * (3 - 2 * w);
          let nb: { x: number; z: number } | undefined, nd = 1.7;
          spots.forEach((o, j) => { if (j === i || !o) return; const d = Math.hypot(o.x - x, o.z - z); if (d < nd) { nd = d; nb = o; } });
          if (hsh < 0.3) { lookYaw = Math.atan2(X - x, Z - z); lookW = wE; }
          else if (hsh < 0.62 && nb) { lookYaw = Math.atan2(nb.x - x, nb.z - z); lookW = wE * Math.max(0.3, Math.min(1, (nd - 0.7) / 0.5));   /* a un palmo no se giran del todo: las dos caras se montaban y parecía un beso */ if (sg % 2 === i % 2) chatOpen = wE * (0.25 + 0.45 * Math.abs(Math.sin(t * 9.5 + i * 2.1))); }
        }
        if (ok) {
          // sentados a la mesa, de vez en cuando alguno pica algo (30 mejoras, n.º 13): cada uno a su ritmo, nunca todos a la vez
          const nib = seated && !!boost && !jumpy && ((t * NIB_RATE + i * 0.37) % 1) < NIB_SHARE;
          m.pose({ lookYaw, lookW, nth: named ? 0 : i, vs: 1, mute: true, /* con los dos brazos: a media distancia, una mano a la altura de la cara no se ve */ fx: 0.5, pose: seated ? "sit" : jumpy ? "recoil" : named ? "wave" : pz, mood: named ? "happy" : mood, bt: named ? markT : nib ? ((t * NIB_RATE + i * 0.37) % 1) / NIB_RATE : bt + 0.13 * i, nib, prop: nib ? NIB_FOOD[i % NIB_FOOD.length] : undefined, turn: face, fixed: sf !== undefined, from: "stand", heading: act === "follow" ? heading : undefined,
            dist: act === "follow" ? t * 1.3 + i * 0.4 : undefined }, t + i * 0.37, act === "chant" || act === "cheer" || act === "laugh" ? 0.5 + 0.5 * Math.abs(Math.sin(t * 7 + i)) : chatOpen, x, z);
          const s0 = m.root.userData.s0 as number;
          if (seated) { m.root.scale.setScalar(s0); const u = underHips(m.root), s = spots[i];
            if (u && inSeat && s) { m.root.position.x += s.x + 0.05 * Math.sin(face) - u.x; m.root.position.z += s.z + 0.05 * Math.cos(face) - u.z; m.root.position.y += (s.top ?? 0.49) + (boost ? PAD : 0) - u.y; m.after?.(boost && s.desk ? s.desk : (s.top ?? 0.49) + (boost ? PAD : 0) + 2 * THIGH, t + i * 0.37); }
            else { m.root.position.z += -0.06 * Math.cos(face); if (p.chair && act0 !== "sled") fitSeat(p.chair, m.root); if (u) m.after?.(u.y + 2 * THIGH, t + i * 0.37); } }
          m.root.scale.setScalar(s0 * Math.max(0.001, ease * (1 + (flee ? 0 : 0.1) * Math.sin(Math.min(1, bt / 0.5) * Math.PI))));
        }
      }
    });
  };
  let mark = -1, markT = 9;
  return { group, act: act0, lift: act === "lift" ? (has("clean_frame") ? 1.5 : 1.85) : 0, update, members, /** quién se nombra en esta frase (−1, nadie) */ setMark: (i: number, at: number) => { mark = i; markT = at; } };
}
