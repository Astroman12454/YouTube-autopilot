import * as THREE from "three";
/** Zapato (las piezas de la rodilla a la altura del pie) girado `ang` por el tobillo; ang = 0 lo deja como se construyó. */
export function flatFoot(knee: THREE.Object3D, ang: number, S: number) {
  let parts = knee.userData.foot as { o: THREE.Object3D; p: THREE.Vector3; rx: number }[] | undefined;
  if (!parts) { parts = knee.children.filter((c) => (c as THREE.Mesh).isMesh && c.position.y < -0.6 * S).map((o) => ({ o, p: o.position.clone(), rx: o.rotation.x })); knee.userData.foot = parts; }
  const ay = -S + 0.12 * S / 0.36, c = Math.cos(ang), sn = Math.sin(ang); knee.userData.ang = ang; knee.userData.flat ??= (a: number) => flatFoot(knee, a, S);   // para pasar de un pie a otro (Body.blended)
  for (const f of parts) { const dy = f.p.y - ay, dz = f.p.z; f.o.position.set(f.p.x, ay + dy * c - dz * sn, dy * sn + dz * c); f.o.rotation.x = f.rx + ang; }
}
