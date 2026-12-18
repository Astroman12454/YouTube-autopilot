import * as THREE from "three";
import { has } from "./upgrades";

type Eyes = {
  x: number; y: number; rx: number; ry: number;
  iris: string; brow: string; thickness: number;
};
type Cue = { pose: string; mood: string; bt: number; fx: number };

/** Levanta dos casquetes en la misma superficie UV que ya sigue la cabeza.
 * Solo al construirla. La nariz, la boca y los límites de la cara quedan intactos. */
export function faceSurface(eyes: Eyes, radius: number, phi: number, width: number, theta: number, height: number) {
  const active = has("clay_depth");
  const g = new THREE.SphereGeometry(radius, active ? 48 : 24, active ? 40 : 16, phi, width, theta, height);
  if (!active) return g;
  const { position, uv } = g.attributes;
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i) * 256, v = (1 - uv.getY(i)) * 256;
    const dx = (Math.min(u, 256 - u) - eyes.x) / (eyes.rx + 9);
    const dy = (v - eyes.y) / (eyes.ry + 8);
    const falloff = 1 - dx * dx - dy * dy;
    if (falloff <= 0) continue;
    const k = 1 + 0.022 * falloff ** 2 / radius;
    position.setXYZ(i, position.getX(i) * k, position.getY(i) * k, position.getZ(i) * k);
  }
  g.computeVertexNormals();
  return g;
}

function ease(t: number) {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
}

/** Los ojos se anticipan al brazo y vuelven al público. Sin estado entre fotogramas. */
export function gaze({ pose, mood, bt, fx }: Cue, t: number) {
  const fear = mood === "scared" || mood === "shock";
  const point = pose === "point" || pose === "wave";
  const think = pose === "think";
  const target = point ? 9 : think ? -7 : pose === "look" || mood === "scared" ? (fx <= 0.5 ? 8 : -8) : 0;
  const glance = ease((bt + 0.04) / 0.12) * (1 - ease((bt - 0.51) / 0.11));
  // Cierre rápido y reapertura más suave. Proteger tanto la portada como la reacción al corte.
  const phase = t % 3.6;
  const blink = ease((phase - 1.4) / 0.07) * (1 - ease((phase - 1.5) / 0.12)) * ease((bt - 0.38) / 0.10);
  const reaction = 1 - ease(bt / 0.34);
  return {
    x: target * glance, y: 1 - (think ? 7 : point ? 5 : 0) * glance,
    aperture: (1 - blink) * (mood === "angry" ? 0.76 : mood === "smug" ? 0.81 : 1),
    iris: fear ? 11.6 - 2.2 * reaction : 14,
    lift: fear ? 5 + 4 * reaction : 3 * reaction,
  };
}

/** Textura sobre el relieve. El recorte del párpado conserva redondos iris y reflejos al cerrar. */
export function drawEyes(c: CanvasRenderingContext2D, eyes: Eyes, p: Cue, t: number, speech: number) {
  const { mood } = p, { x, y, aperture, iris, lift } = gaze(p, t);
  const fear = mood === "scared" || mood === "shock";
  const pop = fear && has("cartoon_face") ? 1 + 0.14 * Math.max(0, Math.sin(t * 13)) : 1;
  const rx = eyes.rx + (mood === "shock" ? 4 : 0);
  const ry = (eyes.ry + (mood === "shock" ? 6 : 0)) * aperture;
  const oval = (cx: number, cy: number, w: number, h: number, color: string) => {
    c.fillStyle = color; c.beginPath(); c.ellipse(cx, cy, w, h, 0, 0, Math.PI * 2); c.fill();
  };
  for (const side of [-1, 1]) {
    c.save();
    c.translate(side < 0 ? eyes.x : 256 - eyes.x, eyes.y);
    c.scale(pop, pop);
    c.lineCap = "round"; c.strokeStyle = "#191722"; c.lineWidth = 6;
    if (ry > 3) {
      c.save();
      oval(0, 0, rx, ry, "#c4ccdd"); c.stroke(); c.clip();
      oval(0, ry * 0.12, rx - 2, ry * 0.91, "#fffdfa");
      const u = x - side * 1.8;
      oval(u, y, iris, iris, "#181822");
      oval(u, y + 1, iris - 2, iris - 2, eyes.iris);
      oval(u, y - 1, iris * 0.63, iris * 0.67, "#100f1a");
      // Una luz principal y un pequeño rebote, en el mismo lado de las dos córneas.
      oval(u * 0.78 - 4, y * 0.8 - 5, 4.3, 4.3, "#ffffff");
      oval(u + 4, y + 5, 1.8, 1.8, "#cfebff");
      c.restore();
    } else {
      c.beginPath(); c.moveTo(-rx, 0); c.quadraticCurveTo(0, 6, rx, 0); c.stroke();
    }
    const arch = mood === "angry" ? -9 : fear ? 7 : 0;
    const browY = -eyes.ry - 6 - lift - speech * 3 - (mood === "smug" && side === 1 ? 8 : 0);
    c.strokeStyle = eyes.brow; c.lineWidth = eyes.thickness;
    c.beginPath(); c.moveTo(-20, browY - side * arch);
    c.quadraticCurveTo(0, browY - 10, 20, browY + side * arch); c.stroke();
    c.restore();
  }
}
