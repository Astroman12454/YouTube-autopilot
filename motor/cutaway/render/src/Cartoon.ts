import { tipsyPass } from "./Tipsy";
import { clothesBall, openCar } from "./Pieces4";
import * as THREE from "three";
import { castMaterials } from "./Cel";
import { FALL_AT, donLift, DON_S, sorePain } from "./Gestures"; import { capOff } from "./Spills"; import { spillFx } from "./SpillFx";
import { cloudShape, dropGeo, flameGeo, puffScale, streakGeo } from "./FxShapes";
import { HAND_RIG } from "./ClayArms";
import { HANDS, type Grip } from "./Limbs";
import { cloneRig, crownGeo, fireworks, bolts, earSteam, iceBlock, skeleton, spirit, tintActor, wingGeo } from "./CelFx";
import { has } from "./upgrades";
import { fine } from "./Hd";
import { RUN_BETA, WALK_BETA } from "./Gait";
import { noise } from "./Natural";
import { TAKE_OUT, TAKE_PREP, takeTimes } from "./Keys";
import { buildHats, skullOf } from "./Hats";
import { suitPass } from "./Suits";
import type { Tailor } from "./Roles";
import { CAP_COIN, CAP_COIN_R, capCoin } from "./Props30";
const MEMO = new WeakMap<THREE.Object3D, Record<string, unknown>>();   // cachés por personaje (fuera de userData: clonable)
const memo = <T,>(o: THREE.Object3D, k: string, f: () => T): T => { const m = MEMO.get(o) ?? {}; MEMO.set(o, m); if (!(k in m)) m[k] = f(); return m[k] as T; };

/** Capa de dibujos animados sobre cualquier personaje 3D (Luis, 19-12-2026: «haz las 10»). Sin estado entre fotogramas:
 *  todo sale de la pose, de su tiempo (bt) y del reloj, así que cualquier fotograma se puede renderizar suelto.
 *  - Manos con forma: puño, señalar, pulgar arriba o abierta según el gesto (y puño si lleva algo).
 *  - Estirones: en los gestos rápidos el brazo se alarga y adelgaza (smear de los dibujos clásicos).
 *  - Inercia: gorra y barriga siguen al cuerpo con retraso y rebote al cambiar de gesto, al andar y al saltar. */

type Rig6 = [number, number, number, number, number, number];
type P = { pose: string; bt: number; from?: string; prop?: string; mood?: string; /** segundos desde el último cambio de pose dentro del plano (Body.heldPose) */ kj?: number };
type HandRig = { index: THREE.Object3D; thumb: THREE.Object3D; sx: number; sy: number; sz: number; side: number };
type Cache = { hands: THREE.Mesh[]; arms: THREE.Object3D[]; jig: THREE.Object3D[] };

const FIST = new Set(["punch", "handshake", "flex", "scream", "shiver", "grab", "pull", "hang", "panic", "salute_fist", "run", "cheer"]);
const STRIDE = new Set(["walk", "run", "sit", "lie", "fall", "dance", "spin"]);

export const THUMB_UP: [number, number] = [0.04, 0.085];   // grosor y largo del pulgar en el gesto de pulgar arriba
export type HandShape = "fist" | "point" | "thumb" | "open";
export function handShapeFor(pose: string, prop: string | undefined, raised: boolean): HandShape {
  if (prop && raised) return "fist";   // agarra lo que lleva
  if (pose === "point") return raised ? "point" : "open";
  if (pose === "thumbs_up") return raised ? "thumb" : "fist";
  if (FIST.has(pose)) return "fist";
  return "open";
}

const OPEN = new Set(["hands_up", "wave", "panic", "recoil", "shrug", "jump", "fall", "dance", "stretch", "hug", "shove", "high_five", "scream", "hide", "whisper", "pat", "stare"]), FLAT = new Set(["ears", "listen", "facepalm", "cover", "clap", "salute", "plead", "bow", "kiss", "sneak", "push"]), HOLD = new Set(["eat", "drink", "phone", "write", "give", "open_door", "throw", "pull", "hang", "grab", "handshake", "shake", "cross_arms", "clench"]);
/** Lo que se lleva encima de la palma: platos y bandejas. */
export const PLATTERS = new Set(["cookies", "sample_tray", "turkey", "ham", "pizza_box", "fruitcake", "cereal", "soup", "mash", "spaghetti", "salad", "kibble", "pancakes", "eggs", "hash_browns", "cake_slice", "pie_slice", "sushi"]);
/** Los dedos de cada gesto (24-12-2026). `raised`: es la mano del gesto; `lift`: cuánto queda la mano por encima del codo (hablando, la que sube se abre). */
export function fingersFor(p: P & { cues?: [number, string][] }, raised: boolean, lift: number): Grip {
  const cue = p.cues?.filter(([at]) => p.bt >= at && p.bt < at + 1.05).pop(), q = cue ? p.bt - cue[0] : 0;
  if (cue && raised && !p.prop) { if (cue[1] === "count") return q < 0.32 ? "one" : q < 0.56 ? "two" : "three"; if (cue[1] === "you") return "point"; if (cue[1] === "tiny") return "one"; if (cue[1] === "bad") return "claw"; return "open"; }
  if (p.prop && PLATTERS.has(p.prop)) return p.pose === "eat" && raised ? "grip" : "flat";   // el plato va encima de la mano, no atravesado por los dedos
  if (p.prop && raised) return "grip";
  if (p.pose === "point") return raised ? "point" : "soft";
  if (p.pose === "thumbs_up") return raised ? "thumb" : "soft";
  if (p.pose === "think") return raised ? "one" : "fist";
  if (p.pose === "laugh") return raised ? "point" : "flat";
  if (HOLD.has(p.pose)) return "grip";
  if (OPEN.has(p.pose)) return p.pose === "panic" || p.pose === "scream" || p.pose === "recoil" ? (raised || lift > -0.05 ? "claw" : "open") : "open";
  if (FLAT.has(p.pose)) return "flat";
  if (FIST.has(p.pose)) return "fist";
  return lift > -0.06 ? "open" : "soft";
}

/** Señal de inercia: rebote amortiguado al cambiar de gesto + vaivén al andar/correr + estirón en el aire. */
export function jiggle(p: P, t: number, airY = 0): number {
  const change = p.from && p.from !== p.pose ? Math.exp(-p.bt * 6) * Math.sin(p.bt * 22) : 0;
  const stride = p.pose === "run" ? 0.5 * Math.sin(t * 22 - 0.8) : p.pose === "walk" ? 0.25 * Math.sin(t * 17 - 0.8) : 0;
  const key = p.kj !== undefined && p.kj > 0.03 ? 0.85 * Math.exp(-(p.kj - 0.03) * 5.2) * Math.sin((p.kj - 0.03) * 19) : 0;   // y en cada cambio de pose (27-12-2026): la gorra, la barriga, la coleta, el rabo y las orejas llegan tarde y se pasan
  return Math.max(-1.2, Math.min(1.2, change + stride + key - 2.5 * airY));
}

export function smearAmount(prev: Rig6, now: Rig6, side: number, dt: number): number {
  const [a, b] = side < 0 ? [0, 1] : [2, 3];
  const w = (Math.abs(now[a] - prev[a]) + 0.5 * Math.abs(now[b] - prev[b])) / dt;   // grados por segundo
  return Math.max(0, Math.min(0.5, (w - 250) / 900));
}

/** ESTRELLA DE DOLOR en los riñones (gesto `sore`, 26-12-2026): un estallido rojo y amarillo, siempre de cara a la cámara, que da el latigazo con el pinchazo y luego late. */
function painStar(T: THREE.Object3D): THREE.Group {
  const g = new THREE.Group(), star = (R: number, r: number, n: number, c: number, z: number, turn: number) => { const s = new THREE.Shape(); for (let i = 0; i < 2 * n; i++) { const a = turn + (i / (2 * n)) * Math.PI * 2, q = i % 2 ? r : R * (0.82 + 0.3 * Math.abs(Math.sin(i * 2.7 + 1))); if (i) s.lineTo(Math.cos(a) * q, Math.sin(a) * q); else s.moveTo(Math.cos(a) * q, Math.sin(a) * q); } s.closePath();
    const m = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: c, toneMapped: false })); m.position.z = z; g.add(m); };
  star(0.23, 0.12, 9, 0xe8262a, 0, 0.1); star(0.16, 0.08, 9, 0xffd23a, 0.015, 0.1); star(0.07, 0.036, 7, 0xffffff, 0.03, 0.4); g.userData.air = true; T.add(g); return g;
}
const QT = new THREE.Quaternion();
function painPass(T: THREE.Object3D | null | undefined, p: P, t: number) {
  if (!T || (p.pose !== "sore" && !T.userData.pain)) return; const g = (T.userData.pain ??= painStar(T)) as THREE.Group; g.visible = p.pose === "sore"; if (!g.visible) return;
  const { x } = sorePain(p.bt), s = (T.userData.painSide as number | undefined) ?? 1; g.position.set(s * 0.14, 0.17, -0.5); T.updateWorldMatrix(true, false); g.quaternion.copy(T.getWorldQuaternion(QT).invert()); g.rotateZ(x > 0 ? 0.25 * Math.exp(-x * 5) * Math.sin(x * 40) : 0.05 * Math.sin(t * 7));
  g.scale.setScalar(Math.max(0.001, x > 0 ? (0.62 + 0.05 * Math.sin(t * 11)) * (1 - Math.exp(-x * 45)) + 0.75 * Math.exp(-x * 3.6) * (1 - Math.exp(-x * 45)) : p.bt < 0.12 ? p.bt * 3 : 0.4 + 0.04 * Math.sin(t * 9)));
}
export function cartoonPass(root: THREE.Object3D, p: P, t: number, rig: (q: P, t: number) => Rig6, airY = 0) {
  const c: Cache = memo(root, "cartoon", (): Cache => {
    const hands: THREE.Mesh[] = [], arms: THREE.Object3D[] = [], jig: THREE.Object3D[] = [];
    root.traverse((o) => { if (o.userData.handRig) hands.push(o as THREE.Mesh); if (o.userData.armSide) arms.push(o); if (o.userData.jig) jig.push(o); });
    return { hands, arms, jig };
  });
  // manos: la más alta es la del gesto
  if (c.hands.length) {
    root.updateMatrixWorld(true);
    const ys = c.hands.map((h) => h.getWorldPosition(new THREE.Vector3()).y), top = Math.max(...ys);
    // con toda la ropa puesta la bola ya lleva sus mangas: los brazos de dentro solo salen si los levanta por el cuello (asomaban las manos entre los jerséis)
    const layers = String((p as { ride?: string }).ride ?? "").startsWith("clothes"); c.hands.forEach((h, i) => { const sh = h.parent?.parent; if (sh?.userData.armSide) sh.visible = !layers || ys[i] > sh.getWorldPosition(new THREE.Vector3()).y + 0.2; });
    c.hands.forEach((h, i) => {
      const r = HAND_RIG.get(h) as HandRig, raised = ys[i] >= top - 1e-3 && c.hands.length > 1 ? true : c.hands.length === 1;
      const five = HANDS.get(h);
      if (five && h.userData.pin) { const b = h.userData.pin.big ?? 1; h.scale.set(r.sx * b, r.sy * b, r.sz * b); five.pose(h.userData.pin); return; }
      if (five) { h.scale.set(r.sx, r.sy, r.sz); const lift = ys[i] - h.parent!.getWorldPosition(new THREE.Vector3()).y, holds = !!p.prop && h.parent!.children.some((o) => o !== h && o.visible && !o.userData.limb && !(o as THREE.Mesh).isMesh && o.children.some((q) => q.visible)), q = { ...p, prop: holds ? p.prop : undefined }, door = !!(p as { holds?: boolean }).holds && !p.prop && (h.parent?.parent?.userData.armSide ?? 0) > 0,   /* la que sujeta la puerta va siempre cerrada en el tirador */ now = door ? "grip" : fingersFor(q, raised || holds, lift), was = !door && p.from && p.from !== p.pose ? fingersFor({ ...q, pose: p.from, bt: 9 }, raised || holds, lift) : now, u = Math.min(1, Math.max(0, p.bt / 0.16));
        five.pose({ up: now === "flat" && !!p.prop && PLATTERS.has(p.prop), to: now, from: was, u: u * u * (3 - 2 * u), life: now === "soft" ? 0.16 * noise(t * 0.8 + i * 7.3, 5) : now === "open" ? 0.09 * noise(t * 1.7 + i * 3.1, 9) : 0 }); return; }
      const s = handShapeFor(p.pose, p.prop, raised);
      const f = s === "open" ? [1, 1, 1] : [0.96, 0.8, 1.08];
      h.scale.set(r.sx * f[0], r.sy * f[1], r.sz * f[2]);
      r.index.visible = s === "point"; r.thumb.visible = s === "thumb" || s === "open";
      r.thumb.rotation.z = (s === "thumb" ? 2.6 : 0.6) * -r.side;
      // pulgar arriba que se lee en el móvil (23-12-2026): con su tamaño de dedo normal no se distinguía del puño ni en primer plano
      if (s === "thumb") r.thumb.scale.set(THUMB_UP[0], THUMB_UP[1], THUMB_UP[0]); else r.thumb.scale.set(.02, .017, .02);
    });
  }
  painPass(c.arms[0]?.parent, p, t); if (has("clean_frame")) spillFx(root, p, t, p.pose === "fall" ? headWorld(root) : null, (root.userData.spillYaw as number | undefined) ?? 0); if (has("clean_frame")) tipsyPass(root, p as never, t, overInk);   // fumado, borracho o de resaca (Tipsy.ts)
  // estirones en los gestos rápidos
  const dt = 1 / 15;
  if (c.arms.length) {
    const fast = !STRIDE.has(p.pose) && !(p.prop && (p.pose === "grab" || p.pose === "steal" || p.pose === "use")) && p.bt > 0 && p.bt < 0.6;   // al recoger algo, la mano va justo hasta el objeto: con el tirón lo hundía en el suelo
    const now = fast ? rig(p, t) : null, prev = fast ? rig({ ...p, bt: p.bt - dt }, t - dt) : null;
    c.arms.forEach((a) => {
      const k = now && prev && !a.children.some((e) => e.children.some((h) => h.userData.pin)) ? smearAmount(prev, now, a.userData.armSide as number, dt) : 0, th = 1 / Math.sqrt(1 + k);
      a.scale.set(th, 1 + k, th);
    });
  }
  // inercia de gorra y barriga
  if (c.jig.length) {
    const s = jiggle(p.kj === undefined && root.userData.kj !== undefined ? { ...p, kj: root.userData.kj as number } : p, t, airY);
    c.jig.forEach((o) => {
      const base = memo(o, "jig", () => (o.userData.jig0 = { rx: o.rotation.x, py: o.position.y, sx: o.scale.x, sy: o.scale.y, sz: o.scale.z }));   // `jig0`: su sitio en reposo, que es con el que se mide el cuerpo (Clear.atRest)
      if (o.userData.jig === "pony") { o.rotation.set(0.1 * Math.sin(t * 2.3 + 1), 0, 0.05 * Math.sin(t * 1.9) + 0.34 * s); return; }   // la coleta se queda atrás en cada arranque y se mece
      if (o.userData.jig === "hat") { const off = p.pose === "fall" && has("clean_frame") ? capOff(p) : 0; o.rotation.x = base.rx - 0.16 * s - 0.34 * off; o.position.y = base.py + 0.17 * off; }   // al caerse se le despega de la cabeza y le vuelve a caer encima (Spills.ts)
      else { o.scale.set(base.sx * (1 - 0.03 * s), base.sy * (1 + 0.06 * s), base.sz * (1 - 0.03 * s)); }
    });
  }
}

/** Rebote al aparecer (19-12-2026): 0 → pasa del 100 % → se asienta en ~0,5 s. */
export function popScale(bt: number): number {
  if (bt >= 0.6) return 1;
  return Math.max(0, 1 - Math.exp(-bt * 9) * Math.cos(bt * 16));
}

