/** LO ESCRITO, ENTERO O FUERA, TAMBIÉN CON LA CÁMARA PUESTA A MANO (31-12-2026, vistos cuatro vídeos plano a plano: «GAME SHOW» se leía «E SHOW»; «COUNTY COURT», «COUN…URT» detrás del juez; la carta de la heladería, «3 5» a un lado
 *  y «O T» al otro; uno de cada cuatro planos). En los planos normales cada cartel busca su sitio (Tidy.wholeSigns); en estos, el rótulo es parte de la pieza —la fachada, la marquesina, el costado del barco— y nadie lo miraba. En una
 *  serie se hace trampa con el fondo, y aquí igual: LAS LETRAS se corren por su propia tabla (o encogen algo) hasta que se leen enteras y nadie las tapa; si no hay sitio, la tabla se queda lisa. Se decide una vez por plano, mirando
 *  siete momentos de él, y no se mueven mientras dura.
 *   · No se toca lo que se mueve, lo que alguien lleva puesto o en la mano, lo menudo (los códigos de una máquina de patatas), lo que se repite en fila ni lo que está en su sitio y se lee.
 *   · Lo que el guion ha escrito (`text` en la pieza) no se quita nunca: si no cabe, es el cuadro el que se corre un poco (`frameWords`). */
import * as THREE from "three";
import { headSpot, how, type Reframe } from "./Framing";
import { raster, skins, type Grid } from "./Layers";

type O3 = THREE.Object3D;
export type WordFix = { o: O3; p: THREE.Vector3; s: THREE.Vector3; dx: number; dy: number; k: number; off: boolean };
/** `far`, `least`: hasta dónde se puede correr y cuánto encoger (una chapa con su fondo, o un renglón de una lista, casi nada). */
export type Item = { o: O3; hw: number; hh: number; mine: boolean; plate?: boolean; far?: number; least?: number };
/** Un momento del plano visto desde las letras: entre qué dos puntos de su renglón cabe el cuadro, entre qué alturas, lo que va escrito por encima (`hid`) y qué puntos tapa algo que está delante (`block`: una cabeza, un coche, una bandera). Todo en metros de la propia placa. */
export type Box4 = [number, number, number, number];   // x0, x1, y0, y1
export type Look = { lo: number; hi: number; lowY: number; topY: number; hid: Box4[]; px: number; block?: (x: number, y: number) => boolean };
export const WORD_LIM = 0.95, WORD_TOP = 0.93, WORD_LOW = -0.975, KS = [1, 0.92, 0.84, 0.76, 0.68, 0.6];
const V = new THREE.Vector3(), M4 = new THREE.Matrix4(), Q4 = new THREE.Matrix4();
const shown = (o: O3) => { for (let q: O3 | null = o; q; q = q.parent) if (!q.visible) return false; return true; };

/** Las letras del sitio que se pueden correr. `script`: lo que pone el guion, para saber cuáles son suyas. */
export function wordsIn(scene: O3, script = ""): Item[] {
  const L: Item[] = [], said = (t: string) => { const w = t.toUpperCase().split(/[^A-Z0-9$]+/).filter((x) => x.length > 2); return !!script && w.length > 0 && w.every((x) => script.includes(x)); };
  const walk = (o: O3) => { const d = o.userData; if (d.celActor && o.visible) { o.traverse((q) => { if (q.userData.cosido) q.children.forEach(walk); }); return; }   /* la chapa que lleva en el pecho (Worn.ts) también se lee */ if (!o.visible && !d.fuera || d.fondo || d.head || d.propName || d.plano || d.upper) return;
    if ((o as THREE.Mesh).isMesh && !d.bare) { const a = d.ancho as [string, number] | undefined, h = d.letras as number | undefined, w = d.sign as number | undefined, pl = d.plate as number | undefined;
      if (a?.[0] && a[1] > 0.1 && h) L.push({ o, hw: a[1] / 2, hh: 0.4 * h, mine: said(a[0]) }); else if (w && pl && d.texto) L.push({ o, hw: w / 2, hh: pl, mine: said(String(d.texto)), plate: true, far: Math.min(0.7, 0.5 * w) }); }
    o.children.forEach(walk); };
  scene.children.forEach(walk); return L;
}

