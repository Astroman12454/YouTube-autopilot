/** LO QUE NO TOCA LO QUE DEBERÍA (29-12-2026, Luis: «mete todas»): cuerpos en el aire, manos que no llegan a lo que llevan y superficies pegadas una a otra que parpadean. Solo en el ensayo (Ensayo.ts):
 *  no cambia nada del dibujo. La idea de mirar los contactos y los planos repetidos antes de dibujar es de Emp021/cabron-shorts (`plan/touch_check.mjs`, `core/sameplace.ts`, MIT); el código es propio. */
import * as THREE from "three";
import type { BodyParts } from "./Body";
import { headOf } from "./Framing";
import { HANDS } from "./Limbs";
import { lowest } from "./Spills";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), n3 = (v: number) => Math.round(v * 1e3) / 1e3, RAY = new THREE.Raycaster(), DOWN = V(0, -1, 0);
const solid = (m: THREE.Mesh) => { const q = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.Material & { opacity: number }; return !!m.geometry?.attributes?.position && !!q && q.visible !== false && !(q.transparent && q.opacity < 0.9) && q.side !== THREE.BackSide; };
/** Las mallas a la vista que no son de `skip`. */
function meshes(scene: THREE.Object3D, skip: THREE.Object3D[]): THREE.Mesh[] { const L: THREE.Mesh[] = []; const walk = (o: THREE.Object3D) => { if (!o.visible || skip.includes(o) || (o as THREE.Sprite).isSprite) return; const m = o as THREE.Mesh; if (m.isMesh && solid(m)) L.push(m); o.children.forEach(walk); }; walk(scene); return L; }
type Who = { n: string; pose?: string; root: THREE.Object3D };
const visible = (o: THREE.Object3D) => { for (let q: THREE.Object3D | null = o; q; q = q.parent) if (!q.visible) return false; return true; };

/** Gestos que despegan los pies del suelo a propósito. */
const HOPS = new Set(["jump", "dance", "cheer", "run", "walk", "fall", "climb", "hang", "panic", "sneak", "spin", "fly", "celebrate", "slip", "trip", "dive", "throw", "scream", "look", "shiver"]);
/** [quién, gesto, metros de aire entre su punto más bajo y lo primero que tiene debajo]. */
export function floating(scene: THREE.Object3D, who: Who[], all: THREE.Object3D[], c: THREE.PerspectiveCamera): [string, string, number][] | undefined {
  const out: [string, string, number][] = []; let L: THREE.Mesh[] | null = null;
  for (const a of who) { let r: THREE.Object3D | null = null; a.root.traverse((o) => { if (!r && o.userData.rig && visible(o)) r = o; }); const o = r as THREE.Object3D | null; if (!o) continue; const q = o.userData.rig as BodyParts, low = lowest(q); if (!(low < 1e6) || !q.L.hip.visible) continue;
    const y = o.localToWorld(V(0, low, 0)).y; if (y < 0.05) continue;   // a ras de suelo
    if (HOPS.has(String(o.userData.doing ?? ""))) continue; L ??= meshes(scene, all); let top = 0; const S = q.L.hip.position.y + q.L.knee.position.y;
    const foot = q.L.knee.localToWorld(V(0, -S, 0.03)), at = foot.clone().project(c); if (Math.abs(at.x) > 1 || Math.abs(at.y) > 1 || at.z > 1) continue;   // solo si se le ven los pies: detrás de una almena da igual en qué se apoye
    { const eye = c.getWorldPosition(V()), d = foot.clone().sub(eye), len = d.length(); RAY.set(eye, d.normalize()); RAY.far = len - 0.15; if (RAY.intersectObjects(L, false).length) continue; }
    for (const p of [q.L.knee.localToWorld(V(0, -S, 0.03)), q.R.knee.localToWorld(V(0, -S, 0.03)), q.body.localToWorld(V(0, q.L.hip.position.y, 0)), q.torso.localToWorld(V(0, 0.4, 0))]) { RAY.set(p.setY(Math.max(p.y, y) + 0.12), DOWN); RAY.far = 6; const h = RAY.intersectObjects(L, false).find((k) => k.point.y < y + 0.1); if (h) top = Math.max(top, h.point.y); }
    if (y - top > 0.05) out.push([a.n, String(o.userData.doing ?? a.pose ?? ""), n3(y - top)]); }
  return out.length ? out : undefined;
}