/** Motas de polvo que flotan en la luz (19-12-2026): 160 puntos delante de la cámara, deterministas por tiempo. */
export function buildMotes(scene: THREE.Scene) {
  const n = 160, pos = new Float32Array(n * 3), seed = Array.from({ length: n }, (_, i) => [Math.sin(i * 12.9898) * 43758.5453 % 1, Math.sin(i * 78.233) * 12345.678 % 1, Math.sin(i * 39.425) * 24634.6345 % 1].map((v) => Math.abs(v)));
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color: 0xffe2b0, size: 0.035, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.visible = false; pts.userData.air = true; scene.add(pts);
  return {
    mat,
    update(c: THREE.Camera, t: number, on: boolean) {
      pts.visible = on; if (!on) return;
      const f = new THREE.Vector3(0, 0, -1).applyQuaternion(c.quaternion), r = new THREE.Vector3(1, 0, 0).applyQuaternion(c.quaternion);
      for (let i = 0; i < n; i++) {
        const [a, b, d] = seed[i], depth = 1.2 + 5 * d, x = (a - 0.5) * depth * 1.1 + 0.08 * Math.sin(t * 0.7 + i), y = (b - 0.5) * depth * 1.9 + ((t * 0.05 + b) % 1) * 0.3;
        const p = c.position.clone().addScaledVector(f, depth).addScaledVector(r, x); p.y += y;
        pos[i * 3] = p.x; pos[i * 3 + 1] = Math.max(0.05, p.y); pos[i * 3 + 2] = p.z;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

// ======================= Segunda tanda (Luis, 19-12-2026 19:14: «mete todo») =======================
const toon = (c: number, emissive = 0) => new THREE.MeshToonMaterial({ color: c, emissive: emissive ? c : 0x000000, emissiveIntensity: emissive });
/** Material de nube de dibujos: claro, con la sombra del propio color (nunca gris sucio). */
const puffMat = (c: number, glow = 0.42) => new THREE.MeshToonMaterial({ color: c, emissive: c, emissiveIntensity: glow });
/** Lo que pasa en primer plano (humo, explosiones) lleva la línea gorda y los dos tonos de la gente, no la línea fina del fondo. Se marca el material porque estas piezas lo cambian sobre la marcha. */
const bold = <M extends THREE.Material>(m: M): M => { if (has("cel_look")) m.defines = { ...(m.defines ?? {}), CEL_EXTRA: "" }; return m; };
const ball = (r: number, m: THREE.Material) => new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), m);
const rnd = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

/** Reacciones extremas de dibujos sobre la cabeza: ojos que se salen, mandíbula al suelo, vapor por las orejas, ojos de corazón o de
 *  dinero; y `flat` (aplastado como una tortita, vuelve con «boing»). Campo `take` del gráfico mascota. */
export const JAW_DROP = 0.5;   // cuánto cae la mandíbula de `take: jaw_drop`, en radios de cabeza
/** OJOS SALTONES CON ALGUIEN AL LADO (23-12-2026, «la casa equivocada»: los ojos salían hacia la abuela y le tapaban la cabeza). Con un
 *  segundo personaje en el plano salen menos y crecen menos: [cuánto salen, cuánto crecen] (solo: 1,6 y 0,9). */
export const EYES_NEAR: [number, number] = [0.7, 0.45];
let takeNear = false;
export const setTakeNear = (v: boolean) => { takeNear = v; };
export const TAKES = ["eyes_pop", "jaw_drop", "steam", "heart_eyes", "money_eyes", "flat", "soul", "bighead", "frozen", "burnt", "float", "angel", "devil", "tiny", "grow", "fire_ears"] as const;
function iconTex(kind: "heart" | "money") {
  const cv = document.createElement("canvas"); cv.width = cv.height = 256; const c = cv.getContext("2d")!; c.scale?.(2, 2);
  if (kind === "heart") { c.fillStyle = "#ff2a5a"; c.beginPath(); c.moveTo(64, 112); c.bezierCurveTo(-20, 50, 30, -10, 64, 34); c.bezierCurveTo(98, -10, 148, 50, 64, 112); c.fill(); c.lineWidth = 8; c.strokeStyle = "#1d1d22"; c.stroke(); }
  else { c.fillStyle = "#3ad06a"; c.beginPath(); c.arc(64, 64, 56, 0, Math.PI * 2); c.fill(); c.lineWidth = 8; c.strokeStyle = "#1d1d22"; c.stroke(); c.fillStyle = "#fff"; c.font = "900 92px Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("$", 64, 70); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
type TakeRig = { fire: THREE.Group[]; puffs?: ReturnType<typeof earSteam>; g: THREE.Group; pop: THREE.Group[]; jaw: THREE.Group; steam: THREE.Mesh[]; icons: THREE.Mesh[][]; R: number; c: THREE.Vector3; er: number; my: number; mz: number };
/** Caja de la cabeza con lo que SE VE (sin los añadidos ocultos: ojos que saltan, mandíbula, sombreros…), o el centro sale desplazado. */
function headBox(head: THREE.Object3D): THREE.Box3 {
  head.updateWorldMatrix(true, true);   // con los padres al día
  const box = new THREE.Box3(), vis = (o: THREE.Object3D) => { for (let q: THREE.Object3D | null = o; q && q !== head; q = q.parent) if (!q.visible || q.userData.addon) return false; return true; };
  head.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && vis(m)) box.expandByObject(m); });
  return box.isEmpty() ? new THREE.Box3().setFromObject(head) : box;
}
function takeRig(head: THREE.Object3D): TakeRig {
  const box = headBox(head), wc = box.getCenter(new THREE.Vector3()), ws = head.getWorldScale(new THREE.Vector3()).x;
  const c = head.worldToLocal(wc.clone()), R = (box.max.y - box.min.y) / 2 / ws;
  const g = new THREE.Group(); g.userData.addon = true; head.add(g); g.visible = false;
  const white = toon(0xffffff), black = toon(0x1d1d22), dark = toon(0x431020), pink = toon(0xf36c77), steamM = toon(0xf4f4f8);
  // 24-12-2026: iban a ojo, según la altura de la cabeza, que cuenta las orejas, el pelo y la gorra: a la madre le salían 12 cm por encima de los
  // suyos, y debajo de los dólares se veían los ojos de verdad. Ahora, justo donde están pintados (faceSurface).
  let F: { eyes: number[][]; r: number; mouth: number[] } | null = null, FM: THREE.Object3D | null = null; head.traverse((o) => { const f = (o as THREE.Mesh).geometry?.userData?.face; if (f && !F) { F = f; FM = o; } });
  const loc = (p: number[]) => head.worldToLocal(FM!.localToWorld(new THREE.Vector3(p[0], p[1], p[2]))), real = F as { eyes: number[][]; r: number; mouth: number[] } | null;
  const eye = real ? real.eyes.map(loc) : [-1, 1].map((sd) => new THREE.Vector3(c.x + sd * 0.33 * R, c.y + 0.12 * R, c.z + 0.8 * R));
  const er = real ? (real.r * eye[0].distanceTo(eye[1])) / Math.hypot(real.eyes[0][0] - real.eyes[1][0], real.eyes[0][1] - real.eyes[1][1], real.eyes[0][2] - real.eyes[1][2]) : 0.155 * R;
  const pop = eye.map((q) => { const e = new THREE.Group(); e.position.copy(q); e.userData.z = q.z; const w = ball(1.12 * er, white); e.add(w);
    const pu = ball(0.52 * er, black); pu.position.z = 0.84 * er; e.add(pu);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.8 * er, 0.62 * er, 1, 14), white); st.rotation.x = Math.PI / 2; e.add(st); e.userData.st = st;   // el ojo sale estirado desde su cuenca: con la cabeza girada parecían dos bolas sueltas en el aire
    g.add(e); return e; });
  const jaw = new THREE.Group(); const lip = real ? loc(real.mouth) : null, my = lip ? lip.y : c.y - 0.5 * R, mz = lip ? lip.z + 0.14 : c.z + 1.05 * R; jaw.position.set(c.x, my, mz); g.add(jaw);
  const mouth = ball(0.42 * R, dark); mouth.scale.set(1, 1.7, 0.45); jaw.add(mouth); const tongue = ball(0.3 * R, pink); tongue.position.set(0, -0.45 * R, 0.1 * R); tongue.scale.set(1, 0.6, 0.5); jaw.add(tongue);
  const teeth = new THREE.Mesh(new THREE.CapsuleGeometry(0.085 * R, 0.36 * R, 4, 12), white); teeth.rotation.z = Math.PI / 2; jaw.add(teeth);   // la fila de dientes de arriba: sin ella era una bola negra
  if (has("clean_frame")) {   // MANDÍBULA DE DIBUJO (27-12-2026): era una bola granate de catorce caras colgada delante de la barba. Ahora es la suya (barba, piel u hocico) que baja, con la boca abierta dentro y dientes arriba y abajo
    let chin = 0xf4c4a4, best = 0; head.traverse((o) => { const m = o as THREE.Mesh, q = m.material as THREE.MeshToonMaterial; if (!m.isMesh || Array.isArray(q) || !q?.color || q.transparent || q.side === THREE.BackSide) return; if (o.userData.beard) { chin = q.color.getHex(); best = 9; return; } if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); const v = m.geometry.boundingSphere!.radius * Math.min(m.scale.x, m.scale.y, m.scale.z); if (best < 9 && v > best && q.color.getHex() !== 0xffffff) { best = v; chin = q.color.getHex(); } });
    if (head.children.some((o) => typeof o.userData.ear === "number")) chin = 0xf7efdf;   // el mapache, su hocico
    const egg = (r: number, m: THREE.Material) => new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), m); mouth.geometry = new THREE.SphereGeometry(0.42 * R, 48, 32); tongue.geometry = new THREE.SphereGeometry(0.3 * R, 32, 20); const low = new THREE.Mesh(new THREE.CapsuleGeometry(0.07 * R, 0.26 * R, 6, 16), white); low.rotation.z = Math.PI / 2; jaw.add(low, egg(0.52 * R, toon(chin))); }
  const puffs = has("cel_look") ? earSteam(g) : undefined, steam = puffs ? [] : [...Array(10)].map((_, i) => { const m = ball(0.26 * R, steamM); g.add(m); m.userData.side = i % 2 ? 1 : -1; return m; });
  const icons = (["heart", "money"] as const).map((k) => eye.map((q) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.8 * er, 2.8 * er), new THREE.MeshBasicMaterial({ map: iconTex(k), transparent: true, alphaTest: 0.5, toneMapped: false, side: THREE.DoubleSide }));   // alphaTest: las esquinas transparentes dejaban un cuadrado de tinta alrededor de cada ojo (24-12-2026)
    m.position.set(q.x, q.y, Math.max(q.z + 0.75 * er, c.z + 0.95 * R)); g.add(m); return m; }));
  // OREJAS EN LLAMAS (`fire_ears`, 25-12-2026: «your ears are on fire» echaba humo blanco): tres lenguas de fuego en cada oreja
  const ears: THREE.Vector3[] = []; head.traverse((o) => { if (o.userData.ear) ears.push(head.worldToLocal(o.getWorldPosition(new THREE.Vector3())).add(new THREE.Vector3(0.06 * R * (typeof o.userData.ear === "number" ? o.userData.ear : Math.sign(o.position.x)), 0.16 * R, 0.05 * R))); });
  const tongueOf = (h: number, w: number) => new THREE.LatheGeometry([[0, 0], [0.3, 0.1], [0.37, 0.32], [0.27, 0.68], [0.1, 1.05], [0, 1.4]].map(([r, y]) => new THREE.Vector2(Math.max(0.0005, r * w), y * h)), 14), fireM = [toon(0xff4a14, 0.75), toon(0xffa526, 0.85), toon(0xfff0a0, 0.95)];
  const fire = (ears.length === 2 ? ears : [-1, 1].map((sd) => new THREE.Vector3(c.x + sd * 1.0 * R, c.y - 0.06 * R, c.z))).map((q, i) => { const f = new THREE.Group(); f.position.copy(q); f.userData.sd = ears.length === 2 ? Math.sign(q.x - c.x) || 1 : i ? 1 : -1; g.add(f);
    [[0, 0.78, 0.95], [-0.24, 0.5, 0.66], [0.25, 0.55, 0.68]].forEach(([x, h, w], j) => { const t0 = new THREE.Group(); t0.position.x = x * R; t0.userData.j = j; f.add(t0); [1, 0.68, 0.38].forEach((k2, l) => { const m = new THREE.Mesh(tongueOf(h * R * k2, w * R * k2), fireM[l]); m.position.set(0, 0.02 * R * l, 0.13 * R * l); m.castShadow = false; t0.add(m); }); }); return f; });
  if (has("cel_look")) [...pop, jaw].forEach((q) => castMaterials(q, new Set()));   // se montan al usarlos: salían con la luz del decorado y una rayita gris, en vez de la tinta de su cara (26-12-2026)
  return { fire, puffs, g, pop, jaw, steam, icons, R, c, er, my, mz };
}
const ZAPPED = new WeakSet<THREE.Object3D>();   // en el calambrazo manda la silueta negra
/** Escala vertical del aplastado: baja de golpe, se queda plano y vuelve con rebote a los 0,8 s. */
export function flatScale(bt: number): number {
  if (bt < 0.06) return 1 - (bt / 0.06) * 0.85;
  if (bt < 0.8) return 0.15;
  const u = bt - 0.8; return u > 0.7 ? 1 : 1 - 0.85 * Math.exp(-u * 7) * Math.cos(u * 18);
}
export function takePass(root: THREE.Object3D, take: string | undefined, bt: number, t: number, bd?: number) {
  if (has("cel_look") && !ZAPPED.has(root)) tintActor(root, take === "burnt" ? "soot" : take === "frozen" ? "ice" : take === "steam" || take === "fire_ears" ? "rage" : null, take === "steam" || take === "fire_ears" ? Math.min(1, bt / 0.5) * (0.86 + 0.14 * Math.sin(t * 9)) : 1);   // tizne, hielo o cara roja: cambia de color él, sin capas transparentes
  const head = memo(root, "head", () => { let h: THREE.Object3D | null = null; root.traverse((o) => { if (!h && o.userData.head) h = o; }); return h as THREE.Object3D | null; });
  const base = memo(root, "flat", () => root.scale.y);
  root.scale.y = take === "flat" ? base * flatScale(bt) : base;
  if (take === "flat") { const sq = 1 + (1 - root.scale.y / base) * 0.6; root.scale.x = root.scale.z = base * sq; } else root.scale.x = root.scale.z = base;
  if (take === "tiny") root.scale.setScalar(base * (1 - 0.6 * popScale(bt)));   // se encoge (sale con rebote)
  if (!head) return;
  const hs = memo(head, "hs", () => head.scale.x); head.scale.setScalar(take === "bighead" ? hs * bigHeadScale(bt) : hs);   // cabezón
  const tk = takeTimes(bt, bd, take); if (take && TAKE_OUT.has(take) && tk.y !== 1) { const w = 1 + (1 - tk.y) * 0.55; head.scale.set(hs * w, hs * tk.y, hs * w); const v = 1 + (tk.y - 1) * 0.35; root.scale.set(base * (2 - v), base * v, base * (2 - v)); }   // se encoge y se estira, con los pies en el suelo
  if (!take || ["flat", "soul", "bighead", "frozen", "burnt", "float", "angel", "devil", "tiny", "grow"].includes(take)) { const r0 = MEMO.get(root)?.take as TakeRig | undefined; if (r0) r0.g.visible = false; return; }
  const rig = memo(root, "take", () => takeRig(head));
  rig.g.visible = !!take && take !== "flat";
  if (!rig.g.visible) return;
  const sp = TAKE_OUT.has(take) ? tk.out : popScale(bt), R = rig.R, c = rig.c, calm = has("clean_frame") ? Math.exp(-2.6 * Math.max(0, bt - TAKE_PREP)) : 1, seen = !has("clean_frame") || sp > 0.04;
  let tilt = 0; if (take === "eyes_pop") { head.updateWorldMatrix(true, false); tilt = Math.max(-0.5, Math.min(1.2, Math.asin(Math.max(-1, Math.min(1, new THREE.Vector3(0, 0, 1).transformDirection(head.matrixWorld).y))))); }
  rig.pop.forEach((e, i) => { e.visible = take === "eyes_pop" && seen; const far = (takeNear ? EYES_NEAR[0] : 1.6) * rig.er * 6.4 * sp; /* hacia la cámara, no hacia donde mira la frente: con la cabeza echada atrás salían por encima, tapando el titular (25-12-2026) */ e.userData.y0 ??= e.position.y; e.position.y = (e.userData.y0 as number) - far * Math.sin(tilt); e.position.z = (e.userData.z as number) + far * Math.cos(tilt); e.rotation.x = tilt; const st = e.userData.st as THREE.Mesh, k = 0.7 + (takeNear ? EYES_NEAR[1] : 0.9) * sp; st.scale.y = Math.max(0.001, far / k); st.position.z = -far / k / 2; e.scale.setScalar(0.7 + (takeNear ? EYES_NEAR[1] : 0.9) * sp + 0.05 * calm * Math.sin(t * 30 + i)); });
  rig.jaw.visible = take === "jaw_drop" && seen;
  if (take === "jaw_drop") { const ws = head.getWorldScale(new THREE.Vector3()).x, hy = head.getWorldPosition(new THREE.Vector3()).y; const drop = Math.min(JAW_DROP * R, Math.max(0, (hy - 0.15) / ws - 0.55 * R)) * sp; /* hasta el pecho (23-12-2026: con 2,2 llegaba por debajo de las rodillas y se leía como una mancha negra tapando el cuerpo) */ const H = drop + 0.4 * R; rig.jaw.position.y = rig.my + 0.14 * R - H / 2; rig.jaw.position.z = rig.mz; const [mo, tg, te, lo, ch] = rig.jaw.children; mo.scale.set(1, H / (0.84 * R), 0.45); tg.position.y = -H / 2 + 0.25 * R; te.position.set(0, H / 2 - 0.15 * R, 0.1 * R);
    if (ch) { mo.position.z = 0.09 * R; tg.position.set(0, -H / 2 + 0.3 * R, 0.17 * R); te.position.z = 0.24 * R; lo.position.set(0, -H / 2 + 0.11 * R, 0.24 * R); lo.visible = sp > 0.7; ch.position.set(0, -0.06 * R, 0); ch.scale.set(1, (H + 0.16 * R) / (1.04 * R), 0.42); } }
  rig.fire.forEach((f, i) => { f.visible = take === "fire_ears"; if (!f.visible) return; const u = Math.max(0.01, sp); f.scale.set(u, u, u); f.rotation.z = -0.22 * (f.userData.sd as number) + 0.05 * Math.sin(t * 7 + i); f.children.forEach((q) => { const j = q.userData.j as number; q.scale.set(1 + 0.1 * Math.sin(t * 19 + j * 2 + i), 1 + 0.2 * Math.sin(t * 15 + j * 2.4 + i * 1.3), 1); q.rotation.z = 0.12 * Math.sin(t * 9 + j * 1.9 + i); }); });
  rig.puffs?.update(take === "steam", t, c, R, bt);
  rig.steam.forEach((m, i) => { m.visible = take === "steam"; if (!m.visible) return; const u = ((t * 1.6 + i * 0.25) % 1); m.position.set(c.x + m.userData.side * (1.25 * R + 0.5 * R * u), c.y + 1.8 * R * u, c.z + 0.2 * R); m.scale.setScalar((0.7 + 1.6 * u) * (u > 0.8 ? (1 - u) * 5 : 1)); });
  rig.icons.forEach((pair, k) => pair.forEach((m, i) => { m.visible = take === (k ? "money_eyes" : "heart_eyes") && seen; m.scale.setScalar(sp * (1 + 0.18 * Math.abs(Math.sin(t * 9 + i)))); if (k && has("clean_frame")) m.rotation.y = 4 * Math.PI * Math.pow(1 - Math.min(1, Math.max(0, bt - TAKE_PREP) / 0.45), 2);   // el dólar entra girando, como en una tragaperras
    }));
}

