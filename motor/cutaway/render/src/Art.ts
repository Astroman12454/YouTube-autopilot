import { posterLetter } from "./Letters";
import * as THREE from "three";
import { has } from "./upgrades";
import { paintingTex } from "./WallArt";

/** Cuadros pintados (Luis, 20-12-2026: «escenarios mucho más detallados y realistas»): los cuadros de las salas eran rótulos de un solo
 *  color, sin nada dentro. Ahora cada uno lleva una pintura sencilla de dibujos (paisaje con sol, mar con velero, ciudad de noche, bodegón
 *  o abstracto), con el color que tenía como tono principal para no romper la paleta de la sala. Plano: mismo tamaño y sitio que antes. */
const cache = new Map<string, THREE.Texture>();
export function artTexture(base: string, seed: number, theme = ""): THREE.Texture | null {
  if (theme) seed = nextPoster(theme, seed);
  const key = `${base}-${seed % 5}-${seed % 7}-${theme}`;
  if (cache.has(key)) return cache.get(key)!;
  const W = 256, H = 192, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const c = cv.getContext("2d")!;
  if (typeof c.ellipse !== "function") return null;
  if (!theme && has("cel_look")) return paintingTex(seed);   // cuadros con línea de tinta (25-12-2026)
  if (theme && drawPoster(c, theme, seed, [base, base, "#ffffff"])) { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; cache.set(key, t); return t; }   // el póster que tendría ese sitio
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
export function paintPlate(plate: THREE.Object3D, base: string, seed: number, place = "") {
  const theme = posterTheme(place), t = artTexture(base, seed, theme); if (!t) return; if (theme && plate.parent?.name === "cuadro") plate.parent.userData.words = true;   // un póster con letras es un letrero más
  plate.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    if (m && "map" in m) { const n = m.clone(); n.map = t; n.color = new THREE.Color(0xffffff); n.needsUpdate = true; (o as THREE.Mesh).material = n; } });
}

/** Frases que engañan a las palabras clave (24-12-2026, repaso entero del motor, mirando los 373 sitios): el tema se elegía por trozos de
 *  palabra y el cementerio salía con altavoces de discoteca («gRAVEstones»), la sala de fotocopias con sombrillas y palmeras («coPIER»), el
 *  juzgado con estanterías de tienda («sMALL claims»), la cocina del avión con contenedores de basura («gALLEY»), la bolera con una boca de
 *  incendios («bowling ALLEY»), el dormitorio de la niña con puestos de feria («FAIRy lights») y la comisaría con gente bebiendo («cell BARS»). */
const MISLEAD: [RegExp, string][] = [[/pet (food|treats?)/gi, "pet supplies"], [/\b(holding cell|cell|health|overhead|grab) ?-?bars?\b/gi, "cell"], [/\bsmall\b/gi, "little"], [/gravestones?/gi, "graveyard"], [/\bcopier\b/gi, "copy machine"], [/copy room/gi, "office copy room"],
  [/\bgalley\b/gi, "cabin"], [/bowling alley|bowlalley/gi, "bowling lanes"], [/fairy[- ]?lights?/gi, "string lights"], [/fairy-?tale/gi, "storybook"], [/(photo|ticket|voting|toll|dj) booth/gi, "kiosk"], [/school gym: booths/gi, "polling hall: tables"],
  [/yoga ?studio/gi, "yoga room"], [/studio apartment/gi, "apartment"], [/intersection/gi, "street corner"], [/food court/gi, "food hall"]];
export const plainWords = (text: string) => MISLEAD.reduce((q, [a, b]) => q.replace(a, b), text);
/** Pósteres y cuadros que pegan con el sitio (22-12-2026, «que el mundo le acompañe con normalidad»): en las paredes salían cuadros de
 *  barras de colores en todas partes (parecían gráficas en el gimnasio, la cafetería o la boda). Ahora cada sitio cuelga lo que tendría
 *  de verdad: el gimnasio, carteles de motivación con pesas; la cafetería, su hamburguesa y sus batidos; la oficina, el «TEAMWORK» y la
 *  gráfica; el colegio, el mapa y el abecedario; la boda, corazones y fotos; la comisaría, los «WANTED»; la discoteca, carteles de
 *  conciertos inventados; el hospital, los avisos; la tienda, ofertas. Todo texto inventado, sin marcas. */
/** Póster que toca: el siguiente del tema que este sitio aún no tenga colgado (25-12-2026: en la cafetería salían dos «THICK SHAKES» seguidos).
 *  `freshPosters()` al empezar a montar cada sitio. */
