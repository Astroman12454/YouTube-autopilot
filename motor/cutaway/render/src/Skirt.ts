/** FALDA QUE CAE SOBRE LAS PIERNAS (25-12-2026). Antes era un cono rígido: al levantar la rodilla (saltar de alegría, correr, sentarse) el muslo
 *  la atravesaba y la pierna salía por delante de la tela. Ahora la tela se apoya en el muslo que se levanta y cuelga de él: cada anillo de la
 *  falda es la envolvente del cono en reposo y de los dos muslos a esa distancia de la cintura. Función pura de la postura del fotograma.
 *  SENTADA (27-12-2026): por detrás seguía colgando el cono, como la pantalla de una lámpara, y se metía en el asiento. Con los dos muslos en horizontal, lo que cae por debajo del asiento se dobla y queda debajo de ella. */
import * as THREE from "three";
import { has } from "./upgrades";
import { onTrunk, type Trunk } from "./Wear";

type Leg = { hip: THREE.Object3D };
type Kit = { mesh: (g: THREE.BufferGeometry, c: number, x?: number, y?: number, z?: number, line?: number, p?: THREE.Object3D) => THREE.Object3D };
const N = 40, J = 8, ring = new Float32Array(120), need = new Float32Array(N), out = new Float32Array(N), fall = new Float32Array((J + 1) * N * 3), MU = 7, TOP = 0.09, DOWN = new THREE.Vector3(0, -1, 0);