/** Nube de humo «¡puf!» con estrellas (transformación, cambio de traje): 0,5 s, y se abre hacia los lados para que se vea pronto lo que hay detrás (26-12-2026). */
export function buildPoof(scene: THREE.Scene) {
  const g = new THREE.Group(); g.visible = false; g.userData.air = true; scene.add(g);
  const m = puffMat(0xffffff, 0.5), m2 = puffMat(0xd9e2f4, 0.42), st = toon(0xffd23a, 0.6);
  const puffs = [...Array(11)].map((_, i) => { const b = new THREE.Mesh(cloudShape(i), i % 3 === 1 ? m2 : m); g.add(b); b.userData.d = new THREE.Vector3(Math.cos(i * 2.4) * (i ? 1 : 0), 0.3 + 1.1 * rnd(i, 1), (i % 3 === 1 ? -0.5 : 0.25) + 0.05 * i); return b; });   // las de detrás, en sombra
  const stars = [...Array(6)].map((_, i) => { const s = new THREE.Mesh(starGeo(), st); g.add(s); s.userData.d = new THREE.Vector3(Math.cos(i * 1.05), 1.2 + rnd(i, 3), Math.sin(i * 1.05) * 0.5); return s; });
  return { update(on: boolean, X: number, Z: number, u: number) {
    g.visible = on && u >= 0 && u < 0.52; if (!g.visible) return; g.position.set(X, 0, Z + 0.15);
    const k = Math.min(1, u / 0.14), out = Math.max(0, u - 0.16), fade = u < 0.18 ? 1 : Math.max(0, 1 - (u - 0.18) / 0.34);
    puffs.forEach((b, i) => { const d = b.userData.d as THREE.Vector3; b.position.set((d.x + (i ? 0 : 0.5)) * (0.6 + 1.9 * out) * k, 0.9 + (d.y - 0.6) * k + 0.8 * out, d.z * 0.5 * k); b.rotation.z = (rnd(i, 4) - 0.5) * (0.6 + u); b.scale.setScalar(Math.max(0.01, (0.42 + 0.55 * k) * Math.sqrt(fade) * (0.8 + 0.4 * rnd(i, 2)))); });
    stars.forEach((s) => { const d = s.userData.d as THREE.Vector3; s.position.set(d.x * 1.2 * k, 0.4 + d.y * k, d.z * k + 0.3); s.rotation.set(0, 0, u * 7); s.scale.setScalar(Math.max(0.01, 1.6 * fade)); });
  } };
}

/** Velocidad de dibujos al ARRANCAR a correr (rehecha el 24-12-2026): rayas que salen de su espalda y se estiran hacia atrás, y tres nubes de
 *  polvo que se quedan donde ha salido disparado. Antes eran copias transparentes suyas (se leía un casco flotando) y un aro blanco en las piernas. */
export function buildSpeed(scene: THREE.Scene, root: THREE.Object3D, n = 9) {
  void root; const g = new THREE.Group(); g.visible = false; g.userData.air = true; scene.add(g);
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false }), geo = streakGeo();
  const rays = [...Array(n)].map(() => { const m = new THREE.Mesh(geo, mat); g.add(m); return m; });
  const dustM = puffMat(0xf1e6d2), dust = new THREE.Group(); dust.visible = false; dust.userData.air = true; scene.add(dust);
  const puffs = [...Array(5)].map((_, i) => { const m = new THREE.Mesh(cloudShape(i), dustM); dust.add(m); return m; });
  return { update(on: boolean, X: number, Z: number, heading: number, bt: number, t: number) {
    const env = Math.max(0, Math.min(1, (0.95 - bt) / 0.35));   // solo en el arranque: en carreras largas ensuciaba el plano entero
    g.visible = on && env > 0; mat.opacity = 0.6 * env;
    if (g.visible) { g.position.set(X, 0, Z); g.rotation.y = heading;
      rays.forEach((m, i) => { const u = (t * 3.2 + rnd(i, 2)) % 1, L = (0.35 + 0.75 * rnd(i, 5)) * Math.sin(Math.PI * Math.min(1, u * 1.25));
        m.visible = L > 0.05; m.position.set((rnd(i, 7) - 0.5) * 0.5, 0.28 + 1.5 * ((i + 0.5) / n), -0.24 - 0.7 * u); m.scale.set(0.045, 0.045, Math.max(0.01, L)); }); }
    dust.visible = on && bt < 0.75; if (!dust.visible) return;
    dust.position.set(X - Math.sin(heading) * 3.1 * bt, 0, Z - Math.cos(heading) * 3.1 * bt); dust.rotation.y = heading;   // se queda donde ha salido
    puffs.forEach((b, i) => { const u = Math.max(0, bt - 0.05 * i) / 0.6, s = (0.42 + 0.3 * rnd(i, 5)) * puffScale(u);
      b.visible = s > 0.02; b.position.set((i - 2) * 0.16, 0.16 + 0.3 * Math.min(1, u) * (0.5 + rnd(i, 6)), -0.15 - 0.55 * Math.min(1, u) * (0.4 + rnd(i, 8))); b.scale.setScalar(Math.max(0.01, s)); });
  } };
}

/** Cosas que se rompen (campo del beat `smash`): sobre una mesita al lado del protagonista; a los 0,25 s salta en pedazos que caen y rebotan
 *  (cálculo cerrado por tiempo: el mismo fotograma sale siempre igual). */
export const SMASHES = ["vase", "tv", "cake", "plate", "piggy", "lamp"] as const;
export const SMASH_AT = 0.25;
export function buildSmash(scene: THREE.Scene, kind: string) {
  const g = new THREE.Group(); g.visible = false; g.userData.air = true; scene.add(g);
  const tableM = toon(0x8a5a32); const top = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.5), tableM); top.position.y = 0.72; g.add(top);
  [[-0.25, -0.2], [0.25, -0.2], [-0.25, 0.2], [0.25, 0.2]].forEach(([x, z]) => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.7, 0.05), tableM); l.position.set(x, 0.35, z); g.add(l); });
  const pal: Record<string, number[]> = { vase: [0x2a6ad6, 0xffffff, 0x2a6ad6], tv: [0x1d1d22, 0x3a3a44, 0x6ab0ff], cake: [0xffffff, 0xff8ab4, 0xfff2d8], plate: [0xffffff, 0xe8e8f0, 0x3a8ad6] };
  const cols = pal[kind] ?? pal.vase;
  const dims = kind === "tv" ? [4, 3, 2, 0.16, 0.12, 0.08] : kind === "plate" ? [4, 1, 4, 0.08, 0.02, 0.08] : kind === "cake" ? [3, 3, 3, 0.11, 0.08, 0.11] : [3, 4, 3, 0.08, 0.09, 0.08];
  const [nx, ny, nz, sx, sy, sz] = dims; const pieces: { m: THREE.Mesh; p: THREE.Vector3; v: THREE.Vector3; w: THREE.Vector3 }[] = []; let i = 0;
  for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) for (let c = 0; c < nz; c++) {
    if (kind !== "tv" && kind !== "plate") { const dx = a - (nx - 1) / 2, dz = c - (nz - 1) / 2; if (Math.hypot(dx, dz) > nx / 2) continue; }
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx * 0.96, sy * 0.96, sz * 0.96), toon(cols[(a + b * 2 + c) % cols.length])); g.add(m);
    const p = new THREE.Vector3((a - (nx - 1) / 2) * sx, 0.745 + sy / 2 + b * sy, (c - (nz - 1) / 2) * sz);
    const v = new THREE.Vector3((rnd(i, 1) - 0.5) * 3 + (p.x) * 6, 1.5 + 2.5 * rnd(i, 2), (rnd(i, 3) - 0.2) * 2.4 + p.z * 4);
    pieces.push({ m, p, v, w: new THREE.Vector3(rnd(i, 4) * 14, rnd(i, 5) * 12, 0) }); i++;
  }
  if (kind === "tv") { const scr = new THREE.Mesh(new THREE.PlaneGeometry(nx * sx * 0.8, ny * sy * 0.75), toon(0x6ab0ff, 0.8)); scr.position.set(0, 0.745 + ny * sy / 2, nz * sz / 2 + 0.002); g.add(scr); pieces.push({ m: scr, p: scr.position.clone(), v: new THREE.Vector3(0.5, 2.2, 2.4), w: new THREE.Vector3(6, 3, 2) }); }
  return { update(on: boolean, X: number, Z: number, bt: number) {
    g.visible = on; if (!on) return; g.position.set(X, 0, Z);
    const u = bt - SMASH_AT;
    pieces.forEach((q) => {
      if (u <= 0) { q.m.position.copy(q.p); q.m.rotation.set(0, 0, 0); return; }
      const G = 9.8, tUp = (q.v.y + Math.sqrt(q.v.y * q.v.y + 2 * G * q.p.y)) / G, tf = Math.min(u, tUp);   // vuelo hasta el suelo
      const x = q.p.x + q.v.x * tf, z = q.p.z + q.v.z * tf; let y = q.p.y + q.v.y * tf - 0.5 * G * tf * tf;
      let sx2 = x, sz2 = z;
      if (u > tUp) { const r = u - tUp, vb = 0.35 * G * tUp * 0.3; y = Math.max(0, vb * r - 0.5 * G * r * r); const slide = Math.min(r, 0.4); sx2 += q.v.x * 0.4 * slide; sz2 += q.v.z * 0.4 * slide; }
      q.m.position.set(sx2, Math.max(sy / 2, y), sz2); const sp = Math.min(u, tUp + 0.3); q.m.rotation.set(q.w.x * sp, q.w.y * sp, q.w.z * sp);
    });
  } };
}

/** Vehículos con el protagonista dentro (campo `ride` de la mascota): carrito del súper (de pie dentro), patinete, coche de choque y
 *  carrito de golf. Se mueven con él (walk/run/path) y las ruedas giran con la distancia. `lift` = cuánto sube el personaje. */
