import * as THREE from "three";

/** DETALLES DE LA CABEZA (24-12-2026, Luis: «los personajes, hasta el más mínimo detalle»): lo que de frente no se nota y de perfil canta.
 *  - El parche de la gorra era una tarjeta plana: al girar la cabeza se veía separada de la gorra, flotando. Ahora es un trozo de la misma curva.
 *  - La oreja era un círculo liso: lleva la «C» de dentro, como en cualquier dibujo.
 *  - La barba acababa en un corte recto en mitad de la mejilla: sube en patilla por delante de la oreja hasta la gorra. */

type Builder = { mesh(geo: THREE.BufferGeometry, color: number, x: number, y: number, z: number, line: number, parent: THREE.Object3D): THREE.Mesh };

/** Rectángulo de `w` × `h` metros pegado a una esfera de radio `r`, mirando al frente, a `theta` radianes de la coronilla: un parche o un número en algo redondo.
 *  Se reparte en línea recta y se lleva a la esfera, así que de frente sigue siendo un rectángulo (por ángulos salía un trapecio). */
export function curvedPatch(r: number, w: number, h: number, theta: number): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(w, h, 14, 8), p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute, C = new THREE.Vector3(0, Math.cos(theta), Math.sin(theta)).multiplyScalar(r), U = new THREE.Vector3(0, Math.sin(theta), -Math.cos(theta)), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.copy(C).addScaledVector(U, p.getY(i)); v.x = p.getX(i); v.normalize(); n.setXYZ(i, v.x, v.y, v.z); p.setXYZ(i, v.x * r, v.y * r, v.z * r); }
  return g;
}

/** Oreja con su «C»: el pabellón, del color de la piel; el pliegue de dentro, un tono más oscuro y pintado (sin línea propia). */
export function cartoonEar(k: Builder, head: THREE.Object3D, x: number, y: number, r: number, skin: number, z = 0): THREE.Mesh {
  const s = Math.sign(x) || 1, ear = k.mesh(new THREE.SphereGeometry(r, 18, 14), skin, x, y, z, 0, head); ear.scale.set(0.92, 1.12, 0.86);
  const dark = new THREE.Color(skin).multiply(new THREE.Color(0.78, 0.6, 0.56)).getHex(), c = k.mesh(new THREE.TorusGeometry(0.5 * r, 0.115 * r, 7, 18, Math.PI * 1.25), dark, 0, 0, 0, 0, ear);
  const dir = new THREE.Vector3(0.82 * s, 0, 0.57); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.clone().normalize()); c.rotateZ(s > 0 ? -Math.PI * 0.62 : Math.PI * 0.37); c.position.copy(dir).multiplyScalar(0.86 * r);
  const m = (c.material as THREE.Material).clone(); m.defines = { ...(m.defines ?? {}), CEL_PAINT: "" }; c.material = m; c.castShadow = false; ear.userData.ear = true; return ear;
}

/** Barba recortada de Earl: media esfera por debajo de la nariz que, junto a las orejas, sube en patilla. */
export function chinBeard(r: number): THREE.BufferGeometry {
  const NU = 40, NV = 16, pos: number[] = [], nor: number[] = [], idx: number[] = [], a0 = Math.PI * 0.035, a1 = Math.PI * 0.965;
  const ss = (v: number, a: number, b: number) => { const q = Math.min(1, Math.max(0, (v - a) / (b - a))); return q * q * (3 - 2 * q); };
  for (let i = 0; i <= NU; i++) { const f = a0 + (a1 - a0) * (i / NU), off = Math.abs(f - Math.PI / 2) / (Math.PI / 2), top = Math.PI * (0.62 - 0.25 * ss(off, 0.74, 0.9));
    for (let j = 0; j <= NV; j++) { const t = top + (Math.PI * 0.985 - top) * (j / NV), x = -Math.cos(f) * Math.sin(t), y = Math.cos(t), z = Math.sin(f) * Math.sin(t); pos.push(x * r, y * r, z * r); nor.push(x, y, z); } }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}
