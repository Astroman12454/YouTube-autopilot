/** PELO (24-12-2026). Antes era un casco: media esfera cortada con el borde a cuchillo, tres salchichas de flequillo y púas finas como
 *  espinas. Ahora es una sola masa cerrada que sigue el cráneo, con línea de pelo de verdad (frente, patilla, oreja libre, nuca), borde
 *  redondeado con grosor y mechones que se marcan solos con la línea de tinta. Medidas en cráneos: la cabeza es una esfera de radio 1;
 *  quien lo usa la escala como la calavera. Todo es geometría fija: nada depende del tiempo. */
import * as THREE from "three";

export type HairCut = {
  front?: number;    // altura de la línea de la frente (0 = ojos, 1 = coronilla)
  nape?: number;     // hasta dónde baja por detrás (−0,6 = nuca; −1,9 = melena por los hombros)
  burn?: number;     // hasta dónde baja la patilla, delante de la oreja
  thick?: number;    // grosor del pelo
  puff?: number;     // volumen de más arriba
  locks?: number;    // mechones en toda la vuelta
  wave?: number;     // cuánto ondula el borde (picos del flequillo y de la nuca)
  part?: number;     // raya: −1 izquierda, 1 derecha, 0 sin raya. El flequillo se echa hacia el otro lado
  flare?: number;    // la melena se abre abajo
  sway?: number;     // onda de la melena: más ancha a la altura de la cara y recogida en las puntas (recta parecía un velo)
  groove?: number;   // hondura del surco entre mechones (0,38 = marcado; casi 0 = masa lisa, como un afro)
  lite?: boolean;    // malla ligera para la gente de fondo
};
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const step = (a: number, b: number, x: number) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
const cache = new Map<string, THREE.BufferGeometry>();

export function hairGeo(cut: HairCut = {}): THREE.BufferGeometry {
  const o = { front: 0.5, nape: -0.62, burn: -0.02, thick: 0.13, puff: 0.06, locks: 9, wave: 0.1, part: 0, flare: 0, sway: 0, groove: 0.38, lite: false, ...cut }, key = JSON.stringify(o);
  const hit = cache.get(key); if (hit) return hit;
  const PER = o.lite ? 4 : 10, NU = o.locks * PER, NT = o.lite ? 9 : 22, NR = o.lite ? 4 : 7, rows = NT + NR + 1;   // NU múltiplo de los mechones: el surco cae justo en una columna de vértices
  const pos: number[] = [], idx: number[] = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < NU; i++) {
    const f = (i / NU) * Math.PI * 2 - Math.PI, a = Math.abs(f), s = Math.sin(f), c = Math.cos(f);   // f = 0 delante
    const lock = Math.abs(Math.sin((i / PER) * Math.PI));                       // 0 en el surco, 1 en medio del mechón
    // línea del pelo: frente → patilla delante de la oreja → hueco de la oreja → nuca
    let end = mix(o.front, o.burn, step(0.72, 1.12, a)); end = mix(end, 0.24, step(1.2, 1.38, a)); end = mix(end, o.nape, step(1.62, 2.15, a));
    if (o.nape < -1) end = mix(mix(o.front, 0.1, step(0.72, 1.0, a)), o.nape, step(0.98, 1.28, a));   // melena: tapa la oreja y cae recta
    if (o.part) { const side = f * o.part; end += (side > 0 ? 0.16 : -0.1) * (1 - step(0.5, 0.95, a)); }   // la raya despeja un lado de la frente y el flequillo cae hacia el otro
    end -= o.wave * (lock - 0.4) * (o.nape < -1 && a > 1.1 ? 2.6 : a < 1.0 || a > 1.75 ? 1 : 0.35);   // la melena acaba en puntas, no cortada a tabla
    const long = end < -0.35, th = o.thick * mix(1 - o.groove, 1, Math.pow(lock, 0.7));
    // bajada por fuera hasta la línea y vuelta redonda hacia dentro
    const u = Math.min(1, j / NT), y0 = Math.min(0.985, end);
    let y: number, r: number;
    if (!long) { const t = u * Math.acos(Math.max(-1, y0)); y = Math.cos(t); r = Math.sin(t); }
    else { const h = Math.PI / 2 + Math.abs(y0), d = u * h; if (d < Math.PI / 2) { y = Math.cos(d); r = Math.sin(d); } else { y = -(d - Math.PI / 2); const fall = o.nape < -1 ? 1 + o.flare * -y + o.sway * Math.sin(-y * 3.1) : Math.sqrt(Math.max(0.05, 1 - y * y)); r = fall; } }
    let out = th * mix(0.75, 1, step(0, 0.35, u)) + o.puff * step(0.15, 0.95, y); let down = 0;
    if (j > NT) { const q = (j - NT) / NR * Math.PI; down = Math.sin(q) * th * 0.55; out = mix(out, -0.12, (1 - Math.cos(q)) / 2); if (q > 2.4) down -= (q - 2.4) * 0.12; }
    const R = r + out * (r > 0.02 ? 1 : 0) * Math.min(1, r * 2.2);
    pos.push(R * s, y + out * Math.max(0, y) - down, R * c);
  }
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < NU; i++) { const i2 = (i + 1) % NU, a = j * NU + i, b = j * NU + i2, c = a + NU, d = b + NU; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); g.setIndex(idx); g.computeVertexNormals();
  cache.set(key, g); return g;
}