export const RIDES = ["cart", "scooter", "bumper", "golf", "truck", "bar", "table", "chimney", "jetski", "trashcan", "clothes", "clothes_big", "clothes_belt", "clothes_car", "car", "push_cart", "push_mower", "push_stroller", "push_barrow", "push_dolly", "push_bin"] as const;
export const CAR_YAW = -0.28;   // el descapotable, con el morro hacia la cámara; quien conduce va en near 1.07, nz 0.25
export const CAR_K = 0.8;   // el descapotable que conduce él: cabe entero en el plano
export const TRUCK_K = 0.68;   // tamaño de la camioneta respecto a una real
export function buildRide(scene: THREE.Scene, kind: string) {
  const g = new THREE.Group(); g.visible = false; g.userData.air = true; scene.add(g);
  const metal = toon(0xc8ccd4), dark = toon(0x1d1d22), red = toon(0xd6262e), white = toon(0xffffff), green = toon(0x2a8a4a);
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; g.add(b); return b; };
  const wheels: THREE.Mesh[] = []; const wheel = (r: number, x: number, z: number) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.06, 16), dark); w.rotation.z = Math.PI / 2; w.position.set(x, r, z); g.add(w); wheels.push(w); };
  let lift = 0;
  if (kind === "cart") {   // carrito del súper
    // CESTA DE ALAMBRE DE VERDAD (23-12-2026, hoja de vehículos: cinco paneles grises translúcidos se leían como una jaula blanca maciza).
    // Fondo, aro superior, barrotes finos en las cuatro caras con un travesaño, asa roja, bandeja inferior y cuatro ruedas.
    lift = 0.42; const y0 = 0.42, h = 0.5, wire = toon(0xaeb6c2);
    box(0.62, 0.025, 0.9, wire, 0, y0, 0);
    [-0.45, 0.45].forEach((z) => { box(0.66, 0.035, 0.035, metal, 0, y0 + h, z); box(0.62, 0.014, 0.014, wire, 0, y0 + h * 0.5, z); for (let x = -0.3; x <= 0.301; x += 0.1) box(0.014, h, 0.014, wire, x, y0 + h / 2, z); });
    [-0.31, 0.31].forEach((x) => { box(0.035, 0.035, 0.93, metal, x, y0 + h, 0); box(0.014, 0.014, 0.9, wire, x, y0 + h * 0.5, 0); for (let z = -0.4; z <= 0.401; z += 0.1) box(0.014, h, 0.014, wire, x, y0 + h / 2, z); });
    box(0.7, 0.05, 0.05, red, 0, y0 + h + 0.1, -0.56); [-0.31, 0.31].forEach((x) => { const st = box(0.03, 0.2, 0.03, metal, x, y0 + h + 0.04, -0.51); st.rotation.x = 0.6; });   // asa
    box(0.56, 0.025, 0.8, metal, 0, 0.15, 0);   // bandeja de abajo
    [[-0.28, 0.4], [0.28, 0.4], [-0.28, -0.4], [0.28, -0.4]].forEach(([x, z]) => { box(0.03, 0.4, 0.03, metal, x, 0.22, z); wheel(0.07, x, z); });
  } else if (kind === "scooter") {
    lift = 0.12; box(0.2, 0.05, 0.8, red, 0, 0.1, 0); box(0.04, 0.95, 0.04, metal, 0, 0.55, 0.38); box(0.5, 0.04, 0.04, dark, 0, 1.02, 0.38); wheel(0.08, 0, 0.42); wheel(0.08, 0, -0.38);
  } else if (kind === "bumper") {   // coche de choque: carrocería redonda con goma, le tapa las piernas
    lift = 0.05; const body = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.5, 24), red); body.position.y = 0.38; g.add(body);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.08, 10, 32), dark); ring.rotation.x = Math.PI / 2; ring.position.y = 0.2; g.add(ring);
    const pole = box(0.03, 1.6, 0.03, metal, 0, 1.1, -0.5); void pole; box(0.3, 0.04, 0.04, dark, 0, 0.75, 0.42); const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.06), toon(0xffd23a, 0.9)); spark.position.set(0, 1.92, -0.5); g.add(spark);
  } else if (kind === "truck") {   // subirse a una pickup (22-12-2026: «dice que se sube a una camioneta y no se sube»): de pie en la caja
    // CAMIONETA QUE CABE EN EL PLANO (23-12-2026, hoja de vehículos: a tamaño real, 1,9 × 4,6 m, llenaba la pantalla de cajas rojas y la
    // cabeza de él se iba al titular). A TRUCK_K de su tamaño —los personajes miden poco más de un metro—, y con lo que la hace
    // camioneta visto desde atrás: portón con tirador, pilotos, matrícula, parachoques, cabina con luna trasera y techo, y pasos de rueda.
    g.scale.setScalar(TRUCK_K); lift = 1.02 * TRUCK_K; const red = toon(0xc0202a), deep = toon(0x8e1620), glass = toon(0x9ad0f0), chrome = toon(0xd8dce4);
    box(1.9, 0.55, 4.6, red, 0, 0.62, -0.4); box(1.86, 0.72, 1.5, red, 0, 1.22, -1.55); box(1.9, 0.08, 1.56, deep, 0, 1.62, -1.55);   // chasis, cabina y techo
    box(1.6, 0.42, 0.05, glass, 0, 1.3, -0.79); [-0.94, 0.94].forEach((x) => box(0.04, 0.4, 0.9, glass, x, 1.32, -1.5));   // luna trasera y ventanillas
    box(1.9, 0.06, 2.4, dark, 0, 0.98, 0.55); [-0.93, 0.93].forEach((x) => { box(0.06, 0.4, 2.4, red, x, 1.15, 0.55); box(0.1, 0.05, 2.4, deep, x, 1.37, 0.55); });   // caja y sus barandas
    box(1.9, 0.4, 0.06, red, 0, 1.15, 1.75); box(1.5, 0.22, 0.02, deep, 0, 1.15, 1.79); box(0.3, 0.05, 0.04, chrome, 0, 1.28, 1.8);   // portón, su panel y el tirador
    [-0.82, 0.82].forEach((x) => box(0.14, 0.42, 0.04, toon(0xff5a3a), x, 0.72, 1.91)); box(0.42, 0.2, 0.03, white, 0, 0.66, 1.91);   // pilotos y matrícula
    box(2.0, 0.14, 0.14, chrome, 0, 0.34, 1.94); box(2.0, 0.14, 0.14, chrome, 0, 0.34, -2.74);   // parachoques
    [[-0.9, 1.1], [0.9, 1.1], [-0.9, -1.6], [0.9, -1.6]].forEach(([x, z]) => { wheel(0.42, x, z); box(0.12, 0.1, 1.05, deep, x * 1.04, 0.9, z); });   // ruedas y pasos de rueda
    box(0.3, 0.12, 0.05, toon(0xffe9a0, 0.6), -0.7, 0.7, -2.72); box(0.3, 0.12, 0.05, toon(0xffe9a0, 0.6), 0.7, 0.7, -2.72);
  } else if (kind === "bar" || kind === "table") {   // subirse a la barra o a una mesa
    const hgt = kind === "bar" ? 1.08 : 0.76; lift = hgt;
    box(kind === "bar" ? 2.6 : 1.4, 0.08, kind === "bar" ? 0.75 : 0.9, toon(0x6a4022), 0, hgt - 0.04, 0);
    if (kind === "bar") box(2.5, hgt - 0.08, 0.6, toon(0x3a2416), 0, (hgt - 0.08) / 2, -0.02); else [[-0.6, -0.38], [0.6, -0.38], [-0.6, 0.38], [0.6, 0.38]].forEach(([x, z]) => box(0.06, hgt - 0.08, 0.06, toon(0x4a2c18), x, (hgt - 0.08) / 2, z));
  } else if (kind === "chimney") {   // atascado en la chimenea (23-12-2026): columna de ladrillo hasta la cintura que le tapa las piernas
    lift = 0; const brick = toon(0xa8442e), mortar = toon(0xd8c8b0), cap = toon(0x5a5a62);
    box(0.92, 1.0, 0.92, brick, 0, 0.5, 0); for (let r = 0; r < 5; r++) box(0.94, 0.025, 0.94, mortar, 0, 0.18 + r * 0.19, 0);
    for (let r = 0; r < 5; r++) for (const sx of [-0.23, 0.23]) box(0.025, 0.17, 0.95, mortar, sx + (r % 2 ? 0.23 : 0), 0.27 + r * 0.19, 0);
    box(1.08, 0.12, 1.08, cap, 0, 1.04, 0); const soot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), toon(0x3a3a40)); soot.position.set(0.28, 1.15, 0.3); soot.scale.set(1, 0.6, 1); g.add(soot);
  } else if (kind === "trashcan") {   // metido en su cubo de basura (24-12-2026): cubo de chapa con aros hasta la cintura, asas y la tapa apoyada detrás
    lift = 0; const tin = toon(0x9aa4b2), rim = toon(0x6e7886), lid = toon(0xb4bcc8);
    const cyl = (a: number, b: number, h: number, m: THREE.Material, x: number, y: number, z: number, open = false) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, 28, 1, open), m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
    const wall = toon(0x9aa4b2); wall.side = THREE.DoubleSide; cyl(0.56, 0.47, 0.92, wall, 0, 0.46, 0, true); cyl(0.5, 0.5, 0.02, toon(0x2a2a30), 0, 0.86, 0); [0.2, 0.44, 0.68].forEach((y) => cyl(0.485 + y * 0.09, 0.48 + y * 0.09, 0.035, rim, 0, y, 0)); void tin;
    { const rr = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.035, 8, 32), rim); rr.rotation.x = Math.PI / 2; rr.position.y = 0.92; g.add(rr); }
    const l = cyl(0.6, 0.62, 0.06, lid, -0.78, 0.6, -0.3); l.rotation.set(0.25, 0, 1.25); const kn = cyl(0.07, 0.07, 0.08, rim, -0.85, 0.62, -0.3); kn.rotation.z = 1.25;
    [[0.3, 0.98, 0.34, 0xf2d23a], [-0.36, 0.97, 0.3, 0x3a9a4a], [0.05, 0.97, 0.46, 0xd6262e]].forEach(([x, y, z, c]) => { const q = box(0.17, 0.07, 0.1, toon(c), x, y, z); q.rotation.set(0.2, x * 3, 0.5); });
  } else if (kind === "clothes_belt") {   // la bola de ropa, de pie en la cinta de maletas con las demás a los lados (25-12-2026, «You come out on the belt»): se mueve con él (`move`)
    const H = 0.34, st = 0xaeb4be, q = new THREE.Group(); q.position.y = H; g.add(q); lift = 0.4 + H; clothesBall(q, toon, true); box(9.6, H - 0.06, 1.2, toon(st), 0, (H - 0.06) / 2, 0.05); box(9.6, 0.06, 1.24, toon(0x23262e), 0, H - 0.03, 0.05); for (let i = 0; i < 30; i++) box(0.035, 0.012, 1.16, toon(0x4a4f5c), -4.6 + i * 0.32, H + 0.003, 0.05); for (let i = 0; i < 24; i++) box(0.2, 0.07, 0.012, toon(i % 2 ? 0x23262e : 0xffc83a), -4.6 + i * 0.4, H - 0.16, 0.656);
    [[-1.42, 0x2a6ad6, 0.62, 0.8], [1.45, 0xd6262e, 0.66, 0.74], [2.35, 0x3a9a4a, 0.6, 0.9], [-2.3, 0xffb02a, 0.64, 0.7], [3.3, 0x8a4ac8, 0.6, 0.8], [-3.2, 0x2ab8b8, 0.6, 0.82]].forEach(([x, c, w, h], i) => { const b = new THREE.Group(); b.position.set(x, H, 0.02); b.rotation.y = i % 2 ? 0.14 : -0.12; g.add(b); const add = (bw: number, bh: number, bd: number, col: number, bx: number, by: number, bz: number) => b.add(box(bw, bh, bd, toon(col), bx, by, bz));
      add(w, h, 0.32, c, 0, h / 2, 0); [-0.22, 0.22].forEach((d) => add(0.05, h + 0.01, 0.335, 0x23262e, d * w, h / 2, 0)); add(0.26, 0.04, 0.06, 0x23262e, 0, h + 0.05, 0); [-0.1, 0.1].forEach((d) => add(0.03, 0.06, 0.04, 0x23262e, d, h + 0.02, 0)); });
  } else if (kind === "clothes_car") {   // la bola de ropa embutida en un descapotable (25-12-2026)
    lift = 0.4 + 0.22; const q = new THREE.Group(); q.position.y = 0.22; g.add(q); clothesBall(q, toon, true, false); openCar(g, toon);
  } else if (kind === "car") {   // conduce él su descapotable (26-12-2026: «you drive home» era él de pie con un volante en la mano): sentado, de medio cuerpo para arriba
    lift = -0.14; const q = new THREE.Group(); q.position.x = -0.62; q.scale.setScalar(CAR_K); g.add(q); openCar(q, toon); g.userData.spray = q.userData.spray; { const u = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.3, 1.25), dark); u.position.set(-0.1, 0.17, 0); g.add(u); }   // los bajos: tapan sus zapatos
  } else if (kind === "clothes" || kind === "clothes_big") {   // toda la ropa puesta (25-12-2026): una bola de jerséis y abrigos con su cabeza encima
    lift = kind === "clothes" ? 0.02 : 0.4; clothesBall(g, toon, kind === "clothes_big");
  } else if (kind === "jetski") {   // moto de agua de pie (23-12-2026, el regalo de la abuela): casco amarillo y blanco, manillar, y hielo que sale disparado detrás
    lift = 0.33; const yel = toon(0xffc21a), wht = toon(0xf4f4f2); g.scale.setScalar(0.68);
    const ball = (r: number, m: THREE.Material, x: number, y: number, z: number, sx: number, sy: number, sz: number) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 14), m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; g.add(o); return o; };
    // CASCO CON FORMA DE MOTO DE AGUA (23-12-2026, vista previa de «la abuela en moto de agua»: tres elipses planas se leían como un huevo
    // frito o una pulidora). Quilla blanca con la proa en punta y levantada, cubierta amarilla, capó alto delante, parabrisas, asiento
    // detrás de él, franjas rojas a los lados y tobera atrás.
    ball(1, wht, 0, 0.24, -0.12, 0.5, 0.26, 1.12);
    { const bow = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.0, 20), wht); bow.rotation.x = Math.PI / 2 - 0.16; bow.position.set(0, 0.32, 1.2); bow.scale.set(1, 1, 0.5); bow.castShadow = true; g.add(bow);
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.85, 20), yel); nose.rotation.x = Math.PI / 2 - 0.2; nose.position.set(0, 0.47, 1.1); nose.scale.set(1, 1, 0.45); g.add(nose); }
    ball(1, yel, 0, 0.44, 0.0, 0.43, 0.2, 1.0);
    ball(1, yel, 0, 0.68, 0.66, 0.31, 0.3, 0.52);   // capó
    { const ws = box(0.42, 0.26, 0.04, toon(0x24384c), 0, 1.0, 0.7); ws.rotation.x = -0.5; }   // parabrisas
    box(0.3, 0.16, 0.5, dark, 0, 0.64, -0.6); box(0.32, 0.14, 0.14, dark, 0, 0.7, -0.84);   // asiento y su respaldo
    [-1, 1].forEach((sx) => { const st = box(0.03, 0.11, 1.7, red, sx * 0.45, 0.36, 0.0); void st; });   // franjas
    box(0.22, 0.12, 0.12, dark, 0, 0.3, -1.1);   // tobera
    box(0.5, 0.06, 1.0, dark, 0, 0.5, -0.15);   // plataforma para ir de pie (él va en el centro)
    const col = box(0.1, 0.95, 0.1, dark, 0, 1.22, 0.5); col.rotation.x = -0.22;
    box(0.78, 0.06, 0.06, dark, 0, 1.68, 0.4); box(0.11, 0.11, 0.11, red, -0.4, 1.68, 0.4); box(0.11, 0.11, 0.11, red, 0.4, 1.68, 0.4);   // manillar a la altura de sus manos
    const spray = [...Array(10)].map((_, i) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.07 + 0.03 * (i % 3), 0), toon(0xdff2ff)); g.add(m); return m; });
    wheels.length = 0; const upd = (d: number) => spray.forEach((m, i) => { const u = (d * 0.9 + i / 10) % 1; m.position.set(0.45 * Math.sin(i * 2.3) * (0.4 + u), 0.15 + 0.7 * u - 0.9 * u * u, -1.3 - 1.4 * u); m.scale.setScalar(1 - u * 0.7); });
    upd(0); (g.userData as { spray?: (d: number) => void }).spray = upd;
  } else {   // golf
    // COCHE DE GOLF (23-12-2026, hoja de vehículos: un cubo blanco con cuatro palos y una tapa). Morro en cuña con faros, suelo, asiento
    // verde con respaldo, volante, parabrisas, techo sobre cuatro postes, ruedas con guardabarros y la bolsa de palos detrás.
    lift = 0.22; const glass = new THREE.MeshToonMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.1 }), tan = toon(0x8a5a2e);
    box(1.0, 0.3, 1.7, white, 0, 0.42, 0); const nose = box(0.92, 0.26, 0.5, white, 0, 0.56, 0.86); nose.rotation.x = 0.42;
    box(0.98, 0.08, 0.07, dark, 0, 0.3, 0.9); [-0.3, 0.3].forEach((x) => box(0.16, 0.09, 0.04, toon(0xffe9a0), x, 0.5, 1.05));   // parachoques y faros
    box(0.9, 0.14, 0.42, green, 0, 0.68, -0.42); box(0.9, 0.42, 0.1, green, 0, 0.95, -0.64);   // asiento y respaldo
    box(0.98, 0.14, 0.42, white, 0, 0.62, -0.92);   // repisa trasera
    { const bag = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.12, 0.72, 14), tan); bag.position.set(0.27, 1.02, -0.95); bag.rotation.x = -0.12; bag.castShadow = true; g.add(bag);
      [[-0.05, 0.0], [0.05, 0.03], [0.0, -0.05]].forEach(([dx, dz], i) => { box(0.02, 0.36, 0.02, metal, 0.27 + dx, 1.5 + i * 0.03, -1.0 + dz); box(0.07, 0.045, 0.03, metal, 0.29 + dx, 1.69 + i * 0.03, -1.0 + dz); }); }
    const roofY = lift + 1.78;   // por encima de la gorra de quien va de pie
    box(1.08, 0.07, 1.6, white, 0, roofY, -0.05); box(1.1, 0.03, 1.62, green, 0, roofY - 0.05, -0.05);
    [[-0.47, 0.66], [0.47, 0.66], [-0.47, -0.72], [0.47, -0.72]].forEach(([x, z]) => box(0.04, roofY - 0.56, 0.04, dark, x, (roofY + 0.56) / 2, z));
    box(0.9, 0.62, 0.02, glass, 0, roofY - 0.36, 0.67);   // parabrisas
    { const colm = box(0.03, 0.42, 0.03, dark, -0.22, 0.86, 0.52); colm.rotation.x = -0.6; const sw = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 8, 18), dark); sw.position.set(-0.22, 1.04, 0.4); sw.rotation.x = -0.95; g.add(sw); }
    [[-0.5, 0.6], [0.5, 0.6], [-0.5, -0.6], [0.5, -0.6]].forEach(([x, z]) => { wheel(0.2, x, z); box(0.14, 0.05, 0.5, dark, x, 0.43, z); });
  }
  if (has("cel_look")) castMaterials(g, new Set());   // va con él en primer plano: su misma luz y su misma línea
  const climb = kind === "truck" || kind === "bar" || kind === "table";   // subirse: sube en 0,5 s al empezar el beat
  return { lift, climb, g, update(on: boolean, X: number, Z: number, heading: number, dist: number) {
    g.visible = on; if (!on) return; g.position.set(X, 0, Z); g.rotation.y = kind === "jetski" ? heading : heading;   // la moto de agua siempre de perfil: así se lee
    wheels.forEach((w) => { w.rotation.x = dist / 0.12; }); (g.userData as { spray?: (d: number) => void }).spray?.(dist);
  } };
}

// ======================= Tercera tanda (Luis, 19-12-2026 19:35: «sigue con mejoras») =======================
/** Posición de la cabeza en el mundo (para estrellas, símbolos…). */
export function headWorld(root: THREE.Object3D): THREE.Vector3 | null {
  const head = memo(root, "head", () => { let h: THREE.Object3D | null = null; root.traverse((o) => { if (!h && o.userData.head) h = o; }); return h as THREE.Object3D | null; });
  if (!head) return null; head.updateWorldMatrix(true, false);
  // solo lo que se ve y sin sombreros (24-12-2026): `setFromObject` cuenta también lo invisible, así que en cuanto un vídeo usaba un sombrero, los ocho
  // que se construyen contaban en todos los planos siguientes y los signos, el sudor y las estrellas subían detrás del titular
  const box = headBox(head); return new THREE.Vector3((box.min.x + box.max.x) / 2, box.max.y, (box.min.z + box.max.z) / 2);
}
function starGeo() { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.035 : 0.08; (i ? s.lineTo : s.moveTo).call(s, Math.cos(a) * r, -Math.sin(a) * r); } return new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }); }

/** Estrellas que dan vueltas sobre la cabeza (mareado): tras caerse, aplastarse o tumbado. */
export function buildDizzy(scene: THREE.Scene) {
  const g = new THREE.Group(); g.visible = false; g.userData.air = true; scene.add(g);
  const geo = starGeo(), m = toon(0xffd23a, 0.5); const stars = [...Array(5)].map(() => { const s = new THREE.Mesh(geo, m); g.add(s); return s; });
  return { update(on: boolean, p: THREE.Vector3 | null, t: number) {
    g.visible = on && !!p; if (!g.visible || !p) return; g.position.set(p.x, p.y + 0.12, p.z);
    stars.forEach((s, i) => { const a = t * 5 + (i * Math.PI * 2) / 5; s.position.set(Math.cos(a) * 0.32, 0.05 * Math.sin(a * 2), Math.sin(a) * 0.32); s.rotation.set(0, -a, 0); });
  } };
}
/** Tumbado a gusto (contento, chulo, aburrido, colocado) o durmiendo no se ven estrellas: son del que se ha dado un golpe (24-12-2026). */
const COMFY = new Set(["happy", "smug", "bored", "love", "stoned", "neutral", "cry", "sad", "scared", "angry"]);   // ni en la rabieta ni en el ovillo (25-12-2026)
export const dizzyOn = (pose: string, take: string | undefined, bt: number, mood = "", asleep = false) =>
  (pose === "fall" && bt > 0.9 && !has("clean_frame")) || (pose === "lie" && !asleep && !COMFY.has(mood)) || (take === "flat" && bt > 0.75 && bt < 2.5);

/** Lo que se dibuja DESPUÉS de la tinta (24-12-2026): los signos y la estrella de golpe no dejan huella de profundidad, así que las líneas de tinta de
 *  lo que hay detrás (ladrillos, guirnaldas) les pasaban por encima. Van en su capa y se pintan al final, sobre la imagen terminada. */
export const OVER_INK = 30;
export function overInk(scene: THREE.Scene, o: THREE.Object3D) { o.layers.set(OVER_INK); (scene.userData.sobre ??= []).push(o); }

/** Símbolos de dibujos que saltan sobre la cabeza al empezar el beat: «!» (susto), «?» (confuso), «#@!» (enfado), «♥» (amor). Dibujados a mano
 *  (24-12-2026: eran letras de Arial con un borde blanco cuadrado): relleno vivo, brillo, tinta gruesa y halo blanco. */
