import { has } from "./upgrades";
import { buzzOf, tipsyMarks } from "./Tipsy";
/** La cadera no se desplaza. Recupera la altura máxima sin superarla en el rebote. */
export function squash(bt: number, pose: string, mood: string) {
  if (bt < 0 || bt >= 0.6 || !["panic", "cheer", "recoil"].includes(pose) && !["shock", "scared"].includes(mood)) return 0;
  const phase = bt / 0.6;
  return 0.15 * (1 - phase) ** 2 * Math.sin(2 * Math.PI * phase) ** 2;
}

/** LLANTO (26-12-2026, noche): dos tiras rectangulares le cruzaban la cara de arriba abajo. Ahora cada chorro nace estrecho en la esquina del ojo, se ensancha mejilla abajo con el borde ondulado que corre,
 *  acaba redondo y lleva su brillo; y dos gotas que caen por dentro. */
function stream(c: CanvasRenderingContext2D, x: number, s: number, t: number) {
  const N = 12, top = 122, len = 84 + 7 * Math.sin(t * 7 + s), wide = (u: number) => 3 + 6.5 * Math.min(1, u * 2.4) + 1.5 * Math.sin(u * 13 - t * 16 + s), mid = (u: number) => x + s * (3 * u + 5 * Math.sin(Math.PI * Math.min(1, u * 1.1)));
  c.beginPath(); for (let i = 0; i <= N; i++) { const u = i / N; c[i ? "lineTo" : "moveTo"](mid(u) - wide(u), top + len * u); } const r = wide(1), y1 = top + len; c.bezierCurveTo(mid(1) - r, y1 + 1.5 * r, mid(1) + r, y1 + 1.5 * r, mid(1) + r, y1);
  for (let i = N; i >= 0; i--) { const u = i / N; c.lineTo(mid(u) + wide(u), top + len * u); } c.closePath(); c.lineJoin = "round"; c.fillStyle = "#7fe3ff"; c.fill(); c.strokeStyle = "#2f7fc4"; c.lineWidth = 3; c.stroke();
  c.strokeStyle = "rgba(255,255,255,0.9)"; c.lineWidth = 3; c.lineCap = "round"; for (const o of [0, 0.5]) { const u = 0.1 + 0.72 * ((t * 1.5 + o + 0.13 * s + 1) % 1); c.beginPath(); c.moveTo(mid(u) - 2, top + len * u); c.lineTo(mid(u + 0.13) - 2, top + len * (u + 0.13)); c.stroke(); }
}

/** En la propia textura de la cara. Sigue el giro de la cabeza y no añade mallas. */
export function expression(c: CanvasRenderingContext2D, mood: string, t: number, cap = false, earl = cap, p?: { bt: number; mood: string }, coon = false) {   // `cap`: algo le tapa la frente (visera, flequillo)
  const bz = p && buzzOf(p as never); if (bz) tipsyMarks(c, { ...p!, mood } as never, t, bz, coon ? { x: 74, y: 160 } : earl ? { x: 70, y: 142 } : { x: 62, y: 148 });   // los colores de quien ha bebido (Tipsy.ts)
  c.save();
  c.lineWidth = 5;
  c.lineCap = "round";
  if (mood === "pain" || mood === "fake") {   // aguantándose: los mofletes encendidos y dos gotas que le caen por las sienes; en la sonrisa falsa, solo las gotas
    if (mood === "pain") { c.fillStyle = "rgba(255,60,70,0.55)"; for (const x of earl ? [57, 199] : [63, 193]) { c.beginPath(); c.ellipse(x, 142, 17, 10, 0, 0, Math.PI * 2); c.fill(); } }
    c.fillStyle = "#5cdfff"; c.strokeStyle = "#17589d"; c.lineWidth = 3; for (const s of [-1, 1]) { const u = (t * 1.25 + (s > 0 ? 0 : 0.5)) % 1, x = 128 + s * 84, y = 84 + 66 * u; c.beginPath(); c.moveTo(x, y - 15); c.bezierCurveTo(x + 22, y + 17, x - 22, y + 17, x, y - 15); c.fill(); c.stroke(); }
  } else if (mood === "angry" || mood === "grin") {
    c.strokeStyle = "#ff4034";
    if (cap) c.translate(214, 86); else c.translate(185, 42);   // con gorra, en la sien: en la frente solo asomaban dos rayitas por debajo de la visera
    c.scale(1 + 0.1 * Math.sin(t * 14), 1 + 0.1 * Math.sin(t * 14));
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2);
      c.beginPath(); c.moveTo(4, 16); c.quadraticCurveTo(3, 3, 16, 4); c.stroke();
    }
  } else if (mood === "scared" || mood === "shock") {
    c.translate(205, 103 + 42 * ((t * 1.7) % 1));
    c.fillStyle = "#5cdfff"; c.strokeStyle = "#17589d"; c.lineWidth = 3;
    c.beginPath(); c.moveTo(0, -17); c.bezierCurveTo(29, 21, -25, 21, 0, -17); c.fill(); c.stroke();
    c.fillStyle = "white"; c.beginPath(); c.arc(3, 1, 3, 0, Math.PI * 2); c.fill();
  } else if (!bz && (mood === "happy" || mood === "smug" || mood === "love")) {
    c.fillStyle = mood === "love" ? "rgba(255,70,110,0.85)" : "rgba(255,87,98,0.8)";
    const out = earl && has("clean_frame");   // en Earl, fuera del relieve de la boca (26-12-2026): en la mejilla lejana la mitad caía en la cara de atrás del bulto y se veía cortada en diagonal
    for (const x of out ? [57, 199] : [65, 191]) {
      c.beginPath(); c.ellipse(x, out ? 144 : 151, out ? 17 : 20, 10, 0, 0, Math.PI * 2); c.fill();
    }
  } else if (mood === "cry" || mood === "sad") {   // lágrimas: dos chorros al llorar, una gota que cae si está triste
    c.fillStyle = "#5cdfff"; c.strokeStyle = "#17589d"; c.lineWidth = 3;
    if (mood === "cry" && has("clean_frame")) { for (const s of [-1, 1]) stream(c, 128 + s * 56, s, t); c.restore(); return; }
    for (const x of mood === "cry" ? [70, 186] : [186]) {
      if (mood === "cry") { c.globalAlpha = 0.85; c.fillRect(x - 6, 120, 12, 90 + 8 * Math.sin(t * 9 + x)); c.globalAlpha = 1; }
      const y = 125 + 70 * ((t * (mood === "cry" ? 2.4 : 0.9) + x * 0.01) % 1);
      c.beginPath(); c.moveTo(x, y - 12); c.bezierCurveTo(x + 18, y + 14, x - 18, y + 14, x, y - 12); c.fill(); c.stroke();
    }
  } else if (mood === "confused") {   // interrogación en la frente (con el acabado de serie sobra: ya sale la grande al lado de la cabeza)
    if (has("cel_look")) { c.restore(); return; }
    c.fillStyle = "#1d1d22"; c.font = "bold 46px sans-serif"; c.textAlign = "center";
    c.fillText("?", 222, 112 + 3 * Math.sin(t * 4));   // junto al ojo (la frente la tapa la gorra)
  } else if (mood === "disgust") {   // sombra verdosa bajo los ojos
    c.strokeStyle = "rgba(90,170,60,0.75)"; c.lineWidth = 4;
    for (const x of [66, 190]) for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x - 16, 140 + i * 7); c.lineTo(x + 16, 140 + i * 7); c.stroke(); }
  } else if (mood === "evil") {   // frente en sombra
    if (has("cel_look")) { c.restore(); return; }   // sobre color plano parecía un parche: con las cejas y los párpados basta
    const g = c.createLinearGradient(0, 20, 0, 90); g.addColorStop(0, "rgba(40,10,60,0.55)"); g.addColorStop(1, "rgba(40,10,60,0)");
    c.fillStyle = g; c.fillRect(20, 20, 216, 70);
  }
  c.restore();
}

