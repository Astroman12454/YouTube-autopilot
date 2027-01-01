/** QUÉ SE VE Y QUÉ QUEDA TAPADO (27-12-2026), con rayos desde la cámara: de cada cara, los ojos, la nariz y la boca; de cada letrero o dibujo, una cuadrícula. Lo usan el ensayo (Ensayo.veiled) y el encuadre de
 *  los planos puestos a mano: a nadie se le junta con los demás si con eso tapa una cara o un cartel, o si él mismo queda detrás de algo (la mariposa delante del ojo, el mando encima del «2019»). */
import * as THREE from "three";
import { headOf } from "./Framing";

/** Ojos, nariz y boca, en las medidas de la cabeza. */
export const FACE_PTS: [number, number, number][] = [[-0.13, 0.32, 0.36], [0.13, 0.32, 0.36], [0, 0.22, 0.42], [-0.09, 0.08, 0.35], [0, 0.07, 0.37], [0.09, 0.08, 0.35]];
/** Todo lo que se dibuja y no deja ver lo de detrás. */
export function solids(scene: THREE.Object3D): THREE.Mesh[] {
  const all: THREE.Mesh[] = [], walk = (o: THREE.Object3D) => { if (!o.visible) return; const m = o as THREE.Mesh; if (m.isMesh && m.geometry?.attributes?.position) { const q = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.Material; if (q.visible && q.colorWrite !== false && q.side !== THREE.BackSide && !(q.transparent && q.opacity < 0.5) && !m.userData.glass) all.push(m); } o.children.forEach(walk); };
  walk(scene); return all;
}
export const topOf = (o: THREE.Object3D, scene: THREE.Object3D) => { let q = o; while (q.parent && q.parent !== scene) q = q.parent; return q; };
/** Y el borde de la cara: las mejillas y las sienes. */
const EDGE_PTS: [number, number, number][] = [[-0.33, 0.18, 0.12], [0.33, 0.18, 0.12], [-0.27, 0.42, 0.18], [0.27, 0.42, 0.18]], FACE_ALL = [...FACE_PTS, ...EDGE_PTS];
const RAY = new THREE.Raycaster(), D = new THREE.Vector3();
/** Lo primero que hay entre la cámara y ese punto (menos lo que diga `skip`), si es que hay algo. */
export function between(c: THREE.PerspectiveCamera, p: THREE.Vector3, all: THREE.Mesh[], skip: (o: THREE.Object3D) => boolean, slack = 0.04): THREE.Object3D | null {
  D.copy(p).sub(c.position); const d = D.length(); RAY.set(c.position, D.normalize()); RAY.near = c.near; RAY.far = d - slack; return RAY.intersectObjects(all, false).find((q) => !skip(q.object))?.object ?? null;
}
/** Qué parte se ve de cada cara (`c` + id) y de cada letrero (`t` + id): 0 tapado, 1 a la vista. */
export function sights(scene: THREE.Object3D, c: THREE.PerspectiveCamera, folk: THREE.Object3D[]): Map<string, number> {
  const all = solids(scene), out = new Map<string, number>(), P = new THREE.Vector3(), S = new THREE.Vector3(), R = new THREE.Vector3(1, 0, 0).applyQuaternion(c.quaternion), inside = (o: THREE.Object3D, top: THREE.Object3D) => { for (let q: THREE.Object3D | null = o; q; q = q.parent) if (q === top) return true; return false; };
  for (const g of folk) { const h = headOf(g); if (!h) continue; let n = 0; for (const l of FACE_ALL) if (!between(c, P.set(...l).applyMatrix4(h.matrixWorld), all, (o) => inside(o, g))) n++; out.set(`c${g.id}`, n / FACE_ALL.length); }
  // lo escrito y lo dibujado en plano (carteles, pantallas, calendarios, pósteres): una cuadrícula de puntos; ni lo que es de alguien (la camiseta, lo que lleva en la mano) ni lo que apenas se ve
  const walk = (o: THREE.Object3D) => { if (!o.visible || folk.includes(o)) return; const m = o as THREE.Mesh, g = m.geometry as THREE.PlaneGeometry | undefined, a = o.userData.ancho as [string, number] | undefined, plane = m.isMesh && g?.type === "PlaneGeometry" && !!(m.material as THREE.MeshBasicMaterial).map ? [g.parameters.width, g.parameters.height] : null;
    if (a?.[0] && a[1] > 0 || plane) { const w = plane?.[0] ?? a![1], h = plane?.[1] ?? 0, q = P.setFromMatrixPosition(o.matrixWorld).clone(), v = q.clone().project(c), px = Math.abs(q.clone().addScaledVector(R, w * S.setFromMatrixScale(o.matrixWorld).x).project(c).x - v.x) * 540;
      if (v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1 && px > 70 && px < 2200) { const top = topOf(o, scene), rows = plane ? [-0.36, -0.12, 0.12, 0.36] : [0], cols = plane ? [-0.36, -0.12, 0.12, 0.36] : [-0.48, -0.36, -0.24, -0.12, 0, 0.12, 0.24, 0.36, 0.48]; let n = 0; for (const y of rows) for (const x of cols) if (!between(c, P.set(x * w, y * h, 0).applyMatrix4(o.matrixWorld), all, (k) => inside(k, top))) n++; out.set(`t${o.id}`, n / (rows.length * cols.length)); } } o.children.forEach(walk); };
  scene.children.forEach(walk); return out;
}
/** ¿Alguien o algo se ve peor que antes? */
export const worse = (a: Map<string, number>, b: Map<string, number>, slack = 0.1) => [...a].some(([k, v]) => (b.get(k) ?? 1) < v - slack);