/** Desde las letras, con la cámara como está ahora. `null`: no se ven (detrás, de canto, de espaldas o diminutas). `veils`: lo que va escrito por encima, el titular y el subtítulo (en pantalla, de −1 a 1). */
export function lookOf(it: Item, c: THREE.PerspectiveCamera, veils: Box4[], map?: Veil | null): Look | null {
  const { o, hw, hh } = it; if (!shown(o) && !o.userData.fuera) return null; o.updateWorldMatrix(true, false); const e = M4.multiplyMatrices(c.projectionMatrix, Q4.copy(c.matrixWorld).invert()).multiply(o.matrixWorld).elements;
  const w0 = e[15], n = V.set(o.matrixWorld.elements[8], o.matrixWorld.elements[9], o.matrixWorld.elements[10]).normalize(), P = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld), away = c.position.clone().sub(P); if (w0 < 0.1 || n.dot(away.normalize()) < 0.3) return null;
  const X = (u: number) => (u * w0 - e[12]) / (e[0] - u * e[3]), Y = (v: number) => (v * w0 - e[13]) / (e[5] - v * e[7]), lo = X(-WORD_LIM), hi = X(WORD_LIM); if (!(hi > lo)) return null;
  const px = ((2 * hh * e[5]) / w0) * 960, lowY = Y(WORD_LOW), topY = Y(WORD_TOP); if (px < 13 || !(topY > lowY) || Y(-1) > hh || Y(1) < -hh || Math.min(hw, X(1)) - Math.max(-hw, X(-1)) < 0.2 * hw) return null;
  const hid = veils.map((q): Box4 => [X(q[0]), X(q[1]), Y(q[2]), Y(q[3])]), M = map ? map.view.clone().multiply(o.matrixWorld).elements : null;
  const block = map && M ? (x: number, y: number) => { const d = -(M[2] * x + M[6] * y + M[14]); if (d < 0.1) return false; const g = map.g, i = Math.floor(((M[0] * x + M[4] * y + M[12]) / d - g.u0) / g.q), j = Math.floor(((M[1] * x + M[5] * y + M[13]) / d - g.v0) / g.q); return i >= 0 && j >= 0 && i < g.nu && j < g.nv && map.F[j * g.nu + i] < d - 0.09; } : undefined;
  return { lo, hi, lowY, topY, hid, px, block };
}
/** Lo que tapa en un momento del plano, en celdas: a qué distancia está lo primero que se ve en cada una. */
type Veil = { g: Grid; F: Float32Array; view: THREE.Matrix4 };
export function veilMap(scene: O3, c: THREE.PerspectiveCamera, nu = 120): Veil {
  const e = c.projectionMatrix.elements, u0 = (-1.04 + e[8]) / e[0], v0 = (-1.04 + e[9]) / e[5], q = 2.08 / e[0] / nu, g: Grid = { u0, v0, q, nu, nv: Math.ceil(2.08 / e[5] / q) }, F = new Float32Array(g.nu * g.nv).fill(1e9), view = c.matrixWorld.clone().invert();
  raster(skins(scene, (o) => !!o.userData.plano || !!o.userData.outline || !(o.layers.mask & 1) && (o as THREE.Mesh).isMesh && !o.children.length), view, g, (i, d) => { if (d < F[i]) F[i] = d; }); return { g, F, view };
}
/** Cuánto se lee en ese momento (0–1) si las letras se corren `dx`, `dy` y miden `k` de lo que medían. */
export function reads(it: Item, q: Look, dx: number, dy: number, k: number): number {
  const a = dx - it.hw * k, b = dx + it.hw * k, w = b - a, y0 = dy - it.hh * k, y1 = dy + it.hh * k, h = y1 - y0, out = Math.max(0, q.lo - a) + Math.max(0, b - q.hi); let hid = 0; for (const [h0, h1, v0, v1] of q.hid) { const x = Math.min(b, h1) - Math.max(a, h0), y = Math.min(y1, v1) - Math.max(y0, v0); if (x > 0 && y > 0) hid = Math.max(hid, (x / w) * Math.min(1, (1.6 * y) / h)); }
  if (q.block) { let n = 0; for (let i = 0; i < 9; i++) for (const j of [-0.5, 0.5]) { const x = a + (w * (i + 0.5)) / 9; if (x > q.lo - 0.02 && x < q.hi + 0.02 && q.block(x, dy + j * it.hh * k)) n++; } hid = Math.max(hid, n / 18); }
  const v = (Math.max(0, y1 - q.topY) + Math.max(0, q.lowY - y0)) / h; return Math.max(0, 1 - 3.2 * Math.max(0, out / w - 0.004) - 2.2 * Math.max(0, hid - 0.03) - 1.6 * Math.max(0, v - 0.08));
}

