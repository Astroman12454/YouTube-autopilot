/** TRAZOS DE MOVIMIENTO (25-12-2026, Luis: «las acciones… que parezca una serie de dibujos animados»). En un dibujo, cuando una mano va deprisa, el dibujante no la pinta en medio del aire:
 *  deja unos trazos que barren el camino que acaba de hacer. Aquí un puñetazo, un saludo o los brazos que suben de golpe eran la misma mano nítida tres veces en sitios distintos.
 *  Para saber por dónde ha pasado se coloca al personaje una décima y media décima antes (es función pura del tiempo, no se guarda nada de un fotograma a otro) y luego donde toca. */
import * as THREE from "three";
import { overInk } from "./Cartoon";

/** Tres rayas de velocidad por mano, blancas con un filo oscuro (se ven igual en una pared clara que de noche), en punta por la cola. Se dibujan al final, por encima de la tinta. Una media luna
 *  transparente parecía un trozo de cristal, y con la línea negra del reparto, una cuchilla. [a qué lado (radios de mano), cuánto del camino, medio grosor (radios), color] */
/** Segundos atrás que se miran. Recién cortado el plano no hay trazos: ese «hace una décima» era el plano de antes, y con dos personajes cada corte entraba con doce rayas cruzadas (26-12-2026). */
export const BACK_S = 0.1;
const N = 18, WAYS = [[-0.78, 0.78], [0.04, 1], [0.8, 0.6]] as const, STRANDS = [...WAYS.map(([a, b], i) => [a, b, i === 1 ? 0.145 : 0.12, 0x1b1430, 0.42] as const), ...WAYS.map(([a, b], i) => [a, b, i === 1 ? 0.09 : 0.07, 0xffffff, 1] as const)];
/** Metros en `BACK_S`: por debajo de `slow` no hay trazo; a partir de `fast`, entero. Solo lo que va deprisa de verdad: en un gesto normal eran cuatro pizcas sueltas. `fold`: cuánto más largo que la
 *  línea recta puede ser el camino (una mano que va y vuelve no deja un trazo, deja un garabato). `wide`: lo más que puede medir en pantalla (1 = medio ancho): en un primer plano, dos manos que
 *  bajan de golpe tras el corte cruzaban el cuadro con una «W» de rayas (26-12-2026, vídeo de la parrilla, «CASH»). */
export const SMEAR = { slow: 0.3, fast: 0.44, off: 0.13, fold: 1.14, wide: 0.8 };
type Hand = { h: THREE.Object3D; sh: THREE.Object3D | null; at: THREE.Vector3[] };
type Actor = { root: THREE.Object3D; hands: Hand[]; on: boolean };
const HANDS = new WeakMap<THREE.Object3D, Hand[]>(), W = new THREE.Vector3();
function handsOf(root: THREE.Object3D): Hand[] {
  let q = HANDS.get(root); if (q) return q; q = []; root.traverse((o) => { if (o.userData.handRig) { let sh: THREE.Object3D | null = o; while (sh && sh !== root && !sh.userData.armSide) sh = sh.parent; q!.push({ h: o, sh: sh === root ? null : sh, at: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] }); } });
  HANDS.set(root, q); return q;
}
/** Grosor del trazo a lo largo del camino (0 = la cola, 1 = la mano): sale de nada y engorda. */
export const strandWidth = (u: number) => Math.pow(Math.max(0, u), 0.85) * (1 - 0.35 * Math.max(0, (u - 0.75) / 0.25));
const EDGE = 0.0024;   // m: algo más de un punto de imagen