/** Falda desde la cintura (`r0` a la altura TOP del tronco) hasta el bajo (`r1`, `h` más abajo); `flat` = fondo respecto al ancho, `leg` = radio del muslo. */
export function drapedSkirt(k: Kit, torso: THREE.Object3D, c: number, r0: number, r1: number, h: number, flat = 0.8, leg = 0.064) {
  const geo = new THREE.BufferGeometry(), rings = J + 1, V = rings * N + N + 1, pos = new Float32Array(V * 3), idx: number[] = [];
  for (let j = 0; j < J; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + ((i + 1) % N), d = a + N, e = b + N; idx.push(a, d, b, b, d, e); }
  const cap = rings * N; for (let i = 0; i < N; i++) idx.push(cap + i, V - 1, cap + ((i + 1) % N));
  geo.setIndex(idx); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -0.1, 0), 1.1); geo.computeBoundingSphere = () => { /* fija: la tela se mueve */ };
  const dirs = [...Array(N)].map((_, i) => { const a = (i / N) * Math.PI * 2, x = Math.sin(a), z = Math.cos(a), m = Math.hypot(x, z / flat); return { x, z: z * flat, nx: x / m, nz: z / flat / m }; });
  const C = new THREE.Vector3(), D = new THREE.Vector3(), U = new THREE.Vector3(), Q = new THREE.Quaternion(), QI = new THREE.Quaternion();
  /** LA TELA CUELGA (31-12-2026): cada columna baja desde la cintura con su largo de siempre, por fuera de los dos muslos, y desde lo que más sale (la rodilla) cae a plomo. Llevando cada anillo a lo largo de la pierna y
   *  alisándolo, el bulto de la rodilla se quedaba corto: asomaba por un roto, con dobleces de tinta alrededor; al correr, la falda se abría en dos. Deja los anillos en `fall`. */
  const hangs = (L: Leg[], legs: { p: THREE.Vector3; d: THREE.Vector3 }[]) => {
    const R = leg + 0.017, S: number[][] = [], slope = (r1 - r0) / h, ds = (h / J) * Math.hypot(1, slope); legs.forEach((g, n) => { const T = -((L[n] as { knee?: THREE.Object3D }).knee?.position.y ?? -0.34); for (let m = 0; m < MU; m++) { const u = (m / (MU - 1)) * T; S.push([g.p.x + g.d.x * u, g.p.y + g.d.y * u, g.p.z + g.d.z * u]); } });
    const at = (yOf: (i: number) => number) => { for (let i = 0; i < N; i++) { const v = dirs[i], y = yOf(i), b = (v.x * v.nx + v.z * v.nz) * (r0 + slope * (TOP - y)); let f = 0; for (const c of S) { const dy = y - c[1]; if (dy < R) f = Math.max(f, c[0] * v.nx + c[2] * v.nz + (dy <= 0 ? R : Math.sqrt(R * R - dy * dy)) - b); } need[i] = f; }
      out.set(need); for (let n = 0; n < 6; n++) { ring.set(out); for (let i = 0; i < N; i++) out[i] = Math.max(need[i], 0.25 * ring[(i + N - 1) % N] + 0.5 * ring[i] + 0.25 * ring[(i + 1) % N]); } };   // redondeado hacia fuera: nunca por dentro de la pierna
    const Y = new Float32Array(N).fill(TOP); for (let i = 0; i < N; i++) { fall[i * 3] = dirs[i].x * r0; fall[i * 3 + 1] = TOP; fall[i * 3 + 2] = dirs[i].z * r0; }
    for (let j = 1; j <= J; j++) { const put = (y: number, i: number): [number, number] => { const v = dirs[i], r = r0 + slope * (TOP - y); return [v.x * r + v.nx * out[i], v.z * r + v.nz * out[i]]; }, o = (i: number) => ((j - 1) * N + i) * 3;
      const y1 = Y.map((y) => y - h / J); for (let n = 0; n < 4; n++) { at((i) => y1[i]); for (let i = 0; i < N; i++) { const [x, z] = put(y1[i], i), d = Math.hypot(x - fall[o(i)], z - fall[o(i) + 2]), y = Y[i] - Math.sqrt(Math.max(ds * ds - d * d, 0.02 * ds * ds)); y1[i] = n ? 0.5 * (y1[i] + y) : y; } }   // lo que se va hacia fuera no baja: el bajo sube por ese lado
      for (let i = 0; i < N; i++) Y[i] = 0.25 * y1[(i + N - 1) % N] + 0.5 * y1[i] + 0.25 * y1[(i + 1) % N]; at((i) => Y[i]); for (let i = 0; i < N; i++) { const [x, z] = put(Y[i], i), q = (j * N + i) * 3; fall[q] = x; fall[q + 1] = Y[i]; fall[q + 2] = z; } }
  };
  const drape = (L?: Leg, R?: Leg) => {
    const legs = [L, R].filter(Boolean).map((g) => { const hip = g!.hip; QI.copy(torso.quaternion).invert(); const p = hip.position.clone().sub(torso.position).applyQuaternion(QI), d = D.copy(DOWN).applyQuaternion(hip.quaternion).applyQuaternion(QI).clone(); return { p, d, q: new THREE.Quaternion().setFromUnitVectors(DOWN, d) }; });
    let sx = 0, sy = 0, sz = 0; const up = legs.length === 2 ? Math.max(...legs.map((g) => -D.copy(g.d).applyQuaternion(torso.quaternion).y)) : 1, sat = has("clean_frame") ? Math.min(1, Math.max(0, (0.72 - up) / 0.4)) : 0, seat = -(leg + 0.016), thighs = sat > 0 ? legs.map((g) => ({ p: g.p.clone().applyQuaternion(torso.quaternion), d: g.d.clone().applyQuaternion(torso.quaternion) })) : [];   // `up`: 0, los dos muslos en horizontal
    const hang = has("clean_frame") ? 1 - ((u) => u * u * (3 - 2 * u))(Math.min(1, sat / 0.35)) : 0; if (hang > 0) hangs([L, R].filter(Boolean) as Leg[], legs);   // sentada (`sat`), manda el regazo de abajo
    for (let j = 0; j < rings; j++) {
      let pushed = false; const s = (j / J) * h * (1 + 0.1 * sat), y = TOP - s, r = r0 + (r1 - r0) * (s / h), fr = leg + 0.012 + 0.03 * Math.min(1, s / 0.3);
      for (let i = 0; i < N; i++) {
        const v = dirs[i], o = (j * N + i) * 3; let x = v.x * r, z = v.z * r, yy = y, best = x * v.nx + z * v.nz;
        if (s > TOP && hang < 1) for (const g of legs) { C.copy(g.d).multiplyScalar(s - TOP).add(g.p); U.set(v.nx, 0, v.nz).applyQuaternion(g.q).multiplyScalar(fr).add(C); const w = U.x * v.nx + U.z * v.nz; if (w > best) { best = w; x = U.x; z = U.z; yy = U.y; pushed = true; } }
        pos[o] = x; pos[o + 1] = yy; pos[o + 2] = z;
      }
      if (sat > 0 && j > 0) for (let i = 0; i < N; i++) { const o = (j * N + i) * 3, v = dirs[i], f = Math.min(1, Math.max(0, v.nz / 0.5)), front = f * f * (3 - 2 * f), k0 = sat * Math.min(1, s / 0.1); U.set(pos[o], pos[o + 1], pos[o + 2]).applyQuaternion(torso.quaternion);
        const ex = seat - U.y; if (ex > 0) { U.y += sat * ex; U.z += sat * 0.85 * ex; U.x *= 1 - sat * Math.min(0.24, 0.8 * ex); }   // por detrás y a los lados: doblada en el asiento
        if (front > 0) { U.z += k0 * front * (0.16 + 0.2 * (s / (h * 1.1)) - U.z); U.x *= 1 - 0.2 * k0 * front * (s / h); let top = -1; for (const g of thighs) { const e = (U.z - g.p.z) / Math.max(0.2, g.d.z), dx = Math.abs(U.x - g.p.x - g.d.x * e), y0 = g.p.y + g.d.y * e; top = Math.max(top, y0 + (dx < fr ? Math.sqrt(fr * fr - dx * dx) : (fr - dx) * 1.3)); } U.y += k0 * front * (Math.max(seat, top + 0.01) - U.y); }   // por delante: el regazo, apoyada en los dos muslos hasta la rodilla
        U.applyQuaternion(QI.copy(torso.quaternion).invert()); pos[o] = U.x; pos[o + 1] = U.y; pos[o + 2] = U.z; }
      // donde la tela pasa del cono al muslo daba un escalón (picos en el bajo, 26-12-2026): se alisa el anillo entero, y crece un pelo para no hundirse en la pierna
      for (let n = 0; pushed && n < (sat > 0.5 ? 2 : 4); n++) { ring.set(pos.subarray(j * N * 3, (j + 1) * N * 3)); for (let i = 0; i < N; i++) for (let c3 = 0; c3 < 3; c3++) pos[(j * N + i) * 3 + c3] = 0.25 * ring[((i + N - 1) % N) * 3 + c3] + 0.5 * ring[i * 3 + c3] + 0.25 * ring[((i + 1) % N) * 3 + c3]; }
      if (hang > 0) { for (let i = 0; i < N; i++) { const o = (j * N + i) * 3, q = pushed ? 0.009 * (1 - hang) : 0; for (let c3 = 0; c3 < 3; c3++) pos[o + c3] += (fall[o + c3] - pos[o + c3]) * hang; pos[o] += dirs[i].nx * q; pos[o + 2] += dirs[i].nz * q; } pushed = false; }
      for (let i = 0; i < N; i++) { const o = (j * N + i) * 3; if (pushed) { pos[o] += dirs[i].nx * 0.009; pos[o + 2] += dirs[i].nz * 0.009; }
        if (j === J) { const b = (cap + i) * 3; pos[b] = pos[o]; pos[b + 1] = pos[o + 1]; pos[b + 2] = pos[o + 2]; sx += pos[o] / N; sy += pos[o + 1] / N; sz += pos[o + 2] / N; } }
    }
    pos[(V - 1) * 3] = sx; pos[(V - 1) * 3 + 1] = sy + 0.03; pos[(V - 1) * 3 + 2] = sz; geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); void Q;
  };
  drape(); const m = k.mesh(geo, c, 0, 0, 0, 0.03, torso); m.castShadow = true; m.userData.skirt = true; return { mesh: m, drape: late(m, torso, drape) };
}

