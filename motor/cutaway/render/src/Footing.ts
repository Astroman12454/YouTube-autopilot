/** PISAR DONDE SE PISA Y CABER DONDE SE VA (31-12-2026, vistas cuatro réplicas plano a plano). Quien monta un plano a mano pone a la gente a ojo, y dos cosas se le escapaban siempre:
 *   1. LA TARIMA. El plató del concurso, el estrado de los disfraces, el porche o la acera levantan de 5 a 24 cm; con la persona en el suelo, los zapatos se quedaban dentro y las piernas acababan en dos muñones. Si está de pie sobre
 *      algo así, sube con él (`standOn`).
 *   2. EL TECHO DEL COCHE. Al taxista le salía la coronilla por la chapa. Quien va dentro de un vehículo y no cabe baja un poco y, si hace falta, encoge algo: en una serie el coche se dibuja a la medida de quien va dentro (`underRoof`).
 *  Todo al montar el sitio, una vez, y solo a quien no lleva `y` escrita (1) o va sin piernas (2). */
import * as THREE from "three";
import { headOf } from "./Framing";
import { seenBox, things } from "./SitFit";

type O3 = THREE.Object3D;
const RAY = new THREE.Raycaster(), DOWN = new THREE.Vector3(0, -1, 0), UP = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3();
export const STEP_LOW = 0.05, STEP_TOP = 0.25, ROOF_DROP = 0.28, ROOF_K = [1, 0.95, 0.9, 0.86, 0.82];
/** Lo que se pisa hundiéndose, o no es un suelo. */
const NOFLOOR = /sea|foam|water|tide|pool|pond|puddle|mud|snow|pit\b|hole|bed|sofa|couch|pew|bench|chair|seat|cushion|pillow|blanket|ball|table|trampoline|boat|canoe|raft|leaf|leaves/i;
const VEHICLE = /taxi|\bcab\b|cab_|car_|_car|truck|van\b|_van|bus|limo|cockpit|camper|\brv|rickshaw|golf/i;
const topOf = (o: O3, scene: O3) => { let q = o; while (q.parent && q.parent !== scene) q = q.parent; return q; };
export const actorIn = (g: O3) => { let r: O3 | null = null; g.traverse((o) => { if (!r && o.userData.celActor) r = o; }); return r as O3 | null; };