/** Actitudes (`mood` del gráfico mascota). neutral = sin escribir nada. */
export const MOODS = ["neutral", "happy", "angry", "sad", "shock", "scared", "smug", "love", "evil", "cry", "disgust", "confused", "bored", "stoned", /* 2-1-2027: la sonrisa de quien te quiere matar y el que se aguanta el dolor */ "grin", "fake", "pain"] as const;

/** Lenguaje corporal de la actitud: cabeza gacha si está triste, temblor de rabia, balanceo de enamorado, cabeza ladeada si duda. */
export function moodBody(mood: string, t: number, head: { rotation: { x: number; z: number; y: number } }, torso: { rotation: { x: number } }) {
  head.rotation.x = 0; head.rotation.y = 0;
  if (mood === "sad" || mood === "cry" || mood === "bored") { head.rotation.x = mood === "bored" ? 0.06 : 0.1; torso.rotation.x += 0.08; }   // poco: con la cámara cerca la cara tiene que seguir viéndose
  else if (mood === "angry") { head.rotation.x = -0.06; head.rotation.y = 0.03 * Math.sin(t * 38); torso.rotation.x += 0.06; }
  else if (mood === "love") head.rotation.z += 0.1 * Math.sin(t * 2.5);
  else if (mood === "confused") head.rotation.z += 0.16;
  else if (mood === "evil") head.rotation.x = 0.1;
  else if (mood === "grin") { head.rotation.x = 0.045; head.rotation.y = 0.014 * Math.sin(t * 41); torso.rotation.x += 0.03; }   // por debajo de las cejas, temblando de rabia
  else if (mood === "fake") { head.rotation.z += 0.05 * Math.sin(t * 2.1); head.rotation.y = 0.016 * Math.sin(t * 37); torso.rotation.x -= 0.02; }
  else if (mood === "pain") { head.rotation.x = -0.04; head.rotation.z += 0.07 + 0.02 * Math.sin(t * 33); head.rotation.y = 0.02 * Math.sin(t * 37); torso.rotation.x += 0.05; }
  else if (mood === "happy") head.rotation.x = -0.05;
  // Fumado (Luis, 22-12-2026: «ojos rojísimos y una cara de gilipollas»): cabeza ladeada que se balancea despacio, como flotando
  else if (mood === "stoned" && !has("clean_frame")) { head.rotation.z += 0.15 + 0.07 * Math.sin(t * 1.1); head.rotation.x = 0.05 + 0.04 * Math.sin(t * 0.7); head.rotation.y = 0.06 * Math.sin(t * 0.5); }
}
