import * as THREE from "three";

/** La textura de la cara se curva también delante de la barba. Su radio
 * exterior al hablar es 306 mm + el desplazamiento del mentón (hasta 37 mm).
 * Se deja margen en toda la boca y se vuelve gradualmente al pómulo. */
export function shapeLips(g: THREE.BufferGeometry, lift = 0.036) {
  const { position, uv } = g.attributes;
  const smooth = THREE.MathUtils.smoothstep;
  for (let i = 0; i < position.count; i++) {
    const x = Math.abs(uv.getX(i) * 256 - 128), y = (1 - uv.getY(i)) * 256;
    const mask = (1 - smooth(x, 42, 69)) * smooth(y, 135, 153) * (1 - smooth(y, 226, 249));
    if (mask === 0) continue;
    const v = new THREE.Vector3().fromBufferAttribute(position, i);
    v.setLength(v.length() + lift * mask);
    position.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

export type Mouth = "beard" | "muzzle";
export function lipShape(profile: Mouth, amount: number) {
  const a = THREE.MathUtils.clamp(amount, 0, 1);
  const large = profile === "beard";
  return {
    y: (large ? 188 : 203) + a * 2, width: (large ? 36 : 29) - a * 6,
    height: a <= 0.06 ? 0 : (large ? 5 + a * 27 : 4 + a * 22),
  };
}

/** Apertura de la voz limpia. Las consonantes cerradas y el personaje que
 * escucha no enseñan lengua ni dientes. Los dientes conservan el hueco
 * central o las dos paletas y quedan recortados dentro de los labios. */
/** Forma de la boca según el sonido (19-12-2026): O redonda (o, u, w), E estirada (e, i, y), M cerrada (m, b, p), A abierta. La pone el
 *  render en cada fotograma con la palabra que suena (Speech.visemeAt); solo cambia la boca de quien está hablando. */
let VISEME = "A";
export const setViseme = (v: string) => { VISEME = v; };
export const VISEME_SHAPE: Record<string, [number, number]> = { A: [1, 1], O: [0.62, 1.12], E: [1.22, 0.55], M: [1, 0] };
/** La boca la abre el gesto (gritar, reír, bostezar, comer), no la voz (24-12-2026, vídeo de Papá Noel entero: «YOU SCREAM» y gritaba con la boca
 *  cerrada). La forma de los labios la mandaba siempre la letra que dice el narrador, y en cada pausa o cada «m» la cerraba. Lo pone Toon3D.chew. */
let BY_GESTURE = false;
export const setGestureMouth = (v: boolean) => { BY_GESTURE = v; };
export function drawLips(c: CanvasRenderingContext2D, profile: Mouth, amount: number, mood: string) {
  const wide = BY_GESTURE ? THREE.MathUtils.smoothstep(amount, 0.66, 0.96) : 0;   // un grito, una carcajada o un bostezo abren más que hablar
  const base = lipShape(profile, amount), [vw, vh] = !base.height ? [1, 1] : BY_GESTURE ? [1 + 0.22 * wide, 1 + 0.42 * wide] : VISEME_SHAPE[VISEME] ?? [1, 1];
  const y = base.y - 7 * wide, width = base.width * vw, height = !base.height || vh === 0 ? 0 : Math.max(4, base.height * vh);
  c.save();
  c.translate(128, y);
  c.lineCap = "round"; c.strokeStyle = "#200f19"; c.lineWidth = 6;
  if (profile === "muzzle") {
    c.beginPath(); c.moveTo(0, 168 - y); c.lineTo(0, -height); c.stroke();
  }
  if (!height) { closedMouth(c, mood, width, profile);
  } else {
    c.fillStyle = "#431020";
    c.beginPath(); c.ellipse(0, 0, width, height, 0, 0, 2 * Math.PI);
    c.fill(); c.stroke(); c.clip();
    c.fillStyle = "#f36c77";
    c.beginPath();
    c.ellipse(0, height, width * .83, height * .63, -.1, 0, 2 * Math.PI);
    c.fill();
    c.fillStyle = "#fff9e6";
    const tooth = profile === "beard" ? 22 : 10, gap = profile === "beard" ? 4 : 1;
    const length = Math.min(profile === "beard" ? 13 : 16, height * .83);
    for (const x of [-tooth-gap, gap]) c.fillRect(x, -height, tooth, length);
    c.restore(); c.save(); c.translate(128, y);
    // la actitud también se ve al hablar: comisuras arriba (contento, malvado, chulo), abajo (triste) o dientes apretados (enfadado)
    c.lineCap = "round"; c.strokeStyle = "#200f19"; c.lineWidth = 5;
    const up = mood === "happy" || mood === "evil" || mood === "love" || mood === "smug", down = mood === "sad" || mood === "cry" || mood === "disgust";
    if (up || down) for (const s of mood === "smug" ? [1] : [-1, 1]) {
      c.beginPath(); c.moveTo(s * (width - 2), 0); c.quadraticCurveTo(s * (width + 7), up ? -4 : 4, s * (width + 9), up ? -14 : 14); c.stroke();
    }
    if (mood === "angry") { c.lineWidth = 3; c.beginPath(); c.moveTo(-width * 0.8, -height * 0.15); c.lineTo(width * 0.8, -height * 0.15); c.stroke(); }
  }
  c.restore();
}

/** Boca cerrada según la actitud (18-12-2026): sonrisa enorme con hoyuelos, labios apretados de rabia, puchero, «O» de susto,
 *  sonrisa ladeada, sonrisa malvada, línea ondulada de miedo o de asco, línea aburrida. Mismo trazo y colores que la boca que habla. */
export function closedMouth(c: CanvasRenderingContext2D, mood: string, width: number, profile: Mouth) {
  const w = width * 0.84, ink = "#200f19";
  c.strokeStyle = ink; c.lineWidth = 6;
  // Sin dientes ni lengua con la boca cerrada (norma de la voz: entre sílabas la boca se cierra y no puede parpadear una sonrisa con dientes)
  if (mood === "happy" || mood === "evil") {   // sonrisa grande (malvada: más ancha, con las puntas afiladas hacia arriba)
    const W = w * (mood === "evil" ? 1.4 : 1.2), D = mood === "evil" ? 16 : 24;
    c.lineWidth = 7; c.beginPath(); c.moveTo(-W, -8); c.quadraticCurveTo(0, D, W, -8 - (mood === "evil" ? 6 : 0)); c.stroke();
    c.lineWidth = 5; for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * (W - 3), -14); c.lineTo(sd * (W + 4), -3); c.stroke(); }   // hoyuelos
    c.lineWidth = 6;
  } else if (mood === "love") {
    c.beginPath(); c.moveTo(-w, -5); c.quadraticCurveTo(0, 18, w, -5); c.stroke();
  } else if (mood === "smug") {   // sonrisa ladeada
    c.beginPath(); c.moveTo(-w * 0.8, 3); c.quadraticCurveTo(w * 0.2, 8, w * 1.05, -9); c.stroke();
  } else if (mood === "angry") {   // labios apretados: recta gruesa con las comisuras hacia abajo
    const W = w * 0.95; c.lineWidth = 8; c.beginPath(); c.moveTo(-W, 8); c.lineTo(-W * 0.7, 0); c.lineTo(W * 0.7, 0); c.lineTo(W, 8); c.stroke(); c.lineWidth = 6;
  } else if (mood === "sad" || mood === "cry") {   // puchero
    c.beginPath(); c.moveTo(-w, 8); c.quadraticCurveTo(0, -16, w, 8); c.stroke();
    if (mood === "cry") { c.lineWidth = 4; c.beginPath(); c.moveTo(-w * 0.3, -6); c.quadraticCurveTo(0, -10, w * 0.3, -6); c.stroke(); c.lineWidth = 6; }
  } else if (mood === "shock") {   // «O»
    c.fillStyle = "#431020"; c.beginPath(); c.ellipse(0, 4, w * 0.45, 16, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  } else if (mood === "scared" || mood === "disgust" || mood === "confused") {   // línea ondulada (asco: torcida hacia un lado)
    const k = mood === "confused" ? 0.55 : 1, off = mood === "disgust" ? 6 : mood === "confused" ? 8 : 0;
    c.beginPath(); c.moveTo(-w * k + off, 2);
    for (let i = 1; i <= 4; i++) c.quadraticCurveTo(-w * k + off + (i - 0.5) * (w * k / 2), i % 2 ? -7 : 9, -w * k + off + i * (w * k / 2), 2);
    c.stroke();
  } else if (mood === "bored") {
    c.beginPath(); c.moveTo(-w * 0.7, 3); c.lineTo(w * 0.7, 0); c.stroke();
  } else if (mood === "stoned") {   // fumado: sonrisa bobalicona torcida y medio abierta, con la lengua asomando (sin dientes)
    c.fillStyle = "#431020"; c.beginPath(); c.moveTo(-w * 1.15, -6); c.quadraticCurveTo(-w * 0.1, 30, w * 1.05, -14); c.quadraticCurveTo(0, 4, -w * 1.15, -6); c.fill(); c.stroke();
    c.fillStyle = "#ff7a8a"; c.beginPath(); c.ellipse(w * 0.15, 11, w * 0.32, 7, 0.15, 0, Math.PI * 2); c.fill();
  } else {   // neutra: casi recta, un poco hacia abajo
    c.beginPath(); c.moveTo(-w, 3); c.quadraticCurveTo(0, -6, w, 3); c.stroke();
  }
  void profile;
}
