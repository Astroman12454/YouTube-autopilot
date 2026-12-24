/** Figurantes modelados en metros. Las superficies se comparten y mergeStatic
 * agrupa las piezas del mismo material para todos los figurantes de la sala. */
import * as THREE from "three";
import { beardGeo, CUTS, fringeGeo, hairGeo, tuftGeo } from "./Hair";
import { jacket, collar, hoodieBits, necktie, type Tailor } from "./Roles";
import { patch, profile, type Trunk } from "./Wear";
import { stillHand } from "./Limbs";
import { has } from "./upgrades";

type Shape = { dress?: boolean; hair?: boolean; cap?: boolean; veil?: boolean; phone?: boolean; ketchup?: boolean;
  style?: string; glasses?: boolean; beard?: boolean; beardC?: number; mood?: number; wear?: number; wearC?: number };
type Point = [number, number, number];
const dark = 0x252131, white = 0xfffbef, up = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0);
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

/** CARA DIBUJADA (24-12-2026): la gente de fondo llevaba bolas por ojos, cejas siempre de enfado y la misma boca abierta. Ahora es la misma
 *  cara de dibujo que el reparto (ojos con su contorno, cejas del color del pelo, boca según el gesto) en una calcomanía que sigue la cabeza.
 *  `mood`: 0 sonrisa, 1 tranquilo, 2 boca abierta, 3 ceja levantada. Las texturas se comparten entre quienes salen iguales. */