/** Mechón suelto (púa, tupé, punta de coleta): gordo en la base, curvado hacia `bend` y acabado en punta redonda. Sale del origen hacia +y. */
export function tuftGeo(len = 1, wide = 0.42, bend = 0.35): THREE.BufferGeometry {
  const key = `t${len}|${wide}|${bend}`, hit = cache.get(key); if (hit) return hit;
  const N = 16, M = 14, B = 5, pos: number[] = [], idx: number[] = [], ring = (cx: number, cy: number, w: number) => { for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2; pos.push(cx + Math.cos(a) * w, cy, Math.sin(a) * w * 0.8); } };
  // base redonda (cerrada: por debajo se veía hueco) y punta con un solo vértice: con el anillo entero en el mismo punto, el contorno se
  // abría ahí como una flor y dejaba motas claras en cada púa
  for (let j = 1; j <= B; j++) { const q = (j / (B + 1)) * Math.PI / 2; ring(0, -Math.cos(q) * wide * 0.6, Math.sin(q) * wide); }
  for (let j = 0; j < M; j++) { const v = (j / M) * 0.985; ring(bend * len * v * v, len * v, wide * Math.pow(1 - Math.pow(v, 1.55), 0.8)); }
  const R = B + M, low = R * N, tip = low + 1; pos.push(0, -wide * 0.6, 0, bend * len, len, 0);
  for (let j = 0; j < R - 1; j++) for (let i = 0; i < N; i++) { const i2 = (i + 1) % N, a = j * N + i, b = j * N + i2, c = a + N, d = b + N; idx.push(a, c, b, b, c, d); }
  for (let i = 0; i < N; i++) { const i2 = (i + 1) % N; idx.push(low, i, i2, (R - 1) * N + i, tip, (R - 1) * N + i2); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); g.setIndex(idx); g.computeVertexNormals();
  cache.set(key, g); return g;
}

