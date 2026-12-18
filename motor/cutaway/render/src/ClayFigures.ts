/** Figurantes modelados en metros. Las superficies se comparten y mergeStatic
 * agrupa las piezas del mismo material para todos los figurantes de la sala. */
import * as THREE from "three";

type Shape = { dress?: boolean; hair?: boolean; cap?: boolean; veil?: boolean; phone?: boolean; ketchup?: boolean };
type Point = [number, number, number];
const dark = 0x252131, white = 0xfffbef, up = new THREE.Vector3(0, 1, 0);
const oval = new THREE.SphereGeometry(1, 16, 12);
const limb = new THREE.CylinderGeometry(1, 1, 1, 12);
const sole = new THREE.CylinderGeometry(1, 0.96, 1, 16);
const turned = (...rings: [number, number][]) =>
  new THREE.LatheGeometry(rings.map(([r, y]) => new THREE.Vector2(r, y)), 24);

const shirt = turned([0, .90], [.19, .90], [.20, .92], [.22, 1.21], [.215, 1.29],
                     [.185, 1.335], [.09, 1.375], [0, 1.375]);
const waist = turned([0, .84], [.19, .84], [.202, .86], [.202, .89], [.19, .90], [0, .90]);
const skirt = turned([0, .42], [.302, .42], [.312, .435], [.31, .46], [.255, .68], [.19, .84], [0, .84]);
const head = turned([0, 1.39], [.09, 1.395], [.15, 1.43], [.197, 1.51], [.211, 1.59],
                    [.204, 1.66], [.186, 1.70], [.149, 1.747], [.095, 1.777], [0, 1.79]);

export function clayFigure(group: THREE.Group, o: Shape, material: (color: number) => THREE.Material,
                           top: number, pants: number, skin: number, hair: number) {
  function part(name: string, geo: THREE.BufferGeometry, color: number, pos: Point, scale: Point) {
    const mesh = new THREE.Mesh(geo, material(color));
    mesh.name = name;
    mesh.position.set(...pos);
    mesh.scale.set(...scale);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }
  function arm(name: string, color: number, start: Point, end: Point, radius: number) {
    const a = new THREE.Vector3(...start), b = new THREE.Vector3(...end);
    const mid = a.clone().lerp(b, 0.5);
    const mesh = part(name, limb, color, mid.toArray(), [radius, a.distanceTo(b), radius]);
    mesh.quaternion.setFromUnitVectors(up, b.sub(a).normalize());
  }

  part("camisa", shirt, top, [0, 0, 0], [1, 1, .68]);
  part("cinturón", waist, dark, [0, 0, 0], [1, 1, .7]);
  if (o.dress) part("falda", skirt, top, [0, 0, 0], [1, 1, .82]);
  part("cuello", limb, skin, [0, 1.39, 0], [.082, .05, .082]);
  part("cara", head, skin, [0, 0, 0], [1, 1, .95]);
  part("nariz", oval, 0xdf906b, [0, 1.553, .202], [.036, .031, .035]);
  part("boca", oval, 0x582639, [0, 1.488, .176], [.047, .027, .014]);

  for (const s of [-1, 1]) {
    const x = s * .108, knee = o.dress ? .42 : .84;
    part("suela", sole, dark, [x, .016, .043], [.086, .032, .139]);
    part("zapato", oval, dark, [x, .064, .043], [.086, .061, .139]);
    part("pierna", limb, o.dress ? skin : pants, [x, (knee + .1) / 2, 0],
         [o.dress ? .06 : .085, knee - .1, o.dress ? .06 : .09]);

    // Una sola cadena hombro-codo-mano por lado. Al levantar un objeto se
    // lleva la mano a su base en vez de añadir otro brazo al cuerpo.
    const phone = s < 0 && o.phone, bottle = s > 0 && o.ketchup;
    const shoulder: Point = [s * .205, 1.276, 0];
    const elbow: Point = phone ? [-.27, 1.073, .119] : bottle ? [.385, 1.074, .063] : [s * .278, 1.05, .021];
    const palm: Point = phone ? [-.17, 1.215, .31] : bottle ? [.42, 1.23, .14] : [s * .285, .827, .103];
    part("hombro", oval, top, shoulder, [.074, .074, .074]);
    arm("brazo", top, shoulder, elbow, .066);
    part("codo", oval, top, elbow, [.066, .066, .066]);
    arm("antebrazo", skin, elbow, palm, .051);
    part("mano", oval, skin, palm, [.065, .06, .066]);

    part("oreja", oval, skin, [s * .207, 1.564, 0], [.036, .054, .033]);
    part("ojo", oval, white, [s * .079, 1.611, .182], [.063, .065, .029]);
    const pupil = s * .074 + .013 * Math.sign(group.rotation.y);
    part("pupila", oval, dark, [pupil, 1.612, .205], [.032, .038, .017]);
    part("brillo", oval, white, [pupil - .009, 1.626, .22], [.009, .009, .005]);
    part("ceja", oval, dark, [s * .083, 1.687, .158], [.051, .012, .018]).rotation.z = s * .18;
  }
  if (o.hair && !o.cap) {
    // Dejar libre la frente y el hueco del velo, que monta el kit por separado.
    part("pelo", oval, hair, [0, 1.704, -.023], [.21, .113, o.veil ? .147 : .195]);
    for (const s of [-1, 1]) {
      part("mechón", oval, hair, [s * .146, 1.698, .059], [.079, .092, .074]).rotation.z = s * .51;
      if (o.dress) part("melena", oval, hair, [s * .145, 1.526, -.091], [.085, .213, o.veil ? .079 : .119]);
    }
  }
}