/** El color de un vértice: lo quieto del sitio va fundido en una sola malla y el color de cada pieza viaja ahí; por el material, la pegatina roja y el cartón eran lo mismo. */
const dyed = (a: THREE.BufferAttribute, i: number) => 0x1000000 + (Math.round(a.getX(i) * 63) << 12) + (Math.round(a.getY(i) * 63) << 6) + Math.round(a.getZ(i) * 63);
/** Y `tone(x, y)`: de qué color es ahí (la pegatina no es la caja). */
export type Relief = ((x: number, y: number) => number | null) & { tone: (x: number, y: number) => number | null };
/** El relieve de lo que hay detrás de las letras, visto de frente: `at(x, y)` = a qué altura queda lo más saliente (0, el plano de las letras). */
export function reliefOf(scene: O3, it: Item, skip: Set<O3>, reach = 4): Relief {
  const inv = it.o.matrixWorld.clone().invert(), T: number[] = [], K: number[] = [], S = new THREE.Sphere(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), M = new THREE.Matrix4();
  const walk = (o: O3) => { if (!o.visible || o.userData.celActor || skip.has(o) || o.userData.plano) return; const m = o as THREE.Mesh, g = m.isMesh ? m.geometry : undefined, mt = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.Material | undefined;
    if (g?.attributes?.position && m.layers.mask & 1 && !(m as unknown as THREE.InstancedMesh).isInstancedMesh && mt && mt.side !== THREE.BackSide /* el cascarón negro del contorno no es la tabla: con él, «FRAGILE» podía irse de su pegatina */ && !m.userData.outline && !(mt.transparent && (mt.opacity < 0.6 || mt.blending === THREE.AdditiveBlending))) { M.multiplyMatrices(inv, m.matrixWorld); const tone = (mt as THREE.MeshBasicMaterial).map ? -2 - m.id : (mt as THREE.MeshBasicMaterial).color?.getHex?.() ?? -1;   /* una pegatina pintada solo es igual a sí misma: «FRAGILE» se iba a la etiqueta de al lado, blanco sobre blanco */  if (!g.boundingSphere) g.computeBoundingSphere(); S.copy(g.boundingSphere!).applyMatrix4(M); const CA = g.attributes.color as THREE.BufferAttribute | undefined;
      if (Math.abs(S.center.z) < S.radius + 0.4 && Math.abs(S.center.x) < S.radius + reach && Math.abs(S.center.y) < S.radius + 1.2) { const p = g.attributes.position as THREE.BufferAttribute, ix = g.index, n = ix ? ix.count : p.count, at = (v: THREE.Vector3, i: number) => v.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(M);
        for (let i = 0; i + 2 < n; i += 3) { at(A, i); at(B, i + 1); at(C, i + 2); const z1 = Math.max(A.z, B.z, C.z), z0 = Math.min(A.z, B.z, C.z); if (z1 < -0.35 || z0 > 0.14 || Math.max(A.x, B.x, C.x) < -reach || Math.min(A.x, B.x, C.x) > reach || Math.max(A.y, B.y, C.y) < -1.2 || Math.min(A.y, B.y, C.y) > 1.2) continue; const cr = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x); if (Math.abs(cr) < 1e-7 || cr < 0 && mt.side !== THREE.DoubleSide) continue; T.push(A.x, A.y, A.z, B.x, B.y, B.z, C.x, C.y, C.z); K.push(CA && !(mt as THREE.MeshBasicMaterial).map ? dyed(CA, ix ? ix.getX(i) : i) : tone); } } }
    o.children.forEach(walk); };
  scene.children.forEach(walk);
  let on = -1; const at = (x: number, y: number) => { let top: number | null = null; on = -1; for (let i = 0; i < T.length; i += 9) { const x0 = T[i], y0 = T[i + 1], x1 = T[i + 3], y1 = T[i + 4], x2 = T[i + 6], y2 = T[i + 7], d = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2); if (Math.abs(d) < 1e-9) continue; const a = ((y1 - y2) * (x - x2) + (x2 - x1) * (y - y2)) / d, b = ((y2 - y0) * (x - x2) + (x0 - x2) * (y - y2)) / d, c = 1 - a - b; if (a < -1e-4 || b < -1e-4 || c < -1e-4) continue; const z = a * T[i + 2] + b * T[i + 5] + c * T[i + 8]; if (z > -0.35 && z < 0.14 && (top === null || z > top)) { top = z; on = i / 9; } } return top; };
  return Object.assign(at, { tone: (x: number, y: number) => (at(x, y) === null ? null : K[on]) });
}

