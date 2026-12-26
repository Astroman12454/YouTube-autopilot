/** PANTALLA LIMPIA (`clean_frame`, 26-12-2026, Luis: «que se vean tan limpias… que parezca que está hecho por un estudio»). Lo que hace falta fuera del sombreador:
 *  - `feetOf`: dónde tiene los pies cada uno, para que su óvalo de sombra caiga debajo de ellos (la raíz del personaje no siempre está ahí: en la caja del supermercado quedaba medio metro delante);
 *  - `selfShade`: una cosa pequeña no recibe sombras de canto. La tapa, la cadena y el asa del cubo de basura le dibujaban encima manchas con forma de charco; ahora cada cosa lleva su luz y su
 *    lado en sombra, y ya está. El suelo, las mesas (todo lo que mira hacia arriba, Cel.ts) y las casas siguen recibiéndolas. */
import * as THREE from "three";
import type { Piece } from "./Named";

const V = new THREE.Vector3(), B = new THREE.Box3();
export function feetOf(root: THREE.Object3D): { x: number; y: number; z: number } | null {
  let L = root.userData.soles as THREE.Object3D[] | undefined; if (!L) { L = []; root.traverse((o) => { if (o.userData.sole) L!.push(o); }); root.userData.soles = L; } if (!L.length) return null;
  let x = 0, y = 1e9, z = 0; for (const o of L) { const [h, f] = o.userData.sole as [number, number]; o.updateWorldMatrix(true, false); o.localToWorld(V.set(0, h, f)); x += V.x / L.length; z += V.z / L.length; y = Math.min(y, V.y); }
  return { x, y, z };
}
/** Lo más grande que sigue siendo «una cosa» (y no una casa, un camión o una pared), en metros. */
export const THING_M = 3.2;
export const thingSize = (o: THREE.Object3D) => { B.setFromObject(o); return B.isEmpty() ? 0 : Math.max(B.max.x - B.min.x, B.max.y - B.min.y, B.max.z - B.min.z); };
export function selfShade(o: THREE.Object3D) { const m = thingSize(o), hung = m > 0 && B.min.y > 1.9 && !!o.userData.air && !o.userData.wallSign && o.userData.kind !== "sign";   // lo que cuelga del techo tampoco deja en el suelo una mancha sin dueño
  if (m > THING_M && !hung) return; o.traverse((q) => { if (!(q as THREE.Mesh).isMesh || q.userData.plane) return; if (m <= THING_M) q.receiveShadow = false; if (hung) q.castShadow = false; }); }

/** LO QUE SALE EN LA HISTORIA NO ES FONDO (26-12-2026). En una serie, el cubo, la barbacoa o la caja fuerte que alguien toca se dibujan en la misma hoja que los personajes: con su color entero y su
 *  línea negra. Aquí es lo que el guion pone junto a él (`near`) y mide menos de dos metros y medio; con el color bajado como la pared, el cubo dorado salía beige. */
export const isProp = (o: THREE.Object3D) => { if (o.userData.story) return true;   /* `"story": true` en la pieza: es la historia aunque sea enorme (el tiranosaurio) */ if (!o.userData.near || o.userData.plane || o.userData.decor || o.userData.wallSign) return false; const m = thingSize(o); return m > 0 && m <= 2.5; };

/** LETREROS ENTEROS (26-12-2026). Con el encuadre más cerrado, «RETURNS» salía en un plano como «RETUR» y en el siguiente como «ARL'S RETURNS». En los dibujos se hace trampa con el fondo: el cartel de
 *  la pared se corre lo justo para que quepa (y si es más ancho que el plano, se encoge un poco); y el que apenas asoma, no sale. Con la cámara del plano quieta (`cam`), así que no se mueve dentro
 *  de él. `wins`: ventanas de la pared del fondo (x de su centro), que no se pisan. */
