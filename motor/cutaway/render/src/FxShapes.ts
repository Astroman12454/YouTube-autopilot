/** FORMAS DE DIBUJOS PARA LOS EFECTOS (24-12-2026, repaso entero del motor; vídeo real «borracho a la carrera»): el polvo de la carrera se leía
 *  como un montón de patatas (cada bola con su contorno), las llamas de los pies como conos de tráfico y la estela como un casco transparente
 *  flotando con un aro blanco en las piernas. Aquí están las piezas nuevas:
 *   - NUBE: varias bolas fundidas en UNA malla con las normales abiertas hacia fuera desde el centro (el truco de las copas de los árboles):
 *     la luz y la tinta la ven como un solo bulto con bordes de nube, sin rayas por dentro.
 *   - LLAMA: lengua con panza y punta que se dobla, naranja por fuera y amarilla por dentro.
 *   - GOTA y RAYA de velocidad.
 *  Todo es geometría fija; el movimiento lo pone cada efecto en función del tiempo. */
import * as THREE from "three";

const rnd = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7 + 17.3) * 43758.5453; return v - Math.floor(v); };

/** Nube de ~1 m de ancho centrada en el origen. `seed` cambia la silueta. */
export function cloudGeo(seed = 1, lumps = 8, wide = 1.15): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], idx: number[] = [], v = new THREE.Vector3(), n = new THREE.Vector3(), o = new THREE.Vector3();
  for (let i = 0; i < lumps; i++) {
    const a = (i / (lumps - 1)) * Math.PI * 2 + 0.5 * rnd(seed, i), R = i ? 0.17 + 0.11 * rnd(seed, i + 9) : 0.3, d = i ? 0.27 + 0.07 * rnd(seed, i + 31) : 0;
    const cx = Math.cos(a) * d * wide, cy = Math.sin(a) * d * 0.74, cz = i ? (rnd(seed, i + 20) - 0.5) * 0.18 : 0;
    const g = new THREE.SphereGeometry(R, 14, 10), P = g.attributes.position, N = g.attributes.normal, base = pos.length / 3;
    for (let j = 0; j < P.count; j++) {
      v.fromBufferAttribute(P, j).add(o.set(cx, cy, cz)); pos.push(v.x, v.y, v.z);
      n.fromBufferAttribute(N, j).multiplyScalar(0.3).add(o.set(v.x / wide, v.y / 0.74, v.z * 1.3).normalize().multiplyScalar(0.7)).normalize(); nor.push(n.x, n.y, n.z);
    }
    const I = g.index!; for (let j = 0; j < I.count; j++) idx.push(base + I.getX(j)); g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); out.setIndex(idx); return out;
}
/** Llama de 1 m de alto con la base en el origen: panza abajo, punta arriba y un poco ladeada (`bend`). */
export function flameGeo(bend = 0.16): THREE.BufferGeometry {
  const prof = [[0.02, 0], [0.17, 0.04], [0.27, 0.15], [0.29, 0.28], [0.24, 0.44], [0.16, 0.62], [0.085, 0.8], [0.03, 0.94], [0.001, 1]].map(([x, y]) => new THREE.Vector2(x, y));
  const g = new THREE.LatheGeometry(prof, 12), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const y = P.getY(i); P.setX(i, P.getX(i) + bend * Math.sin(y * 3.3) * y); }
  g.computeVertexNormals(); return g;
}
/** Gota (sudor, lágrimas, agua): redonda por abajo y con punta arriba, 1 de alto. */
export function dropGeo(): THREE.BufferGeometry {
  // perfil suave y 28 lados: con 12, de cerca la gota de sudor salía tallada como un diamante (25-12-2026)
  const c = new THREE.SplineCurve([[0.001, 0], [0.17, 0.03], [0.29, 0.14], [0.33, 0.29], [0.28, 0.46], [0.17, 0.65], [0.07, 0.84], [0.001, 1]].map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.LatheGeometry(c.getPoints(24).map((p) => new THREE.Vector2(Math.max(0.001, p.x), p.y)), 28);
}
/** Raya de velocidad: huso fino de 1 m a lo largo de −z (la cabeza en el origen, la cola detrás). */
export function streakGeo(): THREE.BufferGeometry {
  const g = new THREE.LatheGeometry([[0.001, 0], [0.5, 0.1], [0.42, 0.35], [0.001, 1]].map(([x, y]) => new THREE.Vector2(x, y)), 6); g.rotateX(-Math.PI / 2); return g;
}
const CLOUDS: THREE.BufferGeometry[] = [];
/** Una de las cinco siluetas de nube (compartidas: no se construyen en cada plano). */
/** 24-12-2026: van aplastadas de fondo. Con su bulto entero, cada bola quedaba a otra distancia y la tinta le repasaba el borde a cada una: la
 *  nube del cambio de traje parecía una coliflor. Así solo se dibuja la silueta, como en los dibujos. */
export const cloudShape = (i: number) => { let q = CLOUDS[i % 5]; if (!q) { q = CLOUDS[i % 5] = cloudGeo(1 + (i % 5) * 3, 7 + (i % 3)); const p = q.attributes.position, N = q.attributes.normal, v = new THREE.Vector3(); for (let j = 0; j < p.count; j++) { v.set(p.getX(j) * 1.1, p.getY(j) * 1.5 + 0.12, p.getZ(j) >= 0 ? 0.62 : -0.62).normalize(); N.setXYZ(j, v.x, v.y, v.z); p.setZ(j, p.getZ(j) * 0.16); } q.boundingBox = q.boundingSphere = null; } return q; };
/** La misma nube, del tamaño de una bola de radio `r`: para el humo y el polvo de las piezas, que eran esferas y se leían como pelotas. */
export const puffGeo = (i: number, r: number) => cloudShape(i).clone().scale(2.2 * r, 2.2 * r, 2.2 * r);
/** Nubecilla de humo, polvo o peste de una pieza, ya montada: dos tonos limpios y la línea gorda de los efectos (con el material del sitio salía gris y a manchas). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function puff(g: any, i: number, r: number, color: number, glow = 0.25): THREE.Mesh {
  const mat = new THREE.MeshToonMaterial({ color, emissive: color, emissiveIntensity: glow }); mat.defines = { ...(mat.defines ?? {}), CEL_EXTRA: "" };
  const m = new THREE.Mesh(puffGeo(i, r), mat); m.castShadow = false; m.userData.air = true; m.userData.noInk = true; g.add(m); return m;
}
/** Vida de una nubecilla: sale de golpe, se hincha un poco más despacio y se deshace encogiendo. u = 0..1. */
export const puffScale = (u: number) => (u <= 0 || u >= 1 ? 0 : u < 0.18 ? 0.25 + 0.6 * Math.sin((u / 0.18) * Math.PI / 2) : u < 0.5 ? 0.85 + 0.15 * Math.sin(((u - 0.18) / 0.32) * Math.PI / 2) : Math.cos(((u - 0.5) / 0.5) * Math.PI / 2));

const LEAVES = new Map<string, THREE.BufferGeometry>();
/** Copa de árbol o mata: el mismo truco de la nube con más racimos (silueta festoneada de dibujo animado y un solo bulto de luz). Compartida. */
export function leafShape(i: number, lumps = 11): THREE.BufferGeometry { const k = `${((i % 6) + 6) % 6}|${lumps}`; if (!LEAVES.has(k)) LEAVES.set(k, cloudGeo(40 + (((i % 6) + 6) % 6) * 7, lumps, 1.2)); return LEAVES.get(k)!; }
/** Hoja larga (palmera de interior, helecho): lámina de 1 m que nace en el origen, sube y se dobla hacia +z; con nervio. */
export function frondGeo(droop = 0.9, w = 0.16): THREE.BufferGeometry {
  const n = 8, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= n; i++) { const u = i / n, a = droop * u * u * 1.4, r = w * Math.sin(Math.PI * Math.min(1, 0.12 + 0.88 * u)) * (1 - 0.25 * u), y = Math.sin(1.25 - a) * u * 0.95, z = Math.cos(1.25 - a) * u; pos.push(-r, y - 0.02, z, 0, y + 0.02, z, r, y - 0.02, z); }
  for (let i = 0; i < n; i++) { const b = i * 3; for (const q of [0, 1]) idx.push(b + q, b + q + 1, b + q + 3, b + q + 1, b + q + 4, b + q + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx.concat(idx.slice().reverse())); g.computeVertexNormals(); return g;
}
