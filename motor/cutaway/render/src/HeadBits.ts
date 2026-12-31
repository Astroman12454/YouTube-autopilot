import * as THREE from "three";
import { beardGeo, stacheGeo } from "./Hair";
import { has } from "./upgrades";

/** DETALLES DE LA CABEZA (24-12-2026, Luis: «los personajes, hasta el más mínimo detalle»): lo que de frente no se nota y de perfil canta.
 *  - El parche de la gorra era una tarjeta plana: al girar la cabeza se veía separada de la gorra, flotando. Ahora es un trozo de la misma curva.
 *  - La oreja era un círculo liso: lleva la «C» de dentro, como en cualquier dibujo.
 *  - La barba acababa en un corte recto en mitad de la mejilla: sube en patilla por delante de la oreja hasta la gorra. */

type Builder = { mesh(geo: THREE.BufferGeometry, color: number, x: number, y: number, z: number, line: number, parent: THREE.Object3D): THREE.Mesh };

/** Rectángulo de `w` × `h` metros pegado a una esfera de radio `r`, mirando al frente, a `theta` radianes de la coronilla: un parche o un número en algo redondo.
 *  Se reparte en línea recta y se lleva a la esfera, así que de frente sigue siendo un rectángulo (por ángulos salía un trapecio). */
export function curvedPatch(r: number, w: number, h: number, theta: number): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(w, h, 14, 8), p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute, C = new THREE.Vector3(0, Math.cos(theta), Math.sin(theta)).multiplyScalar(r), U = new THREE.Vector3(0, Math.sin(theta), -Math.cos(theta)), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.copy(C).addScaledVector(U, p.getY(i)); v.x = p.getX(i); v.normalize(); n.setXYZ(i, v.x, v.y, v.z); p.setXYZ(i, v.x * r, v.y * r, v.z * r); }
  return g;
}

