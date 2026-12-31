/** ARRUGAS DE LA ROPA (31-12-2026, Luis: «hay que seguir mejorando los gráficos, escenarios y personajes»). Las mangas y las perneras eran un tubo liso aunque doblasen el codo: lo que delata que es un muñeco de ordenador.
 *  En una serie, al doblar el brazo salen dos trazos del hueco del codo, en abanico, y el pantalón se arruga encima del zapato. Aquí van pegados al tubo y crecen con lo que dobla: no hay que poner nada en ningún sitio. */
import * as THREE from "three";
import { has } from "./upgrades";
import { onTrunk, type Trunk } from "./Wear";

type Stroke = { /** metros desde el codo donde nace y donde acaba (negativo, hacia el hombro) */ s: [number, number]; /** ángulo desde el hueco del codo (o desde el frente de la espinilla) donde nace y donde acaba */ f: [number, number]; w: number; /** solo cuando dobla */ bend?: boolean };
const D2R = Math.PI / 180, N = 9;
/** Al doblar: dos trazos por cada lado, uno hacia el hombro y otro hacia la mano. Nacen juntos en el hueco: si mira a la cámara son dos pliegues que cruzan la manga, no cuatro arañazos. */
const ELBOW: Stroke[] = [1, -1].flatMap((q): Stroke[] => [{ s: [-0.006, -0.062], f: [0, 86 * q], w: 0.0105, bend: true }, { s: [0.012, 0.05], f: [0, 70 * q], w: 0.0085, bend: true }]);
/** El pantalón, además: dos trazos cortos encima del dobladillo, cada uno por un lado (`s` se cuenta aquí desde el bajo). */
const ANKLE: Stroke[] = [{ s: [-0.088, -0.074], f: [-64, 6], w: 0.0085 }, { s: [-0.128, -0.119], f: [70, 16], w: 0.0075 }];
const sm = (u: number) => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v); };
/** El color de la raya: el de la tela, casi hasta la tinta. En lo muy oscuro no hay raya que valga: va más clara. */
const HSL = { h: 0, s: 0, l: 0 }; export const creaseTone = (c: THREE.Color, out: THREE.Color): THREE.Color => { c.getHSL(HSL, THREE.SRGBColorSpace); const dark = HSL.l < 0.2; return out.setHSL(HSL.s < 0.08 && !dark ? 0.72 : HSL.h, dark ? HSL.s * 0.8 : Math.max(0.2, HSL.s * 0.66), dark ? Math.min(0.46, HSL.l + 0.17) : HSL.l * 0.3, THREE.SRGBColorSpace); };