const FACE_Y = [1.425, 1.765], FACE_A = Math.PI * 0.265;
const headR = profile([[0.001, 1.39], [0.09, 1.395], [0.15, 1.43], [0.197, 1.51], [0.211, 1.59], [0.204, 1.66], [0.186, 1.70], [0.149, 1.747], [0.095, 1.777], [0.001, 1.79]]);
let faceShell: THREE.BufferGeometry | null = null;
function faceGeo() {
  if (faceShell) return faceShell; const U = 16, V = 16, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) { const y = FACE_Y[0] + (FACE_Y[1] - FACE_Y[0]) * (j / V), a = -FACE_A + 2 * FACE_A * (i / U), r = headR(y) + 0.005; pos.push(Math.sin(a) * r, y, Math.cos(a) * r * 0.95); uv.push(i / U, j / V); }
  for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const a = j * (U + 1) + i, b = a + 1, c = a + U + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); faceShell = g; return g;
}
const faces = new Map<string, THREE.Material>();
function faceMaterial(o: Shape, hair: number, skin: number): THREE.Material | null {
  if (typeof document === "undefined") return null;
  const mood = o.mood ?? 0, key = `${mood}|${hair}|${skin}|${!!o.glasses}|${!!o.dress}`, hit = faces.get(key); if (hit) return hit;
  const cv = document.createElement("canvas"); cv.width = cv.height = 256; const c = cv.getContext("2d"); if (!c) return null;
  const css = (n: number) => "#" + n.toString(16).padStart(6, "0"), ink = "#1a1620", look = [5, -5, 0, 6][mood % 4];
  c.lineCap = "round"; c.lineJoin = "round";
  [88, 168].forEach((x, i) => {
    c.fillStyle = "#fffdf6"; c.strokeStyle = ink; c.lineWidth = 7; c.beginPath(); c.ellipse(x, 112, 25, mood === 1 ? 24 : 28, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = ["#5a3a22", "#3f5a78", "#4d6b3a"][(hair + skin) % 3]; c.beginPath(); c.arc(x + look, 115, 13, 0, Math.PI * 2); c.fill(); c.fillStyle = ink; c.beginPath(); c.arc(x + look, 115, 7.5, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#fff"; c.beginPath(); c.arc(x + look - 5, 109, 4.5, 0, Math.PI * 2); c.fill();
    if (o.dress) { c.lineWidth = 5; [-1, 0, 1].forEach((q) => { c.beginPath(); c.moveTo(x + q * 10 + (i ? 5 : -5), 86); c.lineTo(x + q * 14 + (i ? 11 : -11), 75); c.stroke(); }); }
    if (o.glasses) { c.lineWidth = 6; c.beginPath(); c.roundRect(x - 34, 82, 68, 62, 18); c.stroke(); }
    const up = mood === 3 && i ? 11 : 0, sg = i ? -1 : 1; c.strokeStyle = css(hair); c.lineWidth = 11; c.beginPath(); c.moveTo(x - 20, 68 - up + (mood === 2 ? 4 * sg : 0)); c.quadraticCurveTo(x, 58 - up, x + 20, 68 - up - (mood === 2 ? 4 * sg : 0)); c.stroke();
  });
  if (o.glasses) { c.strokeStyle = ink; c.lineWidth = 6; c.beginPath(); c.moveTo(121, 108); c.lineTo(135, 108); c.stroke(); }
  c.strokeStyle = ink; c.lineWidth = 7;
  if (mood === 2) { c.fillStyle = "#5a1a22"; c.beginPath(); c.ellipse(128, 196, 17, 14, 0, 0, Math.PI * 2); c.fill(); c.stroke(); c.fillStyle = "#e8737a"; c.beginPath(); c.ellipse(128, 203, 10, 5, 0, 0, Math.PI * 2); c.fill(); }
  else { c.beginPath(); c.moveTo(104, mood === 0 ? 186 : 193); c.quadraticCurveTo(128, mood === 0 ? 210 : 197, 152, mood === 0 ? 186 : mood === 3 ? 187 : 193); c.stroke(); }
  if (o.dress && mood !== 2) { c.strokeStyle = "#c0405a"; c.lineWidth = 6; c.beginPath(); c.moveTo(112, mood === 0 ? 198 : 201); c.quadraticCurveTo(128, mood === 0 ? 211 : 206, 144, mood === 0 ? 198 : 201); c.stroke(); }
  c.fillStyle = "rgba(240,90,90,.22)"; [58, 198].forEach((x) => { c.beginPath(); c.ellipse(x, 158, 17, 11, 0, 0, Math.PI * 2); c.fill(); });
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.02 }); faces.set(key, m); return m;
}
const darker = (c: number, k: number) => { const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k))); return (f(c >> 16) << 16) | (f((c >> 8) & 255) << 8) | f(c & 255); };
/** El tronco del figurante como superficie, para vestirlo (Wear.ts). */
const TRUNK: Trunk = { r: profile([[0.001, 0.885], [0.19, 0.895], [0.2, 0.92], [0.22, 1.21], [0.215, 1.29], [0.185, 1.335], [0.09, 1.375], [0.001, 1.38]]), sx: 1, sz: 0.68, y0: 0.885, y1: 1.37 };
const SKULL = [0.211, 0.2, 0.2] as const, SKULL_Y = 1.59;
const scaled = new Map<string, THREE.BufferGeometry>();
const headGeo = (key: string, make: () => THREE.BufferGeometry, z: number = SKULL[2]) => { const k = `${key}|${z}`; if (!scaled.has(k)) scaled.set(k, make().clone().scale(SKULL[0], SKULL[1], z)); return scaled.get(k)!; };