/** El pliegue de la oreja: tres cuartos de anillo sobre la propia esfera, más grueso por en medio. */
function earFold(r: number, s: number): THREE.BufferGeometry {
  const n = new THREE.Vector3(0.55 * s, 0.02, 0.835).normalize(), u = new THREE.Vector3(0, 1, 0).cross(n).normalize().multiplyScalar(s), v = n.clone().cross(u).multiplyScalar(s), P: number[] = [], N: number[] = [], I: number[] = [], M = 20, q = new THREE.Vector3();
  for (let i = 0; i <= M; i++) { const e = i / M, a = 0.62 * Math.PI - 1.24 * Math.PI * e, w = 0.045 + 0.085 * Math.sin(Math.PI * e) ** 0.6; for (const t of [0.38 - w, 0.38 + w]) { q.copy(n).multiplyScalar(Math.cos(t)).addScaledVector(u, Math.sin(t) * Math.cos(a)).addScaledVector(v, Math.sin(t) * Math.sin(a) * 1.15).normalize(); N.push(q.x, q.y, q.z); P.push(q.x * r * 1.012, q.y * r * 1.012, q.z * r * 1.012); } if (i < M) { const k = 2 * i; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
/** Oreja con su «C»: el pabellón, del color de la piel; el pliegue de dentro, un tono más oscuro y pintado (sin línea propia). */
export function cartoonEar(k: Builder, head: THREE.Object3D, x: number, y: number, r: number, skin: number, z = 0): THREE.Mesh {
  const s = Math.sign(x) || 1, ear = k.mesh(new THREE.SphereGeometry(r, 18, 14), skin, x, y, z, 0, head); ear.scale.set(0.92, 1.12, 0.86);
  // 25-12-2026: la «C» era un aro redondo que caía en el borde de la oreja y asomaba por fuera: como va pintada (sin línea), partía el contorno y la oreja salía como un garabato. Ahora es
  // una cinta pegada a la piel, entera por dentro de la silueta, de frente y de tres cuartos
  const dark = new THREE.Color(skin).multiply(new THREE.Color(0.6, 0.4, 0.36)).getHex(), c = k.mesh(earFold(r, s), dark, 0, 0, 0, 0, ear);
  const m = (c.material as THREE.Material).clone(); m.defines = { ...(m.defines ?? {}), CEL_PAINT: "", CEL_CAST: "" }; c.material = m; c.castShadow = false; ear.userData.ear = true; return ear;
}

/** Barba recortada de Earl: media esfera por debajo de la nariz que, junto a las orejas, sube en patilla. */
const CH = () => (has("clean_frame") ? { NU: 104, NV: 30, a0: Math.PI * 0.035, a1: Math.PI * 0.965 } /* con 40 columnas, donde la patilla sube las caras se torcían y salían rayitas de tinta a lo largo de la barba (31-12-2026) */ : { NU: 40, NV: 16, a0: Math.PI * 0.035, a1: Math.PI * 0.965 }), smooth = (v: number, a: number, b: number) => { const q = Math.min(1, Math.max(0, (v - a) / (b - a))); return q * q * (3 - 2 * q); };
export function chinBeard(r: number): THREE.BufferGeometry {
  const { NU, NV } = CH(), n = (NU + 1) * (NV + 1), idx: number[] = [];
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setIndex(idx);
  g.userData = { chin: r, l: -1, r: -1 }; shapeChin(g, 1, 1); return g;
}
/** `l`, `r`: cuánto sube cada patilla (1 = hasta encima de la oreja; `CAPPED`, hasta meterse debajo de la gorra; 0 = la barba acaba a la altura de la nariz). Por los lados va pegada a la cabeza, y de
 *  frente no asoma ninguna: se veía una esquirla castaña entre dos líneas negras, con su pico, en casi todos los planos de Earl (31-12-2026). */
const CAPPED = 1.26;
function shapeChin(g: THREE.BufferGeometry, l: number, r: number) {
  const u = g.userData as { chin: number; l: number; r: number }; if (Math.abs(u.l - l) < 1e-3 && Math.abs(u.r - r) < 1e-3) return; u.l = l; u.r = r;
  const { NU, NV, a0, a1 } = CH(), p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i <= NU; i++) { const f = a0 + (a1 - a0) * (i / NU), off = Math.abs(f - Math.PI / 2) / (Math.PI / 2), top = Math.PI * (0.62 - 0.25 * smooth(off, 0.74, 0.9) * (f < Math.PI / 2 ? l : r)), hug = has("clean_frame") ? smooth(off, 0.5, 0.8) : 0;
    for (let j = 0; j <= NV; j++) { const t = top + (Math.PI * 0.985 - top) * (j / NV), x = -Math.cos(f) * Math.sin(t), y = Math.cos(t), z = Math.sin(f) * Math.sin(t), q = i * (NV + 1) + j, k = u.chin * (1 - 0.0125 * hug); p.setXYZ(q, x * k, y * u.chin, z * k); n.setXYZ(q, x, y, z); } }
  p.needsUpdate = n.needsUpdate = true;
}

/** EL LADO LEJANO DE LA CABEZA (25-12-2026, vídeos con el acabado de serie): con la cara vuelta, la oreja y la patilla de aquel lado asomaban dos o tres píxeles por detrás de la mejilla, cada una con
 *  su línea: el borde de la cara salía doble y dentado, como mal recortado. En un dibujo, esa mejilla es una sola línea limpia: la oreja se mete detrás y la patilla baja antes de llegar a ser una
 *  esquirla. De frente no cambia nada. Se pone en cada fotograma según dónde está la cámara, así que no depende de lo que se dibujó antes. */
type Sides = { ears: { m: THREE.Object3D; x: number; z: number }[]; chins: THREE.Mesh[]; tufts: { m: THREE.Object3D; s: number; x: number }[] };
const SIDES = new WeakMap<THREE.Object3D, Sides>(), FV = new THREE.Vector3();
function sidesOf(head: THREE.Object3D): Sides {
  let q = SIDES.get(head); if (q) return q; q = { ears: [], chins: [], tufts: [] };
  for (const o of head.children) { if (o.userData.ear === true) q.ears.push({ m: o, x: o.position.x, z: o.position.z }); if (o.userData.tuft) q.tufts.push({ m: o, s: o.userData.tuft as number, x: o.position.x }); const m = o as THREE.Mesh; if (m.isMesh && (m.geometry.userData as { chin?: number }).chin) { m.geometry = m.geometry.clone(); m.geometry.userData = { ...m.geometry.userData }; q.chins.push(m); } }
  SIDES.set(head, q); return q;
}
export function farSide(head: THREE.Object3D, cam: THREE.Camera) {
  const q = sidesOf(head); if (!q.ears.length && !q.chins.length && !q.tufts.length) return;
  FV.setFromMatrixPosition(cam.matrixWorld); head.worldToLocal(FV); const a = Math.atan2(FV.x, FV.z), u = Math.min(Math.abs(a), Math.PI - Math.abs(a)), far = a > 0 ? -1 : 1, ear = smooth(u, 0.2, 0.36), clean = has("clean_frame"), burn = clean ? 0 : 1 - smooth(u, 0.075, 0.095), here = clean ? smooth(u, 0.15, 0.17) : 1;   // la patilla, casi de golpe: a medio bajar era un pincho con puntitos de tinta
  for (const e of q.ears) { if (head.userData.earsUnder) e.m.visible = false; const k = Math.sign(e.x) === far ? ear : 0; e.m.position.x = e.x * (1 - 0.28 * k); e.m.updateMatrix(); e.m.updateMatrixWorld(true); }
  const tall = has("clean_frame") && head.children.some((o) => o.userData.jig === "hat" && o.visible) ? CAPPED : 1; for (const m of q.chins) shapeChin(m.geometry, tall * (far < 0 ? burn : here), tall * (far > 0 ? burn : here));
  // los mechones de la mejilla que tenemos delante apuntan hacia la nuca: vistos de punta eran dos bolas, como un ocho pegado en la cara (27-12-2026)
  const v = Math.abs(a), back = 1.2 * smooth(v, 0.3, 0.95) * (1 - smooth(v, 2.1, 2.3)) /* desde detrás vuelven a apuntar hacia fuera */, gone = smooth(v, 0.66, 0.8) * (1 - smooth(v, 1.9, 2.4)); for (const e of q.tufts) { const near = e.s === -far, k = near ? back : 0; e.m.rotation.y = e.s * k; e.m.position.x = near ? e.x + e.s * 0.045 * Math.sin(k) : e.x * (1 - 0.6 * gone) /* los del otro lado, detrás de la cara antes de ser una esquirla */; e.m.updateMatrix(); e.m.updateMatrixWorld(true); }
}
/** Después de dibujar, las orejas vuelven a su sitio: quien las busca para agarrarse la cabeza o ponerse unos cascos las encuentra siempre donde van. */
export const sidesBack = (head: THREE.Object3D) => { for (const e of SIDES.get(head)?.ears ?? []) if (e.m.position.x !== e.x) { e.m.position.x = e.x; e.m.updateMatrix(); e.m.updateMatrixWorld(true); } };

/** BARBA DE ABUELO (31-12-2026): blanca y larga, de una pieza de patilla a patilla, con sus mechones y el bigote por debajo de la nariz. La que se hizo a mano para «cumplo cien años» eran bolas y tubos colgando, y se le veía la
 *  camisa por en medio. Vale para cualquiera del reparto: toma las medidas de su cráneo. `len`: hasta dónde cuelga, en cráneos (1,5 al pecho, 2,4 a la barriga). La boca va por delante, en el pelo, como en la barba de siempre. */
export function grandBeard(root: THREE.Object3D, len = 2.1, color = 0xf4f2ea): THREE.Group | null {
  let head: THREE.Object3D | null = null; root.traverse((o) => { if (!head && o.userData.head) head = o; }); if (!head) return null; const H = head as THREE.Object3D; root.updateMatrixWorld(true);
  const inv = H.matrixWorld.clone().invert(), M = new THREE.Matrix4(), box = (m: THREE.Mesh) => { m.geometry.computeBoundingBox(); return m.geometry.boundingBox!.clone().applyMatrix4(M.multiplyMatrices(inv, m.matrixWorld)); }, size = (b: THREE.Box3) => { const v = b.getSize(new THREE.Vector3()); return v.x * v.y * v.z; };
  let skull: THREE.Mesh | null = null, nose: THREE.Mesh | null = null, big = 0; H.traverse((o) => { const m = o as THREE.Mesh, a = m.material as THREE.Material; if (!m.isMesh || Array.isArray(a) || a.side === THREE.BackSide) return; if (m.userData.nose) nose = m; if (m.geometry.type !== "SphereGeometry") return; const v = size(box(m)); if (v > big) { big = v; skull = m; } });
  if (!skull) return null; const B = box(skull), R = B.getSize(new THREE.Vector3()).multiplyScalar(0.5), C = B.getCenter(new THREE.Vector3()), base = (skull as THREE.Mesh).material as THREE.MeshToonMaterial, mat = base.clone(), G = new THREE.Group(); mat.color = new THREE.Color(color); if (mat.map) mat.map = null; G.userData.keep = true; H.add(G);
  const put = (g: THREE.BufferGeometry, x: number, y: number, z: number, s: THREE.Vector3) => { const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.scale.copy(s); m.castShadow = true; m.userData.keep = true; G.add(m); return m; };
  put(beardGeo(len, 5, 0.2, -0.36, false, 0.34), C.x, C.y, C.z, R); const n = nose ? box(nose) : null, w = 0.6 * R.x; put(stacheGeo(-1), C.x, n ? n.min.y + 0.12 * (n.max.y - n.min.y) : C.y - 0.3 * R.y, C.z + 1.1 * R.z, new THREE.Vector3(w, w, w)); return G;
}
/** EL PELO DE LA NUCA DE EARL (31-12-2026): era un rectángulo de esfera, y sin la gorra (con un gorro de fiesta, un casco) por detrás se le veía una plancha marrón de esquinas rectas. Las mismas medidas, con las esquinas
 *  redondas, la línea de arriba en arco (con la gorra puesta va por debajo de ella) y el borde de abajo en mechones. */
export function mulletGeo(r: number): THREE.BufferGeometry {
  const NU = 48, NV = 18, P: number[] = [], N: number[] = [], I: number[] = [];
  for (let i = 0; i <= NU; i++) { const u = Math.sin(((i / NU) * 2 - 1) * Math.PI / 2) /* más juntas en los lados, que es donde redondea */, a = 1.5 * Math.PI + u * 0.35 * Math.PI, h = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 5)), 0.24), up = (0.2 + 0.1 * (1 - u * u)) * h, down = (0.265 + 0.03 * Math.abs(Math.sin(3.5 * Math.PI * (u + 1) / 2 * 2))) * h;
    for (let j = 0; j <= NV; j++) { const v = j / NV, t = Math.PI * (0.51 - up + (up + down) * v), x = -Math.cos(a) * Math.sin(t), y = Math.cos(t), z = Math.sin(a) * Math.sin(t); P.push(x * r, y * r, z * r); N.push(x, y, z); } }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
