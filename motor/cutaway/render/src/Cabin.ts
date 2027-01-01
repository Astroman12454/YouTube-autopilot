/** EL COCHE POR DENTRO (1-1-2027, «Cop game show»: «the back seat» era un sofá gris delante de la pared lisa de una habitación, con su lámpara en el techo). Detrás del asiento, lo que se ve desde el parabrisas: la luneta con la calle fuera,
 *  los pilares con su asidero y sus cinturones, la bandeja, el techo tapizado con su luz y la tercera luz de freno. De noche, las farolas se van quedando atrás. Lo pone solo el motor (KitSets) cuando el sitio dice que están dentro de un coche
 *  y hay un asiento (`van_bench` o `sofa`); `"ride": false` lo quita. */
import * as THREE from "three";
import { slab, softShape } from "./Cars";
import type { Scene } from "./Outlook";
import { hourPanes, streetView, type View } from "./WallLife";

/* eslint-disable @typescript-eslint/no-explicit-any */
type O = Record<string, any>;
export const RIDE = /\b(?:inside|in the back of|in the front of) (?:the|a|an|his|her|their) (?:\w+ )?(?:van|car|cab|taxi|limo|limousine|suv|cruiser|uber)\b|\bback ?seat\b/i, SEAT = /^(van_bench|sofa|car_seat|bench)$/, OWN = /^(van_front|box_wall|dash|cockpit|wheel_view|car_face|taxi_|wall_art|panel|board|limo)/;
type Place = { name: string; indoor?: boolean; wall?: unknown; desc?: string; props: unknown[] };
/** ¿Están sentados dentro de un coche, sin que el guion haya puesto ya cómo es por dentro? Dice en qué `z` está el asiento. */
export function rideSeat(p: Place): number | null {
  if (!p.indoor || (p as O).ride === false || !RIDE.test(p.desc ?? "")) return null; const K = p.props as [string, number, number, ...unknown[]][]; if (!K.some((q) => q[0] === "plano") || K.some((q) => OWN.test(q[0]))) return null;
  const s = K.find((q) => SEAT.test(q[0])); return s ? s[2] - (s[0] === "sofa" ? 0.66 : 0.4) : null;
}
const mix = (a: number, b: number, k: number) => new THREE.Color(a).lerp(new THREE.Color(b), k).getHex();
/** `wall` color de la tapicería, `hour` qué hora es fuera, `still`: aparcado. */
export function rideShell(k: O, g: O, o: { wall: number; hour: View; scene: Scene; seed: number; still?: boolean; police?: boolean }) {
  const trim = mix(o.wall, 0x3a3f4c, 0.35), low = mix(trim, 0x14161e, 0.35), roof = mix(o.wall, 0xe2dccf, 0.5), W = 5.8, wx = 1.42, y0 = 1.58, y1 = 2.56, H = 3.02;
  const hole = new THREE.Path(softShape([[-wx, y0, 0.2], [wx, y0, 0.2], [wx - 0.16, y1, 0.24], [-wx + 0.16, y1, 0.24]]).getPoints(7)), sh = softShape([[-W / 2, 0, 0.01], [W / 2, 0, 0.01], [W / 2, H, 0.01], [-W / 2, H, 0.01]]); sh.holes.push(hole); k.mesh(slab(sh, 0.12, 0.02), trim, 0, 0, 0, 0.012, g);
  // la calle que se queda atrás: se mueve un pelo con los baches
  const out = k.group(0, (y0 + y1) / 2, -0.16, g), w = 2 * wx + 0.24, h = y1 - y0 + 0.24, v0 = 0.3, view = (kind: View) => { const q = new THREE.PlaneGeometry(w, h), uv = q.attributes.uv, dv = h / w; for (let i = 0; i < uv.count; i++) uv.setY(i, v0 + uv.getY(i) * dv); const m = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ map: streetView(kind, false, o.scene, o.seed), toneMapped: false })); m.userData.plane = m.userData.decor = true; return m; };
  out.add(view(o.hour)); if (o.hour === "day") hourPanes(w, h, false, o.scene, o.seed).forEach((m) => { m.position.z += 0.006; out.add(m); });
  const ring = new THREE.Shape(hole.getPoints().map((q) => new THREE.Vector2(q.x * 1.035, (q.y - (y0 + y1) / 2) * 1.09 + (y0 + y1) / 2))); ring.holes.push(hole); const rub = k.mesh(new THREE.ShapeGeometry(ring), 0x20222a, 0, 0, 0.066, 0, g) as THREE.Mesh; rub.castShadow = false;
  const wire = new THREE.MeshBasicMaterial({ color: 0x8a6a58, transparent: true, opacity: 0.4, depthWrite: false }); for (let i = 1; i < 5; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * wx - 0.42, 0.012), wire); m.position.set(0, y0 + (i * (y1 - y0)) / 5, -0.05); m.userData.noInk = true; g.add(m); }
  k.box(0.46, 0.07, 0.05, 0xd8202c, 0, y1 - 0.03, 0.02, 0.02, g);
  // bandeja con una caja de pañuelos, pilares con asidero, cinturones y techo tapizado
  k.box(3.7, 0.07, 0.34, low, 0, y0 - 0.1, 0.19, 0.03, g); k.box(0.34, 0.13, 0.2, o.police ? 0x2a4a8a : 0x5fb0c8, -0.98, y0 - 0.005, 0.2, 0.025, g); const tissue = k.ball(0.07, 0xffffff, -0.98, y0 + 0.08, 0.2, g); tissue.scale.set(1.1, 1, 0.5);
  for (const s of [-1, 1]) { k.mesh(slab(softShape([[s * 1.5, H, 0.02], [s * 2.3, H, 0.02], [s * 2.9, 1.3, 0.02], [s * 1.86, 1.3, 0.08]]), 0.16, 0.03), mix(trim, 0xffffff, 0.1), 0, 0, 0.1, 0.012, g); const a = k.box(0.4, 0.05, 0.05, low, s * 1.98, 2.72, 0.24, 0.02, g); a.rotation.z = -s * 0.06; [-0.17, 0.17].forEach((d) => k.box(0.05, 0.07, 0.1, low, s * 1.98 + d, 2.72 - s * 0.06 * d, 0.2, 0.015, g));
    const x0 = s * 1.5, yb = 2.42, x1 = s * 0.92, ya = 1.3, L = Math.hypot(x1 - x0, yb - ya), b = k.box(0.06, L, 0.014, 0x23252e, (x0 + x1) / 2, (ya + yb) / 2, 0.2, 0.004, g); b.rotation.z = Math.atan2(x0 - x1, yb - ya) * -1; k.box(0.11, 0.15, 0.05, 0xc4cad4, x0, yb + 0.02, 0.2, 0.02, g); }
  const top = k.group(0, H, 0, g); top.rotation.x = -0.035; k.box(W, 0.08, 5.2, roof, 0, 0.02, 2.55, 0.01, top); for (const z of [0.85, 1.95, 3.1]) k.box(W, 0.012, 0.03, mix(roof, 0x000000, 0.16), 0, -0.024, z, 0, top); k.box(W, 0.1, 0.1, mix(roof, 0x000000, 0.1), 0, -0.02, 0.1, 0.03, top);
  k.box(0.62, 0.05, 0.3, mix(roof, 0x000000, 0.2), 0, -0.035, 0.5, 0.03, top); const lamp = k.box(0.46, 0.05, 0.2, 0xfff2c8, 0, -0.055, 0.5, 0.03, top); lamp.material = new THREE.MeshBasicMaterial({ color: o.hour === "night" ? 0xffe9a8 : 0xfff8e4, toneMapped: false });
  // de noche y en marcha, las farolas que va dejando
  const glow = o.hour === "night" && !o.still ? [...Array(8)].map((_, i) => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.085, 20), new THREE.MeshBasicMaterial({ color: i % 4 === 3 ? 0xff6a5a : 0xffe2a0, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false })); m.userData.noInk = true; m.position.z = 0.02; out.add(m); return m; }) : [];
  k.ups.push((t: number) => { out.position.y = (y0 + y1) / 2 + (o.still ? 0 : 0.007 * Math.sin(t * 8.3) + 0.005 * Math.sin(t * 13.1)); glow.forEach((m, i) => { const s = i % 2 ? 1 : -1, u = (t * 0.42 + Math.floor(i / 2) / 4 + (s > 0 ? 0.11 : 0)) % 1, q = (1 - u) * (1 - u); m.position.x = s * (0.1 + 1.5 * q); m.position.y = -0.02 + 0.46 * q; m.scale.setScalar(0.16 + 0.95 * q); (m.material as THREE.MeshBasicMaterial).opacity = Math.min(0.92, 6 * (1 - u)); }); });
}
