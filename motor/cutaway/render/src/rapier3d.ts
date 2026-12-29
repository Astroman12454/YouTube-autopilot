// Física real para el 3D (Luis, 12-12-2026: añadir «React Three Rapier»).
// Nuestro 3D es Three.js directo (no React Three Fiber), así que se usa Rapier, el motor que hay debajo de React Three Rapier
// (@dimforge/rapier3d-compat), sin reescribir los escenarios.
//
// Remotion pinta cada fotograma por separado y en cualquier orden: la simulación NO corre al pintar. Se calcula entera al
// construir el escenario (paso fijo de 1/60 s, mismo resultado en cada máquina) y cada fotograma solo lee la posición guardada
// para su tiempo `t`. Así caídas, derrumbes y escombros quedan reales y el vídeo sale igual en local y en Actions.
//
// Uso en un escenario de Toon3D (o Inv3D):
//   const piezas = [k.box(...), k.box(...)];               // mallas ya colocadas en su posición inicial
//   k.ups.push(physicsDrop(piezas, { seconds: 6, start: 1.5 }));   // caen a partir del segundo 1,5
// Las piezas simuladas se marcan userData.air (salen en el aire) y userData.physics (las normas de apoyo/choques no las miden:
// la física ya garantiza que no atraviesan el suelo ni entre sí).
import RAPIER from "@dimforge/rapier3d-compat";
import * as THREE from "three";
import { useEffect, useState } from "react";
import { continueRender, delayRender } from "remotion";

let ready = false;
let loading: Promise<void> | null = null;

/** Carga el WASM de Rapier una vez. En Node (check_sets) se espera con `await initPhysics()`. */
export function initPhysics(): Promise<void> {
  if (ready) return Promise.resolve();
  loading ??= RAPIER.init().then(() => { ready = true; });
  return loading;
}
export const physicsReady = () => ready;

/** Hook para componentes: devuelve true cuando Rapier está cargado; mientras tanto retiene el render de Remotion. */
export function usePhysics(): boolean {
  const [ok, setOk] = useState(ready);
  const [handle] = useState(() => (ready ? null : delayRender("Cargando Rapier (física 3D)")));
  useEffect(() => {
    if (ready) { if (handle !== null) continueRender(handle); return; }
    initPhysics().then(() => { setOk(true); if (handle !== null) continueRender(handle); });
  }, [handle]);
  return ok;
}

export const PHYS_HZ = 60;

export type DropOpts = {
  seconds?: number;          // cuánto se simula (después, las piezas se quedan donde acabaron)
  start?: number;            // segundo del vídeo en que empiezan a moverse (antes, quietas en su sitio inicial)
  groundY?: number;          // altura del suelo (y = 0 por defecto)
  restitution?: number;      // rebote (0 = nada, 1 = pelota)
  friction?: number;
  push?: [number, number, number];   // velocidad inicial común (p. ej. una explosión que empuja hacia un lado)
  spin?: number;             // giro inicial aleatorio (rad/s), con semilla fija
  seed?: number;
  fixed?: THREE.Object3D[];  // obstáculos quietos con los que chocan (paredes, mesas…), como cajas
  /** una persona de pie en ese punto: lo que le cae encima choca con su cabeza y sus hombros y sale rebotado (27-12-2026, F-04) */
  person?: { X: number; Z: number; head?: number; r?: number };
  /** los demás que salen en el plano: también chocan con ellos (29-12-2026: las cajas rebotaban en el protagonista y cruzaban al que tenía al lado) */
  others?: { X: number; Z: number; head?: number; r?: number }[];
};
/** segundos (desde `start`) en que algo le dio en la cabeza a la persona de `person`, en orden */
export type Dropper = ((t: number) => void) & { hits: number[] };

type Track = { pos: Float32Array; rot: Float32Array };

/** Simula las piezas y devuelve un `ups` para k.ups: coloca cada pieza en su posición del tiempo t. Determinista. */
export function physicsDrop(objs: THREE.Object3D[], o: DropOpts = {}): Dropper {
  if (!ready) throw new Error("physicsDrop: Rapier sin cargar (usa usePhysics() en el componente o await initPhysics())");
  const seconds = o.seconds ?? 6, start = o.start ?? 0, gy = o.groundY ?? 0;
  const hits: number[] = [], tracks = simulate(objs, seconds, gy, o, hits);
  const steps = tracks[0]?.pos.length ? tracks[0].pos.length / 3 : 0;
  const q = new THREE.Quaternion(), qb = new THREE.Quaternion();
  objs.forEach((m) => { m.userData.air = true; m.userData.physics = true; });
  return Object.assign((t: number) => {
    const f = Math.max(0, Math.min(steps - 1, (t - start) * PHYS_HZ));
    const i = Math.floor(f), j = Math.min(steps - 1, i + 1), a = f - i;
    objs.forEach((m, n) => {
      const { pos, rot } = tracks[n];
      m.position.set(pos[i * 3] + (pos[j * 3] - pos[i * 3]) * a, pos[i * 3 + 1] + (pos[j * 3 + 1] - pos[i * 3 + 1]) * a, pos[i * 3 + 2] + (pos[j * 3 + 2] - pos[i * 3 + 2]) * a);
      q.set(rot[i * 4], rot[i * 4 + 1], rot[i * 4 + 2], rot[i * 4 + 3]); qb.set(rot[j * 4], rot[j * 4 + 1], rot[j * 4 + 2], rot[j * 4 + 3]);
      m.quaternion.copy(q.slerp(qb, a));
    });
  }, { hits });
}

