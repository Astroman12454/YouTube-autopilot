/** SU MANO CON EL MÓVIL, DE CERCA (25-12-2026, repaso del episodio del móvil perdido con el aspecto de serie: era una placa negra con cilindros por dedos y, de noche, ni brillaba).
 *  Un plano de detalle que vale para medio guion: la pantalla dice lo que cuenta la frase. Móvil redondeado con su marco, pantalla con luz propia, cuatro dedos que lo rodean por un lado, el
 *  pulgar por delante y la manga de quien lo lleva. De frente es +z; el centro del móvil es el origen.
 *  `screen`: `flash` (linterna encendida) · `dead` (sin batería) · `chat` (`msgs`: hasta tres, los de la otra persona y, con «>» delante, los suyos) · `call` (`text`: quién llama) ·
 *  `text` (`text`: una o dos líneas grandes; `bg`, el color). */
import * as THREE from "three";
import { canvasTex, fill, oval, slab, stroke, type C2 } from "./WallArt";

/* eslint-disable @typescript-eslint/no-explicit-any */
type O = Record<string, any>;
export type PhoneScreen = "flash" | "dead" | "chat" | "call" | "text";
const PI = Math.PI, W = 420, H = 840, INK = "#141a33";
const words = (c: C2, s: string, x: number, y: number, px: number, col: string, max: number, ink = "", align: CanvasTextAlign = "center") => {
  c.textAlign = align; c.textBaseline = "middle"; let f = px; c.font = `900 ${f}px Montserrat, Arial`; const w = c.measureText(s).width; if (w > max) { f = Math.floor((f * max) / w); c.font = `900 ${f}px Montserrat, Arial`; }
  if (ink) { c.lineJoin = "round"; c.lineWidth = f * 0.24; c.strokeStyle = ink; c.strokeText(s, x, y); } c.fillStyle = col; c.fillText(s, x, y);
};
/** Parte un texto en dos líneas parecidas. */
export function halves(s: string): string[] { const w = s.trim().split(/\s+/); if (w.length < 2 || s.length < 9) return [s]; let best = 1, d = 1e9; for (let i = 1; i < w.length; i++) { const q = Math.abs(w.slice(0, i).join(" ").length - w.slice(i).join(" ").length); if (q < d) { d = q; best = i; } } return [w.slice(0, best).join(" "), w.slice(best).join(" ")]; }