/** Los cortes del reparto. */
export const CUTS: Record<string, HairCut> = {
  short: { front: 0.58, part: 1, thick: 0.13, puff: 0.1, locks: 9, wave: 0.1 },
  spiky: { front: 0.56, thick: 0.1, puff: 0.02, locks: 11, wave: 0.12 },
  ponytail: { front: 0.57, part: -1, thick: 0.12, puff: 0.06, locks: 11, wave: 0.08, burn: -0.12 },
  bun: { front: 0.57, part: 1, thick: 0.12, puff: 0.08, locks: 11, wave: 0.08, burn: -0.1, nape: -0.5 },
  long: { front: 0.57, part: 1, thick: 0.14, puff: 0.08, locks: 13, wave: 0.12, nape: -1.62, flare: 0.05, sway: 0.1, groove: 0.72 },
  crop: { front: 0.56, thick: 0.08, puff: 0.02, locks: 13, wave: 0.05 },
  puff: { front: 0.5, thick: 0.4, puff: 0.16, locks: 13, wave: 0.05, burn: 0.14, nape: -0.35, groove: 0.1 },   // afro: masa redonda, sin mechones
};

/** Barba de una pieza: de patilla a patilla por debajo de la boca, con mechones, y colgando `len` cráneos por delante. Entre mechón y mechón hay un pliegue de
 *  verdad (24-12-2026): con el color plano, sin él, una barba larga era un babero liso. `side`: hasta dónde sube la patilla (por debajo de 0,1 acaba redonda bajo la oreja: era un pico). Nace por debajo de la boca y se marca al caer. */
export function beardGeo(len = 1.5, locks = 9, thick = 0.16, mouth = -0.34, lite = false, groove = 0.7, side = 0.12): THREE.BufferGeometry {
  const key = `b${len}|${locks}|${thick}|${mouth}|${lite}|${groove}|${side}`, hit = cache.get(key); if (hit) return hit;
  const PER = lite ? 4 : 8, NU = locks * PER, NT = lite ? 7 : 16, NR = lite ? 3 : 6, rows = NT + NR + 1, cols = locks * (PER + 1), pos: number[] = [], idx: number[] = [], A = 1.42;
  for (let j = 0; j < rows; j++) for (let L = 0; L < locks; L++) for (let q = 0; q <= PER; q++) { const i = L * PER + q;
    const f = (i / NU) * 2 * A - A, k = Math.abs(f) / A, lock = Math.abs(Math.sin((i / PER) * Math.PI)), edge = Math.pow(1 - Math.pow(k, 4), 0.5);
    const top = mix(mouth, side, step(0.3, 0.85, k)) - (side < 0.1 ? 0.42 * step(0.7, 1, k) ** 1.6 : 0), bot = Math.min(top - 0.1, -0.35 - (len - 0.35) * Math.pow(Math.cos(f * 0.98), 0.75) - 0.1 * (lock - 0.4)), th = thick * edge * mix(groove, 1, lock);
    const u = Math.min(1, j / NT), y = mix(top, bot, u), sph = Math.sqrt(Math.max(0.12, 1 - Math.min(0.9, y * y))), r = y > -0.45 ? sph : mix(0.893, 0.55, step(-0.45, -2.1, y));
    let out = th * step(0, side < 0.1 ? 0.07 : 0.2, u) + 0.01, down = 0;
    if (j > NT) { const w = ((j - NT) / NR) * Math.PI; down = Math.sin(w) * th * 0.6; out = mix(out, -0.14, (1 - Math.cos(w)) / 2); }
    pos.push((r + out) * Math.sin(f), y - down, (r + out) * Math.cos(f));
  }
  for (let j = 0; j < rows - 1; j++) for (let L = 0; L < locks; L++) for (let q = 0; q < PER; q++) { const a = j * cols + L * (PER + 1) + q, b = a + 1, c = a + cols, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); g.setIndex(idx); g.computeVertexNormals();
  const N = g.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3(), m = new THREE.Vector3();
  for (let j = 0; j < rows; j++) for (let L = 0; L < locks - 1; L++) { const p = j * cols + L * (PER + 1) + PER, q = p + 1, hard = step(0.22, 0.5, Math.min(1, j / NT)); a.fromBufferAttribute(N, p); b.fromBufferAttribute(N, q); m.copy(a).add(b).normalize(); a.lerp(m, 1 - hard).normalize(); b.lerp(m, 1 - hard).normalize(); N.setXYZ(p, a.x, a.y, a.z); N.setXYZ(q, b.x, b.y, b.z); }
  cache.set(key, g); return g;
}