const EMA: Record<string, [string, string]> = { shock: ["!", "#ff3b30"], scared: ["!!", "#ff3b30"], confused: ["?", "#37a6ff"], angry: ["#@!", "#ff5a1f"], love: ["♥", "#ff3a7a"] };
/** El borde del signo: con tinta como todo lo demás. El halo blanco de fuera era de pegatina, y en pantalla limpia sobra (26-12-2026). */
const HALO = (): [number, string][] => (has("clean_frame") ? [[24, "#14141a"]] : [[46, "#ffffff"], [26, "#14141a"]]);
function drawSign(c: CanvasRenderingContext2D, txt: string, col: string) {
  c.lineJoin = "round"; c.lineCap = "round"; const both = (path: () => void) => { for (const [w, k] of HALO()) { c.lineWidth = w; c.strokeStyle = k; path(); c.stroke(); } c.fillStyle = col; path(); c.fill(); };
  if (txt[0] === "!") {   // cuña que se estrecha hacia abajo y su punto; dos, abiertas en «V»
    const one = (x: number, a: number, k: number) => { c.save(); c.translate(x, 128); c.rotate(a); c.scale(k, k);
      both(() => { c.beginPath(); c.moveTo(-27, -92); c.quadraticCurveTo(0, -106, 27, -92); c.lineTo(13, 34); c.quadraticCurveTo(0, 44, -13, 34); c.closePath(); }); both(() => { c.beginPath(); c.arc(0, 78, 19, 0, Math.PI * 2); });
      c.fillStyle = "rgba(255,255,255,.62)"; c.beginPath(); c.moveTo(-16, -84); c.lineTo(-6, -88); c.lineTo(-5, 6); c.lineTo(-9, 6); c.closePath(); c.fill(); c.restore(); };
    if (txt.length > 1) { one(88, -0.13, 0.86); one(170, 0.15, 0.86); } else one(128, 0.1, 1);
  } else if (txt === "♥") { both(() => { c.beginPath(); c.moveTo(128, 206); c.bezierCurveTo(20, 132, 40, 44, 92, 48); c.bezierCurveTo(114, 50, 126, 68, 128, 84); c.bezierCurveTo(130, 68, 142, 50, 164, 48); c.bezierCurveTo(216, 44, 236, 132, 128, 206); c.closePath(); });
    c.fillStyle = "rgba(255,255,255,.7)"; c.beginPath(); c.ellipse(82, 84, 13, 21, 0.6, 0, Math.PI * 2); c.fill();
  } else { c.save(); c.translate(128, 132); c.rotate(-0.08); let fs = 190; c.font = `900 ${fs}px Montserrat, Arial`; const w = c.measureText(txt).width || 100; if (w > 184) { fs *= 184 / w; c.font = `900 ${fs}px Montserrat, Arial`; } c.textAlign = "center"; c.textBaseline = "middle";
    for (const [lw, k] of HALO()) { c.lineWidth = lw * Math.min(1, fs / 130); c.strokeStyle = k; c.strokeText(txt, 0, 0); } c.fillStyle = col; c.fillText(txt, 0, 0); c.restore(); }
}
export function buildEmanata(scene: THREE.Scene, hide: Set<THREE.Material>) {
  const sprites: Record<string, THREE.Sprite> = {};
  Object.entries(EMA).forEach(([k, [txt, col]]) => {
    const cv = document.createElement("canvas"); cv.width = cv.height = 256; const c = cv.getContext("2d")!; drawSign(c, txt, col);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({ map: tex, depthTest: false, toneMapped: false }); hide.add(mat);
    const s = new THREE.Sprite(mat); s.visible = false; s.userData.air = true; s.renderOrder = 10; scene.add(s); overInk(scene, s); sprites[k] = s;
  });
  return { update(mood: string | undefined, p: THREE.Vector3 | null, bt: number, side: number) {
    Object.entries(sprites).forEach(([k, s]) => {
      s.visible = !!p && k === mood && bt < 1.1; if (!s.visible || !p) return;
      const sp = popScale(bt * 1.4), out = bt > 0.85 ? Math.max(0, 1 - (bt - 0.85) / 0.25) : 1;
      s.position.set(p.x + side * 0.54, p.y - 0.32 + 0.1 * sp, p.z + 0.1); s.scale.setScalar(EMA_SIZE(k) * sp * out);   // al lado de la cabeza (24-12-2026): encima caía detrás del titular y se leía «#I FLY IN»
    });
  },
  /** Con la cámara ya puesta: el signo que asomaba cortado por el borde se arrima a la cabeza lo justo para caber (24-12-2026, el «?» de la cena con la suegra); en el primer plano ocupa como mucho EMA_MAX (25-12-2026) y
   *  no tapa su cara ni la de otro (26-12-2026: el corazón de Earl, encima de la cara de su otra madre): si de un lado no cabe, sale del otro, y si tampoco, no sale.
   *  Se decide con su TAMAÑO FINAL, no con el que tiene mientras sale, y encoge poco a poco donde deja de caber: decidido fotograma a fotograma parpadeaba (el corazón salía un solo fotograma; el «#@!», dos sí y tres no). */
  fit(cam: THREE.Camera, head?: THREE.Vector3 | null, faces: THREE.Vector3[] = [], mid = head?.x ?? 0, words: [number, number, number, number][] = [] /* lo que pone en el sitio, en pantalla (−1 a 1): el corazón encima de «NORTH POLE» dejaba «♥RTH POLE» (27-12-2026) */) {
    const gone = !!head && Math.abs(EM_V.copy(head).project(cam).x) > 0.95;   // en el primer plano del otro, el signo de quien no sale tampoco (salía un «?» gigante cortado)
    Object.entries(sprites).forEach(([k, s]) => { if (!s.visible) return; if (gone) { s.visible = false; return; }
      const { y, z } = s.position, x0 = s.position.x, at = (x: number) => EM_V.set(x, y, z).project(cam).x; let h = EMA_SIZE(k) * (k === "love" || k === "angry" ? 0.45 : 0.37); const w0 = at(x0 + h) - at(x0 - h); if (w0 < 0.01) return;
      const near = w0 > EMA_MAX, f = near ? EMA_MAX / w0 : 1, perM = w0 / (2 * h); h *= f; s.scale.multiplyScalar(f);
      const a = at(x0 - h), b = at(x0 + h), x1 = x0 + (a < -0.97 ? -0.97 - a : b > 0.97 ? 0.97 - b : 0) / perM;   // arrimado por el borde
      const F = faces.map((v) => { const fx = EM_V.copy(v).project(cam).x, fy = EM_V.y; return [fx, fy, Math.abs(EM_V.set(v.x + 0.27, v.y, v.z).project(cam).x - fx)]; });
      const room = (x: number, edge: boolean) => { const sx = at(x), sy = EM_V.y, r = h * perM * 0.82; let m = head ? Math.abs(x - mid) - 0.24 - h : 1; if (edge) m = Math.min(m, (0.97 - Math.abs(sx)) / perM - h);
        F.forEach(([fx, fy, q]) => { m = Math.min(m, Math.max(Math.abs(fx - sx) - q - r, Math.abs(fy - sy) * (16 / 9) - q - r) / perM); }); return Math.min(1, Math.max(0, 1 + m / 0.06)); };   // 1 = cabe entero; 0 = se mete 6 cm o más
      let q = room(x1, false), x = x1; if (q < 0.3 && head) { const x2 = mid + (Math.sign(mid - x0) || 1) * Math.max(0.54, Math.abs(x0 - mid)), q2 = room(x2, true); if (q2 > q + 0.4) { q = q2; x = x2; } }   // solo si de verdad no cabe: cambiar de lado a mitad del gesto se ve más que un signo algo más pequeño
      const over = (u: number) => { const sx = at(u), sy = EM_V.y, r = h * perM * 0.75, v = r * 9 / 16; return words.some(([l, d, e, w]) => sx + r > l && sx - r < e && sy + v > d && sy - v < w); };
      if (head && words.length && over(x)) { const x2 = mid + (Math.sign(mid - x) || 1) * Math.max(0.54, Math.abs(x - mid)); if (!over(x2) && room(x2, true) > 0.9) { q = room(x2, true); x = x2; } else q = 0; }   // y si del otro lado hay alguien, sin signo: el chiste es lo que pone
      s.position.x = x; s.scale.multiplyScalar(q); s.visible = q > 0.12; }); } };
}
/** Las caras de los demás que se ven en el sitio (figurantes, la vecina en la puerta…), en el mundo. `own`: el dueño del signo. */
export function otherFaces(s: THREE.Object3D, own?: THREE.Object3D): THREE.Vector3[] {
  type Eyes = { eyes?: number[][] }; const had = s.userData.faceMeshes as { n: number; L: THREE.Object3D[] } | undefined; let L = had?.L; if (!L || had!.n !== s.children.length) { L = []; const M = L; s.traverse((o) => { if (((o as THREE.Mesh).geometry?.userData?.face as Eyes | undefined)?.eyes) M.push(o); }); s.userData.faceMeshes = { n: s.children.length, L }; }
  return L.filter((o) => { for (let q: THREE.Object3D | null = o; q && q !== s; q = q.parent) if (!q.visible || q === own) return false; return true; }).map((o) => { const E = ((o as THREE.Mesh).geometry.userData.face as Eyes).eyes!; return o.localToWorld(new THREE.Vector3((E[0][0] + E[1][0]) / 2, (E[0][1] + E[1][1]) / 2, (E[0][2] + E[1][2]) / 2)); });
}
const EM_V = new THREE.Vector3(), EMA_SIZE = (k: string) => (k === "angry" || k === "scared" ? 0.62 : 0.54), EMA_MAX = 0.5;   // ancho del signo en pantalla (de −1 a 1)

/** ¡ZAS! Estrella de golpe de tebeo (24-12-2026): sale donde da algo que se lanza o un puñetazo, 0,26 s. Amarilla con el centro blanco y el
 *  borde de tinta, como las de los dibujos; antes el objeto llegaba al otro y no pasaba nada en pantalla. */
export const POW_S = 0.26;
export function buildPow(scene: THREE.Scene, hide: Set<THREE.Material>) {
  const cv = document.createElement("canvas"); cv.width = cv.height = 256; const c = cv.getContext("2d")!;
  const star = (R: number, r: number, col: string, line: number) => { c.beginPath(); for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, q = i % 2 ? r : R * (0.82 + 0.18 * rnd(i, 3)); c[i ? "lineTo" : "moveTo"](128 + Math.cos(a) * q, 128 + Math.sin(a) * q); } c.closePath(); c.fillStyle = col; c.fill(); if (line) { c.lineWidth = line; c.lineJoin = "round"; c.strokeStyle = "#14141a"; c.stroke(); } };
  star(118, 74, "#ffd23a", 9); star(70, 42, "#ffffff", 0);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; const mat = new THREE.SpriteMaterial({ map: tex, depthTest: false, toneMapped: false }); hide.add(mat);
  const s = new THREE.Sprite(mat); s.visible = false; s.userData.air = true; s.renderOrder = 11; scene.add(s); overInk(scene, s);
  return { update(p: THREE.Vector3 | null, u: number) { s.visible = !!p && u >= 0 && u < POW_S; if (!s.visible || !p) return; const v = u / POW_S; s.position.copy(p); mat.rotation = 0.35 * v; s.scale.setScalar(0.95 * (v < 0.3 ? 0.55 + 0.45 * (v / 0.3) : v < 0.65 ? 1 : 1 - (v - 0.65) / 0.35 * 0.85)); } };
}

/** Grieta en el suelo al caer o aplastarse (marca plana bajo el personaje). */
export function buildCrack(scene: THREE.Scene, hide: Set<THREE.Material>) {
  const cv = document.createElement("canvas"); cv.width = cv.height = 256; const c = cv.getContext("2d")!;
  c.strokeStyle = "rgba(25,18,14,0.85)"; c.lineCap = "round";
  for (let i = 0; i < 9; i++) { let x = 128, y = 128, a = (i / 9) * Math.PI * 2 + rnd(i, 1) * 0.5; c.lineWidth = 7; c.beginPath(); c.moveTo(x, y);
    for (let j = 0; j < 5; j++) { a += (rnd(i, j + 2) - 0.5) * 0.9; x += Math.cos(a) * 22; y += Math.sin(a) * 22; c.lineTo(x, y); c.lineWidth = 7 - j; } c.stroke(); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); hide.add(mat);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), mat); m.rotation.x = -Math.PI / 2; m.visible = false; m.userData.air = true; scene.add(m);
  return { update(on: boolean, X: number, Z: number, u: number) {
    m.visible = on && u >= 0; if (!m.visible) return; m.position.set(X, 0.012, Z); m.scale.setScalar(Math.min(1, 0.3 + u / 0.08));
  } };
}
export function crackAt(pose: string, take: string | undefined, bt: number, hit = FALL_AT): number {
  if (take === "flat") return bt - 0.06;
  if (pose === "fall") return bt - hit;
  return -1;
}

/** Fuegos artificiales en el cielo (campo del beat `fx: "fireworks"`): 5 palmeras de colores detrás del protagonista. */
export const FIREWORK_TIMES = [0.1, 0.55, 0.9, 1.35, 1.8];
function dotTex() { const cv = document.createElement("canvas"); cv.width = cv.height = 64; const c = cv.getContext("2d")!; const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,255,255,0.9)"); gr.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv); }
export function buildFireworks(scene: THREE.Scene, hide: Set<THREE.Material>) {
  if (has("cel_look")) return fireworks(scene, FIREWORK_TIMES);   // dibujados (CelFx.ts)
  const dot = dotTex();
  const cols = [0xff3a5a, 0xffd23a, 0x3ad6ff, 0x7aff5a, 0xd27aff];
  const bursts = FIREWORK_TIMES.map((_, b) => {
    const n = 46, pos = new Float32Array(n * 3), dir = [...Array(n)].map((_, i) => new THREE.Vector3(rnd(i, b) - 0.5, rnd(i, b + 9) - 0.5, rnd(i, b + 17) - 0.5).normalize());
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color: cols[b % cols.length], map: dot, size: 1.1, fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }); hide.add(mat);
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.visible = false; pts.userData.air = true; scene.add(pts);
    return { pts, pos, dir, mat, geo, off: new THREE.Vector3((b % 2 ? 1 : -1) * (3 + 4 * rnd(b, 3)), 8 + 3 * rnd(b, 4), -16 - 4 * rnd(b, 5)) };
  });
  return { update(on: boolean, X: number, Z: number, bt: number) {
    bursts.forEach((q, b) => {
      const u = bt - FIREWORK_TIMES[b]; q.pts.visible = on && u > 0 && u < 1.6; if (!q.pts.visible) return;
      const k = 1 - Math.exp(-u * 4), r = 6.5 * k, fall = 0.9 * u * u;
      q.dir.forEach((d, i) => { q.pos[i * 3] = X + q.off.x + d.x * r; q.pos[i * 3 + 1] = q.off.y + d.y * r - fall; q.pos[i * 3 + 2] = Z + q.off.z + d.z * r; });
      q.geo.attributes.position.needsUpdate = true; q.mat.opacity = u < 1 ? 1 : 1 - (u - 1) / 0.6;
    });
  } };
}

/** Lanzar algo (pose `throw`): coge impulso con el brazo atrás, a los 0,35 s lo suelta y el objeto vuela en arco hacia el otro personaje o
 *  hacia un lado, girando. Devuelve la posición del objeto en vuelo. */
export const THROW_AT = 0.35;
/** LANZAR Y DAR (rehecho el 24-12-2026, vídeo real «Captain Leftovers»: la albóndiga subía por detrás del titular, tardaba 0,7 s en cruzar
 *  metro y medio y desaparecía al llegar, y el ladrón se cubría antes de que se la tirara). Ahora va casi recta y rápida, pasa por debajo del
 *  titular, da en el blanco, rebota y se queda en el suelo; quien la recibe reacciona al golpe (`throwHit`). */
export const throwDur = (from: THREE.Vector3, to: THREE.Vector3) => Math.min(0.7, Math.max(0.24, from.distanceTo(to) / 5.2));
export const throwHit = (sep: number) => THROW_AT + Math.min(0.7, Math.max(0.24, sep / 5.2));   // segundo del golpe con `sep` metros entre los dos
export function throwArc(from: THREE.Vector3, to: THREE.Vector3, bt: number, dur = throwDur(from, to), hit = false): THREE.Vector3 | null {
  const u = (bt - THROW_AT) / dur; if (u < 0) return null;
  if (u <= 1) { const p = from.clone().lerp(to, u); p.y += Math.sin(u * Math.PI) * Math.min(0.75, 0.05 + 0.17 * from.distanceTo(to)); return p; }
  if (!hit) return null;
  const s = bt - THROW_AT - dur, d = from.x > to.x ? 1 : -1, land = (1.3 + Math.sqrt(1.69 + 19.6 * Math.max(0, to.y - 0.12))) / 9.8, w = Math.min(s, land), b = s - land;   // rebota hacia quien la lanzó y cae
  return new THREE.Vector3(to.x + d * (0.42 * w + (b > 0 ? 0.14 * (1 - Math.exp(-b * 5)) : 0)), Math.max(0.12, b > 0 ? 0.12 + 0.12 * Math.abs(Math.sin(b * 11)) * Math.exp(-b * 6) : to.y + 1.3 * w - 4.9 * w * w), to.z + 0.32 * w);
}

// ======================= Cuarta tanda (Luis, 19-12-2026 19:46: «otras 10 mejoras y añadidos visuales») =======================
function glyphTex(txt: string, col: string, size = 128) {
  const cv = document.createElement("canvas"); cv.width = cv.height = size; fine(cv); const c = cv.getContext("2d")!;
  c.font = `900 ${size * 0.78}px Arial`; c.textAlign = "center"; c.textBaseline = "middle"; c.lineWidth = size * 0.09; c.lineJoin = "round"; c.strokeStyle = "#ffffff";   // sin esquinas redondas, al corazón le salía un rabo de aguja
  c.strokeText(txt, size / 2, size * 0.54); c.fillStyle = col; c.fillText(txt, size / 2, size * 0.54);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const sprite = (map: THREE.Texture, hide: Set<THREE.Material>, scene: THREE.Scene) => {
  const m = new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }); hide.add(m);
  const s = new THREE.Sprite(m); s.visible = false; s.userData.air = true; scene.add(s); return s;
};