export function buildSmears(scene: THREE.Scene, hands = 4) {
  const mats = STRANDS.map(([, , , c, a]) => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, fog: false, toneMapped: false, transparent: true, vertexColors: true, opacity: a, depthTest: false, depthWrite: false })), idx: number[] = []; for (let i = 0; i < N; i++) for (let j = 0; j < 3; j++) { const a = i * 4 + j; idx.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); }   // cuatro puntos de lado a lado: los de fuera, transparentes, suavizan el borde (se dibuja sin suavizado de bordes)
  const bars = [...Array(hands * STRANDS.length)].map((_, i) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array((N + 1) * 12), 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(Float32Array.from({ length: (N + 1) * 16 }, (_, q) => (q % 4 < 3 ? 1 : (q >> 2) % 4 === 0 || (q >> 2) % 4 === 3 ? 0 : 1)), 4)); g.setIndex(idx); const m = new THREE.Mesh(g, mats[i % STRANDS.length]); m.frustumCulled = false; m.renderOrder = i % STRANDS.length < WAYS.length ? 3 : 4; m.visible = false; m.userData.air = true; m.userData.noInk = true; m.castShadow = m.receiveShadow = false; scene.add(m); overInk(scene, m); return m; });
  const actors = new Map<number, Actor>(), read = (a: Actor, k: number) => { a.root.updateMatrixWorld(true); for (const q of a.hands) a.root.worldToLocal(q.h.getWorldPosition(q.at[k])); };
  const P0 = new THREE.Vector3(), P1 = new THREE.Vector3(), P2 = new THREE.Vector3(), T = new THREE.Vector3(), V = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), S = new THREE.Vector3();
  return {
    /** Antes de colocar al personaje: `pose(dt)` lo pone como estaba hace `dt` segundos. */
    past(id: number, root: THREE.Object3D, pose: (dt: number) => void) { const a: Actor = { root, hands: handsOf(root), on: true }; actors.set(id, a); pose(BACK_S); read(a, 0); pose(BACK_S / 2); read(a, 1); },
    /** Recién colocado donde toca. */
    here(id: number) { const a = actors.get(id); if (a?.on) read(a, 2); },
    /** Con la cámara ya puesta, justo antes de dibujar. */
    draw(cam: THREE.Camera) {
      let n = 0; for (const a of actors.values()) { if (!a.on) continue; a.on = false; let seen = true; for (let o: THREE.Object3D | null = a.root; o; o = o.parent) if (!o.visible) seen = false; if (!seen) continue; a.root.updateMatrixWorld(true); const s = a.root.getWorldScale(S).x;
        for (const q of a.hands) { if (n >= hands) break; let vis = true; for (let o: THREE.Object3D | null = q.h; o && o !== a.root; o = o.parent) if (!o.visible) vis = false; if (!vis) continue;
          q.h.getWorldPosition(P2); a.root.localToWorld(P1.copy(q.at[2])); if (P1.distanceTo(P2) > SMEAR.off * s) continue;   // un paso posterior se la ha llevado a otro sitio (volante, manillar…): el camino no es ese
          const way = P2.clone().sub(P1); a.root.localToWorld(P0.copy(q.at[0])).add(way); const d = P0.distanceTo(P2) / s; const k = THREE.MathUtils.smoothstep(d, SMEAR.slow, SMEAR.fast); if (k < 0.05) continue; { const a0 = V.copy(P0).project(cam), x = a0.x, y = a0.y, b0 = V.copy(P2).project(cam); if (Math.hypot(b0.x - x, ((b0.y - y) * 16) / 9) > SMEAR.wide) continue; } if (q.at[0].distanceTo(q.at[1]) + q.at[1].distanceTo(q.at[2]) > SMEAR.fold * q.at[0].distanceTo(q.at[2])) continue;
          const mid = a.root.localToWorld(P1.copy(q.at[1])).add(way); P1.copy(mid).multiplyScalar(2).addScaledVector(P0, -0.5).addScaledVector(P2, -0.5);   // la curva pasa por donde estaba a medio camino
          const R = 0.115 * s, eye = V.setFromMatrixPosition(cam.matrixWorld).clone(), along = (v: number) => C.copy(P0).multiplyScalar((1 - v) * (1 - v)).addScaledVector(P1, 2 * v * (1 - v)).addScaledVector(P2, v * v); let end = 1; while (end > 0.1 && along(end).distanceTo(P2) < 1.05 * R) end -= 0.03;   // acaba justo detrás de la mano, sin pisarla
          STRANDS.forEach(([side, len, th], j) => { const m = bars[n * STRANDS.length + j], pos = m.geometry.attributes.position as THREE.BufferAttribute; m.visible = true;
            for (let i = 0; i <= N; i++) { const u = i / N, v = end * (1 - len * (1 - u)); along(v); T.copy(P0).multiplyScalar(-2 * (1 - v)).addScaledVector(P1, 2 - 4 * v).addScaledVector(P2, 2 * v); V.copy(eye).sub(C).normalize(); B.crossVectors(T, V); if (B.lengthSq() < 1e-9) B.set(0, 1, 0); B.normalize();
              const w = th * R * k * strandWidth(u), o = side * R * (0.4 + 0.6 * u); [o - w - EDGE * s, o - w, o + w, o + w + EDGE * s].forEach((e, q) => pos.setXYZ(i * 4 + q, C.x + B.x * e, C.y + B.y * e, C.z + B.z * e)); }
            pos.needsUpdate = true; });
          n++; } }
      for (let i = n * STRANDS.length; i < bars.length; i++) bars[i].visible = false;
    },
  };
}