type Fit = (L?: Leg, R?: Leg) => void;
/** Lo que se apoya en las piernas se vuelve a mirar al ir a pintar: después de la pose todavía las mueven otros (el baile, el pasito del borracho, el asiento) y la tela se quedaba donde estaban antes (31-12-2026). Solo si algo ha cambiado. */
function late(m: THREE.Object3D, torso: THREE.Object3D, fit: Fit): Fit {
  let L: Leg | undefined, R: Leg | undefined, on = false; const was = new Float64Array(15).fill(9), now = new Float64Array(15);
  const moved = () => { let k = 0; for (const o of [torso, L?.hip, R?.hip]) { const q = o?.quaternion; now[k++] = q?.x ?? 0; now[k++] = q?.y ?? 0; now[k++] = q?.z ?? 0; now[k++] = q?.w ?? 1; } now[k++] = torso.position.x; now[k++] = torso.position.y; now[k] = torso.position.z; let d = false; for (let i = 0; i < 15; i++) if (Math.abs(now[i] - was[i]) > 1e-4) d = true; if (d) was.set(now); return d; };
  const base = m.updateMatrixWorld; m.updateMatrixWorld = function (f?: boolean) { if (on && has("clean_frame") && moved()) fit(L, R); base.call(this, f); };
  return (l, r) => { L = l; R = r; on = true; moved(); fit(l, r); };
}
/** LA TELA ENTRE EL CUERPO Y LA GOMA DEL BAJO (31-12-2026): al echarse a un lado, la cadera separa la goma de la sudadera y por el hueco asomaba un bocado de pantalón. Es un faldón corto, por dentro del
 *  cuerpo salvo donde la cadera lo empuja (`overLegs`): ahí la sudadera hace el bulto. */
