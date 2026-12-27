/** Objetos de las acciones (19-12-2026, Luis: «que puedan sentarse y levantarse, entrar en un establecimiento y que se abran las
 *  puertas, abrir una puerta, beber agua… y que no choquen»). La silla aparece debajo del que se sienta (nunca flota) y la puerta del
 *  beat `door` delante: `slide` (puertas automáticas de cristal que se abren solas al acercarse) o `swing` (puerta de madera que el
 *  protagonista abre con la mano). Todo determinista (depende de la posición y del tiempo del beat, nunca del fotograma anterior). */
import { markKnob } from "./Contact";
import * as THREE from "three";

type Mat = (c: number, e?: number) => THREE.Material;
const box = (M: Mat, w: number, h: number, d: number, c: number, x: number, y: number, z: number, p: THREE.Object3D, e = 0) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(c, e)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m); return m;
};

export const SEAT_TOP = 0.48;   // altura del asiento sin escalar
/** La silla se ajusta a QUIEN se sienta (Luis, 23-12-2026: «pone el culo debajo de donde está el asiento»): cada personaje tiene las
 *  piernas de un largo distinto y al sentarse su cadera queda a otra altura; con la silla siempre a 0,48 m el cuerpo se hundía en el
 *  asiento. Se mide la cadera ya sentada (articulación marcada `sitHip` por la pose) y el asiento queda justo bajo el muslo. */
export function fitSeat(seat: THREE.Object3D, root: THREE.Object3D, thigh = 0.085, fwd = -0.03, rising = false) {
  if (!seat.visible) return;
  let hip: THREE.Object3D | null = null;
  root.traverse((o) => { if (!hip && o.userData.sitHip) hip = o; });
  const back = seat.userData.back as THREE.Object3D | undefined;
  if (!hip || !(hip as THREE.Object3D).parent) { seat.scale.set(1, 1, 1); if (back) { back.scale.y = 1; back.position.y = 0.74; } return; }
  const h = hip as THREE.Object3D, body = h.parent as THREE.Object3D;
  root.updateWorldMatrix(true, true);
  // centro de las caderas y hacia dónde mira el cuerpo AHORA (el giro para mirar al otro se decide después de colocar la silla)
  const c = body.localToWorld(new THREE.Vector3(0, h.position.y, h.position.z));
  const d = new THREE.Vector3(0, 0, 1).transformDirection(body.matrixWorld); d.y = 0; if (d.lengthSq() < 1e-6) d.set(0, 0, 1); d.normalize();
  seat.position.set(c.x + d.x * fwd, 0, c.z + d.z * fwd); seat.rotation.y = Math.atan2(d.x, d.z);
  // AL LEVANTARSE la silla no crece con él (revisión del 23-12-2026, «THE BOSS STANDS UP»: la silla seguía a la cadera hacia arriba y
  // el jefe quedaba de pie encima de una mesita). Se queda a la altura a la que estaba sentado y un paso por detrás.
  const off = h.userData.seatOff as [number, number] | undefined;
  if (off) {   // SENTÁNDOSE O LEVANTÁNDOSE (F-14): la silla está donde la cadera va a acabar (o de donde sale) y no se mueve; antes iba detrás de él y al empezar a levantarse estaba sentado en el aire
    const s = new THREE.Vector3().setFromMatrixScale(body.matrixWorld).y; c.addScaledVector(d, -off[0] * s); c.y += off[1] * s; seat.position.set(c.x + d.x * fwd, 0, c.z + d.z * fwd); rising = false; }
  if (rising) { const kept = (root.userData.seatScale as number | undefined) ?? 0.86; seat.scale.set(1, kept, 1); seat.position.set(c.x - d.x * 0.34, 0, c.z - d.z * 0.34);
    if (back) { back.scale.y = 1 / kept; back.position.y = (SEAT_TOP * kept + 0.26) / kept; } return; }
  const sy = Math.min(1.25, Math.max(0.35, (c.y - thigh) / SEAT_TOP));
  root.userData.seatScale = sy;
  seat.scale.set(1, sy, 1);
  if (back) { back.scale.y = 1 / sy; back.position.y = (SEAT_TOP * sy + 0.26) / sy; }   // el respaldo conserva su alto
}
export { buildSeat, seatKind, seatNamed, type SeatKind } from "./Seats";   // en qué se sienta: Seats.ts