const BELT = new THREE.Box3(), BELT_C = new THREE.Vector3();
/** 1. Bocadillo de pensamiento sobre la cabeza (`think: "TEXTO"` en la mascota): nube con burbujitas que sale con rebote. */
export function buildThink(scene: THREE.Scene, hide: Set<THREE.Material>, text: string) {
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = 360; fine(cv); const c = cv.getContext("2d")!;
  c.fillStyle = "#fff"; c.strokeStyle = "#1d1d22"; c.lineWidth = 10;
  const blobs = [[256, 150, 150, 105], [140, 150, 85, 75], [372, 150, 85, 75], [200, 95, 80, 60], [312, 95, 80, 60]];
  blobs.forEach(([x, y, rx, ry]) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.stroke(); });
  blobs.forEach(([x, y, rx, ry]) => { c.beginPath(); c.ellipse(x, y, rx - 5, ry - 5, 0, 0, Math.PI * 2); c.fill(); });
  [[150, 285, 26], [105, 330, 15]].forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.stroke(); });
  const words = text.toUpperCase().slice(0, 24).split(" "); const lines: string[] = []; let l = "";
  for (const w of words) { if ((l + " " + w).trim().length > 12) { lines.push(l.trim()); l = w; } else l += " " + w; } lines.push(l.trim());
  c.fillStyle = "#1d1d22"; c.textAlign = "center"; c.textBaseline = "middle"; const fs = lines.length > 1 ? 50 : 62; c.font = `900 ${fs}px Montserrat, Arial`;
  lines.slice(0, 2).forEach((ln, i) => c.fillText(ln, 256, 150 + (i - (Math.min(2, lines.length) - 1) / 2) * fs * 1.05));
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const s = sprite(t, hide, scene);
  return { s, update(p: THREE.Vector3 | null, bt: number, side: number) {
    s.visible = !!p; if (!p) return; const k = popScale(bt * 1.2);
    s.position.set(p.x + side * 0.62, p.y + 0.3, p.z + 0.15); s.scale.set(0.95 * k, 0.67 * k, 1);   /* nunca en negativo: el texto saldría al revés */
  } };
}

/** 2. Gotas de sudor que salen volando de la cabeza (solas con susto, pánico, huida o temblor). */
export function buildSweat(scene: THREE.Scene) {
  const g = new THREE.Group(); g.visible = false; g.userData.air = true; scene.add(g);
  const m = new THREE.MeshToonMaterial({ color: 0x9adcff, emissive: 0x2a9ae6, emissiveIntensity: 0.45 }), geo = dropGeo();
  const drops = [...Array(6)].map(() => { const d = new THREE.Mesh(geo, m); g.add(d); return d; });
  return { update(on: boolean, p: THREE.Vector3 | null, t: number) {
    g.visible = on && !!p; if (!g.visible || !p) return; g.position.copy(p);
    drops.forEach((d, i) => { const q = t * 1.8 + i / 6, u = q % 1, n = Math.floor(q), sd = i % 2 ? 1 : -1, a = 0.6 + 0.5 * rnd(i + n * 7, 3), vx = sd * 0.45 * a, vy = 0.35 - 1.2 * u;
      d.position.set(sd * 0.15 + vx * u, -0.05 + 0.35 * u - 0.6 * u * u, 0.12); d.rotation.z = Math.atan2(vx, -vy);   // la punta mira hacia atrás en su vuelo
      const k = u < 0.12 ? u / 0.12 : u > 0.85 ? (1 - u) / 0.15 : 1; d.scale.setScalar(Math.max(0.001, (0.11 + 0.05 * rnd(i + n * 3, 1)) * k)); });
  } };
}
export const sweatOn = (pose: string, mood: string) => mood === "scared" || pose === "panic" || pose === "shiver" || (pose === "run" && mood !== "happy");

/** 5. Explosión de dibujos (`fx: "boom"`): bola de fuego naranja que crece detrás, se vuelve humo negro y se va. */
export function buildBoom(scene: THREE.Scene) {
  const g = new THREE.Group(); g.visible = false; g.userData.air = true; scene.add(g);
  const cols = [0xffd23a, 0xff8a1a, 0xff3a1a], fire = cols.map((c) => bold(new THREE.MeshToonMaterial({ color: c, emissive: c, emissiveIntensity: has("cel_look") ? 0.25 : 0.8 }))), smoke = [0x4a4a52, 0x5c5c66].map((c) => bold(puffMat(c, 0.25)));
  const balls = [...Array(14)].map((_, i) => { const b = new THREE.Mesh(cloudShape(i), fire[i % 3]); g.add(b); b.userData.d = new THREE.Vector3(rnd(i, 1) - 0.5, rnd(i, 2) * 0.8 + 0.1, rnd(i, 3) - 0.5).multiplyScalar(2.4); return b; });
  return { update(on: boolean, X: number, Z: number, side: number, bt: number) {
    const u = bt - 0.15; g.visible = on && u >= 0 && u < 1.8; if (!g.visible) return; g.position.set(X + side * 1.4, 0, Z - 1.6);
    const k = 1 - Math.exp(-u * 7), fade = u < 1.0 ? 1 : Math.max(0, 1 - (u - 1.0) / 0.8);
    balls.forEach((b, i) => { const d = b.userData.d as THREE.Vector3; b.position.set(d.x * k, 0.6 + d.y * k + u * 0.7, d.z * k); b.rotation.z = (rnd(i, 7) - 0.5) * (1 + 1.6 * u);
      b.material = u > 0.32 + 0.05 * (i % 4) ? smoke[i % 2] : fire[i % 3]; b.scale.setScalar(Math.max(0.01, (0.45 + 1.25 * k) * Math.sqrt(fade) * (0.7 + 0.5 * rnd(i, 5)))); });
  } };
}
export const BOOM_AT = 0.15;

/** 6. Electrocutado (`fx: "zap"`): rayos azules en zigzag alrededor del cuerpo que cambian 15 veces por segundo. */
export function buildZap(scene: THREE.Scene, hide: Set<THREE.Material>, root?: THREE.Object3D) {
  if (has("cel_look") && root) {   // como en los dibujos: rayos amarillos y, a ratos, se le ven los huesos (2,5 veces por segundo: por debajo del límite de destellos)
    const B = bolts(scene), S = skeleton(scene, root), face: THREE.Object3D[] = []; root.traverse((o) => { const m = (o as THREE.Mesh).material as (THREE.Material & { isMeshBasicMaterial?: boolean }) | undefined; if (m?.isMeshBasicMaterial && m.side !== THREE.BackSide) face.push(o); }); ZAPPED.add(root);
    return { update(on: boolean, X: number, Z: number, t: number) { const bones = on && (t * 2.5) % 1 < 0.42; B.update(on, X, Z, t); S.update(bones); tintActor(root, bones ? "dark" : null); face.forEach((o) => { if (bones) { if (!o.userData.zapHid) { o.userData.zapHid = true; o.userData.zapV = o.visible; } o.visible = false; } else if (o.userData.zapHid) { o.visible = !!o.userData.zapV; o.userData.zapHid = false; } }); } };
  }
  const g = new THREE.Group(); g.visible = false; g.userData.air = true; scene.add(g);
  const mat = new THREE.LineBasicMaterial({ color: 0x9ae8ff, transparent: true, opacity: 0.95, toneMapped: false }); hide.add(mat);
  const lines = [...Array(9)].map(() => { const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(8 * 3), 3)); const l = new THREE.Line(geo, mat); g.add(l); return l; });
  return { update(on: boolean, X: number, Z: number, t: number) {
    g.visible = on; if (!on) return; g.position.set(X, 0, Z); const f = Math.floor(t * 15);
    lines.forEach((l, i) => { const a = l.geometry.attributes.position as THREE.BufferAttribute; let x = (rnd(i, f) - 0.5) * 0.9, y = 0.2 + rnd(i, f + 3) * 1.4, z = 0.25 + rnd(i, f + 5) * 0.2;
      for (let j = 0; j < 8; j++) { a.setXYZ(j, x, y, z); x += (rnd(i * 8 + j, f) - 0.5) * 0.28; y += (rnd(i * 8 + j, f + 1) - 0.4) * 0.22; z += (rnd(i * 8 + j, f + 2) - 0.5) * 0.08; } a.needsUpdate = true; });
  } };
}

/** Peste de dibujos (`fx: "stink"`, 21-12-2026, vídeo de la discoteca): líneas verdes onduladas que suben desde detrás de él, nubecillas
 *  verdes que se hinchan y se deshacen alrededor del culo y tres moscas que le dan vueltas con las alas batiendo. Las moscas van a
 *  la altura de la cadera y de la cabeza para que se vean en cualquier plano. Suena con un zumbido (sfx2: «stink»). */
function wispTex() {
  const cv = document.createElement("canvas"); cv.width = 96; cv.height = 256; const c = cv.getContext("2d")!;
  const path = () => { c.beginPath(); for (let y = 240; y >= 16; y -= 4) { const x = 48 + 22 * Math.sin((240 - y) / 34); if (y === 240) c.moveTo(x, y); else c.lineTo(x, y); } };
  c.lineCap = "round"; c.lineJoin = "round"; c.strokeStyle = "#2f4a12"; c.lineWidth = 22; path(); c.stroke();
  c.strokeStyle = "#9ad83a"; c.lineWidth = 12; path(); c.stroke();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
/** Pies en llamas (feetfire) o corriendo sobre el agua (splash) (24-12-2026, recreación del borracho que no para de correr): llamas que
 *  parpadean en los dos pies con humo detrás, o salpicaduras y una estela de espuma. Sigue al protagonista (X, Z). */
export function buildFeetFx(scene: THREE.Scene, hide: Set<THREE.Material>, kind: string) {
  const fire = kind === "feetfire", g = new THREE.Group(); g.userData.air = true; g.visible = false; scene.add(g);
  const M = (c: number) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
  if (fire) {   // en cada zapato, cinco lenguas de fuego que nacen de la suela y se van hacia atrás; detrás, humo
    const outer = [flameGeo(0.2), flameGeo(-0.16)], mo = [M(0xff4a12), M(0xff7a14)], mi = M(0xffd83a);
    const feet = [0, 1].map((f) => [...Array(5)].map((_, i) => { const q = new THREE.Group(); const a = new THREE.Mesh(outer[(i + f) % 2], mo[(i + f) % 2]), b = new THREE.Mesh(outer[(i + f) % 2], mi); b.scale.set(0.5, 0.6, 0.5); b.position.set(0, 0.01, 0.17); const b2 = b.clone(); b2.position.z = -0.17; q.add(a, b, b2); g.add(q); return q; }));
    const smM = puffMat(0x6a6a72, 0.3), smoke = [...Array(6)].map((_, i) => { const m = new THREE.Mesh(cloudShape(i), smM); g.add(m); return m; });
    return { update(on: boolean, X: number, Z: number, t: number, heading = 0, soles?: THREE.Vector3[], v = 0) {
      g.visible = on; if (!on) return; const sx = Math.sin(heading), sz = Math.cos(heading);
      feet.forEach((tongues, f) => { const o = soles?.[f] ?? new THREE.Vector3(X + (f ? 0.14 : -0.14) * sz, 0.05, Z - (f ? 0.14 : -0.14) * sx);
        tongues.forEach((q, i) => { const ph = (t * 3.1 + i / 5 + f * 0.37) % 1, k = Math.sin(Math.PI * Math.min(1, ph * 1.15 + 0.08)), back = 0.06 + (0.1 + 0.05 * v) * ph + 0.05 * i;
          q.position.set(o.x - sx * back + (rnd(i, f) - 0.5) * 0.12 * sz, Math.max(0.01, o.y - 0.03) + 0.05 * ph, o.z - sz * back - (rnd(i, f) - 0.5) * 0.12 * sx);
          const h = (0.34 + 0.2 * rnd(i, f + 4)) * (0.45 + 0.65 * k) * (1 + 0.12 * Math.sin(t * 31 + i * 2 + f)); q.scale.set(0.36 * (0.6 + 0.5 * k), Math.max(0.02, h), 0.36 * (0.6 + 0.5 * k)); q.visible = k > 0.06;
          q.rotation.set(0, heading + Math.PI / 2, 0, "YXZ"); q.rotation.z = (0.25 + 0.16 * Math.min(3, v)) * (0.5 + 0.7 * ph); }); });   // la punta, hacia atrás
      smoke.forEach((m, i) => { const q = t * 1.5 + i / 6, u = q % 1, age = u / 1.5, n = Math.floor(q) + i * 5; m.position.set(X - sx * (0.35 + v * age) + (rnd(n, 2) - 0.5) * 0.25 * sz, 0.35 + 0.75 * u, Z - sz * (0.35 + v * age) - (rnd(n, 2) - 0.5) * 0.25 * sx);
        m.rotation.set(0, heading + Math.PI / 2, 0.7 * (rnd(n, 4) - 0.5)); m.scale.setScalar(Math.max(0.01, 0.42 * puffScale(u) * (0.7 + 0.5 * rnd(n, 6)))); });
    } };
  }
  // salpicaduras: cada pisada levanta una corona de gotas y deja una mancha de espuma detrás
  const wm = [0xe9f8ff, 0x9fdcff].map((c) => new THREE.MeshToonMaterial({ color: c, emissive: c, emissiveIntensity: 0.35 })), foamM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false }); hide.add(foamM);
  const dg = dropGeo(), N = 9, crowns = [0, 1, 2].map(() => [...Array(N)].map((_, i) => { const m = new THREE.Mesh(dg, wm[i % 2]); g.add(m); return m; })), rg = new THREE.RingGeometry(0.62, 1, 28), foam = crowns.map(() => { const m = new THREE.Mesh(rg, foamM); m.rotation.x = -Math.PI / 2; g.add(m); return m; });
  const cel = has("cel_look"), waterM = new THREE.MeshToonMaterial({ color: 0x7fd2f7, emissive: 0x7fd2f7, emissiveIntensity: 0.25, side: THREE.DoubleSide }); if (cel) { waterM.defines = { ...(waterM.defines ?? {}), CEL_EXTRA: "" }; wm.forEach((m) => { m.defines = { ...(m.defines ?? {}), CEL_EXTRA: "" }; }); }
  const rise = cel ? crowns.map((_, j) => { const m = new THREE.Mesh(crownGeo(8 + (j % 2), 3 + j * 5), waterM); m.castShadow = false; g.add(m); return m; }) : [];
  return { update(on: boolean, X: number, Z: number, t: number, heading = 0, soles?: THREE.Vector3[], v = 0) {
    void soles; g.visible = on; if (!on) return; const p = cel ? 0.27 : 0.2, sx = Math.sin(heading), sz = Math.cos(heading);
    crowns.forEach((c, j) => { const n = Math.floor(t / p) - j, age = t - n * p, side = n % 2 ? 0.13 : -0.13, bx = X - sx * v * age + side * sz, bz = Z - sz * v * age - side * sx;
      c.forEach((m, i) => { const a = (i / N) * Math.PI * 2 + n, vy = 2.3 + 1.2 * rnd(i, n), vr = 0.7 + 0.6 * rnd(i, n + 3), y = 0.03 + vy * age - 6.5 * age * age; m.visible = y > 0; if (!m.visible) return;
        m.position.set(bx + Math.cos(a) * (0.1 + vr * age), y, bz + Math.sin(a) * (0.1 + vr * age)); m.rotation.set(0, -a, 0, "YXZ"); m.rotation.z = Math.PI - Math.atan2(vr, vy - 13 * age); m.scale.setScalar(0.14 * (0.7 + 0.6 * rnd(i, n + 5))); });
      if (rise[j]) { const u = age / 0.5, h = u < 1 ? Math.sin(Math.PI * Math.min(1, 0.12 + 0.92 * u)) : 0, r = 0.17 + 0.3 * Math.min(1, u * 1.15); rise[j].visible = h > 0.04; rise[j].position.set(bx, 0.01, bz); rise[j].scale.set(r, 0.46 * h, r); rise[j].rotation.y = n * 1.7; }   // la corona se levanta, se abre y cae
      foam[j].position.set(bx, 0.025 + 0.004 * j, bz); foam[j].scale.setScalar(0.12 + 0.75 * age); foam[j].visible = age < 0.6; });
  } };
}

/** SWAT por el techo (24-12-2026): boquete roto, cascotes que caen y cada agente baja por su cuerda, uno detrás de otro. */
export function buildBreach(scene: THREE.Scene) {
  const g = new THREE.Group(); g.userData.air = true; g.visible = false; scene.add(g);
  const M = (c: number) => new THREE.MeshToonMaterial({ color: c });
  const holes = [...Array(5)].map((_, i) => { const h = new THREE.Mesh(new THREE.CircleGeometry(0.62, 9), new THREE.MeshBasicMaterial({ color: 0x07070c, side: THREE.DoubleSide })); h.rotation.x = Math.PI / 2; h.rotation.z = i; g.add(h); return h; });
  const ropes = [...Array(5)].map(() => { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1, 6), M(0xe8d8a8)); g.add(r); return r; });
  const bits = [...Array(20)].map((_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.1 + (i % 3) * 0.06, 0.05, 0.1 + (i % 4) * 0.03), M(i % 3 ? 0xe8e4da : 0x8a6a4a)); g.add(m); return m; });
  return { update(on: boolean, who: THREE.Object3D[], X: number, Z: number, bt: number, h: number) {
    g.visible = on; if (!on) return;
    holes.forEach((m, i) => { const w = who[i]; m.visible = ropes[i].visible = !!w; if (!w) return;
      const u = Math.max(0, Math.min(1, (bt - 0.12 - i * 0.11) / 0.55)), y = (h - 0.4) * (1 - u * u * (3 - 2 * u)) + (u >= 1 ? 0.05 * Math.exp(-(bt - 0.67 - i * 0.11) * 8) : 0);
      w.position.y += y; const x = w.position.x, z = w.position.z - 0.12; m.position.set(x, h - 0.02, z);
      const lo = 0.35, len = h - lo; ropes[i].scale.y = len; ropes[i].position.set(x + 0.2, lo + len / 2, z); });
    bits.forEach((m, i) => { const w = who[i % Math.max(1, who.length)], a = i * 2.39, tt = Math.max(0, bt - (i % 6) * 0.05), y = h - 4.9 * tt * tt;
      m.position.set((w?.position.x ?? X) + Math.cos(a) * (0.3 + 0.35 * Math.min(tt, 0.8)), Math.max(0.03, y), (w?.position.z ?? Z) + Math.sin(a) * 0.4); m.rotation.set(y > 0.03 ? tt * 7 + i : 0, i, 0); });
  } };
}
/** Nube de polvo de dibujos (24-12-2026): bolas que ruedan alrededor de quien se queda atrás; las de delante, bajas, para no taparle la cara. */
export function buildDustCloud(scene: THREE.Scene, hide: Set<THREE.Material>) {
  const g = new THREE.Group(); g.userData.air = true; g.visible = false; scene.add(g); void hide;
  const mats = [0xe6cfa4, 0xd9bd8c, 0xefdcb8].map((c) => bold(puffMat(c)));
  const puffs = [...Array(16)].map((_, i) => { const m = new THREE.Mesh(cloudShape(i), mats[i % 3]); g.add(m); return m; });
  return { update(on: boolean, X: number, Z: number, t: number) { g.visible = on; if (!on) return; g.position.set(X, 0, Z);
    puffs.forEach((m, i) => { const a = i * 2.39996 + t * 0.3, front = Math.sin(a) > 0, ph = (t * 0.42 + i * 0.137) % 1, r = 0.75 + 0.8 * ph;
      m.position.set(Math.cos(a) * r * 1.4, (front ? 0.14 : 0.4) + ph * (front ? 0.22 : 1.4), Math.sin(a) * r * 0.8); m.rotation.z = 0.12 * Math.sin(t * 2 + i); m.scale.setScalar(Math.max(0.01, (front ? 0.95 : 1.4) * Math.sin(Math.PI * ph))); }); } };
}