export function hemLid(T: Trunk, y0 = 0.03, y1 = 0.125): THREE.BufferGeometry {
  const n = 44, m = 7, P: number[] = [], N: number[] = [], I: number[] = []; for (let k = 0; k <= m; k++) { const y = y0 + ((y1 - y0) * k) / m; for (let i = 0; i <= n; i++) { const q = onTrunk(T, (i / n) * Math.PI * 2, y, -0.004); P.push(q.p.x, q.p.y, q.p.z); N.push(q.n.x, q.n.y, q.n.z); } }
  for (let k = 0; k < m; k++) for (let i = 0; i < n; i++) { const a = k * (n + 1) + i, b = a + n + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2)); g.setIndex(I); return g;
}
/** LO QUE CAE POR ENCIMA DE LOS PANTALONES (31-12-2026): la bata, la americana y el bajo de la sudadera eran rígidos, y al cargar el peso en una pierna el muslo asomaba a través de la tela: el bajo salía a mordiscos, como
 *  roto. Ahora la tela se aparta lo que haga falta para pasar por fuera del muslo. `leg`: radio del muslo en la cadera; `lift`: cuánto levanta cada vértice sobre la capa de dentro (una prenda con forro). Devuelve lo que
 *  hay que llamar con las piernas ya puestas. Sentado se queda como estaba. */
export function overLegs(mesh: THREE.Mesh, torso: THREE.Object3D, leg: number, lift: (i: number) => number = () => 0, /** medio ancho y medio fondo de la cadera, que no gira con el tronco */ hips?: [number, number]): (L?: Leg, R?: Leg) => void {
  mesh.geometry = mesh.geometry.clone(); mesh.updateMatrix(); const geo = mesh.geometry, P = geo.attributes.position as THREE.BufferAttribute, M = mesh.matrix.clone(), I = M.clone().invert(), low: { i: number; p: THREE.Vector3; n: THREE.Vector3; up: number }[] = [], v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); if (v.y > 0.118) continue; const n = new THREE.Vector3(v.x, 0, v.z * 1.6); if (n.lengthSq() < 1e-6) continue; low.push({ i, p: v.clone(), n: n.normalize(), up: lift(i) }); }
  const QI = new THREE.Quaternion(), C = new THREE.Vector3(), W = new THREE.Vector3(); let moved = false;
  return late(mesh, torso, (L, R) => {
    QI.copy(torso.quaternion).invert(); const legs = [L, R].filter(Boolean).map((g) => ({ p: g!.hip.position.clone().sub(torso.position).applyQuaternion(QI), d: new THREE.Vector3(0, -1, 0).applyQuaternion(g!.hip.quaternion).applyQuaternion(QI) })).map((g) => ({ ...g, k: Math.min(1, Math.max(0, (-g.d.y - 0.5) / 0.22)) })); let any = false;
    for (const q of low) { let far = 0; if (hips && q.p.y > -0.075 && q.p.y < 0.1) { W.copy(q.n).applyQuaternion(torso.quaternion); far = Math.max(0, Math.hypot(hips[0] * W.x, hips[1] * W.z) + 0.006 - (q.p.dot(q.n) - q.up)) * Math.min(1, (0.1 - q.p.y) / 0.03); /* solo hacia fuera: donde sobraba sitio, desde el segundo fotograma el bajo se metía dentro del cuerpo */ } for (const g of legs) { if (g.k <= 0) continue; const s = -(q.p.y - g.p.y) / Math.max(0.5, -g.d.y); if (s < -0.97 * leg) continue; C.copy(g.d).multiplyScalar(s).add(g.p); const r = s < 0 ? leg * Math.sqrt(1 - (s / leg) ** 2) : leg - 0.05 * s; /* por encima de la articulación, la pierna acaba en bola: al echarse atrás asomaba un bulto de pantalón por delante de la goma */ const t = (g.d.x * q.n.x + g.d.z * q.n.z) / g.d.y; /* un muslo inclinado, cortado a esa altura, es una elipse: por delante llega más lejos que su radio */ far = Math.max(far, g.k * (C.dot(q.n) + r * Math.sqrt(1 + t * t) + 0.009 - (q.p.dot(q.n) - q.up))); }
      if (far > 1e-4) any = true; else if (!moved) continue; W.copy(q.p).addScaledVector(q.n, far).applyMatrix4(I); P.setXYZ(q.i, W.x, W.y, W.z); }
    if (any || moved) { P.needsUpdate = true; geo.computeVertexNormals(); geo.boundingSphere = null; geo.boundingBox = null; } moved = any;
  });
}