/** Coleta: nace en la goma, sube, se abre hacia un lado y cae acabando en punta. Medidas en cráneos, con la goma en el origen. */
export function ponyGeo(): THREE.BufferGeometry {
  const key = "pony", hit = cache.get(key); if (hit) return hit;
  const C = new THREE.CatmullRomCurve3([[-0.08, -0.14, 0.05], [0.05, 0.1, -0.02], [0.3, 0.36, -0.08], [0.66, 0.36, -0.1], [0.92, 0.02, -0.06], [0.98, -0.5, 0], [0.8, -0.98, 0.06]].map((q) => new THREE.Vector3(...q)), false, "centripetal");
  const N = 26, M = 16, pos: number[] = [], idx: number[] = [], Z = new THREE.Vector3(0, 0, 1), X = new THREE.Vector3(), P = new THREE.Vector3(), T = new THREE.Vector3();
  const R = (v: number) => (v < 0.14 ? mix(0.13, 0.15, v / 0.14) : v < 0.5 ? mix(0.15, 0.34, step(0.14, 0.5, v)) : 0.34 * Math.pow(Math.max(0, 1 - Math.pow((v - 0.5) / 0.5, 2.1)), 0.72));
  for (let i = 0; i <= N; i++) { const v = i / N; C.getPointAt(v, P); C.getTangentAt(v, T); X.crossVectors(T, Z).normalize(); const r = Math.max(0.002, R(v)); for (let j = 0; j < M; j++) { const a = (j / M) * Math.PI * 2, c = Math.cos(a) * r, d = Math.sin(a) * r * 0.82; pos.push(P.x + X.x * c, P.y + X.y * c, P.z + X.z * c + d); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const j2 = (j + 1) % M, a = i * M + j, b = i * M + j2, c = a + M, d = b + M; idx.push(a, c, b, b, c, d); }
  for (let j = 1; j < M - 1; j++) idx.push(0, j, j + 1, N * M, N * M + j + 1, N * M + j);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); g.setIndex(idx); g.computeVertexNormals();
  cache.set(key, g); return g;
}

