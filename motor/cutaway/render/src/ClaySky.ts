import * as THREE from "three";

/** Nubes del kit a 146–168 metros. Cada nube es una superficie cerrada y el
 * anillo entero se dibuja en una sola llamada. El color queda en los vértices. */
export function cloudRing(top: string, bottom: string) {
  const zenith = new THREE.Color(top), sky = new THREE.Color(bottom);
  // Mantener las paletas nocturnas y de madrugada sin nubes blancas.
  if (zenith.r + zenith.g + zenith.b < 0.26 || sky.r + sky.g + sky.b < 0.5) return;
  const g = new THREE.SphereGeometry(1, 36, 16);
  const position = g.getAttribute("position");
  const colors = new THREE.Float32BufferAttribute(new Float32Array(position.count * 3), 3);
  const shade = sky.clone().lerp(zenith, 0.36);
  const highlight = new THREE.Color(0xfffcf4).lerp(sky, 0.12);
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i);
    const crest = 0.72 + 0.24 * Math.cos(9*x+0.7) + 0.12 * Math.cos(4*x-0.6);
    position.setY(i, y > 0 ? y * crest : y * 0.32);
    const color = shade.clone().lerp(highlight, THREE.MathUtils.smoothstep(y + 0.2 * x, -0.8, 0.6));
    colors.setXYZ(i, color.r, color.g, color.b);
  }
  g.setAttribute("color", colors);
  const clouds = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({vertexColors:true, fog:false}), 14);
  clouds.userData.decor = true;
  clouds.userData.air = true;
  for (let i = 0; i < clouds.count; i++) {
    const a = (i + 0.46) * 2 * Math.PI / clouds.count;
    const r = i % 2 ? 146 : 168;
    const m = new THREE.Matrix4().makeRotationY(-a);
    m.scale(new THREE.Vector3(14 + (i*3 % 8), 5 + i%4, 8));
    m.setPosition(Math.sin(a)*r, 23 + (i*7 % 14), -Math.cos(a)*r);
    clouds.setMatrixAt(i, m);
  }
  return clouds;
}
