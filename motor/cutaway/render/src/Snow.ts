/** NIEVE ENCIMA DE TODO (24-12-2026). En los sitios nevados el suelo era blanco, pero los coches, los bancos, las vallas, los letreros y los
 *  árboles estaban secos, como recién puestos. Esto mira qué superficies dan al cielo y les pone su capa de nieve: losas en lo plano (bancos,
 *  buzones, cornisas, letreros), una capota en los coches, copas blancas en los árboles y un montoncito al pie de lo que está clavado. No toca
 *  a la gente, los animales, lo que se mueve ni lo que da luz. Se llama una vez por sitio, al final, y es siempre igual. */
import * as THREE from "three";
import { firSnow, leafShape } from "./FxShapes";
import { SPECS, type CarStyle } from "./Cars";

/* eslint-disable @typescript-eslint/no-explicit-any */
type O = Record<string, any>;
export const SNOW = 0xf8fbff;
const SKIP = new Set(["person", "animal", "mascot", "house", "robot", "rug", "litter", "pile", "ice", "snow", "arch", "platform", "stage"]);
const rnd = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** Capa de nieve de un coche: techo, capó y maletero (o la caja, si es camioneta), con los cantos redondos. */
function carSnow(k: O, body: O, style: CarStyle) {
  const S = SPECS[style], [w0, w1, r1, r0] = S.cabin, L = w1[0] - r1[0], put = (len: number, wide: number, x: number, y: number, h: number, a = 0) => { const m = k.box(len, h, wide, SNOW, x, y, 0, 0.05, body); m.rotation.z = a; };
  put(L - 0.08, S.top - 0.1, (w1[0] + r1[0]) / 2, w1[1] + 0.045, 0.13);
  const n0 = w0[0] + 0.1, n1 = S.nose - 0.22, y0 = w0[1] + 0.045, y1 = S.body[3][1] + 0.05; put(Math.hypot(n1 - n0, y1 - y0), S.width - 0.34, (n0 + n1) / 2, (y0 + y1) / 2, 0.09, Math.atan2(y1 - y0, n1 - n0));
  const t0 = r0[0] - 0.08, t1 = S.tail + 0.12; if (t0 - t1 > 0.24) put(t0 - t1, S.width - 0.34, (t0 + t1) / 2, r0[1] + 0.05, 0.09);
}