export type DoorKind = "slide" | "swing";
export function buildDoor(M: Mat, kind: DoorKind, indoor: boolean) {
  const g = new THREE.Group(); g.userData.air = true; g.visible = false; g.name = "puerta";
  const W = kind === "slide" ? 1.7 : 1.0, H = 2.25, post = 0.14;
  const frameC = kind === "slide" ? 0x8a929c : 0xf4f0e6;
  box(M, post, H + post, 0.2, frameC, -W / 2 - post / 2, (H + post) / 2, 0, g); box(M, post, H + post, 0.2, frameC, W / 2 + post / 2, (H + post) / 2, 0, g);
  box(M, W + 2 * post, post, 0.2, frameC, 0, H + post / 2, 0, g);
  // lo de dentro: oscuro (una sala que no vemos), para que la puerta lleve a algún sitio
  // 24-12-2026 (vista previa de «la casa equivocada»): un rectángulo negro se leía como un hueco, no como otra habitación. Ahora se ve
  // un pasillo en penumbra: pared, zócalo, suelo, un cuadro y la luz de un aplique. Sigue siendo más oscuro que la sala, para que
  // quien está en la puerta destaque.
  box(M, W, H, 0.04, 0x4a4038, 0, H / 2, -0.06, g); box(M, W, 0.5, 0.045, 0x5a3c26, 0, 0.25, -0.058, g); box(M, W, 0.07, 0.05, 0x8a8074, 0, 0.535, -0.056, g);
  box(M, 0.34, 0.44, 0.05, 0x2e2620, W * 0.18, 1.5, -0.056, g); box(M, 0.27, 0.37, 0.052, 0x7a8a9a, W * 0.18, 1.5, -0.054, g);
  { const glow = new THREE.Mesh(new THREE.CircleGeometry(0.3, 20), new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.28 })); glow.position.set(-W * 0.22, 1.72, -0.035); g.add(glow);
    box(M, 0.08, 0.14, 0.05, 0xf2d8a8, -W * 0.22, 1.72, -0.05, g); }
  if (!indoor) {   // fachada a los lados en la calle (dentro ya está la pared de la sala)
    const fw = 2.2; box(M, fw, 3.0, 0.24, 0xd8c8a8, -W / 2 - post - fw / 2, 1.5, -0.02, g); box(M, fw, 3.0, 0.24, 0xd8c8a8, W / 2 + post + fw / 2, 1.5, -0.02, g);
    box(M, W + 2 * post + 2 * fw, 0.5, 0.26, 0xc8b898, 0, 3.0, -0.02, g);
  }
  const panels: THREE.Object3D[] = [];
  if (kind === "slide") for (const s of [-1, 1]) {
    const p = new THREE.Group(); g.add(p); p.position.set(s * W / 4, 0, 0.04);
    const glass = box(M, W / 2 - 0.02, H - 0.04, 0.03, 0xbfe6ff, 0, H / 2, 0, p, 0.12); (glass.material as THREE.MeshStandardMaterial).transparent = true; (glass.material as THREE.MeshStandardMaterial).opacity = 0.55;
    box(M, W / 2 - 0.02, 0.06, 0.05, 0x8a929c, 0, 0.03, 0, p); box(M, W / 2 - 0.02, 0.06, 0.05, 0x8a929c, 0, H - 0.05, 0, p);
    panels.push(p);
  } else {
    const hinge = new THREE.Group(); hinge.position.set(-W / 2, 0, 0.05); g.add(hinge);
    box(M, W - 0.02, H - 0.03, 0.05, 0x8a5a34, W / 2, H / 2, 0, hinge);
    box(M, W - 0.2, 0.7, 0.02, 0x7a4a2a, W / 2, H * 0.72, 0.03, hinge); box(M, W - 0.2, 0.7, 0.02, 0x7a4a2a, W / 2, H * 0.32, 0.03, hinge);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 8), M(0xf2c84a, 0.2)); knob.position.set(W - 0.12, 1.0, 0.07); hinge.add(knob); markKnob({}, hinge, W - 0.12, 1.0, 0.07);
    panels.push(hinge);
  }
  /** abierta 0–1 según lo cerca que esté el protagonista (slide) o el tiempo desde que llegó (swing) */
  const update = (open: number) => {
    const e = Math.max(0, Math.min(1, open)), k = e * e * (3 - 2 * e);
    if (kind === "slide") panels.forEach((p, i) => { p.position.x = (i ? 1 : -1) * (W / 4 + (W / 2 - 0.05) * k); });
    else panels[0].rotation.y = -1.55 * k;   // hacia dentro de la sala
  };
  return { g, update, W };
}

/** Rodea los obstáculos (cajas en planta, ya ensanchadas): inserta puntos de paso por el lado más corto. Nunca atraviesa. */
export function avoid(pts: [number, number][], boxes: { x0: number; x1: number; z0: number; z1: number }[], r = 0.42): [number, number][] {
  const out = pts.slice();
  const hit = (a: [number, number], b: [number, number], q: { x0: number; x1: number; z0: number; z1: number }) => {
    for (let s = 0.05; s < 0.96; s += 0.05) { const x = a[0] + (b[0] - a[0]) * s, z = a[1] + (b[1] - a[1]) * s; if (x > q.x0 - r && x < q.x1 + r && z > q.z0 - r && z < q.z1 + r) return true; }
    return false;
  };
  const inside = (p: [number, number], q: { x0: number; x1: number; z0: number; z1: number }) => p[0] > q.x0 - r && p[0] < q.x1 + r && p[1] > q.z0 - r && p[1] < q.z1 + r;
  for (let guard = 0; guard < 8; guard++) {
    let changed = false;
    for (let i = 0; i < out.length - 1 && !changed; i++) {
      const a = out[i], b = out[i + 1];
      const q = boxes.find((bx) => !inside(a, bx) && !inside(b, bx) && hit(a, b, bx));
      if (!q) continue;
      const dx = b[0] - a[0], dz = b[1] - a[1];
      let via: [number, number][];
      if (Math.abs(dz) >= Math.abs(dx)) {   // hacia el fondo o hacia la cámara: se aparta por el lado (x) más cercano
        const left = q.x0 - r - 0.05, right = q.x1 + r + 0.05, x = Math.abs(a[0] - left) < Math.abs(a[0] - right) ? left : right;
        const zs = dz < 0 ? [q.z1 + r + 0.05, q.z0 - r - 0.05] : [q.z0 - r - 0.05, q.z1 + r + 0.05];
        via = [[x, zs[0]], [x, zs[1]]];
      } else {                               // de lado: pasa por delante del obstáculo (se le sigue viendo)
        const z = q.z1 + r + 0.05, xs = dx > 0 ? [q.x0 - r - 0.05, q.x1 + r + 0.05] : [q.x1 + r + 0.05, q.x0 - r - 0.05];
        via = [[xs[0], z], [xs[1], z]];
      }
      out.splice(i + 1, 0, ...via); changed = true;
    }
    if (!changed) break;
  }
  return out;
}