/** [quién, qué lleva, metros entre la mano y el objeto]: lo que cuelga de una mano y no lo toca. */
export function unheld(who: Who[]): [string, string, number][] | undefined {
  const out: [string, string, number][] = [], P = V(), B = new THREE.Box3(), one = new THREE.Box3();
  for (const a of who) a.root.traverse((o) => { if (!o.userData.propName || !o.parent || !visible(o) || ((o.userData.floorK as number) || 0) > 0 || o.userData.waits || o.userData.fed) return; const h = o.parent.children.find((c) => HANDS.has(c)); if (!h || !h.visible) return;
    const inv = o.matrixWorld.clone().invert(); B.makeEmpty(); o.traverse((m) => { const q = m as THREE.Mesh; if (!q.isMesh || !q.visible || q.userData.blob || q.userData.steam !== undefined || q.userData.crumb !== undefined || q.userData.splash !== undefined || !solid(q)) return; if (!q.geometry.boundingBox) q.geometry.computeBoundingBox(); B.union(one.copy(q.geometry.boundingBox!).applyMatrix4(q.matrixWorld.clone().premultiply(inv))); }); if (B.isEmpty()) return;
    const d = B.distanceToPoint(P.set(0, -0.06, -0.03).applyMatrix4(h.matrixWorld).applyMatrix4(inv)) * o.getWorldScale(V()).x; if (d > 0.1) out.push([a.n, String(o.userData.propName), n3(d)]); });
  return out.length ? out : undefined;
}

const nameOf = (o: THREE.Object3D) => { for (let q: THREE.Object3D | null = o; q; q = q.parent) { const s = q.userData.pieza ?? q.userData.kind ?? q.userData.propName ?? (q.name || undefined); if (s) return String(s); } return (o as THREE.Mesh).geometry.type.replace("Geometry", ""); };
/** MANO QUE ASOMA POR DONDE NO PUEDE (2-1-2027: riéndose dentro del autobús, la mano de Rocco salía por la chapa durante el último segundo del vídeo, y en las hojas de planos no se veía): entre su codo y su mano hay una superficie de
 *  otra cosa y la mano se ve. Si se ven los dos (el brazo cruza el marco de la puerta), tiene que salir un palmo por el otro lado: una mano apoyada no cuenta. [quién, por dónde, metros que asoma]. */
export function pokes(scene: THREE.Object3D, who: Who[], all: THREE.Object3D[], c: THREE.PerspectiveCamera): [string, string, number][] | undefined {
  const out: [string, string, number][] = [], eye = c.getWorldPosition(V()); let L: THREE.Mesh[] | null = null; const cast = (p: THREE.Vector3, d: THREE.Vector3, far: number) => { RAY.set(p, d); RAY.far = far; const h = RAY.intersectObjects(L ??= meshes(scene, all), false)[0]; RAY.far = Infinity; return h; };
  const seen = (p: THREE.Vector3) => { const d = p.clone().sub(eye), n = d.length(); return !cast(eye, d.normalize(), n - 0.05); };
  for (const a of who) a.root.traverse((o) => { const arms = o.userData.arms as ({ el?: THREE.Object3D } | undefined)[] | undefined; if (!arms || !visible(o)) return;
    for (const q of arms) { const h = q?.el?.children.find((m) => HANDS.has(m)); if (!q?.el || !h || !visible(h) || q.el.userData.held) continue; const H = h.localToWorld(V(0, -0.06, 0)), E = q.el.getWorldPosition(V()), at = H.clone().project(c); if (Math.abs(at.x) > 1 || Math.abs(at.y) > 1 || at.z > 1) continue;
      const d = H.clone().sub(E), n = d.length(); d.normalize(); const k = cast(E, d, n) ?? cast(H, d.clone().negate(), n); if (!k || !seen(H)) continue; const m = k.point.distanceTo(H); if (m > (seen(E) ? 0.09 : 0.03)) out.push([a.n, nameOf(k.object), n3(m)]); } });
  return out.length ? out : undefined;
}

/** CABEZA METIDA EN ALGO (2-1-2027, dos vídeos el mismo día: al abrirse la puerta, la hoja cruzaba a quien esperaba pegado a ella y se le veía la cara a través de la puerta cerrada, cinco fotogramas). Tres rayos de lado a lado por el
 *  centro de la cabeza, en los dos sentidos: lo macizo del sitio que pase por dentro. [quién, en qué, metros desde el centro]. */