/** Lo que levanta el suelo en ese punto: llano bajo los dos pies y con sitio alrededor (una caja en el suelo no es una tarima). */
export function stepAt(all: O3[], scene: O3, x: number, z: number, y0 = 0): number {
  const at = (dx: number, dz: number) => { RAY.set(P.set(x + dx, y0 + 0.5, z + dz), DOWN); RAY.near = 0; RAY.far = 0.52; const h = RAY.intersectObjects(all, false)[0]; return h && !NOFLOOR.test(String(topOf(h.object, scene).userData.pieza ?? "")) ? h.point.y - y0 : -9; };
  const H = [at(0, 0.03), at(-0.15, 0.03), at(0.15, 0.03), at(0, -0.1), at(0, 0.16)], lo = Math.min(...H), hi = Math.max(...H); if (lo < STEP_LOW || hi > STEP_TOP || hi - lo > 0.025) return 0;
  const flat = (dx: number, dz: number) => Math.abs(at(dx, dz) - H[0]) < 0.03; return (flat(-0.42, 0.03) && flat(0.42, 0.03)) || (flat(0, -0.34) && flat(0, 0.36)) ? lo : 0;
}
/** A qué altura tiene los pies, tal como está puesto. */
const feetAt = (g: O3): number | null => { let r: O3 | null = null; g.traverse((o) => { if (!r && o.userData.celActor) r = o; }); return r ? (r as O3).getWorldPosition(new THREE.Vector3()).y : null; };
/** Sube a quien está de pie en una tarima. `userData.pisa`: los puntos por los que pasa (KitSets.actor los apunta si nadie ha escrito su altura). */
export function standOn(scene: O3): [string, number][] {
  const L = scene.children.filter((g) => g.visible && Array.isArray(g.userData.pisa)); if (!L.length) return []; scene.updateMatrixWorld(true); const all = things(scene), out: [string, number][] = [];
  for (const g of L) { if (g.userData.alto) { const P = g.userData.pisa as [number, number][], [x, z] = P[P.length - 1], y0 = feetAt(g), up = y0 === null ? 0 : stepAt(all, scene, x, z, y0); if (up >= STEP_LOW) { g.position.y += up - 0.004; g.userData.subido = up; out.push([String(g.userData.quien ?? ""), Math.round(up * 1000) / 1000]); } continue; }
    const H = (g.userData.pisa as [number, number][]).map(([x, z]) => stepAt(all, scene, x, z)), lo = Math.min(...H), hi = Math.max(...H); if (lo < STEP_LOW || hi - lo > 0.03) continue; g.position.y += lo - 0.004; g.userData.subido = lo; out.push([String(g.userData.quien ?? ""), Math.round(lo * 1000) / 1000]); }
  if (out.length) scene.updateMatrixWorld(true); return out;
}
/** Para el ensayo: a quién sin piernas (`"legs": false`) se le ve la cintura cortada, porque nada la tapa desde la cámara: el de la litera de arriba era un busto encima del colchón. Quien está así, sentado y con sus piernas. */
export function waists(scene: O3, c: THREE.PerspectiveCamera): string[] {
  const L: O3[] = []; scene.traverseVisible((o) => { if (o.userData.celActor && o.userData.noLegs && o.userData.rig) L.push(o); }); if (!L.length) return []; const all = things(scene), eye = c.getWorldPosition(new THREE.Vector3()), out: string[] = [];
  for (const r of L) { const q = r.userData.rig as { body: O3; L: { hip: O3 } }, s = r.getWorldScale(new THREE.Vector3()).x; let n = 0; for (const x of [-0.1, 0, 0.1]) { const h = q.body.localToWorld(new THREE.Vector3(x, q.L.hip.position.y, 0.02)), v = h.clone().project(c); if (v.z > 1 || Math.abs(v.x) > 0.95 || v.y > 0.95 || v.y < -0.6 /* lo tapa el subtítulo */) continue; const d = h.clone().sub(eye), D = d.length(); RAY.set(eye, d.normalize()); RAY.near = 0; RAY.far = D - 0.26 * s; if (!RAY.intersectObjects(all, false).length) n++; } if (n > 1) out.push(String(r.userData.quien ?? r.userData.who ?? "?")); }
  return out;
}
/** …y la frente, detrás del parabrisas: por donde lo atravesaba se veía la piel sin el color del cristal, como un parche. */
function behindGlass(scene: O3, g: O3, head: O3, near = 0.1 /* se inclina al hablar */) {
  const B = seenBox(head), c = B.getCenter(new THREE.Vector3()), R = Math.min(B.max.x - B.min.x, B.max.y - B.min.y) / 2; let back = 0;
  scene.traverseVisible((o) => { const m = o as THREE.Mesh, q = m.material as THREE.Material | undefined; if (!m.isMesh || !(m.geometry as THREE.PlaneGeometry).parameters?.width || !q?.transparent || q.opacity > 0.5 || !VEHICLE.test(String(topOf(o, scene).userData.pieza ?? ""))) return;
    const { width: w, height: h } = (m.geometry as THREE.PlaneGeometry).parameters, n = new THREE.Vector3().setFromMatrixColumn(m.matrixWorld, 2).normalize(), p = m.worldToLocal(c.clone()); if (Math.abs(p.x) > w / 2 + 0.1 || Math.abs(p.y) > h / 2 + 0.15 || Math.abs(n.z) < 0.5) return; const d = -p.z * Math.sign(n.z); if (d > -R && d < R + near) back = Math.max(back, (R + 0.1 - d) / Math.abs(n.z)); });
  if (back > 0.01) { let q: O3 = head; while (q.parent && q.parent !== g) q = q.parent; const a = g.rotation.y, d = Math.min(0.35, back) / g.scale.x; q.position.x += d * Math.sin(a); q.position.z -= d * Math.cos(a); g.updateMatrixWorld(true); }   // en su grupo de dentro: el de fuera lo lleva su actuación (KitSets.play)
}
/** El de dentro de su pieza: su altura la escribe la actuación en cada fotograma (el autobús que salta, `play`); su tamaño, no. */
const inside = (g: O3, head: O3): O3 => { let q: O3 = head; while (q.parent && q.parent !== g && !q.parent.userData.encaje) q = q.parent; return q; };
/** Lo encoge `k` (desde sus pies) y lo sube `dy` metros en un grupo intermedio, para que valga en cualquier momento del plano. */
function resize(g: O3, head: O3, k: number, dy: number) { const q = inside(g, head); let w = q.parent as O3; if (!w.userData.encaje) { w = new THREE.Group(); w.userData.encaje = true; g.add(w); w.add(q); } q.scale.multiplyScalar(k); w.position.y += dy / (g.getWorldScale(new THREE.Vector3()).y || 1); g.updateMatrixWorld(true); }
/** Mete bajo el techo a quien va en un vehículo. */
export function underRoof(scene: O3): [string, number, number][] {
  const out: [string, number, number][] = [], L = scene.children.filter((g) => g.visible && g.userData.pieza === "actor"); if (!scene.children.some((o) => VEHICLE.test(String(o.userData.pieza ?? "")))) return out; scene.updateMatrixWorld(true); let all: O3[] | null = null;
  for (const g of L) { const r = actorIn(g); if (!r?.userData.noLegs) continue; const h = headOf(r); if (!h) continue; const B = seenBox(h), c = B.getCenter(new THREE.Vector3()), w = (B.max.x - B.min.x) / 2; all ??= things(scene).filter((o) => VEHICLE.test(String(topOf(o, scene).userData.pieza ?? "")));
    const Y = [[0, 0], [-0.5 * w, 0], [0.5 * w, 0], [0, 0.4 * w], [0, -0.4 * w]].flatMap(([dx, dz]) => { RAY.set(P.set(c.x + dx, c.y - 0.1, c.z + dz), UP); RAY.near = 0; RAY.far = B.max.y - c.y + 0.08; const q = RAY.intersectObjects(all!, false)[0]; return q ? [q.point.y] : []; }); if (Y.length < 2) { behindGlass(scene, g, h, 0.03); continue; }
    const roof = Math.min(...Y) - 0.03, y0 = inside(g, h).getWorldPosition(P).y, top = B.max.y - y0, chin = B.min.y - y0, poke = B.max.y - roof; if (poke < 0.05 || poke > 0.5) { behindGlass(scene, g, h, 0.03); continue; }
    const k = ROOF_K.find((s) => chin - (roof - y0 - s * top + s * chin) <= ROOF_DROP) ?? ROOF_K[ROOF_K.length - 1], dy = roof - y0 - k * top; resize(g, h, k, dy); g.userData.agachado = [dy, k]; behindGlass(scene, g, h); out.push([String(g.userData.quien ?? ""), Math.round(dy * 100) / 100, k]); }
  if (out.length) scene.updateMatrixWorld(true); return out;
}
/** LOS HOMBROS, A LA VISTA (1-1-2027, la gente en coche y en autobús: una cabeza redonda posada en el salpicadero o en la ventanilla). Quien va en un vehículo y solo enseña la cabeza sube hasta que se le ve el cuello de la camisa; si no cabe bajo
 *  el techo, encogen algo todos los que van dentro, igual que en `underRoof`. `eye`: desde dónde se mira. Quien ya los enseña, o tiene la barbilla tapada por otra cosa (el volante, el espejo), se queda como está. */