let HUNG = new Set<string>();
export const freshPosters = () => { HUNG = new Set(); };
export function nextPoster(theme: string, idx: number): number {
  const n = POSTERS[theme]?.length ?? 0; if (!n) return idx; const i0 = ((Math.floor(idx) % n) + n) % n;
  for (let i = 0; i < n; i++) { const q = (i0 + i) % n; if (!HUNG.has(`${theme}${q}`)) { HUNG.add(`${theme}${q}`); return q; } } return i0;
}
export function posterTheme(text: string): string {
  const t = plainWords(text).toLowerCase();
  // una casa no cuelga publicidad de hamburguesas, ni una pista de baloncesto carteles de «SE BUSCA» (25-12-2026, hoja con los 349 interiores)
  if (/barber|salon|tattoo|auto ?(shop|repair)|elevator|hotel|motel|bingo|airplane|galley|apartment|\bdorm|living room|bedroom|\bhome\b|entrance hall/.test(t) && !/restaurant|diner/.test(t)) return "";
  if (/\bpet ?(store|shop)|luggage store/.test(t)) return "store";
  if (/\bvet\b/.test(t)) return "clinic";
  if (/gym|fitness|crossfit|boxing|weights|basketball|tennis|volleyball|pickleball|\barena\b/.test(t)) return "gym";
  if (/wedding|chapel|church|reception|banquet/.test(t)) return "wedding";
  if (/\bcourt(?:room|house|clerk)?\b|\bjudge\b|\bjury\b|tribunal/.test(t)) return "law";   // 26-12-2026: en el juzgado, detrás del juez, colgaban carteles de «SE BUSCA»
  if (/police|lineup|jail|court|dmv|sheriff|precinct|interrogation/.test(t)) return "police";
  if (/office/.test(t) && !/doctor|dentist|dental|orthodont|clinic/.test(t)) return "office";
  if (/club|disco|concert|karaoke|\brave\b|\bbar\b|sportsbar|\bpub\b|festival/.test(t)) return "club";
  if (/diner|restaurant|cafe|coffee|pizza|taco|burger|bbq|\bfood\b|bakery|buffet/.test(t)) return "food";
  if (/class|school|library|college|lecture|kindergarten/.test(t)) return "school";
  if (/hospital|doctor|clinic|dental|dentist|pharmacy|\ber\b|emergency room|orthodontist|medical/.test(t)) return "clinic";
  if (/boardroom|cubicle|corporate|bank|meeting|\bhr\b|startup|accounting/.test(t)) return "office";
  if (/store|shop|\bmall|market|costco|warehouse|black friday|outlet/.test(t)) return "store";
  return "";
}
const POSTERS: Record<string, string[][]> = {
  gym: [["NO PAIN", "NO GAIN"], ["BEAST", "MODE"], ["LEG DAY", "EVERY DAY"], ["ONE MORE", "REP"]],
  food: [["TRY OUR", "BURGER"], ["THICK", "SHAKES"], ["TODAY:", "PIE"], ["HOT", "COFFEE"]],
  office: [["TEAM", "WORK"], ["Q4", "GOALS"], ["SYNERGY", ""], ["SAFETY", "FIRST"]],
  school: [["READ!", ""], ["A B C", "D E F"], ["WORLD", "MAP"], ["2+2=4", ""]],
  wedding: [["J & M", "FOREVER"], ["LOVE", ""], ["JUST", "MARRIED"], ["J & M", "2026"]],
  police: [["WANTED", ""], ["NOTICE", ""], ["MISSING", "CAT"], ["TAKE A", "NUMBER"]],
  law: [["JUSTICE", ""], ["TELL THE", "TRUTH"], ["ORDER", "IN COURT"], ["WE THE", "PEOPLE"]],
  club: [["DJ", "NACHO"], ["THE LOUD", "RACCOONS"], ["LADIES", "NIGHT"], ["LIVE", "TONIGHT"]],
  clinic: [["WASH", "HANDS"], ["SAY", "AHH"], ["FLU", "SHOTS"], ["STAY", "CALM"]],
  store: [["SALE", "50%"], ["NEW!", ""], ["BUY 1", "GET 1"], ["LOW", "PRICES"]],
};
/** Dibuja en un lienzo de 256×192 el póster número `idx` del tema (con su dibujito); devuelve false si no hay tema. */
export function drawPoster(c: CanvasRenderingContext2D, theme: string, idx: number, pal: string[]): boolean {
  const L = POSTERS[theme]; if (!L) return false;
  const [l1, l2] = L[idx % L.length], W = 256, H = 192; posterLetter(c.canvas, theme, `${l1} ${l2}`);   // cada póster, con su letra (Letters.ts)
  const bgs: Record<string, string[]> = { gym: ["#1d1d22", "#d6262e", "#ffd23a"], food: ["#fff2d0", "#d6262e", "#2a6ad6"], office: ["#eaf2fa", "#2a4a8a", "#3a8a4a"],
    school: ["#f4f2d8", "#2a6ad6", "#d6262e"], wedding: ["#fff0f6", "#e85a8a", "#c8a04a"], police: ["#f4ead0", "#1d1d22", "#8a2a1a"], law: ["#f1e6cf", "#6a3420", "#c8943a"],
    club: ["#2a1450", "#ff4ab4", "#3ad0ff"], clinic: ["#eaf8f6", "#2a8a7a", "#d6262e"], store: ["#ffd23a", "#d6262e", "#1d1d22"] };
  const [bg, a, b2] = bgs[theme] ?? [pal[2], pal[0], pal[1]];
  c.fillStyle = bg; c.fillRect(0, 0, W, H);
  // dibujito propio del tema en la mitad de arriba
  c.fillStyle = a; c.strokeStyle = a; c.lineWidth = 6;
  if (theme === "gym") { c.fillRect(70, 40, 116, 12); c.fillRect(56, 24, 18, 44); c.fillRect(182, 24, 18, 44); }   // pesa
  else if (theme === "food") { c.fillStyle = "#e8a050"; c.beginPath(); c.ellipse(128, 42, 46, 18, 0, Math.PI, 0); c.fill(); c.fillStyle = "#3a9a4a"; c.fillRect(82, 44, 92, 6); c.fillStyle = "#6a3a1e"; c.fillRect(84, 50, 88, 10); c.fillStyle = "#e8a050"; c.fillRect(84, 60, 88, 10); }   // hamburguesa
  else if (theme === "office") { c.beginPath(); c.moveTo(60, 80); c.lineTo(100, 55); c.lineTo(140, 64); c.lineTo(196, 22); c.stroke(); c.fillStyle = b2; c.beginPath(); c.moveTo(196, 22); c.lineTo(182, 24); c.lineTo(194, 36); c.fill(); }   // gráfica que sube
  else if (theme === "school") { c.fillStyle = "#5aa8e8"; c.fillRect(56, 18, 144, 66); c.fillStyle = "#3a9a4a"; c.beginPath(); c.ellipse(96, 50, 22, 16, 0.4, 0, Math.PI * 2); c.fill(); c.beginPath(); c.ellipse(160, 46, 26, 14, -0.3, 0, Math.PI * 2); c.fill(); }   // mapa
  else if (theme === "wedding") { const hrt = (x: number, y: number, r: number) => { c.beginPath(); c.arc(x - r / 2, y, r / 2, Math.PI, 0); c.arc(x + r / 2, y, r / 2, Math.PI, 0); c.lineTo(x, y + r); c.closePath(); c.fill(); }; hrt(112, 40, 34); c.fillStyle = b2; hrt(146, 48, 26); }   // corazones
  else if (theme === "police") { c.fillStyle = "#3a3a40"; c.beginPath(); c.arc(128, 44, 22, 0, Math.PI * 2); c.fill(); c.fillRect(100, 62, 56, 26); }   // silueta
  else if (theme === "law") { c.lineCap = c.lineJoin = "round"; c.beginPath(); c.moveTo(128, 16); c.lineTo(128, 84); c.moveTo(104, 86); c.lineTo(152, 86); c.moveTo(74, 30); c.lineTo(182, 30); c.stroke(); c.lineWidth = 3; for (const x of [74, 182]) { c.beginPath(); c.moveTo(x, 30); c.lineTo(x - 20, 62); c.lineTo(x + 20, 62); c.closePath(); c.stroke(); c.fillStyle = b2; c.beginPath(); c.arc(x, 62, 21, 0, Math.PI); c.closePath(); c.fill(); c.stroke(); } }   // la balanza
  else if (theme === "club") { for (let i = 0; i < 5; i++) { c.fillStyle = [a, b2, "#ffd23a"][i % 3]; c.beginPath(); c.arc(50 + i * 40, 50 + (i % 2) * 14, 14, 0, Math.PI * 2); c.fill(); } }   // luces
  else if (theme === "clinic") { c.fillStyle = b2; c.fillRect(116, 18, 24, 66); c.fillRect(95, 39, 66, 24); }   // cruz
  else if (theme === "store") { c.fillStyle = "#ffffff"; c.beginPath(); c.moveTo(70, 30); c.lineTo(186, 30); c.lineTo(200, 60); c.lineTo(186, 90); c.lineTo(70, 90); c.closePath(); c.fill(); c.fillStyle = a; c.font = "bold 40px Arial Black, Arial"; c.textAlign = "center"; c.fillText("%", 128, 76); }   // etiqueta
  c.fillStyle = theme === "club" || theme === "gym" ? "#ffffff" : b2 === "#c8a04a" ? a : "#1d1d22";
  c.textAlign = "center"; c.textBaseline = "middle"; c.font = "bold 34px Arial Black, Arial";
  if (l2) { c.fillText(l1, W / 2, 124, 232); c.fillText(l2, W / 2, 162, 232); } else { c.font = "bold 46px Arial Black, Arial"; c.fillText(l1, W / 2, 140, 232); }
  return true;
}