export function snowCaps(k: O) {
  const roots = (k.s.children as O[]).filter((o) => o.isGroup && o.userData.kind && !o.userData.plane && !o.userData.air && !SKIP.has(o.userData.kind)); if (!roots.length) return 0;
  // lo que se mueve no lleva nieve (columpios, puertas, ruedas): se mira en dos momentos
  const meshes: { m: O; o: O; at: THREE.Vector3 }[] = []; for (const o of roots) { o.updateMatrixWorld(true); o.traverse((m: O) => { if (m.isMesh) meshes.push({ m, o, at: new THREE.Vector3().setFromMatrixPosition(m.matrixWorld) }); }); }
  const still = new Set(meshes.map((q) => q.m)), P = new THREE.Vector3(); for (const t of [0.7, 1.9]) { (k.ups as ((t: number) => void)[]).forEach((u) => { try { u(t); } catch { /* pieza que necesita al protagonista */ } }); k.s.updateMatrixWorld(true); meshes.forEach(({ m, at }) => { if (P.setFromMatrixPosition(m.matrixWorld).distanceTo(at) > 0.004) still.delete(m); }); }
  (k.ups as ((t: number) => void)[]).forEach((u) => { try { u(0); } catch { /* igual */ } }); k.s.updateMatrixWorld(true);
  const roof: THREE.Box3[] = []; k.s.traverse((m: O) => { if (!m.isMesh || m.userData.plane || m.userData.dome) return; const b = new THREE.Box3().setFromObject(m as THREE.Object3D), s = b.getSize(new THREE.Vector3()); if (!b.isEmpty() && s.x < 14 && s.z < 14) roof.push(b); });
  const open = (x: number, y: number, z: number) => !roof.some((b) => b.min.y > y - 0.012 && b.min.y < y + 5 && x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z);
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), B = new THREE.Vector3(); let n = 0;
  /** Cuelga una pieza hecha en coordenadas del mundo dentro del grupo `o` (así va con él y cuenta como suya). */
  const hang = (o: O, make: (g: O) => void, x: number, y: number, z: number, yaw: number) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = yaw; g.updateMatrix(); const inv = new THREE.Matrix4().copy(o.matrixWorld).invert().multiply(g.matrix); inv.decompose(g.position, g.quaternion, g.scale); o.add(g); make(g); n++; };
  const spots = (k.s.children as O[]).filter((o) => o.isGroup && o.userData.kind && !o.userData.plane).map((o) => ({ o, b: new THREE.Box3().setFromObject(o as THREE.Object3D) }));
  for (const o of roots) {
    if (o.userData.carStyle && o.userData.carBody) { carSnow(k, o.userData.carBody, o.userData.carStyle); n++; continue; }
    const seed = Math.abs(Math.round(o.position.x * 7 + o.position.z * 13)), tree = o.userData.kind === "tree", mine = meshes.filter((q) => q.o === o && (tree || still.has(q.m))), big = new THREE.Box3().setFromObject(o as THREE.Object3D); let cones = 0;
    for (const { m } of mine) {
      const mat = m.material as THREE.MeshStandardMaterial, g = m.geometry as THREE.BufferGeometry; if (!m.visible || Array.isArray(mat) || mat.transparent || (mat.emissiveIntensity > 0 && mat.emissive?.getHex())) continue;
      m.matrixWorld.decompose(P, Q, S);
      const fir = g.userData?.fir as [number, number] | undefined; if (fir) { const q = k.mesh(firSnow(fir[0], fir[1]), SNOW, 0, 0, 0, 0.012, m.parent) as THREE.Mesh; q.position.copy(m.position); q.rotation.copy(m.rotation); q.scale.copy(m.scale); cones++; n++; continue; }   // pinos de ramas: su manto
      if (g.type === "ConeGeometry") {   // abetos: la mitad de arriba de cada piso, blanca
        const c = (g as THREE.ConeGeometry).parameters, r = c.radius * S.x, h = c.height * S.y; if (r < 0.18 || Y.set(0, 1, 0).applyQuaternion(Q).y < 0.95) continue;
        const f = 0.56 + 0.1 * rnd(seed + cones), q = k.mesh(new THREE.ConeGeometry(c.radius * f * 1.05, c.height * f, c.radialSegments), SNOW, 0, 0, 0, 0.012, m.parent) as THREE.Mesh; q.position.copy(m.position); q.rotation.copy(m.rotation); q.scale.copy(m.scale); q.position.y += (c.height * (1 - f)) / 2 * m.scale.y + 0.035 * h; cones++; n++; continue; }
      if (tree) continue;
      if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox!, d = b.getSize(new THREE.Vector3()).multiply(S);
      if (g.type === "CylinderGeometry") { const c = (g as THREE.CylinderGeometry).parameters, r = c.radiusTop * S.x; if (r < 0.1 || r > 3 || Math.abs(Y.set(0, 1, 0).applyQuaternion(Q).y) < 0.985) continue; const top = P.y + d.y / 2; if (top < 0.25 || !open(P.x, top, P.z)) continue;
        hang(o, (w) => { k.ball(1, SNOW, 0, 0, 0, w).scale.set(r * 1.02, Math.min(0.12, 0.05 + r * 0.12), r * 1.02); }, P.x, top, P.z, 0); continue; }
      if (!/Box/.test(g.type)) continue;
      // caja: ¿qué eje mira arriba? La losa de nieve va del tamaño de esa cara y con el mismo giro
      const ax = [X.set(1, 0, 0).applyQuaternion(Q).y, Y.set(0, 1, 0).applyQuaternion(Q).y, Z.set(0, 0, 1).applyQuaternion(Q).y], i = ax.findIndex((v) => Math.abs(v) > 0.985); if (i < 0) continue;
      const e = [d.x, d.y, d.z], up = e[i], [u, v] = [0, 1, 2].filter((j) => j !== i), wu = e[u], wv = e[v]; if (Math.max(wu, wv) < 0.24 || Math.min(wu, wv) < 0.045 || wu * wv < 0.02 || wu > 12 || wv > 12) continue;
      const C = B.copy(b.getCenter(P.clone())).applyMatrix4(m.matrixWorld), top = C.y + up / 2; if (top < 0.3) continue;
      const dir = new THREE.Vector3(u === 0 ? 1 : 0, u === 1 ? 1 : 0, u === 2 ? 1 : 0).applyQuaternion(Q), yaw = Math.atan2(-dir.z, dir.x), cs = Math.cos(yaw), sn = Math.sin(yaw);
      let seen = 0; for (const [a, c] of [[0, 0], [-0.32, -0.3], [0.32, -0.3], [-0.32, 0.3], [0.32, 0.3]]) { const px = a * wu, pz = c * wv; if (open(C.x + px * cs + pz * sn, top, C.z - px * sn + pz * cs)) seen++; } if (seen < 4) continue;
      const h = Math.min(0.13, 0.05 + 0.05 * Math.min(1, Math.min(wu, wv) / 0.4) + 0.03 * rnd(seed + n)); hang(o, (w) => { k.box(wu + 0.02, h, wv + 0.02, SNOW, 0, 0, 0, 0.04, w); }, C.x, top + h * 0.3, C.z, yaw);
    }
    if (tree && !cones) { const top = (o.children as O[]).find((c) => c.isGroup); if (top) { const j = seed % 6; k.mesh(leafShape(j + 1, 9), SNOW, 0, 1.16, 0.2, 0.012, top).scale.set(1.0, 0.62, 0.95); k.mesh(leafShape(j + 3, 8), SNOW, -0.42, 0.8, 0.3, 0.01, top).scale.set(0.5, 0.32, 0.55); n++; } }   // copa redonda: nieve arriba y en un hombro
    if (o.userData.kind === "plant") { const c = big.getCenter(new THREE.Vector3()), d = big.getSize(new THREE.Vector3()); if (d.x > 0.5 && d.y < 1.6) hang(o, (w) => { const j = seed % 6; k.mesh(leafShape(j + 2, 8), SNOW, 0, 0, 0, 0.012, w).scale.set(d.x * 0.62, d.y * 0.34, d.z * 0.5); k.mesh(leafShape(j + 4, 7), SNOW, d.x * 0.24, -d.y * 0.2, d.z * 0.12, 0.01, w).scale.set(d.x * 0.32, d.y * 0.2, d.z * 0.4); }, c.x, big.max.y - d.y * 0.1, c.z + d.z * 0.2, 0); }   // matas
    if (["tree", "pole", "prop"].includes(o.userData.kind) && big.min.y < 0.06) { const c = big.getCenter(new THREE.Vector3()), r = tree ? 0.42 : Math.min(0.5, Math.max(0.2, Math.min(big.max.x - big.min.x, big.max.z - big.min.z) * 0.7)), x = tree || o.userData.kind === "pole" ? o.position.x : c.x, z = tree || o.userData.kind === "pole" ? o.position.z : c.z; const mound = new THREE.Box3(new THREE.Vector3(x - r * 1.3, 0, z - r), new THREE.Vector3(x + r * 1.3, r * 0.4, z + r * 1.1)); if (r < 0.5 && !spots.some((q) => q.o !== o && q.b.intersectsBox(mound))) hang(o, (w) => { k.ball(1, SNOW, 0, 0, 0, w).scale.set(r * 1.25, r * 0.36, r); }, x, 0.02, z + 0.04, 0); }
  }
  return n;
}