/** Dónde ponerlas: de las combinaciones que se leen mejor, la que menos las mueve y cae entera sobre su tabla. `free`: ¿cabe ahí? */
export function placeWord(it: Item, L: Look[], free: (dx: number, dy: number, k: number) => boolean): { dx: number; dy: number; k: number; was: number; now: number } | null {
  const mean = (dx: number, dy: number, k: number) => L.reduce((s, q) => s + reads(it, q, dx, dy, k), 0) / L.length, worst = (dx: number, dy: number, k: number) => Math.min(...L.map((q) => reads(it, q, dx, dy, k))), was = mean(0, 0, 1), bad = worst(0, 0, 1), px = L.reduce((s, q) => s + q.px, 0) / L.length; if (was > 0.9 && bad > 0.75) return null; const C: { dx: number; dy: number; k: number; now: number; q: number }[] = [];
  for (const k of KS) { if (k < 1 && px * k < 24) break; const w = it.hw * k, h = it.hh * k, xs = new Set<number>([0]), ys = new Set<number>([0]); for (const q of L) { xs.add(q.lo + w); xs.add(q.hi - w); for (const [a, b, v0, v1] of q.hid) { if (b - a < 1.6 * (q.hi - q.lo)) { xs.add(a - w); xs.add(b + w); } if (v0 > -90 && h > v0 && -h < v1) { ys.add(v1 + h + 0.01); ys.add(v0 - h - 0.01); } } if (h > q.topY) ys.add(q.topY - h); if (-h < q.lowY) ys.add(q.lowY + h); }
    const lo = Math.max(...L.map((q) => q.lo)), hi = Math.min(...L.map((q) => q.hi)); if (hi - lo > 2 * w) for (let i = 0; i <= 24; i++) xs.add(lo + w + ((hi - lo - 2 * w) * i) / 24);
    for (const dx of xs) for (const dy of ys) { if (Math.abs(dy) > 2.4 * it.hh + 0.1 || Math.abs(dx) > (it.far ?? 0.5 + 1.6 * it.hw) || k < (it.least ?? 0)) continue; const now = mean(dx, dy, k); if (now > 0.6 && (now > was + 0.25 || now > 0.9 && Math.abs(dx) <= 0.25 && k >= 0.76 && worst(dx, dy, k) > bad + 0.12)) C.push({ dx, dy, k, now, q: now - 0.5 * (1 - k) - 0.03 * Math.abs(dx) - 0.1 * Math.abs(dy) }); } }
  C.sort((a, b) => b.q - a.q); for (const q of C.slice(0, 60)) if (free(q.dx, q.dy, q.k)) return { dx: q.dx, dy: q.dy, k: q.k, was, now: q.now }; return null;
}

/** A qué tamaño se ven, de media; y si lo único que les falta es que el cuadro llegue hasta ellas (nada delante, ni por arriba ni por abajo). */
export const pxOf = (L: Look[]) => L.reduce((s, q) => s + q.px, 0) / L.length;
export const onlyCut = (it: Item, L: Look[]) => L.reduce((s, q) => s + reads(it, { ...q, lo: -1e9, hi: 1e9 }, 0, 0, 1), 0) / L.length > 0.7;
/** Lo que hay que hacer con las letras del sitio en este plano. `at(u)`: lo pone todo como en el segundo `u`, con su encuadre; `folk`: los que tienen cara. */

