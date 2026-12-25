/** FALDA QUE CAE SOBRE LAS PIERNAS (25-12-2026). Antes era un cono rígido: al levantar la rodilla (saltar de alegría, correr, sentarse) el muslo
 *  la atravesaba y la pierna salía por delante de la tela. Ahora la tela se apoya en el muslo que se levanta y cuelga de él: cada anillo de la
 *  falda es la envolvente del cono en reposo y de los dos muslos a esa distancia de la cintura. Función pura de la postura del fotograma. */
import * as THREE from "three";

type Leg = { hip: THREE.Object3D };
type Kit = { mesh: (g: THREE.BufferGeometry, c: number, x?: number, y?: number, z?: number, line?: number, p?: THREE.Object3D) => THREE.Object3D };
const N = 40, J = 8, TOP = 0.09, DOWN = new THREE.Vector3(0, -1, 0);

/** Falda desde la cintura (`r0` a la altura TOP del tronco) hasta el bajo (`r1`, `h` más abajo); `flat` = fondo respecto al ancho, `leg` = radio del muslo. */
export function drapedSkirt(k: Kit, torso: THREE.Object3D, c: number, r0: number, r1: number, h: number, flat = 0.8, leg = 0.064) {
  const geo = new THREE.BufferGeometry(), rings = J + 1, V = rings * N + N + 1, pos = new Float32Array(V * 3), idx: number[] = [];
  for (let j = 0; j < J; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + ((i + 1) % N), d = a + N, e = b + N; idx.push(a, d, b, b, d, e); }
  const cap = rings * N; for (let i = 0; i < N; i++) idx.push(cap + i, V - 1, cap + ((i + 1) % N));
  geo.setIndex(idx); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -0.1, 0), 1.1); geo.computeBoundingSphere = () => { /* fija: la tela se mueve */ };
  const dirs = [...Array(N)].map((_, i) => { const a = (i / N) * Math.PI * 2, x = Math.sin(a), z = Math.cos(a), m = Math.hypot(x, z / flat); return { x, z: z * flat, nx: x / m, nz: z / flat / m }; });
  const C = new THREE.Vector3(), D = new THREE.Vector3(), U = new THREE.Vector3(), Q = new THREE.Quaternion(), QI = new THREE.Quaternion();
  const drape = (L?: Leg, R?: Leg) => {
    const legs = [L, R].filter(Boolean).map((g) => { const hip = g!.hip; QI.copy(torso.quaternion).invert(); const p = hip.position.clone().sub(torso.position).applyQuaternion(QI), d = D.copy(DOWN).applyQuaternion(hip.quaternion).applyQuaternion(QI).clone(); return { p, d, q: new THREE.Quaternion().setFromUnitVectors(DOWN, d) }; });
    let sx = 0, sy = 0, sz = 0;
    for (let j = 0; j < rings; j++) {
      const s = (j / J) * h, y = TOP - s, r = r0 + (r1 - r0) * (s / h), fr = leg + 0.012 + 0.03 * Math.min(1, s / 0.3);
      for (let i = 0; i < N; i++) {
        const v = dirs[i], o = (j * N + i) * 3; let x = v.x * r, z = v.z * r, yy = y, best = x * v.nx + z * v.nz;
        if (s > TOP) for (const g of legs) { C.copy(g.d).multiplyScalar(s - TOP).add(g.p); U.set(v.nx, 0, v.nz).applyQuaternion(g.q).multiplyScalar(fr).add(C); const w = U.x * v.nx + U.z * v.nz; if (w > best) { best = w; x = U.x; z = U.z; yy = U.y; } }
        pos[o] = x; pos[o + 1] = yy; pos[o + 2] = z;
        if (j === J) { const b = (cap + i) * 3; pos[b] = x; pos[b + 1] = yy; pos[b + 2] = z; sx += x / N; sy += yy / N; sz += z / N; }
      }
    }
    pos[(V - 1) * 3] = sx; pos[(V - 1) * 3 + 1] = sy + 0.03; pos[(V - 1) * 3 + 2] = sz; geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); void Q;
  };
  drape(); const m = k.mesh(geo, c, 0, 0, 0, 0.03, torso); m.castShadow = true; return { mesh: m, drape };
}