function rng(seed: number) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

function boxOf(o: THREE.Object3D) {
  // caja en coordenadas locales de la pieza (para que el giro inicial cuente bien), escalada por su escala de mundo
  o.updateMatrixWorld(true);
  const saved = o.quaternion.clone(), savedP = o.position.clone();
  o.quaternion.identity(); o.position.set(0, 0, 0); o.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(o);
  o.quaternion.copy(saved); o.position.copy(savedP); o.updateMatrixWorld(true);
  const size = b.getSize(new THREE.Vector3()), center = b.getCenter(new THREE.Vector3());
  return { half: size.multiplyScalar(0.5), center };
}

function simulate(objs: THREE.Object3D[], seconds: number, gy: number, o: DropOpts, hits: number[] = []): Track[] {
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  world.timestep = 1 / PHYS_HZ;
  world.createCollider(RAPIER.ColliderDesc.cuboid(2000, 0.5, 2000).setTranslation(0, gy - 0.5, 0).setFriction(o.friction ?? 0.8));
  for (const f of o.fixed ?? []) {
    const b = new THREE.Box3().setFromObject(f); if (b.isEmpty()) continue;
    const c = b.getCenter(new THREE.Vector3()), h = b.getSize(new THREE.Vector3()).multiplyScalar(0.5);
    world.createCollider(RAPIER.ColliderDesc.cuboid(h.x, h.y, h.z).setTranslation(c.x, c.y, c.z));
  }
  const P = o.person, headY = gy + (P?.head ?? 1.5), headR = P?.r ?? 0.34;
  for (const q of [P, ...(o.others ?? [])]) if (q) { world.createCollider(RAPIER.ColliderDesc.ball(q.r ?? 0.34).setTranslation(q.X, gy + (q.head ?? 1.5), q.Z).setRestitution(0.5).setFriction(0.3));   // la cabeza
    world.createCollider(RAPIER.ColliderDesc.capsule(0.42, 0.27).setTranslation(q.X, gy + 0.69, q.Z).setRestitution(0.3)); }   // el cuerpo
  const r = rng(o.seed ?? 7), push = o.push ?? [0, 0, 0], spin = o.spin ?? 0;
  const bodies = objs.map((m) => {
    const { half, center } = boxOf(m);
    const wp = m.getWorldPosition(new THREE.Vector3()), wq = m.getWorldQuaternion(new THREE.Quaternion());
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(wp.x, wp.y, wp.z).setRotation({ x: wq.x, y: wq.y, z: wq.z, w: wq.w })
      .setLinvel(push[0], push[1], push[2]).setAngvel({ x: (r() - 0.5) * 2 * spin, y: (r() - 0.5) * 2 * spin, z: (r() - 0.5) * 2 * spin }));
    const shape = m.userData.shape as string | undefined, rr = Math.max(half.x, half.y, half.z, 0.01);   // lo redondo choca y rueda como redondo, no como una caja
    world.createCollider((shape === "ball" ? RAPIER.ColliderDesc.ball(rr) : shape === "cyl" ? RAPIER.ColliderDesc.cylinder(Math.max(half.y, 0.01), Math.max(half.x, half.z, 0.01)) : RAPIER.ColliderDesc.cuboid(Math.max(half.x, 0.01), Math.max(half.y, 0.01), Math.max(half.z, 0.01)))
      .setTranslation(center.x, center.y, center.z).setRestitution(o.restitution ?? 0.15).setFriction(o.friction ?? 0.8).setDensity(400), body);
    return body;
  });
  const steps = Math.max(1, Math.round(seconds * PHYS_HZ)) + 1, struck = objs.map(() => false), reach = objs.map((m) => { const h = boxOf(m).half; return Math.min(h.x, h.y, h.z) + 0.02; });
  const tracks: Track[] = objs.map(() => ({ pos: new Float32Array(steps * 3), rot: new Float32Array(steps * 4) }));
  // la pieza puede estar dentro de un grupo: se guarda en coordenadas del padre
  const inv = objs.map((m) => (m.parent ? m.parent.matrixWorld.clone().invert() : new THREE.Matrix4()));
  const pq = objs.map((m) => (m.parent ? m.parent.getWorldQuaternion(new THREE.Quaternion()).invert() : new THREE.Quaternion()));
  const v = new THREE.Vector3(), qq = new THREE.Quaternion();
  for (let s = 0; s < steps; s++) {
    if (s > 0) world.step();
    bodies.forEach((b, n) => {
      const p = b.translation(), q = b.rotation();
      if (P && s > 0 && !struck[n] && Math.hypot(p.x - P.X, p.y - headY, p.z - P.Z) < headR + reach[n] + 0.03) { struck[n] = true; hits.push(s / PHYS_HZ); }
      v.set(p.x, p.y, p.z).applyMatrix4(inv[n]); qq.set(q.x, q.y, q.z, q.w).premultiply(pq[n]);
      tracks[n].pos.set([v.x, v.y, v.z], s * 3); tracks[n].rot.set([qq.x, qq.y, qq.z, qq.w], s * 4);
    });
  }
  world.free();
  return tracks;
}
