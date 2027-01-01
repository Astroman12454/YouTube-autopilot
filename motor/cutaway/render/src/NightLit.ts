/** Lo que de noche está encendido por dentro: el escaparate de una tienda (25-12-2026), la cocina del camión de tacos (1-1-2027). Lo enciende Atmos (`nightLit`). */
import * as THREE from "three";

/** Lo de dentro del escaparate, con material propio (25-12-2026): de noche la tienda está encendida y se ve lo que vende (Atmos, `nightLit: "own"`). */
const LITM = new Map<string, THREE.Material>();
export const shopLight = (root: THREE.Object3D, as: "own" | number = "own") => root.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (!m || Array.isArray(m) || !m.emissive || m.transparent || m.userData.nightLit) return;
  const key = `${m.uuid}|${as}`; let c = LITM.get(key) as THREE.MeshStandardMaterial | undefined; if (!c) { c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.defines = { ...(m.defines ?? {}) }; c.userData = { ...m.userData, nightLit: as }; if (m.map) c.emissiveMap = m.map; LITM.set(key, c); } (o as THREE.Mesh).material = c; });
