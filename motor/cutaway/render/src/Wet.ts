/** LO QUE DEJA EL TIEMPO EN EL SUELO Y EN EL AGUA (25-12-2026). Llovía a cántaros y el suelo solo se oscurecía: ahora hay charcos con el cielo dentro, ondas que se abren
 *  en ellos y gotas que rebotan. Y donde hay mar o lago, el agua lleva la luz de la hora (gris con tormenta, malva al atardecer, azul noche) y el sol o la luna
 *  dejan su camino de brillos. Función pura del tiempo. */
import * as THREE from "three";
import type { SkyMode } from "./Sky";

const rnd = (n: number) => { const s = Math.sin(n * 91.7 + 17.3) * 43758.5453; return s - Math.floor(s); };
const flat = (c: number, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
/** Charco: contorno a lóbulos, de 1 de ancho y 0,5 de fondo, tumbado. */
function puddle(j: number, grow = 0): THREE.BufferGeometry { const s = new THREE.Shape(), n = 40; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, r = 0.5 * (0.8 + 0.13 * Math.sin(a * 2 + j) + 0.08 * Math.sin(a * 3 + j * 2.1) + 0.05 * Math.sin(a * 5 + j * 0.7)) + grow, x = Math.cos(a) * r, y = Math.sin(a) * r * 0.54; if (i) s.lineTo(x, y); else s.moveTo(x, y); } return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2); }
/** Brillo dentro del charco: dos trazos tumbados. */
function shine(j: number): THREE.BufferGeometry { const s = new THREE.Shape(); s.moveTo(-0.26, 0.05); s.quadraticCurveTo(-0.06, 0.115, 0.17, 0.085); s.quadraticCurveTo(-0.04, 0.085, -0.26, 0.05); const q = new THREE.Shape(); q.moveTo(-0.05 + 0.04 * Math.sin(j), -0.02); q.quadraticCurveTo(0.09, 0.03, 0.27, 0.0); q.quadraticCurveTo(0.1, 0.008, -0.05 + 0.04 * Math.sin(j), -0.02); return new THREE.ShapeGeometry([s, q], 8).rotateX(-Math.PI / 2); }

/** Salpicadura de dibujo: tres gotas que saltan en abanico, de 1 de alto. */
function crown(): THREE.BufferGeometry { const L = [-0.62, 0, 0.62].map((a, i) => { const s = new THREE.Shape(), r0 = i === 1 ? 0.42 : 0.3, r1 = i === 1 ? 1 : 0.86, w = 0.085, ca = Math.sin(a), sa = Math.cos(a), P = (r: number, q: number): [number, number] => [ca * r + sa * q, sa * r - ca * q]; s.moveTo(...P(r0, 0)); s.quadraticCurveTo(...P(r1 * 0.72, w), ...P(r1 * 0.9, w * 1.1)); s.quadraticCurveTo(...P(r1 * 1.06, 0), ...P(r1 * 0.9, -w * 1.1)); s.quadraticCurveTo(...P(r1 * 0.72, -w), ...P(r0, 0)); return s; }); return new THREE.ShapeGeometry(L, 5); }

const TINT: Record<SkyMode, number> = { day: 0xffffff, sunset: 0xf0b0b4, night: 0x4f69b4, rain: 0xa6b2bd, storm: 0x74828f, snow: 0xd6e2ec };
const POOL: Record<string, [number, number, number]> = { rain: [0x8b98a5, 0xb9c5cf, 0xeaf0f5], storm: [0x5b6672, 0x8693a0, 0xc3ced8], night: [0x24386e, 0x3f5aa0, 0x90a8e4] };   // borde mojado, agua, brillo
const DRY = new Set(["sand", "snow", "none", "moon"]);

