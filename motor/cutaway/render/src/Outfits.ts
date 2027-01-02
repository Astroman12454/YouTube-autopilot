/** DISFRACES A LA MEDIDA DEL CUERPO (25-12-2026, hoja de gorros y disfraces). La camiseta del equipo era una píldora que asomaba por delante de la camisa de
 *  cuadros, con las mangas de siempre, y la capa del héroe, un rectángulo escondido detrás. Aquí se cosen sobre el tronco de cada cual (`Wear.ts`): camiseta
 *  entera con sus mangas, cuello, bajo y número; bufanda a franjas con flecos; y capa que nace en los hombros, se abre hacia abajo y ondea. Se hacen la
 *  primera vez que alguien se los pone. Nunca escudo ni nombre oficial: solo dos colores y un número. */
import * as THREE from "three";
import { castMaterials } from "./Cel";
import { onTrunk, patch, trunkGeo, type Trunk } from "./Wear";
import { necktie, ribbon, type Tailor } from "./Roles";
import { fine } from "./Hd";
import { zipAt } from "./Gestures";

type P = THREE.Object3D;
type Wearing = { kind?: string; c1?: string; c2?: string; num?: string; scarf?: boolean; text?: string[]; zip?: number | "stuck" };
const hex = (c: string | undefined, d: string) => new THREE.Color(c ?? d).getHex(), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const dark = (c: number, k: number) => { const q = new THREE.Color(c); return q.multiplyScalar(k).getHex(); };