const EDGE = 0.955, N = new THREE.Vector3(), C8 = new THREE.Vector3();
const span = (b: THREE.Box3, c: THREE.Camera): [number, number, number, number] | null => { let u0 = 9, u1 = -9, v0 = 9, v1 = -9; for (let i = 0; i < 8; i++) { C8.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).project(c); if (C8.z > 1 || C8.z < -1) return null; u0 = Math.min(u0, C8.x); u1 = Math.max(u1, C8.x); v0 = Math.min(v0, C8.y); v1 = Math.max(v1, C8.y); } return [u0, u1, v0, v1]; };
type Home = { p: THREE.Vector3; k: THREE.Vector3; dim: THREE.Object3D[] };
/** Cada fotograma empieza con todo en su sitio: lo que se corrió en otro plano no puede depender de qué fotograma se dibujó antes. */
export function homeSigns(s: THREE.Object3D) { for (const o of s.children) { const had = o.userData.home as Home | undefined; if (had) { o.position.copy(had.p); o.scale.copy(had.k); had.dim.forEach((q) => { q.visible = true; }); had.dim = []; } } }
export function wholeSigns(s: THREE.Object3D, cam: THREE.PerspectiveCamera, keep: THREE.Object3D | null = null) {
  const wins = (s.userData.wallWins ?? []) as number[], hung = (o: THREE.Object3D) => !!o.userData.wallSign || o.userData.kind === "sign" || !!o.userData.placeSign && !o.userData.poleSign, done: THREE.Box3[] = [];
  const L = s.children.filter((o) => o !== keep && o.visible && hung(o) && !(o.name === "cuadro" && !o.userData.words)).map((o) => { o.updateMatrixWorld(true); return { o, b: B.setFromObject(o).clone() }; }).filter(({ b }) => !b.isEmpty() && b.max.z - b.min.z < 0.75);   // lo que sale mucho de la pared no se corre
  // el cartel y la pizarra sobre la que está pegado van juntos
  const G: { L: typeof L; b: THREE.Box3 }[] = []; for (const q of L) { const near = G.filter((g) => Math.abs(g.b.min.z - q.b.min.z) < 0.7 && g.b.min.x < q.b.max.x && g.b.max.x > q.b.min.x && g.b.min.y < q.b.max.y && g.b.max.y > q.b.min.y), g = { L: [q], b: q.b.clone() }; for (const m of near) { g.L.push(...m.L); g.b.union(m.b); G.splice(G.indexOf(m), 1); } G.push(g); }
  for (const g of G) { const b = g.b, r = span(b, cam); if (!r || r[1] <= -1 || r[0] >= 1 || r[2] >= 1 || r[3] <= -1 || r[0] >= -EDGE - 0.02 && r[1] <= EDGE + 0.02) continue;
    const w = r[1] - r[0], seen = (Math.min(r[1], 1) - Math.max(r[0], -1)) / w, homes = g.L.map(({ o }) => (o.userData.home ??= { p: o.position.clone(), k: o.scale.clone(), dim: [] }) as Home);
    if (seen < 0.34) { g.L.forEach(({ o }) => { o.visible = false; }); continue; } const feet = b.min.y < 0.4, k = Math.min(1, 1.84 / w); if (k < 0.62) continue;   // más ancho todavía es un plano de cerca: se ve un trozo, y ya
    const m = b.getCenter(N).clone(), at = (x: number) => C8.set(x, m.y, b.max.z).project(cam).x, perM = at(m.x + 0.5) - at(m.x - 0.5); if (perM < 0.01) continue; const u = at(m.x), h = (k * w) / 2, dx = (Math.max(-EDGE + h, Math.min(EDGE - h, u)) - u) / perM, hw = (k * (b.max.x - b.min.x)) / 2, py = feet ? b.min.y : m.y;   // la pizarra con patas encoge hacia el suelo, no hacia su centro: se quedaría en el aire
    const nb = new THREE.Box3(new THREE.Vector3(m.x + dx - hw, py + k * (b.min.y - py), b.min.z), new THREE.Vector3(m.x + dx + hw, py + k * (b.max.y - py), b.max.z));
    if (wins.some((x) => nb.min.x < x + 0.88 && nb.max.x > x - 0.88 && nb.min.y < 2.55) || done.some((q) => q.intersectsBox(nb))) continue;
    const hit: THREE.Object3D[] = []; let bad = false;
    for (const q of s.children) { if (!q.visible || q.userData.plane || q.userData.merged || g.L.some((x) => x.o === q) || !(q.name === "cuadro" || q.name === "reloj" || q.userData.air || q.userData.kind)) continue; const qb = B.setFromObject(q);
      if (qb.isEmpty() || qb.max.z < nb.min.z - 0.05 || qb.min.z > nb.max.z + (q.userData.air || q.name ? 0.25 : 0.02) || !(qb.min.x < nb.max.x && qb.max.x > nb.min.x && qb.min.y < nb.max.y && qb.max.y > nb.min.y) || qb.intersectsBox(b)) continue; if (Math.max(qb.max.x - qb.min.x, qb.max.y - qb.min.y) < 1.1) hit.push(q); else { bad = true; break; } }
    if (bad) continue; hit.forEach((q) => { q.visible = false; homes[0].dim.push(q); });   // el reloj o el cuadrito que pisaría, fuera en este plano
    g.L.forEach(({ o }) => { o.position.x += dx + (o.position.x - m.x) * (k - 1); o.position.y += (o.position.y - py) * (k - 1); o.scale.multiplyScalar(k); o.updateMatrixWorld(true); }); done.push(nb); }
}

/** LO QUE SE PASA DE LARGO, A LA VISTA (26-12-2026, «you pass a cow»). Va andando o montado, la cámara le sigue, y lo que nombra la frase se quedaba atrás, cortado por el borde, antes de decirse. En
 *  los dibujos el fondo se arregla para la toma: la pieza le espera un poco más adelante, entra por delante de él, está entera cuando se nombra y queda detrás cuando la pasa. `walk`: dónde está él en
 *  cada segundo del plano; `hit`: lo que nombra la frase; `all`: todo lo del sitio, para no meterla dentro de otra cosa. */