export function screenTex(kind: PhoneScreen, o: { text?: string; msgs?: string[]; bg?: string }): THREE.Texture {
  const up = (s: string) => s.toUpperCase();
  return canvasTex(`movil-${kind}-${o.text ?? ""}-${(o.msgs ?? []).join("|")}-${o.bg ?? ""}`, W, H, (c) => {
    const bar = (col: string) => { words(c, "3:12", 58, 40, 30, col, 90); c.fillStyle = col; [0, 1, 2, 3].forEach((i) => c.fillRect(300 + i * 11, 50 - 6 * (i + 1), 7, 6 * (i + 1))); c.lineWidth = 4; c.strokeStyle = col; c.strokeRect(354, 28, 34, 20); c.fillRect(390, 34, 4, 8); c.fillRect(358, 32, 16, 12); };
    if (kind === "dead") { c.fillStyle = "#07080c"; c.fillRect(0, 0, W, H); c.strokeStyle = "#ff3b3b"; c.lineWidth = 16; c.lineJoin = "round"; c.strokeRect(110, 330, 180, 96); c.fillStyle = "#ff3b3b"; c.fillRect(298, 356, 18, 44); c.fillRect(126, 346, 26, 64); words(c, "0%", W / 2, 500, 84, "#ff3b3b", 300); return; }
    if (kind === "flash") { c.fillStyle = "#1d2a4a"; c.fillRect(0, 0, W, H); c.fillStyle = "#263762"; c.beginPath(); c.arc(W / 2, 300, 190, 0, 7); c.fill(); c.fillStyle = "#34497f"; c.beginPath(); c.arc(W / 2, 300, 138, 0, 7); c.fill(); bar("#ffffff");
      for (let i = 0; i < 9; i++) { const a = -PI + (i * PI) / 8; stroke(c, [[W / 2 + Math.cos(a) * 92, 262 + Math.sin(a) * 92], [W / 2 + Math.cos(a) * 128, 262 + Math.sin(a) * 128]], "#ffe27a", 14); }
      slab(c, W / 2 - 62, 262, 124, 46, 14, "#ffe27a", 10); c.beginPath(); c.moveTo(W / 2 - 46, 308); c.lineTo(W / 2 + 46, 308); c.lineTo(W / 2 + 32, 344); c.lineTo(W / 2 + 32, 420); c.lineTo(W / 2 - 32, 420); c.lineTo(W / 2 - 32, 344); c.closePath(); fill(c, "#f2f5ff", 10); slab(c, W / 2 - 10, 352, 20, 34, 8, "#ff6a4a", 6);   // la linterna, dibujada
      words(c, "FLASHLIGHT", W / 2, 530, 46, "#ffffff", 340); slab(c, W / 2 - 104, 584, 208, 92, 44, "#3ccf6a", 10); oval(c, W / 2 + 56, 630, 34, 34, "#ffffff", 8); words(c, "ON", W / 2 - 30, 632, 50, "#ffffff", 110, INK); return; }
    if (kind === "call") { c.fillStyle = "#2a3f74"; c.fillRect(0, 0, W, H); c.fillStyle = "#35508f"; c.beginPath(); c.arc(W / 2, 270, 170, 0, 7); c.fill(); bar("#ffffff"); oval(c, W / 2, 270, 104, 104, "#ffc62e", 12); oval(c, W / 2, 238, 42, 44, "#fff3d6", 9); c.beginPath(); c.moveTo(W / 2 - 74, 344); c.quadraticCurveTo(W / 2, 246, W / 2 + 74, 344); c.closePath(); fill(c, "#fff3d6", 9);
      words(c, up(o.text ?? "MOM"), W / 2, 458, 86, "#ffffff", 350, INK); words(c, "CALLING…", W / 2, 540, 40, "#c9d6ff", 300);
      [[116, "#e23b30", 1], [304, "#3ccf6a", 0]].forEach(([x, col, off]) => { oval(c, x as number, 690, 62, 62, col as string, 11); c.save(); c.translate(x as number, 690); c.rotate(off ? 2.36 : 0.0); c.beginPath(); c.moveTo(-30, -20); c.quadraticCurveTo(-34, 24, 18, 32); c.lineTo(32, 16); c.lineTo(14, 4); c.lineTo(4, 12); c.quadraticCurveTo(-10, 4, -12, -8); c.lineTo(-2, -16); c.lineTo(-14, -34); c.closePath(); fill(c, "#ffffff", 0); c.restore(); }); return; }
    if (kind === "chat") { c.fillStyle = "#e9f1fb"; c.fillRect(0, 0, W, H); c.fillStyle = "#2f7fe0"; c.fillRect(0, 0, W, 128); bar("#ffffff"); oval(c, 58, 92, 24, 24, "#ffc62e", 5); words(c, up(o.text ?? "MOM"), 98, 94, 40, "#ffffff", 280, "", "left");
      let y = 176; (o.msgs?.length ? o.msgs : ["WHERE ARE YOU", ">5 MIN AWAY"]).slice(0, 3).forEach((m) => { const mine = m.startsWith(">"), t = halves(up(m.replace(/^>/, "").trim())), h = 46 + t.length * 58, w = 300, x = mine ? W - w - 22 : 22; slab(c, x, y, w, h, 28, mine ? "#3ccf6a" : "#ffffff", 9); t.forEach((s, i) => words(c, s, x + w / 2, y + 52 + i * 58, 48, mine ? "#ffffff" : INK, w - 40, mine ? "#17803a" : "")); y += h + 30; }); return; }
    c.fillStyle = o.bg ?? "#ffc62e"; c.fillRect(0, 0, W, H); bar(INK); const t = halves(up(o.text ?? "SOLD")), px = t.length > 1 ? 104 : 128; t.forEach((s, i) => words(c, s, W / 2, H * 0.47 + (i - (t.length - 1) / 2) * px * 1.12, px, "#ffffff", 360, INK));
  });
}