/** Camiseta de equipo: cuerpo entero, bajo y cuello con ribete, franja en los costados, número delante y detrás. */
function jersey(k: Tailor, torso: P, T: Trunk, o: Wearing): P {
  const g = k.group(0, 0, 0, torso), c1 = hex(o.c1, "#2e8b3a"), c2 = hex(o.c2, "#ffffff"), low = Math.max(-0.075, T.y0 - 0.02), hip = T.r(0.12);
  const J: Trunk = { ...T, y0: low, y1: Math.min(T.y1, 0.67), r: (y) => Math.max(T.r(y), y < 0.14 ? hip * (1 + 0.1 * Math.min(1, (0.14 - y) / 0.2)) : 0) + 0.036, belly: (y) => (T.belly ? 0.8 * T.belly(y) : 0) };
  k.mesh(trunkGeo(J, 0, 44, 26), c1, 0, 0, 0, 0.02, g); const ring = (y: number, w: number, c: number) => { const pts: THREE.Vector3[] = []; for (let i = 0; i < 40; i++) pts.push(onTrunk(J, (i / 40) * Math.PI * 2, y, 0.002).p); k.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 64, w, 8, true), c, 0, 0, 0, 0.006, g); };
  ring(low + 0.012, 0.017, c2); ring(J.y1 - 0.075, 0.02, c2);
  [-1, 1].forEach((s) => k.mesh(patch(J, (v) => { const x = s * T.sx * J.r(low + 0.06 + 0.42 * v) * 0.86; return [low + 0.045 + 0.46 * v, Math.min(x, x + s * 0.034), Math.max(x, x + s * 0.034)]; }, 0.006, 4, 16), c2, 0, 0, 0, 0, g));   // franjas de los costados
  const cv = document.createElement("canvas"); cv.width = cv.height = 256; fine(cv); const cx = cv.getContext("2d")!, n = (o.num ?? "1").slice(0, 2); cx.font = "900 210px Montserrat, Arial"; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.lineJoin = "round"; cx.lineWidth = 26; cx.strokeStyle = `#${dark(c1, 0.35).toString(16).padStart(6, "0")}`; cx.fillStyle = o.c2 ?? "#ffffff";
  const w = cx.measureText(n).width || 200, sq = Math.min(1, 218 / w); cx.translate(128, 140); cx.scale(sq, 1); cx.strokeText(n, 0, 0); cx.fillText(n, 0, 0); const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace;
  [false, true].forEach((back) => { const m = new THREE.Mesh(patch(J, (v) => [0.2 + 0.27 * v, back ? 0.145 : -0.145, back ? -0.145 : 0.145], 0.005, 10, 10, back), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); m.userData.noInk = true; m.renderOrder = 2; g.add(m); });
  if (o.scarf !== false) {   // bufanda a franjas: vuelta al cuello y dos caídas con flecos
    const R = T.sx * T.r(0.6) * 0.86, N = 14; for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, t = k.mesh(new THREE.TorusGeometry(R, 0.058, 12, 6, (Math.PI * 2) / N + 0.01), i % 2 ? c2 : c1, 0, J.y1 - 0.035, 0.012, 0.008, g); t.rotation.set(Math.PI / 2, 0, a, "XYZ"); t.scale.set(1, 0.92, 1.05); }
    ([[0.195, 0.3, 0.06], [0.245, 0.2, 0.2]] as const).forEach(([x, L, tilt], q) => { const f = onTrunk(J, Math.asin(Math.min(0.9, x / (T.sx * J.r(0.5)))), 0.5, 0.03).p, h = k.group(x, J.y1 - 0.06, f.z + 0.012 * (1 - q), g); h.rotation.z = tilt; const S = 4;
      for (let i = 0; i < S; i++) k.box(0.092, L / S + 0.002, 0.026, (i + q) % 2 ? c2 : c1, 0, -(L * (i + 0.5)) / S, 0, 0.008, h); for (let i = 0; i < 4; i++) k.box(0.013, 0.045, 0.014, c2, -0.033 + 0.022 * i, -L - 0.02, 0, 0.004, h); }); }
  return g;
}
/** LETRAS EN EL PECHO (26-12-2026, la camiseta de la reunión familiar): cada renglón lo más grande que cabe, con su borde; el primero manda. Sigue la curva del tronco. */
export function chestText(g: P, J: Trunk, lines: string[], ink: string, edge: string, y0 = 0.2, h = 0.3, half = 0.15, back = false) {
  const W = 512, H = Math.round((W * h) / (2 * half)), cv = document.createElement("canvas"); cv.width = W; cv.height = H; fine(cv); const c = cv.getContext("2d")!; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
  const px = lines.map((t) => { c.font = "900 200px Montserrat, Arial"; return Math.min(H * 0.62, (200 * W * 0.94) / (c.measureText(t).width || 200)); }), sy = Math.min(1.7, (H * 0.95) / px.reduce((a, b) => a + b * 0.84, 0)); let y = (H - sy * px.reduce((a, b) => a + b * 0.84, 0)) / 2;   // cada renglón, de lado a lado; si sobra alto, letras más altas
  lines.forEach((t, i) => { const p = px[i], h2 = p * 0.84 * sy; c.font = `900 ${p}px Montserrat, Arial`; c.save(); c.translate(W / 2, y + h2 / 2 + p * 0.02 * sy); c.scale(1, sy); c.lineWidth = p * 0.15; c.strokeStyle = edge; c.strokeText(t, 0, 0); c.fillStyle = i ? "#ffffff" : ink; c.fillText(t, 0, 0); c.restore(); y += h2; });
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; const m = new THREE.Mesh(patch(J, (v) => [y0 + h * v, back ? half : -half, back ? -half : half], 0.005, 14, 12, back), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); m.userData.noInk = true; m.renderOrder = 2; g.add(m); return m;
}
/** Estampado de flores por todo el tronco (camisa hawaiana, vestido de verano). `c`: la flor; `c2`: el centro. */
export function floral(g: P, J: Trunk, c = "#ffffff", c2 = "#ffd23a", leaf = "#2f9e58", n = 26) {
  const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 512; const x = cv.getContext("2d")!, r = (i: number) => { const q = Math.sin(i * 78.233 + 1.7) * 43758.5453; return q - Math.floor(q); };
  for (let i = 0; i < n; i++) { const cx = ((i * 0.618034) % 1) * 1024, cy = 36 + ((i + 0.5) / n) * 440, s = 30 + 13 * r(i), a0 = r(i + 9) * 6.28; for (const dx of [-1024, 0, 1024]) { x.save(); x.translate(cx + dx, cy); x.rotate(a0); x.fillStyle = leaf; for (const q of [0.6, 3.6]) { x.save(); x.rotate(q); x.beginPath(); x.ellipse(s * 1.12, 0, s * 0.62, s * 0.24, 0, 0, 6.3); x.fill(); x.restore(); }
      x.fillStyle = c; for (let j = 0; j < 5; j++) { x.save(); x.rotate((j / 5) * 6.2832); x.beginPath(); x.ellipse(s * 0.52, 0, s * 0.46, s * 0.32, 0, 0, 6.3); x.fill(); x.restore(); } x.fillStyle = c2; x.beginPath(); x.arc(0, 0, s * 0.24, 0, 6.3); x.fill(); x.restore(); } }
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; const m = new THREE.Mesh(trunkGeo(J, 0.004, 44, 22), new THREE.MeshLambertMaterial({ map, transparent: true, depthWrite: false })); m.userData.noInk = true; m.renderOrder = 1; g.add(m); return m;
}
/** Camiseta con letras sobre lo que lleve puesto: cuerpo entero, cuello y bajo con ribete y las letras delante. */
function tee(k: Tailor, torso: P, T: Trunk, o: Wearing): P {
  const g = k.group(0, 0, 0, torso), c1 = hex(o.c1, "#6a2fb8"), low = Math.max(-0.085, T.y0 - 0.02), hip = T.r(0.12);
  const J: Trunk = { ...T, y0: low, y1: Math.min(T.y1, 0.67), r: (y) => Math.max(T.r(y), y < 0.14 ? hip * (1 + 0.1 * Math.min(1, (0.14 - y) / 0.2)) : 0) + 0.036, belly: (y) => (T.belly ? 0.8 * T.belly(y) : 0) };
  k.mesh(trunkGeo(J, 0, 44, 26), c1, 0, 0, 0, 0.02, g); const ring = (y: number, w: number, c: number) => { const pts: THREE.Vector3[] = []; for (let i = 0; i < 40; i++) pts.push(onTrunk(J, (i / 40) * Math.PI * 2, y, 0.002).p); k.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 64, w, 8, true), c, 0, 0, 0, 0.006, g); };
  ring(J.y1 - 0.02, 0.016, dark(c1, 0.78));   // el cuello, arriba del todo: más abajo asomaba por la manga al levantar el brazo
  ring(low + 0.012, 0.013, dark(c1, 0.8));
  chestText(g, J, o.text ?? ["JOHNSON", "FAMILY", "REUNION"], o.c2 ?? "#ffd23a", `#${dark(c1, 0.42).toString(16).padStart(6, "0")}`, 0.115, 0.36, 0.175); return g;
}
/** CHAQUETA CON CREMALLERA (1-1-2027, «perdiste el primer asalto contra la cremallera de tu chaqueta»): cerrada por delante, con sus dientes, su cuello y el tirador. `zip`: a qué altura va (0 abajo, 1 en el cuello) o "stuck", que se atasca y sube y baja a tirones con su mano (gesto `zip`). */
function zipJacket(k: Tailor, torso: P, T: Trunk, o: Wearing): { g: P; wave: (t: number) => void } {
  const g = k.group(0, 0, 0, torso), c1 = hex(o.c1, "#c8282e"), low = Math.max(-0.085, T.y0 - 0.02), hip = T.r(0.12), top = Math.min(T.y1, 0.67);
  const J: Trunk = { ...T, y0: low, y1: top, r: (y) => Math.max(T.r(y), y < 0.14 ? hip * (1 + 0.1 * Math.min(1, (0.14 - y) / 0.2)) : 0) + 0.04, belly: (y) => (T.belly ? 0.85 * T.belly(y) : 0) };
  k.mesh(trunkGeo(J, 0, 44, 26), c1, 0, 0, 0, 0.02, g); const ring = (y: number, w: number, c: number, lift = 0.002) => { const pts: THREE.Vector3[] = []; for (let i = 0; i < 40; i++) pts.push(onTrunk(J, (i / 40) * Math.PI * 2, y, lift).p); k.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 64, w, 8, true), c, 0, 0, 0, 0.008, g); };
  ring(top - 0.02, 0.034, dark(c1, 0.82)); ring(low + 0.02, 0.03, dark(c1, 0.82)); const at = (y: number, lift: number) => onTrunk(J, 0, y, lift).p, y0 = low + 0.05, y1 = top - 0.03, N = 17;
  const band: THREE.Vector3[] = []; for (let i = 0; i <= 14; i++) band.push(at(y0 + ((y1 - y0) * i) / 14, 0.004)); const b = k.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(band), 30, 0.03, 8, false), 0x2a3146, 0, 0, 0, 0.006, g); b.scale.z = 1; for (let i = 0; i <= N; i++) { const q = at(y0 + ((y1 - y0) * i) / N, 0.03); k.box(0.05, 0.013, 0.016, 0xd6dde8, q.x, q.y, q.z, 0.003, g); }
  const S = k.group(0, 0, 0, g); k.box(0.064, 0.06, 0.03, 0xffc83a, 0, 0, 0, 0.008, S); const pull = k.group(0, -0.02, 0.02, S); k.box(0.034, 0.085, 0.014, 0xffc83a, 0, -0.04, 0, 0.008, pull);
  const wave = (t: number) => { const u = o.zip === "stuck" || o.zip === undefined ? zipAt(t) : y0 + (y1 - y0) * Number(o.zip), p = at(u, 0.04); S.position.copy(p); pull.rotation.z = 0.25 * Math.sin(t * 17); pull.rotation.x = -0.2; }; wave(0); return { g, wave };
}
/** CHALECO DE VOLUNTARIO (2-1-2027): amarillo chillón, abierto sobre la camisa, con sus bandas de plata, VOLUNTEER a la espalda y el silbato rojo colgado del cuello (`num: "nowhistle"`, sin él; `num: "open"`, con un lado retirado para enseñar la camisa; `num: "medal"`, con la medalla, que dice lo de `text`). */
function hiVis(k: Tailor, torso: P, T: Trunk, o: Wearing): P {
  const BK = 0.055 /* el faldón de la camisa de cuadros abulta más por detrás */, g = k.group(0, 0, 0, torso), c1 = hex(o.c1, "#ddf02c"), low = Math.max(-0.05, T.y0 + 0.01), top = Math.min(T.y1, 0.64), hip = T.r(0.12), J: Trunk = { ...T, y0: low, y1: top, r: (y) => Math.max(T.r(y), y < 0.14 ? hip : 0) + 0.045, belly: (y) => (T.belly ? 0.85 * T.belly(y) : 0) };
  const side = (y: number) => T.sx * J.r(y) * 0.985, open = (v: number) => 0.135 + 0.04 * v * v /* que se vea la camisa de cuadros a los dos lados */, WIDE = o.num === "open" /* un lado, retirado con la mano: se ve la camisa */, go = (s: number, v: number) => (s > 0 && WIDE ? 0.285 - 0.02 * v : open(v)), H = top - 0.05 - low, yy = (v: number) => low + H * v, band = (a: number, b: number, c: number, lift: number) => { [-1, 1].forEach((s) => k.mesh(patch(J, (v) => { const y = a + (b - a) * v, e = side(y), i = go(s, (y - low) / H) + 0.004; return [y, s > 0 ? i : -e, s > 0 ? e : -i]; }, lift, 12, 2), c, 0, 0, 0, 0, g)); k.mesh(patch(J, (v) => { const y = a + (b - a) * v, e = side(y); return [y, -e, e]; }, lift + BK, 24, 2, true), c, 0, 0, 0, 0, g); };
  [-1, 1].forEach((s) => k.mesh(patch(J, (v) => { const y = yy(v), e = side(y); return [y, s > 0 ? go(s, v) : -e, s > 0 ? e : -go(s, v)]; }, 0.016, 14, 20), c1, 0, 0, 0, 0.012, g)); k.mesh(patch(J, (v) => { const y = yy(v), e = side(y); return [y, -e, e]; }, 0.016 + BK, 26, 20, true), c1, 0, 0, 0, 0.012, g);
  band(low + 0.1, low + 0.165, 0xf3f6fb, 0.021); band(low + 0.27, low + 0.335, 0xf3f6fb, 0.021); (WIDE ? [-1] : [-1, 1]).forEach((s) => k.mesh(patch(J, (v) => { const y = low + 0.335 + (top - 0.06 - low - 0.335) * v, x = s * (0.16 + 0.015 * v); return [y, x - 0.026, x + 0.026]; }, 0.021, 3, 10), 0xf3f6fb, 0, 0, 0, 0, g)); chestText(g, { ...J, r: (y) => J.r(y) + 0.05 + BK }, ["VOLUNTEER"], "#1b1e28", "#ddf02c", low + 0.38, 0.1, 0.17, true);
  const at = (x: number, y: number, lift: number) => onTrunk(J, Math.asin(Math.max(-0.95, Math.min(0.95, x / (T.sx * J.r(y))))), y, lift).p, medal = o.num === "medal", y1 = medal ? 0.3 : 0.34;
  if (o.num !== "nowhistle") { [-1, 1].forEach((s) => { const pts: THREE.Vector3[] = []; for (let i = 0; i <= 10; i++) { const u = i / 10; pts.push(at(s * (0.015 + 0.13 * u), y1 + (top - 0.03 - y1) * u, 0.02)); } k.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, medal ? 0.02 : 0.009, 8), medal ? (s > 0 ? 0xd8303a : 0x2f5fd0) : 0x1b1e28, 0, 0, 0, 0.004, g); }); const c = at(0, y1 - 0.03, 0.045);
    if (medal) { const D = k.group(c.x, c.y - 0.055, c.z + 0.012, g); k.mesh(new THREE.CylinderGeometry(0.108, 0.108, 0.026, 44).rotateX(Math.PI / 2), 0xf5b82e, 0, 0, 0, 0.012, D); k.mesh(new THREE.TorusGeometry(0.1, 0.011, 10, 44), 0xffdc6a, 0, 0, 0.014, 0.003, D); const cv = document.createElement("canvas"); cv.width = cv.height = 256; fine(cv); const x = cv.getContext("2d")!; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#7a4a08"; (o.text ?? ["FOUND", "HIMSELF"]).forEach((t, i, A) => { x.font = "900 60px Montserrat, Arial"; x.fillText(t, 128, 128 + (i - (A.length - 1) / 2) * 62, 196); }); const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.185, 0.185), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false })); m.position.z = 0.016; m.userData.noInk = true; m.renderOrder = 2; D.add(m); }
    else { const D = k.group(c.x, c.y - 0.02, c.z + 0.008, g); k.mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.04, 28).rotateX(Math.PI / 2), 0xe0303a, 0, -0.01, 0, 0.008, D); k.box(0.066, 0.028, 0.032, 0xe0303a, 0.034, 0.013, 0, 0.006, D); } }
  return g;
}
/** Capa de héroe: nace en los hombros, cae abriéndose por los dos lados y ondea; broches, emblema de estrella y cinturón con hebilla. */
function cape(k: Tailor, torso: P, T: Trunk, o: Wearing, big: boolean): { g: P; wave: (t: number) => void } {
  const g = k.group(0, 0, 0, torso), c1 = hex(o.c1, "#8a2ad6"), c2 = hex(o.c2, "#ffd23a"), C = 20, R = 18, top = 0.62, len = big ? 1.12 : 1.0, half = big ? 0.6 : 0.52, shR = T.sx * T.r(0.52) + 0.05;
  const geo = new THREE.BufferGeometry(), pos = new Float32Array((C + 1) * (R + 1) * 3), idx: number[] = []; for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) { const a = j * (C + 1) + i, b = a + 1, c = a + C + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array((C + 1) * (R + 1) * 2), 2)); geo.setIndex(idx);
  const wave = (t: number) => { for (let j = 0, q = 0; j <= R; j++) for (let i = 0; i <= C; i++, q += 3) { const u = (i / C) * 2 - 1, v = j / R, a = u * 1.5, e = v * v * (3 - 2 * v), sway = 0.1 * v * v * Math.sin(t * 3.1 + 0.8) + 0.05 * v * Math.sin(t * 5.3 + u * 2.4), fold = 0.045 * v * Math.cos(u * 9.4 + 0.5 * Math.sin(t * 2.3));
      pos[q] = Math.sin(a) * (shR - 0.03) * (1 - e) + u * (half + 0.03 * Math.sin(t * 2.7 + u)) * e + 0.05 * v * Math.sin(t * 2.2); pos[q + 1] = top - 0.12 * Math.abs(u) ** 2.2 * (1 - v) - len * v * (1 - 0.05 * u * u) + 0.02 * v * Math.sin(t * 3.7 + u * 3); pos[q + 2] = -Math.cos(a) * (T.sz * T.r(0.5) + 0.045) * (1 - e) - (0.3 + sway + fold - 0.1 * u * u) * e - 0.085 * Math.sin(Math.PI * Math.min(1, v * 1.05)) * (1 - 0.5 * u * u); }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); };
  wave(0); const m = k.mesh(geo, c1, 0, 0, 0, 0, g); m.material = (m.material as THREE.Material).clone(); (m.material as THREE.Material).side = THREE.DoubleSide; m.frustumCulled = false;
  const neck: THREE.Vector3[] = []; for (let i = 0; i <= 24; i++) { const f = (i / 24) * 2 * Math.PI; neck.push(V(Math.sin(f) * T.sx * T.r(0.6) * 0.98, top + 0.012 - 0.028 * Math.max(0, Math.cos(f)), Math.cos(f) * T.sz * T.r(0.6) * 1.02 + 0.01)); }
  k.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(neck.slice(0, 24), true), 56, 0.034, 10, true), c1, 0, 0, 0, 0.012, g);   // cuello de la capa
  [-1, 1].forEach((s) => { const b = onTrunk(T, s * 0.62, 0.575, 0.045).p; k.mesh(new THREE.SphereGeometry(0.034, 16, 12), c2, b.x, b.y, b.z, 0.01, g); });
  const L: Trunk = { ...T, r: (y) => T.r(y) + 0.034 }; const at = (x: number, y: number) => onTrunk(L, Math.asin(x / (T.sx * L.r(y))), y, 0.004);
  const disc = (r: number, c: number, lift: number, star = false) => { const p: number[] = [], id: number[] = [], n = star ? 10 : 30, y0 = 0.36; const q0 = at(0, y0); p.push(q0.p.x, q0.p.y, q0.p.z + lift); for (let i = 0; i < n; i++) { const a = Math.PI / 2 + (i / n) * Math.PI * 2, rr = star && i % 2 ? r * 0.44 : r, q = at(Math.cos(a) * rr, y0 + Math.sin(a) * rr); p.push(q.p.x, q.p.y, q.p.z + lift); id.push(0, 1 + i, 1 + ((i + 1) % n)); }
    const h = new THREE.BufferGeometry(); h.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); h.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2)); h.setIndex(id); h.computeVertexNormals(); k.mesh(h, c, 0, 0, 0, 0, g); };
  const er = big ? 0.13 : 0.1; disc(er, dark(c2, 0.45), 0); disc(er * 0.9, c2, 0.004); disc(er * 0.66, c1, 0.008, true);
  const belt: THREE.Vector3[] = []; for (let i = 0; i < 36; i++) belt.push(onTrunk({ ...L, r: (y) => Math.max(L.r(y), L.r(0.1)) }, (i / 36) * Math.PI * 2, 0.035, 0.004).p); const bt = k.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(belt, true), 72, 0.034, 8, true), c2, 0, 0, 0, 0.012, g); bt.scale.y = 1; const bz = belt[0].z;
  k.mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 24).rotateX(Math.PI / 2), dark(c2, 0.62), 0, 0.035, bz + 0.022, 0.01, g); k.mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.03, 20).rotateX(Math.PI / 2), c1, 0, 0.035, bz + 0.032, 0.006, g);
  return { g, wave };
}

