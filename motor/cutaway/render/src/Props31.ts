/** OBJETOS DE MANO DE LOS VÍDEOS DEL 27-12-2026: el vaso con el nombre mal puesto, el tenedor de barbacoa y la tarjeta de seguridad del avión para taparse la cara. */
import * as THREE from "three";
import { turn } from "./FoodProps";
import { shine } from "./HandGear";
import { rod } from "./Pieces7";
import { lunchBag, nameCup } from "./Pieces15";
import { drawn } from "./Props28";

/* eslint-disable @typescript-eslint/no-explicit-any */
type O = Record<string, any>;
/** El vaso de café con su nombre, a la medida de la mano. */
export const cupNamed = (text: string) => (k: O, g0: O) => { const g = k.group(0, -0.13, 0, g0); nameCup(k, g, { text, s: 0.86 }); };
/** La bolsa del almuerzo con su nombre. */
export const lunchNamed = (text: string) => (k: O, g0: O) => { const g = k.group(0, -0.2, 0, g0); lunchBag(k, g, { text, s: 1 }); };
/** Tenedor largo de barbacoa, de dos puntas. */
export function bbqFork(k: O, g0: O) { const g = k.group(0, 0.06, 0, g0), S = 0xb9c3d0; k.cyl(0.018, 0.02, 0.17, 0x8a5a34, 0, -0.02, 0, g, 14); k.cyl(0.008, 0.008, 0.2, S, 0, 0.16, 0, g, 10); rod(k, g, [-0.03, 0.27, 0], [0.03, 0.27, 0], 0.008, S, 0.006); [-1, 1].forEach((s) => { rod(k, g, [s * 0.03, 0.27, 0], [s * 0.03, 0.42, 0], 0.0075, S, 0.006); const c = k.mesh(new THREE.ConeGeometry(0.009, 0.04, 8), S, s * 0.03, 0.44, 0, 0.004, g); void c; }); }
/** Tarjeta de seguridad del avión: muñecos, flechas y la salida de emergencia. */
export function safetyArt(c: CanvasRenderingContext2D, w: number, h: number) { c.fillStyle = "#ffffff"; c.fillRect(0, 0, w, h); c.fillStyle = "#e0483a"; c.fillRect(0, 0, w, h * 0.17); c.fillStyle = "#ffffff"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `900 ${h * 0.095}px Montserrat, Arial`; c.fillText("SAFETY CARD", w / 2, h * 0.09);
  const man = (x: number, y: number, s: number, arms: number) => { c.fillStyle = c.strokeStyle = "#2a4a8a"; c.lineWidth = s * 0.16; c.lineCap = "round"; c.beginPath(); c.arc(x, y - s * 0.62, s * 0.2, 0, Math.PI * 2); c.fill(); const L = (a: number, b: number, d: number, e: number) => { c.beginPath(); c.moveTo(x + a * s, y + b * s); c.lineTo(x + d * s, y + e * s); c.stroke(); }; L(0, -0.36, 0, 0.14); L(0, 0.14, -0.2, 0.55); L(0, 0.14, 0.2, 0.55); L(0, -0.28, -0.32, -0.28 + arms); L(0, -0.28, 0.32, -0.28 + arms); }; [[0.27, 0.42, 0.2], [0.73, 0.42, -0.3], [0.27, 0.8, -0.3], [0.73, 0.8, 0.28]].forEach(([x, y, a]) => { c.fillStyle = "#e6eef8"; c.fillRect((x - 0.21) * w, (y - 0.19) * h, 0.42 * w, 0.35 * h); man(x * w, y * h, h * 0.2, a); }); c.fillStyle = "#f2b830"; [[0.27, 0.58], [0.73, 0.96]].forEach(([x, y]) => c.fillRect((x - 0.2) * w, y * h - h * 0.025, 0.4 * w, h * 0.02)); }
export function safetyCard(k: O, g0: O) { const g = k.group(0, 0.12, 0.02, g0); k.box(0.26, 0.36, 0.01, 0xffffff, 0, 0, 0, 0.012, g); [-1, 1].forEach((s) => { const m = drawn(g, 0.25, 0.35, 0, 0, s * 0.0062, safetyArt); if (s < 0) m.rotation.y = Math.PI; }); }
/** Trompeta de la banda: la boquilla arriba y la campana al otro lado (con el gesto de beber, la toca). */
export function trumpet(k: O, g0: O) { const g = k.group(0, 0.0, 0.0, g0), G = 0xf2bc3a; k.cyl(0.012, 0.012, 0.5, G, 0, -0.06, 0, g, 14); k.cyl(0.022, 0.014, 0.035, G, 0, 0.205, 0, g, 16); const bell = k.mesh(new THREE.LatheGeometry([[0.0, 0.0], [0.014, 0.0], [0.02, -0.05], [0.034, -0.1], [0.07, -0.145], [0.112, -0.17], [0.112, -0.178], [0.0, -0.13]].map(([r, y]) => new THREE.Vector2(r, y)), 34), G, 0, -0.28, 0, 0.01, g); (bell.material as THREE.Material).side = THREE.DoubleSide; const lo = k.mesh(new THREE.TorusGeometry(0.052, 0.0115, 10, 26, Math.PI), G, 0, -0.18, 0.052, 0.006, g); lo.rotation.set(0, Math.PI / 2, Math.PI); [-0.06, -0.02, 0.02].forEach((y) => { k.cyl(0.017, 0.017, 0.1, 0xd8dee6, 0, y - 0.02, 0.05, g, 12).rotation.x = Math.PI / 2; k.ball(0.017, 0xffffff, 0, y - 0.02, 0.112, g); }); }
/** Vaso de agua de cristal: el culo gordo, el agua hasta dos tercios y el borde blanco. */
export function glassWater(k: O, g: O) {
  turn(k, g, [[0, -0.034], [0.037, -0.034], [0.039, -0.018], [0, -0.018]], 0xc4e6f8, 0, 0, 0, 0.011, 28); turn(k, g, [[0, -0.018], [0.039, -0.018], [0.0475, 0.06], [0, 0.06]], 0x4fb4f2, 0, 0, 0, 0.011, 28);
  turn(k, g, [[0, 0.06], [0.0475, 0.06], [0.052, 0.1], [0, 0.1]], 0xe4f5ff, 0, 0, 0, 0.011, 28); turn(k, g, [[0.0505, 0.098], [0.0555, 0.099], [0.0555, 0.108], [0.0505, 0.11]], 0xffffff, 0, 0, 0, 0.006, 28);
  shine(k, g, -0.024, 0.03, 0.036, 0.034, 0.0052, 0.1);
}