export function phoneInHand(k: O, g: O, o: { screen?: PhoneScreen; text?: string; msgs?: string[]; bg?: string; hand: number; sleeve: number }) {
  const kind = o.screen ?? "flash", T = (c: number, q: number) => new THREE.Color(c).multiplyScalar(q).getHex(), cap = (r: number, L: number, x: number, y: number, z: number, rz: number, c = o.hand, rx = 0) => { const m = k.mesh(new THREE.CapsuleGeometry(r, L, 8, 18), c, x, y, z, 0.02, g) as THREE.Mesh; m.rotation.set(rx, 0, rz); return m; };
  // la mano por detrás: palma y muñeca con su manga
  const palm = k.ball(0.2, o.hand, 0.03, -0.24, -0.12, g) as THREE.Mesh; palm.scale.set(1.12, 1.18, 0.62); cap(0.115, 0.2, 0.01, -0.5, -0.12, 0); const cuff = k.cyl(0.178, 0.19, 0.12, T(o.sleeve, 1.12), 0.005, -0.6, -0.12, g, 26); cuff.rotation.z = 0.04; k.cyl(0.182, 0.24, 0.6, o.sleeve, 0.0, -0.94, -0.12, g, 26).rotation.z = 0.04;
  // el móvil
  k.box(0.46, 0.9, 0.06, 0x2a3146, 0, 0.06, 0, 0.055, g); k.box(0.006, 0.12, 0.03, 0x8a92a4, 0.232, 0.26, 0, 0.003, g); k.box(0.425, 0.865, 0.012, 0x0d1019, 0, 0.06, 0.027, 0.045, g);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.39, 0.78), new THREE.MeshBasicMaterial({ map: screenTex(kind, o), toneMapped: false })); scr.position.set(0, 0.06, 0.036); scr.userData.plane = scr.userData.noInk = true; g.add(scr); k.box(0.09, 0.014, 0.004, 0x3a4258, 0, 0.472, 0.035, 0.002, g);
  // cuatro dedos por el canto derecho y el pulgar por delante, a la izquierda
  [-0.235, -0.125, -0.015, 0.09].forEach((y, i) => { const m = cap(0.05 - 0.004 * (i === 0 ? 1 : 0), 0.075, 0.262 - 0.01 * Math.abs(i - 1.5), y, 0.03, PI / 2 + 0.1 - 0.05 * i); m.scale.z = 0.9; const n = k.ball(0.026, 0xffe3d2, 0.204 - 0.01 * Math.abs(i - 1.5), y + 0.004 * i, 0.071, g) as THREE.Mesh; n.scale.set(1, 0.85, 0.35); n.userData.noInk = true; if (new THREE.Color(o.hand).getHSL({ h: 0, s: 0, l: 0 }).l < 0.35) n.visible = false; });   // las uñas, solo en una mano clara
  cap(0.06, 0.2, -0.243, -0.2, 0.045, -0.3); k.ball(0.092, o.hand, -0.232, -0.33, -0.03, g).scale.set(0.9, 1.15, 1);
  if (kind === "flash") {   // el foco, arriba: brillo redondo y rayos planos que laten
    const L = k.group(0.15, 0.53, 0.02, g) as THREE.Group, glow = (geo: THREE.BufferGeometry, op: number, c = 0xfff3c0) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.5), transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); m.userData.noInk = m.userData.air = true; L.add(m); return m; };
    const lamp = k.ball(0.036, 0xffffff, 0, 0, 0.02, L) as THREE.Mesh; lamp.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.3, 1.9), toneMapped: false }); [0.09, 0.16, 0.27].forEach((r, i) => { glow(new THREE.CircleGeometry(r, 40), [0.5, 0.26, 0.14][i]).position.z = 0.03 - i * 0.004; });
    const rays = new THREE.Group(); L.add(rays); for (let i = 0; i < 12; i++) { const s = new THREE.Shape(), a = 0.018, r0 = 0.1, r1 = i % 2 ? 0.3 : 0.42; s.moveTo(-a, r0); s.lineTo(a, r0); s.lineTo(0, r1); s.closePath(); const m = glow(new THREE.ShapeGeometry(s), 0.55); m.rotation.z = (i / 12) * PI * 2; rays.add(m); } rays.position.z = 0.02;
    k.ups.push((t: number) => { rays.rotation.z = 0.12 * Math.sin(t * 1.7); rays.scale.setScalar(1 + 0.05 * Math.sin(t * 9)); });
  }
}
