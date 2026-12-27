/** SUELOS QUE PARPADEAN (27-12-2026, «El coche equivocado»: las losas del caminito y el asfalto estaban a la misma altura, 1,4 cm; en un fotograma ganaban unas y en el siguiente el otro, un segundo entero).
 *  Con el sitio ya montado, sin dibujarlo: caras que miran hacia arriba a menos de medio metro del suelo, en cuadros de 5 cm alrededor del personaje. Si las dos de encima son de distinto color y están a la misma
 *  altura (menos de 1,2 mm), parpadean. Lo usan `checkAllSets` (tools/check_sets.mjs, en todas las pruebas) y `tools/flicker_floor.mjs` (uno o varios sitios, con todo lo que encuentra). */
import * as THREE from "three";

const C = 0.05, X0 = -4, Z0 = -5, NX = 160, NZ = 200, EPS = 0.0012;   // 8 × 10 m
type Face = [y: number, color: number, who: string, id: string, flat: boolean];
/** Lo distintos que son dos colores (0–765): entre dos blancos casi iguales no se nota quién gana. */
const far = (a: number, b: number) => Math.abs((a >> 16) - (b >> 16)) + Math.abs(((a >> 8) & 255) - ((b >> 8) & 255)) + Math.abs((a & 255) - (b & 255));
/** Metros cuadrados de cada pareja, de más a menos. */
export function sameHeight(root: THREE.Object3D): [number, string][] {
  root.updateMatrixWorld(true); const top = new Map<number, Face[]>(), A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(), N = new THREE.Vector3(), E = new THREE.Vector3();
  root.traverse((o0) => {
    const o = o0 as THREE.Mesh; if (!o.isMesh || (o as unknown as { isInstancedMesh?: boolean }).isInstancedMesh || o.renderOrder || !o.geometry?.attributes?.position) return; for (let q: THREE.Object3D | null = o; q; q = q.parent) if (!q.visible) return;
    const m = (Array.isArray(o.material) ? o.material[0] : o.material) as THREE.MeshStandardMaterial | undefined; if (!m || m.visible === false || m.opacity === 0 || m.depthTest === false || m.side === THREE.BackSide || m.polygonOffset) return;
    const p = o.geometry.attributes.position as THREE.BufferAttribute, ix = o.geometry.index, cl = m.vertexColors ? o.geometry.attributes.color as THREE.BufferAttribute | undefined : undefined, base = m.color?.getHex?.() ?? 0, n = ix ? ix.count : p.count, who = o.name || (m.map ? "dibujo" : "pieza"), two = m.side === THREE.DoubleSide;
    for (let i = 0; i + 2 < n; i += 3) {
      const a = ix ? ix.getX(i) : i, c = ix ? ix.getX(i + 1) : i + 1, d = ix ? ix.getX(i + 2) : i + 2; A.fromBufferAttribute(p, a).applyMatrix4(o.matrixWorld); if (!(A.y <= 0.5 && A.y >= -0.05)) continue; B.fromBufferAttribute(p, c).applyMatrix4(o.matrixWorld); D.fromBufferAttribute(p, d).applyMatrix4(o.matrixWorld);
      N.subVectors(B, A).cross(E.subVectors(D, A)); const L = N.length(); if (L < 1e-7 || Math.abs(N.y) / L < 0.05 || (N.y < 0 && !two)) continue; const flat = Math.abs(N.y) / L > 0.996;   // lo que no es plano no parpadea, pero tapa lo que tiene justo debajo
      const den = (B.z - D.z) * (A.x - D.x) + (D.x - B.x) * (A.z - D.z); if (Math.abs(den) < 1e-9) continue;
      const cell = (v: number, o1: number) => (v - o1) / C - 0.5, x0 = Math.max(0, Math.ceil(cell(Math.min(A.x, B.x, D.x), X0))), x1 = Math.min(NX - 1, Math.floor(cell(Math.max(A.x, B.x, D.x), X0))), z0 = Math.max(0, Math.ceil(cell(Math.min(A.z, B.z, D.z), Z0))), z1 = Math.min(NZ - 1, Math.floor(cell(Math.max(A.z, B.z, D.z), Z0)));
      const col = cl ? (Math.round(cl.getX(a) * 255) << 16) | (Math.round(cl.getY(a) * 255) << 8) | Math.round(cl.getZ(a) * 255) : base;
      for (let j = z0; j <= z1; j++) for (let k = x0; k <= x1; k++) {
        const x = X0 + (k + 0.5) * C, z = Z0 + (j + 0.5) * C, u = ((B.z - D.z) * (x - D.x) + (D.x - B.x) * (z - D.z)) / den, v = ((D.z - A.z) * (x - D.x) + (A.x - D.x) * (z - D.z)) / den; if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
        const id = j * NX + k, q = top.get(id), f: Face = [u * A.y + v * B.y + (1 - u - v) * D.y, col, who, o.uuid, flat]; if (q) q.push(f); else top.set(id, [f]); }
    }
  });
  const pairs = new Map<string, number>();
  for (const q of top.values()) {
    q.sort((r, s) => s[0] - r[0]); while (q.length > 1 && !q[0][4] && q[0][0] - q[1][0] > 0.12) q.shift(); const [y, col, who, id, flat] = q[0]; if (!flat) continue;
    for (const r of q.slice(1)) { if (y - r[0] > EPS) break; if (!r[4] || (r[1] === col && (r[3] === id || r[2] === who)) || (far(r[1], col) < 24 && far(r[1], col) > 0)) continue; const k = `${who} #${col.toString(16)} con ${r[2]} #${r[1].toString(16)}, a ${(y * 100).toFixed(1)} cm`; pairs.set(k, (pairs.get(k) ?? 0) + C * C); break; }
  }
  return [...pairs].map(([k, v]): [number, string] => [v, k]).sort((a, b) => b[0] - a[0]);
}