export const NECK = 0.17, SMALL = 0.84;
export function shoulders(scene: O3, eye: THREE.Vector3): [string, number, number][] {
  type One = { g: O3; h: O3; s: number; chin: number; edge: number; top: number; roof: number; low: boolean }; const out: [string, number, number][] = [], M: One[] = [], L = scene.children.filter((g) => g.visible && g.userData.pieza === "actor"); if (!scene.children.some((o) => VEHICLE.test(String(o.userData.pieza ?? "")))) return out;
  scene.updateMatrixWorld(true); let all: O3[] | null = null; const D = new THREE.Vector3();
  for (const g of L) { const r = actorIn(g); if (!r?.userData.noLegs) continue; const h = headOf(r); if (!h) continue; const s = h.getWorldScale(new THREE.Vector3()).x, c = h.localToWorld(new THREE.Vector3(0, 0.26, 0)), chin = c.y - 0.31 * s; all ??= things(scene).filter((o) => VEHICLE.test(String(topOf(o, scene).userData.pieza ?? "")));
    const rim = (dx: number) => { for (let n = 0; n < 30; n++) { const y = chin + (0.2 - 0.02 * n) * s, l = D.set(c.x + dx * s, y, c.z).sub(eye).length(); RAY.set(eye, D.divideScalar(l)); RAY.near = 0; RAY.far = l - 0.16 * s; if (RAY.intersectObjects(all!, false).length) return n ? y : null; } return -9; }, E = [-0.14, 0, 0.14].map(rim); if (E.some((v) => v === null)) continue;
    const B = seenBox(h), w = (B.max.x - B.min.x) / 2, Y = [-0.5 * w, 0, 0.5 * w].flatMap((dx) => { RAY.set(P.set(c.x + dx, c.y, c.z), UP); RAY.near = 0; RAY.far = 1.5; const q = RAY.intersectObjects(all!, false)[0]; return q ? [q.point.y - 0.04] : []; }), edge = Math.max(...(E as number[])); M.push({ g, h, s, chin, edge, top: B.max.y, roof: Y.length ? Math.min(...Y) : 1e9, low: chin - edge < (NECK - 0.03) * s }); }
  if (!M.some((q) => q.low)) return out; const K = Math.max(SMALL, Math.min(1, ...M.filter((q) => q.low).map((q) => (q.roof - q.edge) / (NECK * q.s + q.top - q.chin))));
  for (const q of M) { if (!q.low && K > 0.99) continue; const tall = K * (q.top - q.chin), y0 = inside(q.g, q.h).getWorldPosition(P).y, to = Math.min(q.edge + Math.max(NECK * K * q.s, q.low ? 0 : K * (q.chin - q.edge)), q.roof - tall); if (q.low && to < q.chin + 0.03) continue;
    const dy = to - (y0 + K * (q.chin - y0)); resize(q.g, q.h, K, dy); q.g.userData.asomado = [dy, K]; behindGlass(scene, q.g, q.h, 0.03); out.push([String(q.g.userData.quien ?? ""), Math.round((to - q.chin) * 100) / 100, Math.round(K * 100) / 100]); }
  if (out.length) scene.updateMatrixWorld(true); return out;
}
type Prop = [string, number, number, number?, Record<string, unknown>?];
/** LO DE ENCIMA DE UNA MESA, ENCIMA (31-12-2026): el sitio lo deja a la altura de la mesa (`y` = su `h`), que es la mitad del tablero, y el cartel «DEFENSE», la tarta o el plato salían hundidos tres centímetros en la madera. */
export function onTables(props: Prop[]): Prop[] {
  const T = props.filter((q) => q[0] === "table"); if (!T.length) return props;
  return props.map((q) => { const o = q[4], y = o?.y; if (typeof y !== "number" || /^(actor|plano|table)$/.test(q[0])) return q;
    const t = T.find((m) => { const v = m[4] ?? {}, a = m[3] ?? 0, dx = q[1] - m[1], dz = q[2] - m[2], h = Number(v.h ?? 0.75); return Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) < Number(v.w ?? 1.4) / 2 + 0.05 && Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) < Number(v.d ?? 0.8) / 2 + 0.05 && y > h - 0.04 && y < h + 0.05; });
    return t ? [q[0], q[1], q[2], q[3] ?? 0, { ...o, y: Number(t[4]?.h ?? 0.75) + 0.0275 }] : q; });
}
/** EN UN BANCO, SENTADO EN EL BANCO (31-12-2026, el taxi y la furgoneta: medios cuerpos clavados encima del asiento, con su sombra suelta en el suelo y hasta la falda asomando por debajo). `"legs": false` se escribió para un plano cerrado; a quien está encima del
 *  asiento se le devuelven las piernas y se le pone en el suelo, y ya se encarga el motor de sentarlo a su medida (SitFit). */