type Maker = { mesh(g: THREE.BufferGeometry, c: number, x: number, y: number, z: number, line?: number, p?: THREE.Object3D): THREE.Mesh };
const sized = (g: THREE.BufferGeometry, x: number, y: number, z: number) => { const key = `s${g.uuid}|${x}|${y}|${z}`, hit = cache.get(key); if (hit) return hit; const h = g.clone().scale(x, y, z); cache.set(key, h); return h; };
/** Peina una cabeza: `R` = radios de la calavera (x, y, z) y `cy` su centro. Lleva el pelo, y las púas, el moño o la coleta del corte. */
export function combHair(k: Maker, head: THREE.Object3D, style: string, color: number, R: [number, number, number], cy: number, line = 0.028, cut?: HairCut) {
  if (style === "bald") { k.mesh(sized(fringeGeo(), R[0], R[1], R[2]), color, 0, cy, 0, line, head); return; }
  const [rx, ry, rz] = R, add = (g: THREE.BufferGeometry, x: number, y: number, z: number, c = color) => k.mesh(g, c, x * rx, cy + y * ry, z * rz, line, head);
  add(sized(hairGeo({ ...(CUTS[style] ?? CUTS.short), ...cut }), rx, ry, rz), 0, 0, 0);
  if (style === "spiky") {   // púas gordas en dos filas, de punta redonda y echadas hacia un lado, como un tupé de dibujos
    const T1 = sized(tuftGeo(0.66, 0.34, 0.5), rx, ry, rz), T2 = sized(tuftGeo(0.52, 0.32, 0.45), rx, ry, rz);
    // de atrás adelante y todas peinadas hacia el mismo lado: en fila y abiertas en abanico parecían una corona
    [[-0.5, 0.66, 0.42, 0.55, 0.85], [-0.16, 0.8, 0.5, 0.5, 1.05], [0.2, 0.82, 0.46, 0.42, 1.12], [0.52, 0.66, 0.36, 0.3, 0.86]].forEach(([x, y, z, fw, q]) => { const m = add(T1, x, y, z); m.rotation.set(fw, 0, -0.55 * x - 0.12); m.scale.setScalar(q); });
    [[-0.58, 0.68, -0.06, 0.9], [-0.22, 0.9, -0.02, 1.05], [0.16, 0.92, -0.08, 1.1], [0.52, 0.76, -0.1, 0.95]].forEach(([x, y, z, q]) => { const m = add(T2, x, y, z); m.rotation.set(-0.05, 0, -0.6 * x - 0.16); m.scale.setScalar(q); });
    [[-0.36, 0.62, -0.58, 0.9], [0.04, 0.72, -0.62, 1], [0.42, 0.6, -0.56, 0.9]].forEach(([x, y, z, q]) => { const m = add(T2, x, y, z); m.rotation.set(-0.8, 0, -0.5 * x - 0.1); m.scale.setScalar(q); });
  }
  if (style === "bun") {   // moño con su vuelta y su coletero
    const b = add(sized(new THREE.SphereGeometry(0.42, 22, 16), rx, ry * 0.92, rz), 0, 1.36, -0.36); b.rotation.x = -0.2;
    const t = add(sized(new THREE.TorusGeometry(0.27, 0.075, 10, 24), rx, rx, rx), 0, 1.13, -0.27); t.rotation.x = Math.PI / 2 - 0.25;
  }
  if (style === "ponytail") {   // coleta alta a un lado (24-12-2026): por detrás de la cabeza no se veía nunca de frente y la hermana y la cajera parecían ir con el pelo corto
    const g = new THREE.Group(); g.position.set(0.5 * rx, cy + 0.7 * ry, -0.56 * rz); g.userData.jig = "pony"; head.add(g); const o = { mesh: (q: THREE.BufferGeometry, c: number, z = 0) => k.mesh(q, c, 0, 0, z, line, g) };
    o.mesh(sized(ponyGeo(), rx, ry, rz), color); const t = o.mesh(sized(new THREE.TorusGeometry(0.2, 0.085, 10, 20), rx, rx, rx), 0xff6ab4); t.position.set(0.05 * rx, 0.08 * ry, -0.01); t.rotation.set(1.25, 0, -0.62);
  }
}
/** Bigote de dos guías: gordas en el centro y finas en la punta. `up` = las puntas miran arriba (1) o abajo (−1). */
export function mustache(k: Maker, head: THREE.Object3D, color: number, w: number, x: number, y: number, z: number, up = -1, line = 0.016) {
  const m = k.mesh(sized(stacheGeo(up), w, w, w), color, x, y, z, line, head); return [m]; }
