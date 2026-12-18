import * as THREE from "three";
import { has } from "./upgrades";

type Mark = { X: number; Z: number };

/** Corrección óptica tras el movimiento de cámara. No desplaza pies ni decorado.
 * Cada plano parte de poseCamera, que restaura la proyección en cada fotograma. */
export function frameCast(c: THREE.PerspectiveCamera, actors: Mark[], heightM: number) {
  if (!actors.length) return;
  const points = actors.flatMap(({X, Z}) => [0, heightM].map(y => new THREE.Vector3(X, y, Z).project(c)));
  let height = 0;
  for (let i = 0; i < points.length; i += 2) {
    height = Math.max(height, Math.abs(points[i + 1].y - points[i].y) / 2);
  }
  const left = Math.min(...points.map(p => p.x)), right = Math.max(...points.map(p => p.x));
  // Cuando abre los brazos, la mano llega más lejos que la cabeza.
  // Los bordes quedan como mínimo a 324 px del eje de una figura aislada.
  const pad = has("clay_depth") ? (actors.length > 1 ? .47 : .40) : (actors.length > 1 ? .6 : .53);
  const widen = Math.max(1, height * 3, (right - left) / (2 * pad));
  if (widen > 1) {
    c.fov = Math.atan(Math.tan(c.fov * Math.PI / 360) * widen) * 360 / Math.PI;
    c.updateProjectionMatrix();
  }
  // Corrección de centro de proyección en coordenadas normalizadas (−1…1).
  c.projectionMatrix.elements[8] += Math.max(right / widen - pad, Math.min(0, left / widen + pad));
  c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
}