export function onBenches(props: Prop[]): Prop[] {
  const B = props.filter((q) => q[0] === "van_bench" && Number(q[4]?.y ?? 0) > -0.2); if (!B.length) return props;
  return props.map((a) => { const o = a[4]; if (a[0] !== "actor" || !o || o.legs !== false && o.y === undefined) return a; const S = (o.seq ?? []) as Record<string, unknown>[]; if (S.some((v) => v.to || v.y !== undefined) || Math.abs(Number(o.y ?? 0)) > 0.22) return a;
    const b = B.find((q) => { const r = q[3] ?? 0, dx = a[1] - q[1], dz = a[2] - q[2], u = dx * Math.cos(r) - dz * Math.sin(r), v = dx * Math.sin(r) + dz * Math.cos(r); return Math.abs(u) < 1.2 && v > 0.08 && v < 0.7; }); if (!b) return a;
    const { legs: _l, y: _y, ...rest } = o; void _l; void _y; return [a[0], a[1], a[2], a[3] ?? 0, rest]; });
}
/** ENTRE DOS, TOCÁNDOSE (1-1-2027): abrazar, besar, cuchichear, darse la mano… saben dónde está el otro si se les dice (`pair`, `gap`: Gestures.DUO); en 47 planos puestos a mano no se les decía y abrazaban el aire a un palmo. Se busca a quien tiene
 *  delante —hacia donde mira y a su alcance— y se le dice. `reach`: hasta cuántos metros vale para cada gesto. No se toca a quien ya lo lleva escrito, ni al que abraza una cosa sin nadie al lado. */