/** Corbata de oficina sobre lo que lleve puesto (26-12-2026). */
function officeTie(k: Tailor, torso: P, T: Trunk, o: Wearing): P { const g = k.group(0, 0, 0, torso); necktie(k, g, T, hex(o.c1, "#d6262e"), 0.03, 0.12); return g; }
/** Collar de perro: correa con hebilla y chapa de hueso (26-12-2026). */
function petCollar(k: Tailor, torso: P, T: Trunk, o: Wearing): P {
  const g = k.group(0, 0, 0, torso), c = hex(o.c1, "#d6262e"), R = T.sx * T.r(0.6) * 1.02, y = Math.min(T.y1, 0.66) - 0.015; const b = k.mesh(new THREE.TorusGeometry(R, 0.042, 12, 44), c, 0, y, 0.012, 0.014, g); b.rotation.x = Math.PI / 2; b.scale.set(1, 0.96, 1.25); for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.6; if (Math.abs(a) < 0.2) continue; k.mesh(new THREE.SphereGeometry(0.0165, 10, 8), 0xf2f4f8, Math.sin(a) * (R + 0.04), y, 0.012 + Math.cos(a) * (R + 0.04) * 0.96, 0, g); }
  const t = k.group(0, y - 0.105, 0.012 + R * 0.96 + 0.052, g), gold = 0xffc83a; k.box(0.12, 0.05, 0.022, gold, 0, 0, 0, 0.012, t); [-1, 1].forEach((sx) => [-1, 1].forEach((sy) => { const q = k.mesh(new THREE.SphereGeometry(0.033, 14, 10), gold, sx * 0.062, sy * 0.022, 0, 0.012, t); q.scale.z = 0.5; })); const r = k.mesh(new THREE.TorusGeometry(0.02, 0.006, 7, 16), 0xc9ced6, 0, 0.045, 0, 0, t); void r; return g;
}
/** Pajarita. */
function bowTie(k: Tailor, torso: P, T: Trunk, o: Wearing): P { const g = k.group(0, 0, 0, torso), z = onTrunk(T, 0, 0.56, 0.045).p; ribbon(k, g, hex(o.c1, "#15151c"), 0, z.y + 0.02, z.z, 0.95); return g; }
/** `arms`: los hombros, para teñir las mangas. `under`: la ropa de siempre que tapa la camiseta. */
export function celOutfits(k: Tailor, torso: P, T: Trunk, arms: () => { sh: THREE.Object3D }[], under: P[], neck: P[] = []) {   // `neck`: el pañuelo, que se quita con corbata, pajarita o collar
  let key = "", now: { g: P; wave?: (t: number) => void } | null = null; const made = new Map<string, { g: P; wave?: (t: number) => void }>(); const mine = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
  return (o?: Wearing, t = 0) => {
    const kind = o?.kind && ["jersey", "tee", "zip", "hero", "hero_plus", "necktie", "pet_collar", "bowtie", "hivis"].includes(o.kind) ? o.kind : "", k2 = kind ? `${kind}|${o!.c1}|${o!.c2}|${o!.num}|${o!.scarf}|${o!.text}|${o!.zip ?? ""}` : "";
    if (k2 !== key) { key = k2; if (now) now.g.visible = false; now = null; mine.forEach((m, q) => { q.material = m; });
      if (kind) { let h = made.get(k2); if (!h) { h = kind === "jersey" ? { g: jersey(k, torso, T, o!) } : kind === "tee" ? { g: tee(k, torso, T, o!) } : kind === "zip" ? zipJacket(k, torso, T, o!) : kind === "hivis" ? { g: hiVis(k, torso, T, o!) } : kind === "necktie" ? { g: officeTie(k, torso, T, o!) } : kind === "pet_collar" ? { g: petCollar(k, torso, T, o!) } : kind === "bowtie" ? { g: bowTie(k, torso, T, o!) } : cape(k, torso, T, o!, kind === "hero_plus"); castMaterials(h.g, new Set()); made.set(k2, h); } h.g.visible = true; now = h; }
      const J = kind === "jersey" || kind === "tee" || kind === "zip"; under.forEach((u) => { u.visible = !J; }); neck.forEach((u) => { u.visible = !["necktie", "pet_collar", "bowtie"].includes(kind); });
      if (J) { const c1 = hex(o!.c1, kind === "tee" ? "#6a2fb8" : kind === "zip" ? "#c8282e" : "#2e8b3a"); for (const A of arms()) for (const c of A.sh.children) { const q = c as THREE.Mesh; if (!q.isMesh || !q.userData.limb) continue; if (!mine.has(q)) mine.set(q, q.material); const m = (mine.get(q) as THREE.MeshToonMaterial).clone(); m.onBeforeCompile = (mine.get(q) as THREE.Material).onBeforeCompile; m.defines = { ...((mine.get(q) as THREE.Material).defines ?? {}) }; m.color = new THREE.Color(c1); m.map = null; q.material = m; break; } } }
    now?.wave?.(t);
  };
}