export function fitWords(scene: O3, c: THREE.PerspectiveCamera, T: number[], at: (u: number) => void, folk: () => O3[], veils: Box4[]): { fix: WordFix[]; left: { it: Item; L: Look[] }[]; people: number; big: number } {
  const items = wordsIn(scene, String(scene.userData.guion ?? "")), fix: WordFix[] = [], left: { it: Item; L: Look[] }[] = []; if (!items.length) return { fix, left, people: 0, big: 0 };
  const seen = new Map<Item, Look[]>(), was = new Map<Item, string>(), moves = new Set<Item>(); let people = 0, last: Veil | null = null;
  T.forEach((u, n) => { at(u); people = Math.max(people, folk().filter((o) => Math.abs(headSpot(c, o)?.u ?? 9) < 1).length); let map: Veil | null = n % 2 ? last : null;   // lo que tapa, mirado en uno de cada dos momentos y solo si hay algo que leer
    for (const it of items) { const k = it.o.matrixWorld.elements.map((x) => x.toFixed(2)).join(); if (was.has(it) && was.get(it) !== k) moves.add(it); was.set(it, k); const q0 = lookOf(it, c, veils); if (!q0) continue; if (!map && q0.px >= 26) map = last = veilMap(scene, c); (seen.get(it) ?? seen.set(it, []).get(it)!).push(map ? lookOf(it, c, veils, map)! : q0); } });
  const text = new Set(items.map((i) => i.o)), name = (i: Item) => String((i.o.userData.ancho as unknown[] | undefined)?.[0] ?? i.o.userData.texto), same = (i: Item) => items.filter((q) => q !== i && name(q) === name(i)), at0 = new THREE.Vector3();
  for (const it of items) { const L = seen.get(it); if (!L || L.length < 2) continue; if (moves.has(it)) { if (!people) left.push({ it, L }); continue; } const px = L.reduce((s, q) => s + q.px, 0) / L.length, wide = L.reduce((s, q) => s + (2 * it.hw) / (q.hi - q.lo), 0) / L.length; if (px < 26 || wide < 0.1 || same(it).length > 2) continue;   /* lo menudo y lo que va en fila, como está */ const each = L.map((q) => reads(it, q, 0, 0, 1)), now = each.reduce((s, x) => s + x, 0) / L.length; if (now > 0.9 && Math.min(...each) > 0.75) continue;
    const inv = it.o.matrixWorld.clone().invert(), beside = items.filter((q) => q !== it && shown(q.o)).flatMap((q) => { const f = fix.find((w) => w.o === q.o); if (f?.off) return []; const a = at0.setFromMatrixPosition(q.o.matrixWorld).applyMatrix4(inv).clone(); if (Math.abs(a.z) > 0.12) return []; const k = f?.k ?? 1; return [[a.x + (f?.dx ?? 0), a.y + (f?.dy ?? 0), q.hw * k, q.hh * k]]; });
    if (beside.filter(([x, y]) => Math.abs(x) < 1.6 && Math.abs(y) < 1.1).length > 1) { it.far = 0.35; it.least = 0.84; }   // un renglón de una lista (la carta de un puesto) no se va de los demás
    // sobre la misma tabla, a la misma altura y sin pisar otras letras
    const z = reliefOf(scene, it, text), z0 = z(0, 0), under = new Set<number | null>(); for (let i = -5; i <= 5; i++) for (const j of [-0.5, 0, 0.5]) under.add(z.tone((it.hw * i) / 6, j * it.hh));   /* sin mirar las puntas: si asoman un pelo de la pegatina, el cartón no cuenta como suyo */   // sobre los mismos colores que ya tenía debajo: «FRAGILE» no se sale de su pegatina
    const free = (dx: number, dy: number, k: number) => { const w = it.hw * k, h = it.hh * k; if (beside.some(([x, y, a, b]) => Math.abs(x - dx) < a + w + 0.03 && Math.abs(y - dy) < b + h)) return false; const rim = Math.abs(dy) > 0.004 ? 1.45 : 0.95; /* si suben o bajan, con su margen: «DEFENSE» acababa pegado al borde de su placa */ for (let i = -6; i <= 6; i++) for (const j of [-rim, rim]) { const x = dx + (1.04 * w * i) / 6, y = dy + j * h, q = z(x, y); if (z0 === null ? q !== null && q > -0.02 : q === null || Math.abs(q - z0) > 0.022 || !under.has(z.tone(x, y))) return false; } return true; };
    // en una tabla a su medida (la placa de la ficha, el letrero de un puesto) van centradas: ahí no se corren de lado
    if (z0 !== null) { const edge = (sd: number) => { for (let q = 1; q <= 12; q++) { const e = z(sd * (it.hw + (q * it.hw) / 6), 0); if (e === null || Math.abs(e - z0) > 0.022) return ((q - 1) * it.hw) / 6; } return 2 * it.hw; }, l = edge(-1), r = edge(1); if (l + r < 1.2 * it.hw && Math.abs(l - r) < 0.35 * it.hw) it.far = 0.03; }
    const p = placeWord(it, L, free), put = (dx: number, dy: number, k: number, off: boolean) => fix.push({ o: it.o, p: it.o.position.clone(), s: it.o.scale.clone(), dx, dy, k, off });
    if (p && !(Math.abs(p.dx) > 0.3 && same(it).some((q) => seen.has(q)))) { put(p.dx, p.dy, p.k, false); how(`letras «${name(it)}» corre ${p.dx.toFixed(2)}, sube ${p.dy.toFixed(2)}, mide ${p.k}: ${p.was.toFixed(2)} → ${p.now.toFixed(2)}`); if (p.now < 0.9) left.push({ it, L }); continue; }
    if (L.reduce((s, q) => s + reads(it, { ...q, lowY: -1e9 }, 0, 0, 1), 0) / L.length > 0.8) continue;   // solo lo corta el borde de abajo, con su caja y todo: se deja; sin letras quedaba una pegatina roja vacía
    if (!it.mine && people && now < 0.55 && each.filter((x) => x > 0.85).length < 0.3 * L.length /* si en algún rato se lee (alguien pasa por delante), se queda */) { put(0, 0, 1, true); how(`letras fuera «${name(it)}»`, now); } else left.push({ it, L }); }
  return { fix, left, people, big: Math.max(0, ...items.filter((it) => (it.mine || !people) && (seen.get(it)?.length ?? 0) > 1).map((it) => pxOf(seen.get(it)!))) };
}
export function putWords(L: WordFix[] | undefined, on: boolean): void {
  L?.forEach((q) => { q.o.position.copy(q.p); q.o.scale.copy(q.s); if (on && q.off) { q.o.visible = false; q.o.userData.fuera = true; } else if (q.off) { q.o.visible = true; q.o.userData.fuera = undefined; }
    if (on && !q.off) { q.o.position.add(V.set(q.dx * q.s.x, q.dy * q.s.y, 0).applyQuaternion(q.o.quaternion)); q.o.scale.multiplyScalar(q.k); } q.o.updateMatrixWorld(true); });
}

