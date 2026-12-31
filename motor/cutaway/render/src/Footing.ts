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
/** Sube a quien está de pie en una tarima. `userData.pisa`: los puntos por los que pasa (KitSets.actor los apunta si nadie ha escrito su altura). */
export function standOn(scene: O3): [string, number][] {
  const L = scene.children.filter((g) => g.visible && Array.isArray(g.userData.pisa)); if (!L.length) return []; scene.updateMatrixWorld(true); const all = things(scene), out: [string, number][] = [];
  for (const g of L) { const H = (g.userData.pisa as [number, number][]).map(([x, z]) => stepAt(all, scene, x, z)), lo = Math.min(...H), hi = Math.max(...H); if (lo < STEP_LOW || hi - lo > 0.03) continue; g.position.y += lo - 0.004; g.userData.subido = lo; out.push([String(g.userData.quien ?? ""), Math.round(lo * 1000) / 1000]); }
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
/** Mete bajo el techo a quien va en un vehículo. */
export function underRoof(scene: O3): [string, number, number][] {
  const out: [string, number, number][] = [], L = scene.children.filter((g) => g.visible && g.userData.pieza === "actor"); if (!scene.children.some((o) => VEHICLE.test(String(o.userData.pieza ?? "")))) return out; scene.updateMatrixWorld(true); let all: O3[] | null = null;
  for (const g of L) { const r = actorIn(g); if (!r?.userData.noLegs) continue; const h = headOf(r); if (!h) continue; const B = seenBox(h), c = B.getCenter(new THREE.Vector3()), w = (B.max.x - B.min.x) / 2; all ??= things(scene).filter((o) => VEHICLE.test(String(topOf(o, scene).userData.pieza ?? "")));
    const Y = [[0, 0], [-0.5 * w, 0], [0.5 * w, 0], [0, 0.4 * w], [0, -0.4 * w]].flatMap(([dx, dz]) => { RAY.set(P.set(c.x + dx, c.y - 0.1, c.z + dz), UP); RAY.near = 0; RAY.far = B.max.y - c.y + 0.08; const q = RAY.intersectObjects(all!, false)[0]; return q ? [q.point.y] : []; }); if (Y.length < 2) { behindGlass(scene, g, h, 0.03); continue; }
    const roof = Math.min(...Y) - 0.03, y0 = g.position.y, top = B.max.y - y0, chin = B.min.y - y0, poke = B.max.y - roof; if (poke < 0.05 || poke > 0.5) { behindGlass(scene, g, h, 0.03); continue; }
    const k = ROOF_K.find((s) => chin - (roof - y0 - s * top + s * chin) <= ROOF_DROP) ?? ROOF_K[ROOF_K.length - 1], dy = roof - y0 - k * top; g.scale.multiplyScalar(k); g.position.y += dy; g.userData.agachado = [dy, k]; g.updateMatrixWorld(true); behindGlass(scene, g, h); out.push([String(g.userData.quien ?? ""), Math.round(dy * 100) / 100, k]); }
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
