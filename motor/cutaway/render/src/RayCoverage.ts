import * as THREE from "three";

/** Para comprobar huecos solo necesitamos saber si se ve alguna superficie.
 * Probar primero las grandes evita recorrer todos los adornos de la sala.
 * El tamaño ordena, nunca se usa como sustituto del impacto con los triángulos. */
export function coverage(targets: readonly THREE.Object3D[]) {
  const size = (obj: THREE.Object3D) => {
    const g = (obj as THREE.Mesh).geometry;
    if (!g) return 0;
    if (!g.boundingSphere) g.computeBoundingSphere();
    return (g.boundingSphere?.radius ?? 0) * obj.matrixWorld.getMaxScaleOnAxis();
  };
  const order = targets.map(o => ({o, r: size(o)})).sort((a, b) => b.r - a.r);
  const hits: THREE.Intersection[] = [];
  return (ray: THREE.Raycaster) => {
    for (const {o} of order) {
      ray.intersectObject(o, false, hits);
      if (hits.length) {
        hits.length = 0;
        return true;
      }
    }
    return false;
  };
}