/** El trazo lleva el material de la prenda (con su luz y su acabado) teñido: si la prenda cambia de color o de material (un disfraz, el acabado del reparto), él también. */
function ink(on: THREE.Mesh, m: THREE.Mesh): () => void {
  let worn: THREE.Material | null = null; const inks = new Map<string, THREE.Material>();
  return () => { const q = on.material as THREE.MeshToonMaterial; if (q === (worn as unknown) || !q?.color) return; worn = q as THREE.Material; const c = creaseTone(q.color, new THREE.Color()), key = c.getHexString(); let v = inks.get(key);
    if (!v) { const u = q.clone(); u.color.copy(c); u.map = null; v = u as THREE.Material; v.defines = { ...(q.defines ?? {}), CEL_PAINT: "", CEL_CAST: "" }; v.onBeforeCompile = q.onBeforeCompile; v.side = THREE.DoubleSide; v.polygonOffset = true; v.polygonOffsetFactor = -1; v.polygonOffsetUnits = -2; v.depthWrite = false; /* va pintada: no levanta del brazo, o el pase de línea la perfilaba */ inks.set(key, v); } m.material = v; };
}
export type Tube = { cen: Float32Array; tan: Float32Array; arc: Float32Array; r: Float32Array; /** cuánto queda del radio por dentro de la curva (Limbs.bend) */ flat: Float32Array; n: number; l1: number; end: number };
const A = new THREE.Vector3(), T = new THREE.Vector3(), I = new THREE.Vector3(), B = new THREE.Vector3(), P = new THREE.Vector3(), W = new THREE.Vector3(), Nn = new THREE.Vector3(), F = new THREE.Vector3();
/** Trazos de un tubo. `leg`: pernera. Devuelve lo que hay que llamar cada vez que el tubo cambia; `fwd2`, hacia dónde va su segundo tramo. */
export function creases(tube: THREE.Mesh, leg: boolean): ((t: Tube, fwd2: THREE.Vector3, front: THREE.Vector3) => void) | null {
  if (!has("clean_frame")) return null;
  const L = leg ? [...ELBOW, ...ANKLE] : ELBOW, nv = L.length * N * 2, pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), idx: number[] = [];
  L.forEach((_, k) => { for (let i = 0; i + 1 < N; i++) { const a = (k * N + i) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(nv * 2), 2)); g.setIndex(idx);
  const base = tube.material as THREE.MeshToonMaterial, m = new THREE.Mesh(g, base); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false; m.userData.arrugas = true; m.name = "arrugas"; m.renderOrder = 1; tube.add(m);
  const dress = ink(tube, m);
  return (t, fwd2, front) => {
    dress(); I.set(0, -1, 0); const turn = Math.acos(Math.min(1, Math.max(-1, -fwd2.y))) / D2R, k = sm((turn - 30) / 38); I.copy(fwd2).sub(T.set(0, -1, 0)); if (I.lengthSq() < 1e-6) I.copy(front); I.normalize();   // el hueco del codo: hacia donde se cierra
    let w = 0; L.forEach((q) => { const grow = q.bend ? k : 1, long = 0.1 + 0.9 * Math.pow(grow, 0.7) /* al empezar a doblar es cortito, no una raya larga y finísima */, ref = q.bend ? I : front, at0 = q.bend ? t.l1 : t.end;
      for (let i = 0; i < N; i++) { const u = i / (N - 1), s = at0 + q.s[0] + (q.s[1] - q.s[0]) * u * (q.bend ? long : 1), f = (q.f[0] + (q.f[1] - q.f[0]) * u * (q.bend ? long : 1)) * D2R; let j = 1; while (j < t.n - 1 && t.arc[j] < s) j++; const a = j - 1, v = t.arc[j] === t.arc[a] ? 0 : Math.min(1, Math.max(0, (s - t.arc[a]) / (t.arc[j] - t.arc[a]))), mix = (V: Float32Array, o: THREE.Vector3) => o.set(V[a * 3] + (V[j * 3] - V[a * 3]) * v, V[a * 3 + 1] + (V[j * 3 + 1] - V[a * 3 + 1]) * v, V[a * 3 + 2] + (V[j * 3 + 2] - V[a * 3 + 2]) * v);
        mix(t.cen, P); mix(t.tan, T).normalize(); F.copy(ref).addScaledVector(T, -ref.dot(T)); if (F.lengthSq() < 1e-6) F.set(0, 0, 1); F.normalize(); B.crossVectors(T, F); const r = (t.r[a] + (t.r[j] - t.r[a]) * v) * (q.bend ? 1 - (1 - (t.flat[a] + (t.flat[j] - t.flat[a]) * v)) * Math.max(0, Math.cos(f)) : 1); Nn.copy(F).multiplyScalar(Math.cos(f)).addScaledVector(B, Math.sin(f)); P.addScaledVector(Nn, r + 0.0022);
        // de lado a lado del trazo: gordo donde nace la arruga y en punta donde muere
        const ds = (q.s[1] - q.s[0]) / (Math.abs(q.s[1] - q.s[0]) + r * Math.abs(q.f[1] - q.f[0]) * D2R), df = 1 - Math.abs(ds); A.copy(T).multiplyScalar(ds).addScaledVector(W.crossVectors(Nn, F).cross(Nn), 0).addScaledVector(F, -Math.sin(f) * df * Math.sign(q.f[1] - q.f[0])).addScaledVector(B, Math.cos(f) * df * Math.sign(q.f[1] - q.f[0])); W.crossVectors(A, Nn).normalize();
        const half = 0.5 * q.w * Math.min(1, 6 * grow) * (0.55 + 0.45 * grow) * Math.pow(1 - u, 0.75) * Math.min(1, (q.bend ? 0.85 : 0.55) + u * 4); for (const e of [-1, 1]) { pos[w] = P.x + W.x * half * e; pos[w + 1] = P.y + W.y * half * e; pos[w + 2] = P.z + W.z * half * e; nor[w] = Nn.x; nor[w + 1] = Nn.y; nor[w + 2] = Nn.z; w += 3; } } });
    g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true; g.boundingBox = null; g.boundingSphere = null; };
}

