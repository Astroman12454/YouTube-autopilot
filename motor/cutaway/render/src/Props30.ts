/** LA MONEDA DE 25 CENTAVOS Y LA PALA (26-12-2026, recreación del viral de la fila: «se te cae una moneda y acaban cavando Ohio»). La moneda sale de tres maneras: pegada en la gorra de Earl durante todo el vídeo
 *  (`hat: "quarter"`), en la mano (`prop: "quarter"`) y enorme, de cerca (pieza `quarter_big`). El dibujo es nuestro: Earl de perfil con su gorra. La pala de jardín se usa con `pose: "use"`. */
import * as THREE from "three";
import { cut, painted } from "./FoodProps";

/* eslint-disable @typescript-eslint/no-explicit-any */
type O = Record<string, any>;
const PI = Math.PI, SILVER = 0xc6ced9, WOOD = 0xc98a4c, INK = 0x1d1d22;
const FACES = new Map<string, THREE.CanvasTexture>();
/** El dibujo de la moneda: cara (Earl de perfil, LIBERTY, IN EARL WE TRUST) o cruz (QUARTER DOLLAR y 25¢). */
export function coinFace(px: number, tails = false): THREE.CanvasTexture {
  const key = `${px}|${tails}`, hit = FACES.get(key); if (hit) return hit; const cv = document.createElement("canvas"); cv.width = cv.height = px; const c = cv.getContext("2d")!, R = px / 2, q = px / 512, d = 3.2 * q;
  c.fillStyle = "#c9d1dc"; c.fillRect(0, 0, px, px); c.translate(R, R); c.fillStyle = "#d9dfe8"; c.beginPath(); c.arc(0, 0, R * 0.9, 0, PI * 2); c.fill(); c.lineWidth = 8 * q; c.strokeStyle = "#98a3b3"; c.beginPath(); c.arc(0, 0, R * 0.92, 0, PI * 2); c.stroke();
  for (let i = 0; i < 64; i++) { const a = (i / 64) * PI * 2; c.fillStyle = "#aab4c3"; c.beginPath(); c.arc(Math.cos(a) * R * 0.86, Math.sin(a) * R * 0.86, 3.4 * q, 0, PI * 2); c.fill(); }
  /** relieve: luz arriba a la izquierda, sombra abajo a la derecha */
  const emb = (path: () => void, main = "#aeb8c7") => { c.save(); c.translate(-d, -d); c.fillStyle = "#f7fafd"; c.beginPath(); path(); c.fill(); c.translate(2.3 * d, 2.3 * d); c.fillStyle = "#77839a"; c.beginPath(); path(); c.fill(); c.translate(-1.3 * d, -1.3 * d); c.fillStyle = main; c.beginPath(); path(); c.fill(); c.restore(); };
  const E = (x: number, y: number, a: number, b: number, r = 0) => () => c.ellipse(x * px, y * px, a * px, b * px, r, 0, PI * 2);
  const arc = (s: string, size: number, a0: number, rad: number, flip = false) => { c.font = `900 ${size * px}px Montserrat, Arial`; c.textAlign = "center"; c.textBaseline = "middle"; const W = [...s].map((h) => (c.measureText(h).width || size * px * 0.6) + 5 * q), T = W.reduce((x, y) => x + y, 0); let u = -T / 2; [...s].forEach((h, i) => { const m = u + W[i] / 2, a = a0 + (flip ? -1 : 1) * (m / (rad * px)); u += W[i]; c.save(); c.rotate(a); c.translate(0, (flip ? 1 : -1) * rad * px); c.fillStyle = "#f7fafd"; c.fillText(h, -d * 0.7, -d * 0.7); c.fillStyle = "#66728a"; c.fillText(h, d * 0.5, d * 0.5); c.fillStyle = "#7f8ba1"; c.fillText(h, 0, 0); c.restore(); }); };
  if (tails) { arc("QUARTER DOLLAR", 0.085, 0, 0.345, true); arc("UNITED STATES OF EARL", 0.066, 0, 0.352); c.font = `900 ${0.3 * px}px Montserrat, Arial`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#f7fafd"; c.fillText("25¢", -d, 0.01 * px - d); c.fillStyle = "#66728a"; c.fillText("25¢", d, 0.01 * px + d); c.fillStyle = "#8d98ad"; c.fillText("25¢", 0, 0.01 * px); }
  else { arc("LIBERTY", 0.1, 0, 0.345); arc("IN EARL WE TRUST", 0.062, 0, 0.36, true); c.font = `900 ${0.062 * px}px Montserrat, Arial`; c.fillStyle = "#7f8ba1"; c.fillText("2026", 0.265 * px, 0.13 * px);
    c.save(); c.translate(0.015 * px, 0.03 * px); c.scale(0.92, 0.92); emb(() => { c.moveTo(-0.1 * px, 0.1 * px); c.lineTo(0.16 * px, 0.1 * px); c.quadraticCurveTo(0.18 * px, 0.24 * px, 0.25 * px, 0.27 * px); c.quadraticCurveTo(0.04 * px, 0.33 * px, -0.17 * px, 0.27 * px); c.quadraticCurveTo(-0.09 * px, 0.2 * px, -0.1 * px, 0.1 * px); });
    emb(E(0.02, 0.0, 0.185, 0.2)); emb(E(-0.18, 0.012, 0.066, 0.048, -0.15), "#b9c2d0"); emb(() => { c.moveTo(0.17 * px, 0.0); c.quadraticCurveTo(0.19 * px, 0.2 * px, 0.0, 0.225 * px); c.quadraticCurveTo(-0.15 * px, 0.22 * px, -0.165 * px, 0.07 * px); c.quadraticCurveTo(-0.09 * px, 0.1 * px, -0.03 * px, 0.075 * px); c.quadraticCurveTo(0.06 * px, 0.08 * px, 0.09 * px, -0.01 * px); }, "#9ba6b7");
    emb(E(0.095, 0.0, 0.034, 0.045, 0.2), "#b9c2d0"); emb(() => { c.moveTo(-0.185 * px, -0.062 * px); c.quadraticCurveTo(-0.17 * px, -0.26 * px, 0.03 * px, -0.262 * px); c.quadraticCurveTo(0.225 * px, -0.25 * px, 0.21 * px, -0.05 * px); c.quadraticCurveTo(0.02 * px, -0.105 * px, -0.185 * px, -0.062 * px); }, "#98a4b6");
    emb(() => { c.moveTo(-0.13 * px, -0.085 * px); c.quadraticCurveTo(-0.27 * px, -0.1 * px, -0.335 * px, -0.045 * px); c.quadraticCurveTo(-0.33 * px, -0.02 * px, -0.29 * px, -0.026 * px); c.quadraticCurveTo(-0.21 * px, -0.052 * px, -0.12 * px, -0.05 * px); }, "#8793a8"); c.strokeStyle = "#66728a"; c.lineWidth = 7 * q; c.lineCap = "round"; c.beginPath(); c.arc(-0.09 * px, -0.005 * px, 0.022 * px, PI * 1.1, PI * 1.95); c.stroke(); c.restore(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; FACES.set(key, t); return t;
}
/** La moneda, de cara a +z, de radio `r`: canto estriado, borde levantado y su dibujo por los dos lados. */
export function coin(k: O, g0: O, r: number, line = 0.045 * r, px = 256, thick = 0.15): O {
  const g = k.group(0, 0, 0, g0), geo = new THREE.CylinderGeometry(r, r, r * thick, 88), P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), q = Math.hypot(x, z); if (q > r * 0.98) { const s = 1 + 0.014 * Math.cos(Math.atan2(z, x) * 44); P.setX(i, x * s); P.setZ(i, z * s); } } geo.computeVertexNormals();
  const m = k.mesh(geo, SILVER, 0, 0, 0, line, g) as THREE.Mesh; m.rotation.x = PI / 2; [-1, 1].forEach((s) => { const e = k.mesh(new THREE.TorusGeometry(r * 0.955, r * 0.045, 10, 72), 0xdfe5ed, 0, 0, s * r * thick * 0.5, 0, g) as THREE.Mesh; painted(e); const f = new THREE.Mesh(new THREE.CircleGeometry(r * 0.93, 64), new THREE.MeshBasicMaterial({ map: coinFace(px, s < 0), toneMapped: false })); f.position.z = s * (r * thick * 0.5 + r * 0.012); if (s < 0) f.rotation.y = PI; f.userData.noInk = true; g.add(f); });
  return g;
}
/** Dónde se queda la moneda en la gorra: a un lado del parche, tumbada sobre la curva (medidas de la gorra: x, y, z, inclinación, giro), y su radio. */
export const CAP_COIN = [0.187, 0.257, 0.193, -0.637, 0.77] as const, CAP_COIN_R = 0.066;
/** Pegada en la gorra. */
export const capCoin = (k: O, g: O, r: number): O => { const m = coin(k, g, r, 0.01, 256, 0.17); m.userData.capCoin = true; return m; };
/** En la mano: un poco más grande que de verdad, entre los dedos. */
export function quarter(k: O, g0: O) { const g = k.group(0, 0.075, 0.012, g0); coin(k, g, 0.062, 0.007, 256, 0.2); }
/** Pala de jardín: mango de madera con su asa, hoja de acero en punta con los pisapiés, y la palada de tierra que lleva entre que la hinca y la lanza. */
export const SPADE = { T: 1.25, load: [0.36, 0.63] as [number, number] };
export function spade(k: O, o: O, still?: unknown) { const g0 = k.group(0, 0, 0, o), rest = still === true;   // `live` tiene que ir en un hijo directo de lo que lleva en la mano: colgado del propio objeto no se llamaba nunca (ni la palada de tierra salía)
    // `still` = true: descansando en una mano que no es de un personaje (el canguro)
  const g = k.group(0, 0.02, 0.014, g0); k.cyl(0.0125, 0.0125, 0.42, WOOD, 0, 0.1, 0, g, 12); k.box(0.09, 0.022, 0.024, 0xd6262e, 0, 0.375, 0, 0.009, g); [-1, 1].forEach((s) => { const a = k.box(0.014, 0.075, 0.02, 0xd6262e, s * 0.034, 0.34, 0, 0.006, g); a.rotation.z = -s * 0.36; }); k.cyl(0.018, 0.016, 0.05, 0x8d97a6, 0, -0.1, 0, g, 14);
  cut(k, g, [[-0.082, 0.085, 0.008], [0.082, 0.085, 0.008], [0.08, -0.03, 0.03], [0, -0.135, 0.02], [-0.08, -0.03, 0.03]], 0.014, 0xb9c3d0, 0, -0.2, 0); painted(k.box(0.01, 0.13, 0.004, 0x8d97a6, 0, -0.19, 0.009, 0.002, g)); [-1, 1].forEach((s) => k.box(0.05, 0.014, 0.026, 0x8d97a6, s * 0.05, -0.113, 0, 0.005, g));
  const L = k.group(0, -0.19, 0.02, g); [[-0.04, 0.0, 0.042], [0.036, 0.01, 0.046], [0.0, -0.05, 0.044], [0.0, 0.045, 0.036], [0.01, 0.0, 0.05]].forEach(([x, y, r], i) => { const s = k.ball(r, i % 2 ? 0x7a4a2c : 0x8f5a34, x, y, 0.012, L); s.scale.set(1.1, 1, 0.8); }); void INK;
  // parada, se coge por arriba y la hoja queda junto al pie (cogida por el medio, el asa le tapaba la boca); en alto, con la hoja arriba; cavando, por el medio (26-12-2026)
  g0.userData.live = (_t: number, bt: number) => { const h = g0.parent?.userData, hand = h?.propName === "spade", use = hand && !!h?.using, up = hand && !use && !!h?.raise, u = (Math.max(0, bt) / SPADE.T) % 1; L.visible = use && u > SPADE.load[0] && u < SPADE.load[1]; g.position.y = up ? 0.2 : rest || (hand && !use) ? -0.23 : 0.02; g.rotation.z = up ? Math.PI : 0; }; g0.userData.live(0, 0);
}