/** LO QUE HA ESCRITO EL GUION Y NO SE PUEDE CORRER (el globo de «YOU ARE HERE», con su flecha): se corre el cuadro, y se abre algo, lo justo. `words`, `keep`: en cada momento, de dónde a dónde (−1…1) van esas letras y lo que ya cabía (caras, otras letras). */
export function frameWords(words: [number, number][], keep: [number, number][], people: boolean): Reframe | null {
  if (!words.length) return null; const a0 = Math.min(...words.map((w) => w[0])), a1 = Math.max(...words.map((w) => w[1])); if (a0 > -0.965 && a1 < 0.965) return null; const lim = 0.95, most = people ? 0.16 : 0.3;
  const K = keep.filter(([a, b]) => a > -0.985 && b < 0.985), k0 = Math.min(a0, ...K.map((q) => q[0])), k1 = Math.max(a1, ...K.map((q) => q[1]));
  for (const z of people ? [1, 0.96, 0.93] : [1, 0.96, 0.92, 0.88, 0.85]) { if (z * (k1 - k0) > 2 * lim) continue; const dx = z * k1 > lim ? lim - z * k1 : z * k0 < -lim ? -lim - z * k0 : 0; if (Math.abs(dx) <= most) return { z, dx, dy: 0, moves: [] }; } return null;
}