/** ARRUGAS DEL TRONCO: donde la camisa se mete en el cinturón, y bajo el brazo. `[ángulo desde el frente, altura]` de cada trazo, de donde nace a donde muere; se repiten al otro lado, un poco distintas. */
type Fold = { p: [number, number][]; w: number };
const TUCK: Fold[] = [{ p: [[0.36, 0], [0.4, 0.034], [0.5, 0.068]], w: 0.0068 }, { p: [[0.78, 0], [0.86, 0.024], [1.0, 0.045]], w: 0.0072 }, { p: [[1.2, 0.004], [1.26, 0.05], [1.4, 0.088]], w: 0.0068 }], LOOSE: Fold[] = [{ p: [[0.98, 0], [1.06, 0.03], [1.2, 0.05]], w: 0.009 }, { p: [[1.36, 0.002], [1.3, 0.05], [1.18, 0.09]], w: 0.008 }], ARMPIT: Fold[] = [{ p: [[1.36, 0.535], [1.16, 0.5], [0.98, 0.488]], w: 0.009 }, { p: [[1.4, 0.49], [1.27, 0.45], [1.15, 0.432]], w: 0.0072 }];
/** `on`: la malla de la camisa (el trazo se mueve y se tiñe con ella); `T`, su superficie; `y`: a qué altura acaba (el cinturón, la goma); `way`: metida por dentro, suelta con goma, o solo la que asoma por una chaqueta abierta. */
export function trunkFolds(on: THREE.Mesh, T: Trunk, y: number, way: "tuck" | "loose" | "open"): THREE.Mesh | null {
  if (!has("clean_frame")) return null; on.updateMatrix(); const back = on.matrix.clone().invert(), nm = new THREE.Matrix3().getNormalMatrix(back), v3 = new THREE.Vector3(); const L: Fold[] = (way === "tuck" ? TUCK : way === "loose" ? LOOSE : [{ p: [[0.17, 0], [0.2, 0.034], [0.27, 0.07]], w: 0.0074 } as Fold]).map((q) => ({ w: q.w, p: q.p.map(([f, h]) => [f, y + h] as [number, number]) })); if (way !== "open") L.push(...ARMPIT);
  const pos: number[] = [], nor: number[] = [], idx: number[] = [], a = new THREE.Vector3(), b = new THREE.Vector3(), n = 10, at = (q: Fold, s: number, u: number) => { const v = 1 - u, m = (i: 0 | 1) => q.p[0][i] * v * v + 2 * q.p[1][i] * u * v + q.p[2][i] * u * u, k = s < 0 ? 0.92 : 1; return onTrunk(T, s * m(0) * k, y + (m(1) - y) * (m(1) < y + 0.2 ? (s < 0 ? 0.8 : 1) : 1), 0.0028); };
  for (const q of L) for (const s of [-1, 1]) { const o = pos.length / 3; for (let i = 0; i < n; i++) { const u = i / (n - 1), c = at(q, s, u), h = 0.5 * q.w * Math.pow(1 - u, 0.75) * Math.min(1, 0.5 + u * 5); a.copy(at(q, s, Math.min(1, u + 0.05)).p).sub(at(q, s, Math.max(0, u - 0.05)).p); b.crossVectors(a, c.n).normalize(); for (const e of [-1, 1]) { v3.copy(c.p).addScaledVector(b, h * e).applyMatrix4(back); pos.push(v3.x, v3.y, v3.z); v3.copy(c.n).applyMatrix3(nm).normalize(); nor.push(v3.x, v3.y, v3.z); } if (i) { const j = o + i * 2; idx.push(j - 2, j - 1, j, j - 1, j + 1, j); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); g.setIndex(idx);
  const m = new THREE.Mesh(g, on.material); m.castShadow = false; m.receiveShadow = false; m.userData.arrugas = true; m.name = "arrugas"; m.renderOrder = 1; on.add(m); const tint = ink(on, m); tint(); const base = m.updateMatrixWorld; m.updateMatrixWorld = function (f?: boolean) { tint(); base.call(this, f); }; return m;
}