export function buildWet(s: THREE.Scene) {
  const root = new THREE.Group(); root.name = "charcos"; root.userData.air = root.userData.decor = root.userData.plane = true; root.visible = false; s.add(root);
  const kind = String(s.userData.suelo ?? "paved"), N = DRY.has(kind) ? 0 : kind === "grass" ? 5 : 11, boxes = ((s.userData.piezas as { box: THREE.Box3 }[] | undefined) ?? []).map((q) => q.box), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0);
  const rimM = flat(0x8b98a5), poolM = flat(0xb9c5cf), shineM = flat(0xeaf0f5), ringM = flat(0xffffff, 0.75), dropM = flat(0xf2f7ff, 0.9), mats: THREE.Material[] = [rimM, poolM, shineM, ringM, dropM];
  // dónde: delante (lo que se ve por debajo de los pies) y detrás, sin meterse bajo una pieza
  const at: { x: number; z: number; w: number; a: number; j: number }[] = []; for (let i = 0; i < 60 && at.length < N; i++) { const front = at.length % 2 === 0, x = (rnd(i) - 0.5) * (front ? 4.2 : 9), z = front ? 1.5 + 2.6 * rnd(i + 60) : -0.4 - 7 * rnd(i + 90), w = (front ? 0.8 : 1.3) * (0.7 + 0.8 * rnd(i + 120)); if (at.some((q) => Math.hypot(q.x - x, (q.z - z) * 1.8) < (q.w + w) * 0.62) || boxes.some((b) => x > b.min.x - w * 0.3 && x < b.max.x + w * 0.3 && z > b.min.z - w * 0.2 && z < b.max.z + w * 0.2 && b.min.y < 0.3)) continue; at.push({ x, z, w, a: (rnd(i + 150) - 0.5) * 0.5, j: i }); }
  const im = (g: THREE.BufferGeometry, m: THREE.Material, n: number, o: number) => { const q = new THREE.InstancedMesh(g, m, Math.max(1, n)); q.count = n; q.frustumCulled = false; q.renderOrder = o; q.userData.noInk = q.userData.plane = q.userData.decor = q.userData.air = true; root.add(q); return q; };
  const y0 = 0.024; for (let v = 0; v < 3; v++) { const mine = at.filter((q) => q.j % 3 === v); const L: [THREE.BufferGeometry, THREE.Material, number, number][] = [[puddle(v * 2 + 1, 0.035), rimM, y0, 1], [puddle(v * 2 + 1), poolM, y0 + 0.003, 2], [shine(v), shineM, y0 + 0.006, 3]]; L.forEach(([g, m, y, o]) => { const q = im(g, m, mine.length, o); mine.forEach((c, i) => q.setMatrixAt(i, M.compose(P.set(c.x, y, c.z), Q.setFromAxisAngle(Y, c.a), S.set(c.w, 1, c.w)))); }); }
  const R = at.length * 3, rings = im(new THREE.RingGeometry(0.82, 1, 26).rotateX(-Math.PI / 2), ringM, R, 4), D = 34, drops = im(crown(), dropM, D, 5); S.set(1, 1, 1);

  // el mar y los lagos: sus materiales, con su color de día guardado
  const sea: { m: THREE.MeshBasicMaterial; c: THREE.Color }[] = []; s.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined; if (m && !Array.isArray(m) && m.userData?.agua && !sea.some((q) => q.m === m)) sea.push({ m, c: m.color.clone() }); });
  const mar = s.userData.mar as { near: number; far: number } | undefined, pathM = flat(0xffe6a8), G = 34, path = mar ? im(new THREE.CircleGeometry(0.5, 12), pathM, G, 1) : null; if (path) { path.removeFromParent(); path.name = "camino"; path.visible = false; s.add(path); mats.push(pathM); }

  const update = (w: string | undefined, mode: SkyMode, t: number, astro: THREE.Vector3 | null, eye: THREE.Vector3) => {
    const wet = (w === "rain" || w === "storm") && at.length > 0; root.visible = wet; const T = new THREE.Color(TINT[mode === "night" ? "night" : mode]); sea.forEach(({ m, c }) => m.color.copy(c).multiply(T));
    if (wet) { const [a, b, c] = POOL[mode === "night" ? "night" : w!]; rimM.color.setHex(a); poolM.color.setHex(b); shineM.color.setHex(c); Q.identity();
      for (let i = 0; i < R; i++) { const q = at[i % at.length], per = 0.75 + 0.4 * rnd(i + 5), u0 = t / per + rnd(i + 31), k = Math.floor(u0), u = u0 - k, r = q.w * (0.03 + 0.17 * u) * (u < 0.86 ? 1 : 0); M.compose(P.set(q.x + (rnd(i * 3 + k * 7) - 0.5) * q.w * 0.5, y0 + 0.008, q.z + (rnd(i * 5 + k * 3) - 0.5) * q.w * 0.22), Q, S.set(r, 1, r * 0.62)); rings.setMatrixAt(i, M); }
      rings.instanceMatrix.needsUpdate = true; ringM.opacity = 0.6;
      // salpicaduras: tres gotas en abanico que salen de golpe y caen; las de lejos, un poco más grandes para que se lean
      for (let i = 0; i < D; i++) { const per = 0.36 + 0.2 * rnd(i + 200), u0 = t / per + rnd(i + 230), k = Math.floor(u0), u = u0 - k, x = (rnd(i * 7 + k * 13) - 0.5) * 8.5, z = 3.3 - 9.5 * rnd(i * 11 + k * 5), n = (0.07 + 0.05 * rnd(i + 260)) * (1 + 0.05 * (3.3 - z)); M.compose(P.set(x, 0.02 + 0.1 * u, z), Q, S.set(n * (0.6 + 0.7 * u), n * Math.sin(Math.PI * Math.min(1, 0.18 + u * 0.95)), 1)); drops.setMatrixAt(i, M); } drops.instanceMatrix.needsUpdate = true; }
    if (path && mar) { path.visible = !!astro && !w && (mode === "sunset" || mode === "night"); if (path.visible) { pathM.color.setHex(mode === "night" ? 0xcfdcff : 0xffdf9c); const h = Math.hypot(astro!.x, astro!.z) || 1, dx = astro!.x / h, dz = astro!.z / h, d0 = Math.max(4, (mar.near - eye.z) / Math.min(-0.2, dz)), d1 = Math.min(130, (mar.far - eye.z) / Math.min(-0.2, dz)); Q.identity();
      for (let i = 0; i < G; i++) { const u = (i + 0.5) / G, D2 = d0 * Math.pow(Math.max(1.05, d1 / d0), u), a = 0.62 + 0.38 * Math.sin(t * (1.6 + rnd(i)) + i * 1.9), lat = (rnd(i + 11) - 0.5) * (0.035 + 0.03 * (1 - u)) * D2; M.compose(P.set(eye.x + dx * D2 - dz * lat, 0.03 + 0.0012 * D2, eye.z + dz * D2 + dx * lat), Q, S.set((0.03 + 0.045 * rnd(i + 51)) * D2 * a, 0.0042 * D2 * (0.7 + 0.3 * a), 1)); path.setMatrixAt(i, M); } path.instanceMatrix.needsUpdate = true; } }
  };
  return { root, mats, update, dispose: () => { root.removeFromParent(); path?.removeFromParent(); } };
}
