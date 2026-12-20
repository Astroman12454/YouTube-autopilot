import * as THREE from "three";

/** Cuadros pintados (Luis, 20-12-2026: «escenarios mucho más detallados y realistas»): los cuadros de las salas eran rótulos de un solo
 *  color, sin nada dentro. Ahora cada uno lleva una pintura sencilla de dibujos (paisaje con sol, mar con velero, ciudad de noche, bodegón
 *  o abstracto), con el color que tenía como tono principal para no romper la paleta de la sala. Plano: mismo tamaño y sitio que antes. */
const cache = new Map<string, THREE.Texture>();
export function artTexture(base: string, seed: number): THREE.Texture | null {
  const key = `${base}-${seed % 5}-${seed % 7}`;
  if (cache.has(key)) return cache.get(key)!;
  const W = 256, H = 192, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const c = cv.getContext("2d")!;
  if (typeof c.ellipse !== "function") return null;
  const B = new THREE.Color(base), s = (k: number) => `#${B.clone().multiplyScalar(k).getHexString()}`, mix = (hex: number, k: number) => `#${B.clone().lerp(new THREE.Color(hex), k).getHexString()}`;
  let r = seed * 2654435761 >>> 0; const R = () => { r = (r * 1664525 + 1013904223) >>> 0; return r / 4294967296; };
  const sky = (top: string, bot: string, y1 = H) => { for (let y = 0; y < y1; y++) { c.fillStyle = new THREE.Color(top).lerp(new THREE.Color(bot), y / y1).getStyle(); c.fillRect(0, y, W, 1); } };
  const hill = (y: number, amp: number, col: string, f: number) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 8) c.lineTo(x, y - amp * Math.sin(x * f + seed)); c.lineTo(W, H); c.fill(); };
  switch (seed % 5) {
    case 0:   // paisaje: cielo, sol, dos colinas y árboles
      sky(mix(0x5aa8e8, 0.55), mix(0xfff2d0, 0.6)); c.fillStyle = "#ffe08a"; c.beginPath(); c.arc(190, 52, 22, 0, Math.PI * 2); c.fill();
      hill(120, 16, s(0.8), 0.02); hill(150, 12, s(0.6), 0.035);
      for (let i = 0; i < 6; i++) { const x = 20 + R() * 216, y = 150 + R() * 20; c.fillStyle = "#6a4a2a"; c.fillRect(x - 2, y, 4, 12); c.fillStyle = s(0.45); c.beginPath(); c.arc(x, y - 4, 9, 0, Math.PI * 2); c.fill(); }
      break;
    case 1:   // mar con velero
      sky(mix(0x8ac8f0, 0.5), mix(0xffffff, 0.7), 110); c.fillStyle = s(0.7); c.fillRect(0, 110, W, H - 110);
      for (let i = 0; i < 9; i++) { c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 2; c.beginPath(); const y = 120 + i * 8; c.moveTo(10 + R() * 60, y); c.lineTo(80 + R() * 160, y); c.stroke(); }
      c.fillStyle = "#6a3a1a"; c.beginPath(); c.moveTo(90, 118); c.lineTo(150, 118); c.lineTo(140, 128); c.lineTo(100, 128); c.fill();
      c.fillStyle = "#ffffff"; c.beginPath(); c.moveTo(120, 60); c.lineTo(120, 116); c.lineTo(150, 116); c.fill(); c.fillStyle = mix(0xe85a4a, 0.6); c.beginPath(); c.moveTo(118, 70); c.lineTo(118, 116); c.lineTo(96, 116); c.fill();
      break;
    case 2:   // ciudad de noche con ventanas encendidas
      sky("#1d2448", mix(0x3a2a6a, 0.6)); c.fillStyle = "#fff6c8"; c.beginPath(); c.arc(200, 40, 14, 0, Math.PI * 2); c.fill();
      for (let x = 0; x < W;) { const w = 22 + R() * 28, h = 50 + R() * 90; c.fillStyle = s(0.32); c.fillRect(x, H - h, w - 3, h);
        for (let yy = H - h + 8; yy < H - 6; yy += 12) for (let xx = x + 5; xx < x + w - 8; xx += 9) if (R() < 0.55) { c.fillStyle = "#ffd86a"; c.fillRect(xx, yy, 4, 6); }
        x += w; }
      break;
    case 3:   // bodegón: mesa, jarrón con flores y fruta
      c.fillStyle = s(0.92); c.fillRect(0, 0, W, H); c.fillStyle = s(0.55); c.fillRect(0, 140, W, 52);
      c.fillStyle = mix(0x2a5aa8, 0.5); c.beginPath(); c.ellipse(110, 112, 26, 34, 0, 0, Math.PI * 2); c.fill(); c.fillRect(98, 70, 24, 14);
      for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.45; c.strokeStyle = "#3a8a4a"; c.lineWidth = 3; c.beginPath(); c.moveTo(110, 72); c.lineTo(110 + Math.sin(a) * 40, 72 - Math.cos(a) * 44); c.stroke();
        c.fillStyle = ["#e85a4a", "#ffd23a", "#f29ac8", "#ffffff", "#e8862a"][i]; c.beginPath(); c.arc(110 + Math.sin(a) * 42, 72 - Math.cos(a) * 46, 9, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = "#e8402a"; c.beginPath(); c.arc(170, 136, 13, 0, Math.PI * 2); c.fill(); c.fillStyle = "#ffd23a"; c.beginPath(); c.ellipse(200, 140, 16, 9, 0.3, 0, Math.PI * 2); c.fill();
      break;
    default:   // abstracto con formas de colores
      c.fillStyle = s(1.05); c.fillRect(0, 0, W, H);
      for (let i = 0; i < 7; i++) { c.fillStyle = [s(0.5), "#ffd23a", "#e85a4a", "#2a5aa8", s(0.75), "#ffffff", "#1d1d22"][i]; c.globalAlpha = 0.85;
        if (i % 2) { c.beginPath(); c.arc(R() * W, R() * H, 14 + R() * 34, 0, Math.PI * 2); c.fill(); } else c.fillRect(R() * W * 0.8, R() * H * 0.8, 20 + R() * 60, 12 + R() * 50); }
      c.globalAlpha = 1;
  }
  c.strokeStyle = "rgba(0,0,0,.25)"; c.lineWidth = 6; c.strokeRect(3, 3, W - 6, H - 6);   // sombra del paspartú
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; cache.set(key, t); return t;
}
/** Pone la pintura en un rótulo ya hecho (el plano del cuadro). Si no hay lienzo de verdad (pruebas en Node), lo deja como estaba. */
export function paintPlate(plate: THREE.Object3D, base: string, seed: number) {
  const t = artTexture(base, seed); if (!t) return;
  plate.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    if (m && "map" in m) { const n = m.clone(); n.map = t; n.color = new THREE.Color(0xffffff); n.needsUpdate = true; (o as THREE.Mesh).material = n; } });
}