/** LOS REFLEJOS DEL CRISTAL, NUNCA SOBRE UNA CARA (1-1-2027, «The taxi never stops»: las dos rayas blancas del parabrisas cruzaban la cabeza de Earl y parecía que llevaba una escafandra). Se decide una vez por plano, en los mismos
 *  momentos que el encuadre: si en alguno caen delante de alguien, ese cristal se queda sin rayas. Devuelve cuáles. */
export function glareOn(scene: THREE.Object3D, c: THREE.PerspectiveCamera, T: number[], at: (u: number) => void, folk: () => THREE.Object3D[], spot: (c: THREE.PerspectiveCamera, o: THREE.Object3D) => { u: number; v: number; r: number } | null): THREE.Object3D[] {
  const G: THREE.Mesh[] = []; scene.traverse((o) => { if (o.userData.brillo && o.visible) G.push(o as THREE.Mesh); }); if (!G.length) return []; const bad = new Set<THREE.Object3D>(), P = new THREE.Vector3(), tall = 1080 / 1920;
  for (const u of T) { at(u); const F = folk().map((o) => ({ s: spot(c, o), d: o.getWorldPosition(new THREE.Vector3()).distanceTo(c.position) })).filter((q) => q.s); if (!F.length) continue;
    for (const m of G) { if (bad.has(m)) continue; m.updateWorldMatrix(true, false); if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox!, d = P.setFromMatrixPosition(m.matrixWorld).distanceTo(c.position);
      // a lo largo de la raya, cinco puntos: la caja de una raya inclinada ocupa mucho más que ella
      const L = [0, 0.25, 0.5, 0.75, 1].map((k) => { const v = new THREE.Vector3((b.min.x + b.max.x) / 2, b.min.y + (b.max.y - b.min.y) * k, 0); if (b.max.x - b.min.x > 0.35 * (b.max.y - b.min.y)) v.x = b.min.x + (b.max.x - b.min.x) * k; return m.localToWorld(v).project(c); });
      if (F.some(({ s, d: far }) => far > d - 0.1 && L.some((v) => v.z < 1 && Math.hypot(v.x - s!.u, (v.y - s!.v) / tall) < 1.12 * s!.r))) bad.add(m); } }
  return G.filter((m) => bad.has(m) || (m.parent?.children ?? []).some((o) => o !== m && bad.has(o)));
}
export const glare = (L: THREE.Object3D[] | undefined, off: boolean) => L?.forEach((m) => { m.visible = !off; });