export function buildStink(scene: THREE.Scene, hide: Set<THREE.Material>) {
  const tex = wispTex(), ws = [...Array(7)].map(() => sprite(tex, hide, scene));
  const pm = new THREE.MeshBasicMaterial({ color: 0x9ad83a, transparent: true, opacity: 0.22, depthWrite: false, toneMapped: false }); hide.add(pm);
  const CEL = has("cel_look"), gm = puffMat(0xa9d64a, 0.34), puffs = [...Array(6)].map((_, i) => { const m = CEL ? new THREE.Mesh(cloudShape(i), gm) : new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), pm); m.visible = false; m.userData.air = true; scene.add(m); return m; });
  const fb = new THREE.MeshBasicMaterial({ color: 0x15151a }), fw = new THREE.MeshBasicMaterial({ color: 0xb8c4d0, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }); hide.add(fw);
  const flies = [...Array(3)].map(() => { const g = new THREE.Group(); g.visible = false; g.userData.air = true;
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), fb); b.scale.set(0.9, 0.8, 1.5); g.add(b); const hd = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), fb); hd.position.z = 0.055; g.add(hd);
    const wings = [-1, 1].map((sd) => { const w = new THREE.Mesh(new THREE.CircleGeometry(0.028, 10), fw); w.scale.set(1, 1.6, 1); w.position.set(sd * 0.03, 0.03, -0.01); g.add(w); return w; });
    scene.add(g); return { g, wings }; });
  return { update(on: boolean, X: number, Z: number, t: number) {
    ws.forEach((s, i) => { s.visible = on; if (!on) return; const u = (t * 0.45 + i / 7) % 1, sd = (i % 2 ? 1 : -1) * (0.18 + 0.06 * (i % 3));
      s.position.set(X + sd + 0.08 * Math.sin(t * 2 + i), 0.75 + 1.25 * u, Z - 0.15 + 0.05 * (i % 3)); const k = u < 0.2 ? u / 0.2 : u > 0.75 ? (1 - u) / 0.25 : 1;
      s.scale.set(0.26 * k, 0.7 * k, 1); (s.material as THREE.SpriteMaterial).rotation = 0.25 * Math.sin(t * 1.7 + i); });
    puffs.forEach((m, i) => { m.visible = on; if (!on) return; const u = (t * 0.6 + i / 6) % 1, a = i * 1.05;
      m.position.set(X + (i % 2 ? 1 : -1) * (0.3 + 0.25 * u), 0.55 + 0.45 * u, Z - 0.45 - 0.2 * u); m.scale.setScalar(CEL ? Math.max(0.01, 0.42 * puffScale(u)) : 0.35 + 0.8 * u); });   // detrás y a los lados: nunca le tapan
    flies.forEach((f, i) => { f.g.visible = on; if (!on) return; const w = t * (2.3 + 0.4 * i) + i * 2.1, h = i === 2 ? 1.95 : 0.9 + 0.15 * i;
      f.g.position.set(X + 0.48 * Math.sin(w), h + 0.12 * Math.sin(w * 2.7), Z + 0.32 * Math.cos(w * 1.3)); f.g.rotation.y = -w;
      f.wings.forEach((wg, j) => { wg.rotation.y = (j ? 1 : -1) * (0.5 + 0.9 * Math.abs(Math.sin(t * 60 + i))); }); });
  } };
}

/** 7. Cosas que suben flotando a su alrededor (`fx: "hearts|notes|zzz|cash"`): corazones, notas, zetas de dormir o billetes. */
export const STREAMS: Record<string, [string, string]> = { hearts: ["♥", "#ff3a7a"], notes: ["♪", "#7a3ad6"], zzz: ["Z", "#2a6ad6"], cash: ["$", "#2a9a4a"], siren: ["WEE-OO", "#ff3b30"] };   // siren: le sale una alarma de coche por la boca (23-12-2026)
export function buildStream(scene: THREE.Scene, hide: Set<THREE.Material>, kind: string) {
  const [txt, col] = STREAMS[kind] ?? STREAMS.hearts, tex = glyphTex(txt, col);
  if (kind === "siren") {   // «WEE-OO» que salen disparados de la boca a los dos lados, rojo y naranja alternos, con ondas
    const wide = (c2: string) => { const cv = document.createElement("canvas"); cv.width = 384; cv.height = 128; fine(cv); const c = cv.getContext("2d")!; c.font = "900 82px Montserrat, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
      c.lineWidth = 30; c.strokeStyle = "#ffffff"; c.strokeText(txt, 192, 68, 340); c.lineWidth = 16; c.strokeStyle = "#14141a"; c.strokeText(txt, 192, 68, 340); c.fillStyle = c2; c.fillText(txt, 192, 68, 340); const t2 = new THREE.CanvasTexture(cv); t2.colorSpace = THREE.SRGBColorSpace; return t2; };
    const T = [wide("#ff3b30"), wide("#ff8a00")], ws = [...Array(4)].map((_, i) => sprite(T[i % 2], hide, scene));
    return { update(on: boolean, p: THREE.Vector3 | null, t: number, side = 1) { void side;
      ws.forEach((s, i) => { s.visible = on && !!p; if (!s.visible || !p) return; const u = (t * 1.1 + i / 4) % 1, sd = i % 2 ? 1 : -1, row = Math.floor(i / 2) - 0.5;
        s.position.set(p.x + sd * (0.52 + 0.36 * u), p.y - 0.62 + row * 0.42 + 0.3 * u + 0.04 * Math.sin(t * 9 + i), p.z + 0.2); const k = u < 0.12 ? u / 0.12 : u > 0.82 ? (1 - u) / 0.18 : 1;
        const z = k * (0.55 + 0.6 * u); s.scale.set(0.72 * z, 0.24 * z, 1); (s.material as THREE.SpriteMaterial).rotation = sd * (0.12 + 0.1 * Math.sin(t * 13 + i)); }); } };   // nace en la boca, crece y sube sin salirse del cuadro
  }
  // 24-12-2026 (vídeo real de las palomitas: nueve zetas enormes detrás del titular y encima de su cara). Las zetas salen de una en una de la cabeza,
  // crecen y se van en diagonal hacia el lado libre del cuadro; corazones, notas y billetes suben a los lados. Nada llega al titular ni pisa la cara.
  const zz = kind === "zzz", N = zz ? 4 : 8, ss = [...Array(N)].map(() => sprite(tex, hide, scene));
  return { update(on: boolean, p: THREE.Vector3 | null, t: number, side = 1) {
    ss.forEach((s, i) => { s.visible = on && !!p; if (!s.visible || !p) return; const u = (t * (zz ? 0.42 : 0.5) + i / N) % 1, k = u < 0.12 ? u / 0.12 : u > 0.82 ? (1 - u) / 0.18 : 1;
      if (zz) { s.position.set(p.x + side * (0.42 + 0.75 * u + 0.05 * Math.sin(u * 9 + i)), p.y + 0.02 + 0.4 * Math.sin(u * Math.PI / 2), p.z + 0.2); s.scale.setScalar(k * (0.17 + 0.3 * u)); (s.material as THREE.SpriteMaterial).rotation = side * -0.16 * Math.sin(u * 6 + i); return; }
      const sd = i % 2 ? 1 : -1, col = Math.floor(i / 2) % 2; s.position.set(p.x + sd * (0.6 + 0.3 * col + 0.07 * Math.sin(t * 2.6 + i * 1.7)), p.y - 0.85 + 1.2 * u, p.z + 0.2); s.scale.setScalar(k * (kind === "notes" ? 1.45 : kind === "hearts" ? 1.2 : 1) * (0.24 + 0.06 * ((i * 5) % 3)) * (1 + 0.1 * Math.sin(t * 7 + i))); (s.material as THREE.SpriteMaterial).rotation = 0.22 * Math.sin(t * 2.2 + i * 2.1); });
  },
  /** Con la cámara puesta: los que pasan por delante de la cara de otro encogen al llegar y crecen al salir, como si pasaran por detrás (26-12-2026). */
  fit(cam: THREE.Camera, faces: THREE.Vector3[]) { if (!faces.length || !ss.some((s) => s.visible)) return; const F = faces.map((f) => { const x = EM_V.copy(f).project(cam).x, y = EM_V.y; return [x, y, Math.abs(EM_V.set(f.x + 0.27, f.y, f.z).project(cam).x - x)]; });
    ss.forEach((s) => { if (!s.visible) return; const x = EM_V.copy(s.position).project(cam).x, y = EM_V.y, r = Math.abs(EM_V.set(s.position.x + s.scale.x * 0.4, s.position.y, s.position.z).project(cam).x - x), d = Math.min(...F.map(([fx, fy, q]) => (Math.hypot(fx - x, (fy - y) * (16 / 9)) - q) / Math.max(0.01, r))); if (d < 1) s.scale.multiplyScalar(Math.max(0.001, d)); }); } };
}

/** 8. Onda expansiva en el suelo al caer o aplastarse (anillo que se abre y se apaga). */
export function buildShock(scene: THREE.Scene, hide: Set<THREE.Material>) {
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, toneMapped: false }); hide.add(mat);
  const r = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 40), mat); r.rotation.x = -Math.PI / 2; r.visible = false; r.userData.air = true; scene.add(r);
  return { update(X: number, Z: number, u: number) {
    r.visible = u >= 0 && u < 0.45; if (!r.visible) return; r.position.set(X, 0.02, Z); r.scale.setScalar(0.3 + 2.2 * (u / 0.45)); mat.opacity = 0.85 * (1 - u / 0.45);
  } };
}

/** Copia transparente del personaje (estela, alma) que copia su pose en cada fotograma. */
function ghostOf(scene: THREE.Scene, root: THREE.Object3D, color: number, opacity: number) {
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
  const cl = cloneRig(root); if (!cl) return null;
  const a: THREE.Object3D[] = [], b: THREE.Object3D[] = []; root.traverse((o) => a.push(o)); cl.traverse((o) => b.push(o));
  a.forEach((o, j) => { const mm = (b[j] as THREE.Mesh).material as THREE.Material | undefined; if (mm) { if (mm.side === THREE.BackSide || (b[j] as unknown as THREE.Points).isPoints) b[j].visible = false; else (b[j] as THREE.Mesh).material = mat; } });
  cl.visible = false; cl.userData.air = true; scene.add(cl);
  return { cl, mat, sync() { a.forEach((o, j) => { const c = b[j]; c.position.copy(o.position); c.quaternion.copy(o.quaternion); c.scale.copy(o.scale); if (c !== cl && (c as THREE.Mesh).material === mat) c.visible = o.visible; }); } };
}

/** 9. Se le sale el alma (`take: "soul"`): una copia blanca transparente sube despacio desde su cuerpo, balanceándose. */
export function buildSoul(scene: THREE.Scene, root: THREE.Object3D) {
  if (has("cel_look")) { let sp: ReturnType<typeof spirit> | undefined; return { update(on: boolean, bt: number, t: number, side = 0, up?: number) { if (on && sp === undefined) sp = spirit(scene, root); sp?.update(on, bt, t, side, up); } }; }   // se construye solo si hace falta
  const gh = ghostOf(scene, root, 0xe8f4ff, 0.42);
  return { update(on: boolean, bt: number, t: number, side = 0, up = 0) {
    void side; void up; if (!gh) return; gh.cl.visible = on; if (!on) return; gh.sync();
    const u = Math.max(0, bt - 0.2); gh.cl.position.set(root.position.x + 0.12 * Math.sin(t * 2.2), root.position.y + Math.min(1.6, u * 0.7), root.position.z - 0.05);
    gh.mat.opacity = 0.42 * Math.min(1, u / 0.3);
  } };
}

/** 10. Cabezón (`take: "bighead"`): la cabeza crece de golpe ×1,4 con rebote. Se aplica dentro de takePass. */
export const BIGHEAD = 0.4;   // 23-12-2026: con ×1,8 y el plano lleno la cabeza se metía debajo del titular; ×1,4 cabe entre el titular y los hombros
export function bigHeadScale(bt: number): number { return 1 + BIGHEAD * popScale(bt); }


// ======================= Quinta tanda (Luis, 19-12-2026 19:55: «sigue») =======================
/** Ejército de clones (`fx: "clones"`): seis copias suyas a todo color detrás de él, haciendo lo mismo; aparecen una a una con rebote. */
export function buildClones(scene: THREE.Scene, root: THREE.Object3D) {
  const OFF: [number, number][] = [[-1.15, -0.9], [1.15, -0.9], [-2.2, -1.9], [2.2, -1.9], [-0.6, -2.4], [0.6, -2.4]];
  const cl = OFF.map(() => { const c = cloneRig(root); if (!c) return null;
    const a: THREE.Object3D[] = [], b: THREE.Object3D[] = []; root.traverse((o) => a.push(o)); c.traverse((o) => b.push(o));
    c.visible = false; c.userData.air = true; scene.add(c); return { c, a, b }; });
  return { update(on: boolean, bt: number) {
    cl.forEach((q, i) => { if (!q) return; q.c.visible = on && bt > 0.12 * i; if (!q.c.visible) return;
      q.a.forEach((o, j) => { const d = q.b[j]; d.position.copy(o.position); d.quaternion.copy(o.quaternion); d.scale.copy(o.scale); d.visible = o.visible; });
      q.c.visible = true; q.c.position.set(root.position.x + OFF[i][0], root.position.y, root.position.z + OFF[i][1]); q.c.scale.multiplyScalar(popScale(bt - 0.12 * i)); });
  } };
}

/** Disfraces de reacción (take): `frozen` (bloque de hielo con carámbanos), `burnt` (tiznado de negro con humo en la cabeza), `float`
 *  (globos que se lo llevan hacia arriba), `angel` (aureola y alas que aletean), `devil` (cuernos y cola). Siguen al protagonista. */