const AXES = [V(1, 0, 0), V(0, 1, 0), V(0, 0, 1)].flatMap((d) => [d, d.clone().negate()]);
export function inHead(scene: THREE.Object3D, who: Who[], all: THREE.Object3D[], c: THREE.PerspectiveCamera): [string, string, number][] | undefined {
  const out: [string, string, number][] = [], P = V(), B = new THREE.Sphere(), one = new THREE.Sphere(); let L: THREE.Mesh[] | null = null;
  for (const a of who) { const h = headOf(a.root); if (!h || !visible(h)) continue; const C = h.localToWorld(V(0, 0.26, 0)), r = 0.17 * h.getWorldScale(V()).x, at = P.copy(C).project(c); if (Math.abs(at.x) > 1 || Math.abs(at.y) > 1 || at.z > 1) continue;
    B.set(C, r); const near = (L ??= meshes(scene, all)).filter((m) => { if ((m as THREE.InstancedMesh).isInstancedMesh) return true; if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); return one.copy(m.geometry.boundingSphere!).applyMatrix4(m.matrixWorld).intersectsSphere(B); }); if (!near.length) continue; const worst = new Map<string, number>();
    for (const d of AXES) { RAY.set(P.copy(C).addScaledVector(d, -r), d); RAY.far = 2 * r; for (const k of RAY.intersectObjects(near, false)) { const n = nameOf(k.object), m = k.point.distanceTo(C); if (m < (worst.get(n) ?? 1e9)) worst.set(n, m); } } RAY.far = Infinity; worst.forEach((m, n) => out.push([a.n, n, n3(m)])); }
  return out.length ? out : undefined;
}

/** PARPADEO: dos caras de distinto color en el mismo sitio (menos de 1,5 mm entre una y otra), mirando a la cámara. La tarjeta gráfica pinta a ratos una y a ratos la otra. [de qué, con qué, tanto por ciento del cuadro]. */
export function flicker(scene: THREE.Object3D, c: THREE.PerspectiveCamera, skip: THREE.Object3D[]): [string, string, number][] | undefined {
  const L = meshes(scene, skip).filter((m) => !(m as THREE.InstancedMesh).isInstancedMesh && !(m as unknown as { isSkinnedMesh?: boolean }).isSkinnedMesh), acc = new Map<string, number>(), NX = 7, NY = 12, u = new THREE.Vector2();
  const off = (m: THREE.Mesh) => { const q = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.Material; return q.polygonOffset || !q.depthTest || !q.depthWrite || m.renderOrder !== 0; };
  const ink = (h: THREE.Intersection) => { const m = h.object as THREE.Mesh, a = m.geometry.attributes.color, q = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.MeshBasicMaterial, k = q.color ? q.color.clone() : new THREE.Color(1, 1, 1); if (a && q.vertexColors && h.face) k.multiply(new THREE.Color().fromBufferAttribute(a, h.face.a)); return k; };
  for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) { RAY.setFromCamera(u.set(((i + 0.5) / NX) * 2 - 1, ((j + 0.5) / NY) * 2 - 1), c); RAY.far = 40; const H = RAY.intersectObjects(L, false).slice(0, 4).filter((h) => h.face && h.face.normal.clone().transformDirection(h.object.matrixWorld).dot(RAY.ray.direction) < -0.05);
    if (H.length < 2) continue; const [a, b] = H, na = a.face!.normal.clone().transformDirection(a.object.matrixWorld), nb = b.face!.normal.clone().transformDirection(b.object.matrixWorld); if (na.dot(nb) < 0.999 || Math.abs(b.point.clone().sub(a.point).dot(na)) > 0.0015 || off(a.object as THREE.Mesh) || off(b.object as THREE.Mesh)) continue;
    const A = ink(a), C = ink(b); if (Math.abs(A.r - C.r) + Math.abs(A.g - C.g) + Math.abs(A.b - C.b) < 0.06) continue; const k = `${nameOf(a.object)}|${nameOf(b.object)}`; acc.set(k, (acc.get(k) ?? 0) + 1); }
  RAY.far = Infinity; return acc.size ? [...acc].map(([k, n]) => [...k.split("|"), Math.round((100 * n) / (NX * NY))] as [string, string, number]) : undefined;
}