const poseOf = (q: Prop) => String(((q[4]?.seq as Record<string, unknown>[] | undefined)?.[0] ?? q[4])?.pose ?? "stand");
/** ¿Tira `a` de `b`? De quien no está tirando también, o si tiran el uno del otro, cara a cara (un pulso); los tres que se agarran a la misma mesa, no. */
const tugs = (a: Prop, b: Prop) => poseOf(b) !== "pull" || Math.abs(a[3] ?? 0) > 0.3 && Math.abs(b[3] ?? 0) > 0.3 && Math.sign(a[3] ?? 0) !== Math.sign(b[3] ?? 0);
const REACH: Record<string, number> = { hug: 0.8, kiss: 0.8, handshake: 1.15, high_five: 1.2, whisper: 0.95, pat: 0.95, shake: 0.95, shove: 1.05, pull: 1.15 };
export function pairUp(props: Prop[]): Prop[] {
  const A = props.filter((q) => q[0] === "actor"); if (A.length < 2) return props;
  return props.map((a) => { const o = a[4]; if (a[0] !== "actor" || !o || o.pair !== undefined || o.gap !== undefined || o.paw || o.near !== undefined) return a; const S = o.seq as Record<string, unknown>[] | undefined, ry = a[3] ?? 0;
    const fix = (v: Record<string, unknown>) => { const far = REACH[String(v.pose)]; if (!far || v.pair !== undefined || v.gap !== undefined || v.paw || v.to || v.prop && v.prop !== "none") return v; let best: Prop | null = null, d = far;
      for (const b of A) { const dx = b[1] - a[1], dz = b[2] - a[2], D = Math.hypot(dx, dz); if (b === a || D > d || Math.abs(dx) < 0.22 || Math.abs(dz) > 0.45 || Math.abs(ry) > 0.12 && Math.sign(ry) !== Math.sign(dx) || Math.abs(Number(b[4]?.y ?? 0) - Number(o.y ?? 0)) > 0.25 || v.pose === "pull" && !tugs(a, b)) continue; d = D; best = b; }
      return best ? { ...v, pair: Math.sign(best[1] - a[1]), gap: Math.round(Math.abs(best[1] - a[1]) * 100) / 100, dz: Math.round((best[2] - a[2]) * 100) / 100 } : v; };
    if (S) { const L = S.map(fix); return L.some((v, i) => v !== S[i]) ? [a[0], a[1], a[2], ry, { ...o, seq: L }] : a; } const v = fix(o); return v === o ? a : [a[0], a[1], a[2], ry, v]; });
}
/** UNA MESA, UN MANTEL (31-12-2026): la comida del banquete trae su propia mesa, y encima de otra ya puesta los pliegues de un mantel asomaban a través del otro en forma de campanas. */
export function oneCloth(props: Prop[]): Prop[] {
  const T = props.filter((q) => q[0] === "dine_table"); if (!T.length) return props;
  return props.map((q) => { const t = q[0] === "food_spread" ? T.find((m) => Math.abs(q[1] - m[1]) < Number(m[4]?.w ?? 2.4) / 2 && Math.abs(q[2] - m[2]) < 0.6) : undefined; return t ? [q[0], q[1], q[2], q[3] ?? 0, { ...q[4], bare: true, w: Math.min(Number(q[4]?.w ?? 3.5), Number(t[4]?.w ?? 2.4) + 0.1) }] : q; });
}
/** EN LA CAMA, METIDO EN LA CAMA (31-12-2026: «he wakes up» era un busto con su cinturón plantado encima de la sábana, en cinco sitios). La cama de frente (`bed_front`) sabe tapar a quien va en su `cast`; a quien el sitio pone aparte se le trata
 *  igual: apoyado en la almohada, tapado hasta el pecho y con el bulto de las piernas debajo de la colcha. Solo quien está dentro (detrás del embozo o, sin piernas, en medio); no quien salta encima, pasa andando o está de pie al lado. */
