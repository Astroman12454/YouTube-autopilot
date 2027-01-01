/** RAYOS DEPRISA (1-1-2027). Para decidir un plano se lanzan unos mil rayos («¿se le ve la cara?», «¿qué tapa este letrero?»), y three.js prueba uno a uno todos los triángulos de cada malla. En una calle de casas fundida en un puñado de mallas son
 *  un millón por rayo: nueve segundos por plano y por navegador. Aquí cada malla quieta se reparte una vez en bloques de 128 triángulos seguidos, cada uno con su caja; el rayo solo mira los de las cajas que cruza. El resultado es el mismo. */
import * as THREE from "three";

const SIZE = 128, FEW = 2000;
type Blocks = { box: Float32Array; n: number };
const DONE = new WeakMap<THREE.BufferGeometry, Blocks>(), R = new THREE.Ray(), M = new THREE.Matrix4(), S = new THREE.Sphere(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), H = new THREE.Vector3();
const count = (g: THREE.BufferGeometry) => Math.floor((g.index ? g.index.count : g.attributes.position.count) / 3);
function blocksOf(g: THREE.BufferGeometry): Blocks {
  const had = DONE.get(g); if (had) return had; const P = g.attributes.position as THREE.BufferAttribute, I = g.index, T = count(g), n = Math.ceil(T / SIZE), box = new Float32Array(n * 6);
  for (let b = 0; b < n; b++) { let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity; for (let i = b * SIZE * 3, e = Math.min(T, (b + 1) * SIZE) * 3; i < e; i++) { const v = I ? I.getX(i) : i, x = P.getX(v), y = P.getY(v), z = P.getZ(v); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; } box.set([x0, y0, z0, x1, y1, z1], b * 6); }
  const out = { box, n }; DONE.set(g, out); return out;
}
/** ¿Cruza el rayo esa caja, antes de `far`? */
const crosses = (o: THREE.Vector3, ix: number, iy: number, iz: number, far: number, q: Float32Array, k: number) => { let a = (q[k] - o.x) * ix, b = (q[k + 3] - o.x) * ix, lo = Math.min(a, b), hi = Math.max(a, b); a = (q[k + 1] - o.y) * iy; b = (q[k + 4] - o.y) * iy; lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b)); a = (q[k + 2] - o.z) * iz; b = (q[k + 5] - o.z) * iz; lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b)); return hi >= Math.max(lo, 0) - 1e-6 && lo <= far; };
const inv = (v: number) => 1 / (Math.abs(v) < 1e-9 ? (v < 0 ? -1e-9 : 1e-9) : v);
function cast(this: THREE.Mesh, rc: THREE.Raycaster, hits: THREE.Intersection[]) {
  const g = this.geometry, mt = this.material as THREE.Material; if (!mt) return; if (!g.boundingSphere) g.computeBoundingSphere(); S.copy(g.boundingSphere!).applyMatrix4(this.matrixWorld); if (!rc.ray.intersectsSphere(S)) return;
  M.copy(this.matrixWorld).invert(); R.copy(rc.ray).applyMatrix4(M); const q = blocksOf(g), P = g.attributes.position as THREE.BufferAttribute, I = g.index, T = count(g), e = this.matrixWorld.elements, far = (rc.far === Infinity ? 1e9 : rc.far) / Math.max(1e-6, Math.min(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), Math.hypot(e[8], e[9], e[10]))) * 1.0001, ix = inv(R.direction.x), iy = inv(R.direction.y), iz = inv(R.direction.z), back = mt.side === THREE.BackSide, cull = mt.side !== THREE.DoubleSide;
  for (let b = 0; b < q.n; b++) { if (!crosses(R.origin, ix, iy, iz, far, q.box, b * 6)) continue;
    for (let t = b * SIZE, z = Math.min(T, t + SIZE); t < z; t++) { const i = t * 3, a = I ? I.getX(i) : i, c = I ? I.getX(i + 1) : i + 1, d = I ? I.getX(i + 2) : i + 2; A.fromBufferAttribute(P, a); B.fromBufferAttribute(P, c); C.fromBufferAttribute(P, d); if (!(back ? R.intersectTriangle(C, B, A, true, H) : R.intersectTriangle(A, B, C, cull, H))) continue;
      const point = H.clone().applyMatrix4(this.matrixWorld), distance = rc.ray.origin.distanceTo(point); if (distance < rc.near || distance > rc.far) continue; hits.push({ distance, point, object: this, faceIndex: t, face: { a, b: c, c: d, materialIndex: 0, normal: new THREE.Vector3().crossVectors(C.clone().sub(B), A.clone().sub(B)).normalize() } }); } }
}
/** A esta malla, que ya no se mueve ni cambia, los rayos la miran por bloques. */
export function quickRays(m: THREE.Mesh) { if (!Array.isArray(m.material) && count(m.geometry) >= FEW && !(m as THREE.InstancedMesh).isInstancedMesh && !(m as THREE.SkinnedMesh).isSkinnedMesh && !Object.keys(m.geometry.morphAttributes).length) m.raycast = cast; return m; }