export function buildCostumes(scene: THREE.Scene, root: THREE.Object3D) {
  const CEL = has("cel_look"), ice = CEL ? iceBlock() : new THREE.Group(); ice.visible = false; ice.userData.air = true; scene.add(ice);
  const iceM = new THREE.MeshToonMaterial({ color: 0x9ae0ff, transparent: true, opacity: 0.45, depthWrite: false });
  if (!CEL) { const blk = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.15, 0.8), iceM); blk.position.y = 1.07; ice.add(blk); }
  if (!CEL) [-0.4, -0.15, 0.1, 0.35].forEach((x, i) => { const c = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22 + 0.08 * (i % 2), 8), iceM); c.rotation.x = Math.PI; c.position.set(x, 2.05, 0.41); ice.add(c); });
  const soot = CEL ? null : ghostOf(scene, root, 0x14100c, 0.55);
  const smokeM = CEL ? puffMat(0x4a464c, 0.3) : toon(0x55555c); const smoke = [...Array(6)].map((_, i) => { const b = CEL ? new THREE.Mesh(cloudShape(i), smokeM) : ball(0.09, smokeM); b.visible = false; b.userData.air = true; scene.add(b); return b; });
  const bal = new THREE.Group(); bal.visible = false; bal.userData.air = true; scene.add(bal);
  const strM = new THREE.LineBasicMaterial({ color: 0x1d1d22 });
  [0xff3a5a, 0x3a8ad6, 0xffd23a, 0x3ad06a, 0xd27aff].forEach((c, i) => { const a = (i - 2) * 0.32, top = new THREE.Vector3(Math.sin(a) * 0.9, 2.9 + 0.2 * (i % 2), 0.1);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), toon(c)); b.scale.y = 1.2; b.position.copy(top); bal.add(b);
    const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0.25, 1.45, 0.1), top.clone().setY(top.y - 0.26)]); bal.add(new THREE.Line(g, strM)); });
  const angel = new THREE.Group(); angel.visible = false; angel.userData.air = true; scene.add(angel);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 10, 32), toon(0xffd84a, 0.8)); halo.rotation.x = Math.PI / 2; angel.add(halo);
  const wingM = toon(0xffffff), wingD = puffMat(0xffffff, 0.35); wingD.side = THREE.DoubleSide; const wings = [-1, 1].map((sd) => { const w = new THREE.Group(); const f = new THREE.Mesh(CEL ? wingGeo() : new THREE.SphereGeometry(0.4, 14, 10), CEL ? wingD : wingM); if (CEL) { f.scale.set(sd * 1.9, 1.9, 1.4); f.position.set(sd * 0.16, 0.04, 0); f.rotation.z = sd * 0.5; } else { f.scale.set(1, 0.55, 0.12); f.position.x = sd * 0.38; } w.add(f); angel.add(w); w.userData.sd = sd; return w; });
  const devil = new THREE.Group(); devil.visible = false; devil.userData.air = true; scene.add(devil);
  const redM = toon(0xd6262e); const horns = [-1, 1].map((sd) => { const h = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.32, 10), redM); h.rotation.z = -sd * 0.35; h.position.x = sd * 0.2; devil.add(h); return h; });
  const tail = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.025, 8, 20, Math.PI * 1.3), redM); devil.add(tail); const tip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.14, 4), redM); devil.add(tip);
  void horns;
  return { lift(take: string | undefined, bt: number) { return take === "float" ? Math.min(1.4, Math.max(0, bt - 0.2) * 0.55) : 0; },
    update(take: string | undefined, bt: number, t: number, lying = false) {
      const on = (k: string) => take === k;
      ice.visible = on("frozen"); if (ice.visible) { ice.position.set(root.position.x, 0, root.position.z); ice.rotation.y = 0; ice.scale.setScalar(Math.max(0.01, popScale(bt))); }
      if (soot) { soot.cl.visible = on("burnt"); if (on("burnt")) { soot.sync(); soot.cl.position.copy(root.position); soot.cl.scale.copy(root.scale).multiplyScalar(1.004); } }
      const hp = headWorld(root);
      smoke.forEach((m, i) => { m.visible = on("burnt") && !!hp; if (!m.visible || !hp) return; const u = (t * 0.9 + i / 6) % 1; m.position.set(hp.x + 0.15 * Math.sin(i * 2 + t * 2), hp.y + 0.05 + 0.9 * u, hp.z); if (CEL) m.rotation.z = 0.6 * Math.sin(i * 3); m.scale.setScalar(CEL ? Math.max(0.01, 0.46 * puffScale(0.05 + 0.95 * u) * (0.75 + 0.4 * u)) : 0.6 + 2.2 * u); });
      bal.visible = on("float"); if (bal.visible) { bal.position.set(root.position.x, root.position.y, root.position.z); bal.rotation.z = 0.06 * Math.sin(t * 1.7);
        if (lying && has("clean_frame")) { BELT.setFromObject(root); BELT.getCenter(BELT_C); bal.position.set(BELT_C.x - 0.25, BELT_C.y - 1.33, BELT_C.z); } }   // tumbado, los hilos salen del cinturón: colgaban del aire, atados a nada (26-12-2026)
      angel.visible = on("angel") && !!hp; if (angel.visible && hp) { angel.position.set(hp.x, hp.y - 0.55, hp.z - 0.25); halo.position.set(0, 0.78 + 0.03 * Math.sin(t * 3), 0.25); wings.forEach((w) => { w.rotation.y = (w.userData.sd as number) * (0.35 + 0.3 * Math.sin(t * 9)); }); }
      devil.visible = on("devil") && !!hp; if (devil.visible && hp) { devil.position.set(hp.x, hp.y - 0.05, hp.z); horns.forEach((h, i) => { h.position.set((i ? 1 : -1) * 0.2, 0.08 * popScale(bt), 0.04); h.scale.setScalar(Math.max(0.01, popScale(bt))); }); tail.position.set(0, -0.95, -0.32); tail.rotation.set(0, 0, Math.PI * 0.6 + 0.25 * Math.sin(t * 3)); tip.position.set(-0.22, -0.72 + 0.05 * Math.sin(t * 3), -0.32); }
    } };
}

// ======================= Séptima tanda (Luis, 19-12-2026 20:21: «sigue mejorando todo lo que puedas») =======================
/** Pájaros que cruzan el cielo en V aleteando (exteriores de día; solos). */
export function buildBirds(scene: THREE.Scene) {
  const g = new THREE.Group(); g.visible = false; g.userData.air = true; scene.add(g);
  const m = toon(0x2a2a30);
  const birds = [...Array(5)].map(() => { const b = new THREE.Group(); [-1, 1].forEach((sd) => { const w = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.04, 0.16), m); w.position.x = sd * 0.27; const p = new THREE.Group(); p.add(w); p.userData.sd = sd; b.add(p); }); g.add(b); return b; });
  return { update(on: boolean, c: THREE.Camera, t: number) {
    g.visible = on; if (!on) return;
    const f = new THREE.Vector3(0, 0, -1).applyQuaternion(c.quaternion); f.y = 0; f.normalize(); const r = new THREE.Vector3(-f.z, 0, f.x);
    const u = ((t * 0.09) % 1.4) - 0.2, base = c.position.clone().addScaledVector(f, 34).addScaledVector(r, -30 + 60 * u); base.y = 13 + 1.5 * Math.sin(t * 0.3);
    birds.forEach((b, i) => { const row = Math.ceil(i / 2), sd = i % 2 ? 1 : -1; b.position.copy(base).addScaledVector(r, -row * 1.6).addScaledVector(f, sd * row * 1.3); b.position.y += 0.2 * Math.sin(t * 2 + i);
      b.rotation.y = Math.atan2(r.x, r.z); b.children.forEach((p) => { p.rotation.z = (p.userData.sd as number) * 0.6 * Math.sin(t * 9 + i); }); });
  } };
}

/** Polvo de los pasos: una nubecita en cada pisada al andar o correr, que se queda atrás y se deshace. */
export function buildStepDust(scene: THREE.Scene) {
  const m = puffMat(0xe9dfcd); const puffs = [...Array(4)].map((_, i) => { const b = new THREE.Mesh(cloudShape(i), m); b.visible = false; b.userData.air = true; scene.add(b); return b; });
  return { update(on: boolean, X: number, Z: number, heading: number, run: boolean, t: number, g?: { c: number; K: number; v: number; after: number; stomp?: boolean }) {
    if (g) {   // CADA NUBE, DE UNA PISADA (27-12-2026): salían a ritmo de reloj, andando también por la moqueta. Corriendo, detrás del pie que empuja; andando, solo a pisotones; y se quedan donde nacen
      const off = run ? 2 * Math.PI * RUN_BETA : 0, n0 = Math.floor((g.c - off) / Math.PI - 0.5), D = (Math.PI * (run ? RUN_BETA : WALK_BETA)) / g.K;
      puffs.forEach((b, i) => { const n = n0 - i, gone = (g.c - off - (n + 0.5) * Math.PI) / g.K, u = (gone / g.v + g.after) / (run ? 0.5 : 0.4); b.visible = on && (run || !!g.stomp) && n >= 0 && u >= 0 && u < 1; if (!b.visible) return;
        const side = n % 2 ? 0.1 : -0.1, s = (run ? 0.3 : 0.17) * (0.8 + 0.4 * rnd(n, 3)) * puffScale(u), far = gone + (run ? D + 0.06 : -D + 0.1); b.visible = s > 0.01;
        b.position.set(X - Math.sin(heading) * far + Math.cos(heading) * side, 0.05 + (run ? 0.2 : 0.08) * u, Z - Math.cos(heading) * far - Math.sin(heading) * side); b.rotation.set(0, heading + Math.PI / 2, 0.5 * (rnd(n, 9) - 0.5)); b.scale.setScalar(Math.max(0.01, s)); });
      return; }
    const p = run ? 0.2 : 0.3, v = run ? 3.4 : 1.3;
    puffs.forEach((b, i) => { b.visible = on; if (!on) return; const tk = Math.floor(t / p) * p - i * p, age = t - tk, life = run ? 0.55 : 0.45, u = age / life;
      if (u >= 1) { b.visible = false; return; }
      const n = Math.round(tk / p), side = n % 2 ? 0.1 : -0.1, s = (run ? 0.3 : 0.13) * (0.8 + 0.4 * rnd(n, 3)) * puffScale(u);
      b.visible = s > 0.01; b.position.set(X - Math.sin(heading) * (v * age + 0.12) + Math.cos(heading) * side, 0.05 + (run ? 0.22 : 0.1) * u, Z - Math.cos(heading) * (v * age + 0.12) - Math.sin(heading) * side);
      b.rotation.set(0, heading + Math.PI / 2, 0.5 * (rnd(n, 9) - 0.5)); b.scale.setScalar(Math.max(0.01, s)); });
  } };
}

/** Sombreros y gafas (campo `hat` de la mascota, 19-12-2026): cowboy, chef, party, helmet (casco de astronauta), grad (birrete),
 *  sunglasses. Van pegados a la cabeza (siguen cada gesto); salvo las gafas, sustituyen a la gorra mientras duran. */
export const HATS = ["cowboy", "chef", "party", "helmet", "grad", "sunglasses", "santa", "armor", "crown", "beard", "nest", "veil", "mourning", "headset", "captain", "mail", "army", "army2", "nightcap", "fedora", "snorkel", "sunhat", "visor", "headphones", "quarter", "plu", "leaf", "shako", "sailor", "surgeon", "shower", "fire", "hard", "ninja", "sweatband", "halfcut", "pharaoh", "knight", "charro", "disguise", "backcap", "bikehelm", "bikehelm_red", "ranger", "ranger_off", "whistle"] as const;
/** Con qué se construyen los sombreros (el Kit de Toon3D: mismo material y mismo contorno que el resto del cuerpo). */
/** Sombreros con copa: el afro y los rizos se aplastan debajo (26-12-2026: a la abuela de la pamela se le salía el pelo por la copa). */
const CROWNED = new Set(["cowboy", "chef", "helmet", "grad", "santa", "captain", "mail", "army", "army2", "nightcap", "fedora", "sunhat", "armor", "shako", "party", "veil", "mourning", "sailor", "surgeon", "shower", "fire", "hard", "pharaoh", "knight", "charro", "disguise", "backcap", "bikehelm", "bikehelm_red", "ranger"]);
let hatKit: (() => Tailor) | null = null;
export const setHatKit = (f: () => Tailor) => { hatKit = f; };
export function hatPass(root: THREE.Object3D, hat: string | undefined, bt: number, don = false) {
  const head = memo(root, "head", () => { let h: THREE.Object3D | null = null; root.traverse((o) => { if (!h && o.userData.head) h = o; }); return h as THREE.Object3D | null; });
  if (!head) return;
  const cap = memo(root, "cap", () => { let c: THREE.Object3D | null = null; head.traverse((o) => { if (!c && (o.userData.jig === "hat" || o.userData.ownHat && has("clean_frame"))) c = o; }); return c as THREE.Object3D | null; });
  const rig = MEMO.get(root)?.hats as Record<string, THREE.Object3D> | undefined;
  if (!hat && !rig) { if (cap) cap.visible = true; return; }
  if (cap && !rig) cap.visible = true;   // la caja se mide CON la gorra puesta: los sombreros salen a su tamaño
  const hats = memo(root, "hats", () => {
    const box = headBox(head), ws = head.getWorldScale(new THREE.Vector3()).x, c = head.worldToLocal(box.getCenter(new THREE.Vector3())), R = (box.max.y - box.min.y) / 2 / ws;
    const top = c.y + 0.55 * R, mk = (): THREE.Group => { const g = new THREE.Group(); g.userData.addon = true; g.position.set(c.x, top, c.z); g.visible = false; head.add(g); return g; };
    const out: Record<string, THREE.Object3D> = {};
    const skull = skullOf(head); if (skull && hatKit) Object.assign(out, buildHats(hatKit(), head, skull));   // a la medida de la calavera (24-12-2026)
    { const g = mk(); g.position.y = c.y; const cb = toon(0xc49a62), tp = toon(0xa8adb5);   // casco de la armadura casera (22-12-2026): caja con la cara al aire
      const X = 1.08 * R, Y0 = -0.62 * R, Y1 = 1.0 * R, Z0 = -1.02 * R, Z1 = 1.04 * R, th = 0.05 * R, hy = Y1 - Y0, dz = Z1 - Z0;
      const box = (w: number, h: number, d: number, x: number, y: number, z: number, m = cb) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
      box(2 * X, th, dz, 0, Y1, (Z0 + Z1) / 2); box(2 * X, hy, th, 0, (Y0 + Y1) / 2, Z0);   // techo y espalda
      [-1, 1].forEach((sd) => box(th, hy, dz, sd * X, (Y0 + Y1) / 2, (Z0 + Z1) / 2));   // lados
      box(2 * X, 0.3 * R, th, 0, Y1 - 0.15 * R, Z1);   // visera de cartón (la frente; la cara queda al aire)
      [-1, 1].forEach((sd) => box(0.16 * R, hy * 0.75, th, sd * (X - 0.08 * R), Y0 + hy * 0.375, Z1));   // marcos de los lados
      box(2 * X + 0.02 * R, 0.16 * R, 0.16 * R, 0, Y1 - 0.05 * R, Z1 - 0.02 * R, tp); box(0.16 * R, th * 1.4, dz + 0.02 * R, 0, Y1 + 0.01 * R, (Z0 + Z1) / 2, tp);   // cinta americana
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.012 * R, 0.012 * R, 0.7 * R, 6), toon(0x8a8e96)); ant.position.set(0.55 * R, Y1 + 0.35 * R, -0.3 * R); ant.rotation.z = -0.2; g.add(ant);   // antena de percha
      const tipB = ball(0.07 * R, toon(0x3ad06a)); tipB.position.set(0.62 * R, Y1 + 0.69 * R, -0.3 * R); g.add(tipB);
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * R, 0.08 * R, 0.4 * R, 12), toon(0x2a2a30)); lamp.rotation.x = Math.PI / 2; lamp.position.set(-X - 0.1 * R, 0.55 * R, 0.4 * R); g.add(lamp);   // linterna pegada con cinta
      box(0.06 * R, 0.24 * R, 0.24 * R, -X - 0.03 * R, 0.55 * R, 0.4 * R, tp); out.armor = g; }
    if (hatKit) { const g = new THREE.Group(); g.userData.addon = true; g.visible = false; const red = cap?.userData.jig === "hat" ? cap : null /* la gorra roja; la de policía lleva la moneda arriba */; (red ?? head).add(g); const K = hatKit() as never as Record<string, never>, r = red ? CAP_COIN_R : CAP_COIN_R * R / 0.3, m = capCoin(K, g, r); if (red) { m.position.set(CAP_COIN[0], CAP_COIN[1], CAP_COIN[2]); m.rotation.set(CAP_COIN[3], CAP_COIN[4], 0, "YXZ"); } else m.position.set(c.x, c.y + R, c.z); out.quarter = g; }   // la moneda que se le quedó en la gorra (26-12-2026): la gorra sigue puesta
    if (has("cel_look")) Object.values(out).forEach((g) => castMaterials(g, new Set()));   // se hacen al ponérselos: sin esto llevaban la luz y la línea fina del fondo
    return out;
  });
  memo(root, "crownHair", () => { const l: THREE.Object3D[] = []; head.traverse((o) => { if (o.userData.crownHair) l.push(o); }); return l; }).forEach((m) => { const c = m.userData.crownHair as [number, number, number], on = !!hat && CROWNED.has(hat) && !!hats[hat], s0 = (m.userData.s0 ??= m.scale.clone()) as THREE.Vector3; if (!c[0]) { m.visible = !on || !has("clean_frame"); return; }   /* moño y púas: no asoman por encima de la copa (27-12-2026: una bola de pelo encima del sombrero) */ m.scale.set(on ? c[0] : s0.x, on ? c[1] : s0.y, on ? c[2] : s0.z); });
  if (has("clean_frame")) memo(root, "pony", () => { const l: THREE.Object3D[] = []; head.traverse((o) => { if (o.userData.jig === "pony") l.push(o); }); return l; }).forEach((m) => { m.visible = hat !== "helmet"; });
  if (has("clean_frame")) memo(root, "ears", () => { const l: THREE.Object3D[] = []; head.traverse((o) => { if (o.userData.ear || o.userData.bow) l.push(o); }); return l; }).forEach((m) => { m.visible = !(hat && hats[hat] && CROWNED.has(hat) && !["party", "helmet", "armor", "veil", "mourning"].includes(hat)); });   // las orejas del mapache asomaban a través de la copa   // la coleta atravesaba el cristal del casco
  suitPass(root, hat && hats[hat] ? hat : undefined, hatKit);   // con el casco, el traje entero; con el gorro del oficio, su chaqueta (a quien no le cabe el gorro, nada)
  // con la barba blanca puesta, la suya de debajo también encanece: alrededor de la boca quedaba un parche castaño
  const grey = memo(root, "greyBeard", () => { const l: { m: THREE.Mesh; own: THREE.Material; white: THREE.Material }[] = []; head.traverse((o) => { const m = o as THREE.Mesh; if (!o.userData.beard || !m.isMesh) return; const own = m.material as THREE.MeshToonMaterial, white = own.clone(); white.color.set(0xe9ebf0); l.push({ m, own, white }); }); return l; });
  const old = hat === "beard" || hat === "nest"; grey.forEach((q) => { if (has("cel_look")) { q.m.visible = !old; return; }   /* con el acabado de serie se quita: su patilla asomaba como una esquirla junto a la oreja */ if (old && q.m.material === q.own) q.m.material = q.white; else if (!old && q.m.material === q.white) q.m.material = q.own; });
  if (cap) cap.visible = !hat || hat === "sunglasses" || hat === "beard" || hat === "headset" || hat === "headphones" || hat === "snorkel" || hat === "quarter" || hat === "plu" || hat === "leaf" || hat === "whistle" || (don && bt < DON_S - 0.04);   // la gorra de antes, hasta que le cae el otro encima
  Object.entries(hats).forEach(([k, g]) => { g.visible = k === hat; const y0 = (g.userData.y0 ??= g.position.y) as number; g.position.y = y0; g.userData.donUp = don && g.visible ? donLift(bt) : 0; if (!g.visible) return;
    if (!don) { g.scale.setScalar(Math.max(0.01, popScale(bt + 0.3))); return; }
    const a = bt - DON_S, sq = a > 0 ? Math.exp(-a * 7) * Math.cos(a * 24) : 0; g.position.y = y0 + g.userData.donUp; g.scale.set(1 + 0.1 * sq, 1 - 0.2 * sq, 1 + 0.1 * sq); });   // se lo baja él con las manos y al encajar se achafa y rebota
}