export function tuckBeds(props: Prop[]): Prop[] {
  const beds = props.filter((q) => q[0] === "bed_front" && Math.abs(q[3] ?? 0) < 0.3); if (!beds.length) return props; const inside = new Map<Prop, number[]>(), put = new Map<Prop, Prop>();
  for (const a of props) { if (a[0] !== "actor") continue; const o = a[4] ?? {}, S = (o.seq ?? []) as Record<string, unknown>[]; if (["go", "gox", "rx", "rz", "spin", "hop", "ghost", "rock", "lap"].some((k) => o[k] !== undefined) || S.some((v) => v.to || v.y !== undefined || v.rx !== undefined || v.rz !== undefined || /^(jump|lie|sleep|fall|faceplant)$/.test(String(v.pose)))) continue;
    const b = beds.find((q) => { const w = Number(q[4]?.w ?? 2.4), dx = a[1] - q[1], dz = a[2] - q[2], y = Number(o.y ?? 0) - Number(q[4]?.y ?? 0); return Math.abs(dx) < w / 2 - 0.1 && dz > -0.95 && dz < (o.legs === false ? 0.5 : -0.3) && y > -0.4 && y < 0.5; }); if (!b) continue;
    const y0 = Number(b[4]?.y ?? 0), y = y0 + Math.min(0.12, Math.max(-0.05, Number(o.y ?? 0) - y0)), dz = a[2] - b[2], z = b[2] + (dz < -0.46 && dz > -0.6 ? dz : -0.52), still = (p: unknown) => (p === "sit" ? "stand" : p);
    put.set(a, [a[0], a[1], z, a[3], { ...o, y, ...(o.pose !== undefined ? { pose: still(o.pose) } : {}), ...(o.seq ? { seq: S.map((v) => (v.pose === "sit" ? { ...v, pose: "stand" } : v)) } : {}) }]); (inside.get(b) ?? inside.set(b, []).get(b)!).push(a[1] - b[1]); }
  return props.map((q) => put.get(q) ?? (inside.has(q) ? [q[0], q[1], q[2], q[3], { ...q[4], tucked: inside.get(q) }] as Prop : q));
}
/** DE PIE Y A LA VISTA, CON SUS PIERNAS (31-12-2026: el del dentista era medio cuerpo flotando encima de su sombra). `"legs": false` se escribe cuando el plano iba tan cerca que no se le veían; si luego el cuadro se abre, se ve el corte. Quien está
 *  de pie en el suelo y sin nada delante desde la cámara del sitio las lleva: si no salen en el cuadro, no se nota, y si salen, ahí están. */
export function openLegs(scene: O3): string[] {
  const L = scene.children.filter((g) => g.visible && g.userData.pieza === "actor" && Math.abs(g.position.y) < 0.05); let eye: THREE.Vector3 | null = null, all: O3[] | null = null; const out: string[] = [];
  for (const g of L) { const r = actorIn(g), q = r?.userData.rig as { body: O3; L: { hip: O3 } } | undefined; if (!r?.userData.noLegs || !q?.L?.hip || !r.userData.legs) continue; r.updateWorldMatrix(true, false); const at = P.setFromMatrixPosition(r.matrixWorld), s = r.getWorldScale(new THREE.Vector3()).x; if (Math.abs(at.y) > 0.06 || Math.abs(r.matrixWorld.elements[5]) < 0.9 * s) continue;
    if (!eye) { let f: O3 | null = null; scene.traverse((o) => { if (!f && o.userData.plano) f = o; }); if (!f) return out; const c = f as O3; c.updateWorldMatrix(true, false); eye = new THREE.Vector3(0, 0, Number(c.userData.dist ?? 6)).applyQuaternion(c.getWorldQuaternion(new THREE.Quaternion())).add(new THREE.Vector3().setFromMatrixPosition(c.matrixWorld)); all = things(scene); }
    const free = [0.62, 0.34, 0.08].every((y) => [-0.12, 0.12].every((x) => { const h = r.localToWorld(new THREE.Vector3(x, y, 0.05)), d = h.sub(eye!), D = d.length(); RAY.set(eye!, d.normalize()); RAY.near = 0; RAY.far = D - 0.04 * s; return !RAY.intersectObjects(all!, false).length; })); if (!free) continue;
    r.userData.noLegs = false; (r.userData.legs as { hip: O3 }[]).forEach((l) => { l.hip.visible = true; }); out.push(String(g.userData.quien ?? r.userData.who ?? "?")); }
  return out;
}