export function passBy(s: THREE.Object3D, hit: Piece[], all: Piece[], walk: (t: number) => { X: number; Z: number } | null, bd: number) {
  const a = walk(0), m = walk(0.45 * bd), e = walk(bd); if (!a || !m || !e || Math.abs(e.X - a.X) < 0.8 || Math.abs(e.Z - a.Z) > Math.abs(e.X - a.X)) return; const dir = Math.sign(e.X - a.X);
  for (const p of hit) { const o = p.obj; if (!o || o.parent !== s || !o.visible || o.userData.near || o.userData.going || o.userData.passing) continue; const w = p.box.max.x - p.box.min.x, mid = (p.box.max.x + p.box.min.x) / 2, off = (mid - m.X) * dir;
    if (w > 3 || p.box.max.z > m.Z - 0.35 || p.box.max.z < Math.max(-4.8, m.Z - 6) || off > -0.1 && off < 0.75 + w / 2) continue;   // de paso en su camino, lejísimos, o ya le espera ahí
    const dx = m.X + dir * (0.45 + w / 2) - mid, box = p.box.clone().translate(V.set(dx, 0, 0)); if (all.some((q) => q !== p && q.own && q.obj !== o && !q.box.isEmpty() && q.box.intersectsBox(box))) continue;
    const h = (o.userData.home ??= { p: o.position.clone(), k: o.scale.clone(), dim: [] }) as Home; o.position.x = h.p.x + dx; o.updateMatrixWorld(true); }
}

/** PERFIL TORNEADO, REDONDO DE VERDAD (26-12-2026, la campana de cristal de la pizza: cinco puntos y se le veían las esquinas). Todo lo que sale del torno (campanas, cuencos, botellas, lámparas,
 *  jarrones) se dibuja con el perfil a rectas; con la línea fina de ahora, el canto salía a trozos. Las esquinas suaves (menos de 50°) se redondean pasando por los mismos puntos; las de verdad (un borde,
 *  un escalón) se quedan como están. */
const BEND = 0.88, FINE = 4;
export function fineTurn(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const q = (g as THREE.LatheGeometry).parameters, P = q?.points as THREE.Vector2[] | undefined; if (g.type !== "LatheGeometry" || !P || P.length < 3 || P.length > 26) return g;
  let lo = 9e9, hi = -9e9, wide = 0; for (const p of P) { lo = Math.min(lo, p.y); hi = Math.max(hi, p.y); wide = Math.max(wide, p.x); } if (Math.max(hi - lo, 2 * wide) < 0.16) return g;
  const D = P.slice(1).map((p, i) => new THREE.Vector2(p.x - P[i].x, p.y - P[i].y)), L = D.map((d) => d.length()); if (L.some((l) => l < 1e-6)) return g; D.forEach((d) => d.normalize());
  const turn = P.map((_, i) => (i && i < P.length - 1 ? Math.acos(Math.max(-1, Math.min(1, D[i - 1].dot(D[i])))) : 0)), T = P.map((p, i) => { const flat = (d: THREE.Vector2) => (p.x < 0.004 && Math.abs(d.y) < 0.86 ? new THREE.Vector2(Math.sign(d.x) || 1, 0) : d); if (!i || i === P.length - 1) return flat(i ? D[i - 1] : D[0]); if (turn[i] >= BEND) return null; const t = D[i - 1].clone().add(D[i]).normalize();
    // sin pasarse nunca de los puntos: el costado recto de una botella sigue recto (abombado, se comía la cinta que lleva pegada)
    for (const q of ["x", "y"] as const) for (const d of [D[i - 1], D[i]]) t[q] = d[q] * t[q] <= 1e-6 ? 0 : Math.sign(t[q]) * Math.min(Math.abs(t[q]), 3 * Math.abs(d[q])); return t; });
  const out: THREE.Vector2[] = [P[0].clone()]; let bent = false;
  for (let i = 0; i < D.length; i++) { const a = P[i], b = P[i + 1], l = L[i], ta = T[i] ?? D[i], tb = T[i + 1] ?? D[i], curved = l > 0.02 && (1 - ta.dot(D[i]) > 0.0012 || 1 - tb.dot(D[i]) > 0.0012);
    if (curved) { bent = true; for (let j = 1; j < FINE; j++) { const u = j / FINE, u2 = u * u, u3 = u2 * u, h0 = 2 * u3 - 3 * u2 + 1, h1 = u3 - 2 * u2 + u, h2 = -2 * u3 + 3 * u2, h3 = u3 - u2; out.push(new THREE.Vector2(Math.max(0.0005, h0 * a.x + h1 * l * ta.x + h2 * b.x + h3 * l * tb.x), h0 * a.y + h1 * l * ta.y + h2 * b.y + h3 * l * tb.y)); } } out.push(b.clone()); }
  if (!bent) return g; const n = new THREE.LatheGeometry(out, Math.max(q.segments, wide > 0.2 ? 32 : q.segments), q.phiStart, q.phiLength); n.userData = g.userData; return n;
}