export function clayFigure(groupIn: THREE.Group, o: Shape, material: (color: number) => THREE.Material,
                           top: number, pants: number, skin: number, hair: number): THREE.Object3D | null {
  let group = groupIn;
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
  part("nariz", oval, darker(skin, .9), [0, 1.553, .202], [.036, .031, .035]);
  const drawn = faceMaterial(o, o.beard && o.beardC ? o.beardC : hair, skin);
  if (drawn) { const f = new THREE.Mesh(faceGeo(), drawn); f.name = "rostro"; group.add(f); }
  else part("boca", oval, 0x582639, [0, 1.488, .176], [.047, .027, .014]);

  for (const s of [-1, 1]) {
    const x = s * .108, knee = o.dress ? .42 : .84;
    // pierna en un grupo con eje en la cadera (19-12-2026): los figurantes que pasan andando mueven las piernas
    const hipY = knee, hip = new THREE.Group(); hip.name = s < 0 ? "piernaL" : "piernaR"; hip.position.set(x, hipY, 0); group.add(hip);
    const host0 = group; group = hip as unknown as THREE.Group;
    if (o.dress) {
      part("suela", sole, dark, [0, .016 - hipY, .043], [.086, .032, .139]);
      part("zapato", oval, dark, [0, .064 - hipY, .043], [.086, .061, .139]);
      part("pierna", limb, skin, [0, (knee + .1) / 2 - hipY, 0], [.06, knee - .1, .06]);
    } else {
      // muslo y, en su propio grupo con eje en la rodilla, la espinilla y el zapato: pueden sentarse (19-12-2026)
      const kneeY = .47;
      part("muslo", limb, pants, [0, (hipY + kneeY) / 2 - hipY, 0], [.088, hipY - kneeY + .04, .092]);
      const kn = new THREE.Group(); kn.name = s < 0 ? "rodillaL" : "rodillaR"; kn.position.set(0, kneeY - hipY, 0); hip.add(kn);
      group = kn as unknown as THREE.Group;
      part("rodilla", oval, pants, [0, 0, 0], [.085, .06, .088]);
      part("pierna", limb, pants, [0, (kneeY + .1) / 2 - kneeY - .0, 0], [.082, kneeY - .1, .086]);
      part("suela", sole, dark, [0, .016 - kneeY, .043], [.086, .032, .139]);
      part("zapato", oval, dark, [0, .064 - kneeY, .043], [.086, .061, .139]);
    }
    group = host0;

    // Una sola cadena hombro-codo-mano por lado. Al levantar un objeto se
    // lleva la mano a su base en vez de añadir otro brazo al cuerpo.
    const phone = s < 0 && o.phone, bottle = s > 0 && o.ketchup;
    const shoulder: Point = [s * .205, 1.276, 0];
    // brazo derecho libre → grupo con eje en el hombro para gesticular (19-12-2026: figurantes que hablan y señalan)
    const free = s > 0 && !bottle, host = group;
    if (free) { const piv = new THREE.Group(); piv.name = "gesto"; piv.position.set(...shoulder); group.add(piv); group = piv as unknown as THREE.Group; }
    const rel = (q: Point): Point => free ? [q[0] - shoulder[0], q[1] - shoulder[1], q[2] - shoulder[2]] : q;
    const elbow: Point = phone ? [-.27, 1.073, .119] : bottle ? [.385, 1.074, .063] : [s * .278, 1.05, .021];
    const palm: Point = phone ? [-.17, 1.215, .31] : bottle ? [.42, 1.23, .14] : [s * .285, .827, .103];
    part("hombro", oval, top, rel(shoulder), [.07, .07, .07]);
    arm("brazo", top, rel(shoulder), rel(elbow), .069);
    part("codo", oval, top, rel(elbow), [.069, .069, .069]);
    arm("antebrazo", skin, rel(elbow), rel(palm), .051);
    if (has("cel_look")) {   // mano con dedos, en la dirección del antebrazo; cerrada si sujeta algo
      const a = new THREE.Vector3(...rel(elbow)), b = new THREE.Vector3(...rel(palm)), d = b.clone().sub(a).normalize(); b.addScaledVector(d, .012);
      part("mano", stillHand(s, phone || bottle ? "grip" : "soft"), skin, [b.x, b.y, b.z], [.92, .92, .92]).quaternion.setFromUnitVectors(DOWN, d);
    } else part("mano", oval, skin, rel(palm), [.065, .06, .066]);
    group = host;

    part("oreja", oval, skin, [s * .207, 1.564, 0], [.036, .054, .033]);
    if (drawn) continue;   // los ojos, las cejas y las gafas van en la cara dibujada
    part("ojo", oval, white, [s * .079, 1.611, .182], [.063, .065, .029]);
    const pupil = s * .074 + .013 * Math.sign(group.rotation.y);
    part("pupila", oval, dark, [pupil, 1.612, .205], [.032, .038, .017]);
    part("brillo", oval, white, [pupil - .009, 1.626, .22], [.009, .009, .005]);
    part("ceja", oval, dark, [s * .083, 1.687, .158], [.051, .012, .018]).rotation.z = s * .18;
  }
  const st = o.style ?? (o.dress ? "long" : "short");
  if (o.glasses && !drawn) for (const s of [-1, 1]) {
    const r = part("gafas", turned([.07, 0], [.07, .012], [.058, .012], [.058, 0]), dark, [s * .079, 1.611, .205], [1, 1, 1]);
    r.rotation.x = Math.PI / 2; if (s > 0) part("puente", limb, dark, [0, 1.615, .21], [.012, .05, .012]).rotation.z = Math.PI / 2;
  }
  const one: Point = [1, 1, 1], crown: Point = [0, SKULL_Y, 0];
  if (o.beard && !o.dress) {   // barba de mandíbula, que deja la boca a la vista, y bigote
    part("barba", headGeo("barba", () => beardGeo(1.12, 9, 0.17, -0.62, true)), o.beardC ?? hair, crown, one);
    for (const s of [-1, 1]) { const m = part("bigote", tuftGeo(0.075, 0.024, 0.3), o.beardC ?? hair, [-s * .008, 1.527, .204], [s, 1, .7]); m.rotation.set(0, s * .2, -s * (Math.PI / 2 + .1)); }
  }
  // Peinados de Hair.ts (24-12-2026): una sola masa con flequillo, patillas y nuca; antes eran bolas juntas, como setas
  if (o.hair && !o.cap) {
    const style = st === "long" && o.veil ? "short" : st, z = o.veil ? .165 : SKULL[2];
    if (st === "bald") part("pelo", headGeo("calvo", fringeGeo), hair, crown, one);
    else {
      part(st === "puff" ? "afro" : "pelo", headGeo(style, () => hairGeo({ ...(CUTS[style] ?? CUTS.short), ...(o.veil ? { thick: .07 } : {}), lite: true }), z), hair, crown, one);
      if (st === "spiky") [[-.1, .15, .07, .9], [-.03, .175, .09, 1.1], [.045, .17, .08, 1.1], [.11, .14, .05, .85], [-.07, .18, -.02, 1], [.02, .19, -.03, 1.1], [.09, .165, -.04, .95], [-.02, .15, -.12, .95], [.06, .14, -.11, .9]].forEach(([x, y, zz, q]) => {
        part("pincho", tuftGeo(.13, .066, .45), hair, [x, SKULL_Y + y, zz], [q, q, q]).rotation.set(zz * 4, 0, -x * 3.4 - .1); });
      if (st === "bun") { part("moño", oval, hair, [0, 1.855, -.075], [.086, .08, .086]); part("coletero", oval, darker(hair, .7), [0, 1.8, -.06], [.06, .024, .06]); }
      if (st === "ponytail") { const p = part("coleta", tuftGeo(.32, .075, .42), hair, [0, 1.735, -.17], one); p.rotation.order = "YXZ"; p.rotation.y = Math.PI / 2; p.rotation.z = -Math.PI * .84; }
    }
  }
  if (o.cap && !o.dress) part("nuca", headGeo("calvo", fringeGeo), hair, crown, one);   // bajo la gorra también hay pelo
  // Ropa distinta en cada uno (24-12-2026: todos iban con la misma camiseta lisa y el mismo cinturón)
  if (o.wear && !o.dress) {
    const c2 = o.wearC ?? darker(top, .7), tailor = { mesh: (geo: THREE.BufferGeometry, c: number, x: number, y: number, z: number, _l?: number, p?: THREE.Object3D) => { const m = new THREE.Mesh(geo, material(c)); m.name = "ropa"; m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; (p ?? groupIn).add(m); return m; } } as unknown as Tailor;
    if (o.wear === 1) jacket(tailor, groupIn, TRUNK, c2);
    else if (o.wear === 2) hoodieBits(tailor, groupIn, TRUNK, darker(top, .86));
    else if (o.wear === 3) { necktie(tailor, groupIn, TRUNK, c2); collar(tailor, groupIn, TRUNK, 0xf4f4f2, .026); }
    else if (o.wear === 4) [1.02, 1.12, 1.22].forEach((y) => { const h = .02, r = (q: number) => TRUNK.r(q); part("raya", turned([r(y - h) - .01, y - h], [r(y - h) + .006, y - h], [r(y + h) + .006, y + h], [r(y + h) - .01, y + h]), c2, [0, 0, 0], [1, 1, .68]); });
    else if (o.wear === 5) { collar(tailor, groupIn, TRUNK, darker(top, 1.12)); tailor.mesh(patch(TRUNK, (v) => [1.0 + .27 * v, -.012, .012], .006, 2, 6), darker(top, .82), 0, 0, 0, 0, groupIn); }
  }
  return groupIn.getObjectByName("gesto") ?? null;
}