/** Bigote de una pieza, de punta a punta, con su muesca bajo la nariz (25-12-2026: eran dos mechones montados uno en otro y, de cerca, en el cruce salía una elipse a puntos). */
export function stacheGeo(up = -1): THREE.BufferGeometry {
  const key = `stache${up}`, hit = cache.get(key); if (hit) return hit;
  const N = 18, M = 46, pos: number[] = [], idx: number[] = [], at = (u: number) => { const v = Math.abs(u), X = 0.9 * u; return { x: X, y: up * 0.34 * v * v - 0.04 * v, z: -0.2 * (Math.sqrt(X * X + 0.02) - 0.1414) }; };
  const rad = (u: number) => { const v = Math.abs(u); return 0.3 * Math.pow(Math.max(0, 1 - Math.pow(v, 1.55)), 0.8) * (0.72 + 0.28 * step(0, 0.24, v)); };
  for (let j = 1; j < M; j++) { const u = -Math.cos((j / M) * Math.PI) * 0.5 + (j / M - 0.5), c = at(u), d = at(u + 0.004 * (u < 0 ? 1 : -1)), tx = (d.x - c.x) * (u < 0 ? 1 : -1), ty = (d.y - c.y) * (u < 0 ? 1 : -1), L = Math.hypot(tx, ty) || 1, nx = -ty / L, ny = tx / L, r = rad(u);
    for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, q = Math.cos(a) * r; pos.push(c.x + nx * q, c.y + ny * q, c.z + Math.sin(a) * r * 0.53); } }
  const R = M - 1, lo = R * N, hi = lo + 1, A = at(-1), B = at(1); pos.push(A.x, A.y, A.z, B.x, B.y, B.z);
  for (let j = 0; j < R - 1; j++) for (let i = 0; i < N; i++) { const i2 = (i + 1) % N, a = j * N + i, b = j * N + i2, c = a + N, d = b + N; idx.push(a, b, c, b, d, c); }
  for (let i = 0; i < N; i++) { const i2 = (i + 1) % N; idx.push(lo, i2, i, (R - 1) * N + i, (R - 1) * N + i2, hi); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); g.setIndex(idx); g.computeVertexNormals();
  cache.set(key, g); return g; }
/** Pelo de calvo: la herradura de oreja a oreja por la nuca, que pasa por encima de las orejas (antes, dos bolas como botones). */
export function fringeGeo(): THREE.BufferGeometry {
  const key = "fringe", hit = cache.get(key); if (hit) return hit;
  const locks = 11, PER = 8, NU = locks * PER, NT = 10, NR = 6, rows = NT + 2 * NR + 1, A = 1.98, pos: number[] = [], idx: number[] = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i <= NU; i++) {
    const f = (i / NU) * 2 * A - A, k = Math.abs(f) / A, lock = Math.abs(Math.sin((i / PER) * Math.PI)), edge = Math.pow(Math.max(0, 1 - Math.pow(k, 8)), 0.5);
    const top = mix(0.3, 0.36, k), bot = mix(mix(-0.52, 0.13, step(0.55, 0.72, k)), 0.0, step(0.88, 0.97, k)) - 0.07 * (lock - 0.4), th = 0.15 * edge * mix(0.72, 1, lock);
    let y: number, out: number;
    if (j < NR) { const q = (j / NR) * Math.PI; y = top + Math.sin(q) * th * 0.45; out = mix(-0.12, th, (1 - Math.cos(q)) / 2); }
    else if (j <= NR + NT) { y = mix(top, bot, (j - NR) / NT); out = th; }
    else { const q = ((j - NR - NT) / NR) * Math.PI; y = bot - Math.sin(q) * th * 0.45; out = mix(th, -0.12, (1 - Math.cos(q)) / 2); }
    const r = Math.sqrt(Math.max(0.05, 1 - y * y)) + out; pos.push(-r * Math.sin(f), y, -r * Math.cos(f));
  }
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); g.setIndex(idx); g.computeVertexNormals();
  cache.set(key, g); return g;
}
/** Visera de gorra: media luna de ancho `w` que asoma `out` por delante, algo caída por los lados. */
export function billGeo(w: number, out: number, th = 0.036): THREE.BufferGeometry {
  const key = `v${w}|${out}|${th}`, hit = cache.get(key); if (hit) return hit;
  const g = new THREE.SphereGeometry(1, 30, 14), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const u = P.getX(i), v = P.getY(i), q = P.getZ(i), ax = Math.sign(u) * Math.pow(Math.abs(u), 0.86); P.setXYZ(i, (ax * w) / 2, (v * th) / 2 - 0.13 * w * u * u, q * out); }
  g.computeVertexNormals(); cache.set(key, g); return g;
}
