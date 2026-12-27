// FÍSICAS DE CONTACTO (27-12-2026, Luis: «las físicas de los vídeos, cómo contactan los objetos con otro, las acciones de los personajes»).
// Lo que sale despedido de un golpe vuela con gravedad, bota, rueda y se para; y a quien le dan, le mueve. Todo es función pura del tiempo
// del beat (sin estado): el mismo fotograma sale igual se dibuje en el orden que se dibuje.
import * as THREE from "three";

const G = 9.8, cl = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Vuelo con gravedad desde `from` a velocidad `v` (m/s), `s` segundos después: bota en el suelo perdiendo fuerza (`e`), cada bote le quita
 *  velocidad de avance (`grip`) y al final rueda y se para. `r` = altura del centro con el objeto apoyado. */
export function bounce(from: THREE.Vector3, v: THREE.Vector3, s: number, r = 0.12, e = 0.48, grip = 0.72): THREE.Vector3 {
  const p = from.clone(), vel = v.clone(); let left = Math.max(0, s);
  for (let i = 0; i < 6 && left > 0; i++) {
    const c = Math.max(0, p.y - r), tg = (vel.y + Math.sqrt(vel.y * vel.y + 2 * G * c)) / G;
    if (left < tg) { p.x += vel.x * left; p.z += vel.z * left; p.y += vel.y * left - 0.5 * G * left * left; return p; }
    p.x += vel.x * tg; p.z += vel.z * tg; p.y = r; left -= tg;
    const vy = -(vel.y - G * tg) * e; vel.set(vel.x * grip, vy, vel.z * grip);
    if (vy < 0.55) break;
  }
  const k = 2.4, d = (1 - Math.exp(-k * left)) / k; p.x += vel.x * d; p.z += vel.z * d; p.y = r; return p;   // rueda y se para
}

/** PATADA A ALGO (F-01): el objeto espera en el suelo delante del pie; a los `KICK_AT` s sale despedido. Con alguien al lado, le da en el
 *  cuerpo, rebota hacia quien chutó y bota hasta pararse; sin nadie, se va lejos hacia el fondo botando. */
export const KICK_AT = 0.27;
const KICK_FWD = 0.45, KICK_DZ = 0.26, HIT_IN = 0.22, HIT_Y = 1.28;
const kickT = (dx: number) => cl(Math.abs(dx) / 6.5, 0.16, 0.5);
/** segundo del beat en que el objeto chutado le da al otro, con `sep` metros entre los dos */
export const kickHit = (sep: number) => KICK_AT + kickT(sep - KICK_FWD - HIT_IN);
export type Kicked = { pos: THREE.Vector3; /** s desde que le dio al otro; < 0, todavía no */ hit: number; at: THREE.Vector3 | null; /** s en movimiento */ roll: number };
export function kickFly(X: number, Z: number, other: { X: number; Z: number } | null, dir: number, bt: number, r = 0.12): Kicked {
  const rest = new THREE.Vector3(X + KICK_FWD * dir, r, Z + KICK_DZ), s = bt - KICK_AT;
  if (s < 0) return { pos: rest, hit: -1, at: null, roll: 0 };
  if (!other) return { pos: bounce(rest, new THREE.Vector3(3.6 * dir, 5.4, -6.2), s, r), hit: -1, at: null, roll: s };
  const to = new THREE.Vector3(other.X - HIT_IN * dir, HIT_Y, other.Z + 0.2), T = kickT(to.x - rest.x);
  const v = new THREE.Vector3((to.x - rest.x) / T, (to.y - rest.y) / T + 0.5 * G * T, (to.z - rest.z) / T);
  if (s <= T) return { pos: new THREE.Vector3(rest.x + v.x * s, rest.y + v.y * s - 0.5 * G * s * s, rest.z + v.z * s), hit: -1, at: null, roll: s };
  return { pos: bounce(to, new THREE.Vector3(-0.3 * v.x, 2.3, 1.0), s - T, r), hit: s - T, at: to, roll: s };
}

/** A QUIEN LE DAN, LE MUEVE (F-02): posturas del acompañante que un golpe interrumpe aunque el guion las haya escrito. Las de recibir
 *  (`HIT_BACK` de Toon3D), tumbado, sentado, andando o devolviendo el golpe se quedan como están. */
export const STRUCK_FROM = new Set(["stand", "talk", "look", "point", "cross_arms", "think", "shrug", "wave", "thumbs_up", "nod", "shake_head", "phone", "laugh", "clap", "cheer",
  "flex", "salute", "stretch", "write", "eat", "drink", "facepalm", "plead", "give", "smug", "idle"]);
/** metros que se va hacia atrás quien recibe: el empujón le saca del sitio; el puñetazo y el balonazo, un paso */
export const KNOCK_BACK: Record<string, number> = { shove: 0.62, punch: 0.16, throw: 0.14, kick: 0.2 };
export const knockSlide = (pose: string, u: number) => (u < 0 ? 0 : (KNOCK_BACK[pose] ?? 0) * (1 - Math.exp(-7 * u)));

/** BILLETES Y PAPELES QUE PLANEAN (F-05): no caen a plomo; bajan despacio, se van de lado a lado, giran sobre sí mismos y se posan planos.
 *  `i` = cuál es, `y0` = de dónde sale. Devuelve posición relativa a su vertical y giro. */
export function flutter(i: number, seed: number, y0: number, t: number, r = 0.012) {
  const h = (n: number) => { const v = Math.sin((seed + 1) * 12.9898 + i * 78.233 + n * 37.719) * 43758.5453; return v - Math.floor(v); };
  const vy = 1.15 + 0.7 * h(1), land = (y0 - r) / vy, s = Math.min(t, land), air = t < land ? 1 : Math.exp(-(t - land) * 9), f = 2.6 + 1.8 * h(2), ph = 6.28 * h(3), amp = 0.16 + 0.2 * h(4);
  const sway = Math.sin(s * f + ph), bob = 0.05 * Math.abs(Math.cos(s * f + ph));   // en cada vaivén frena arriba y cae en el centro, como una hoja
  return { x: amp * sway * (0.4 + 0.6 * Math.min(1, s)) + (h(5) - 0.5) * 0.5 * s, y: Math.max(r, y0 - vy * s + bob * air), z: 0.1 * Math.sin(s * f * 0.7 + ph * 2) * Math.min(1, s),
    rx: (0.75 * Math.cos(s * f + ph) + 0.5 * Math.sin(s * 5.1 + ph)) * air, ry: ph + (0.8 + h(6)) * s, rz: 0.55 * sway * air };
}
/** LO QUE SE LE CAE AL RESBALAR (F-07): sale por los aires, da la vuelta arriba y le aterriza encima, bota y ahí se queda. `s` = segundos desde que lo suelta. */
export const SPILL_ON: [number, number] = [-0.2, 0.17];   // a qué altura del tronco (hacia la cadera) y cuánto sobresale el costado
export const SPILL_LAND = 0.62;
export const spillGo = (s: number) => { const u = cl(s / 0.24, 0, 1); return u * u * (3 - 2 * u); };   // de lado se coloca enseguida: a los 0,4 s del beat ya solo sube y baja (NORMAS §27)
export function spillY(s: number, from: number, rest: number): number {
  const u = cl(s / SPILL_LAND, 0, 1); if (u < 1) return from + (rest - from) * u + 4 * u * (1 - u) * 0.75;
  const b = s - SPILL_LAND; return rest + (b < 0.26 ? 0.13 * Math.sin((Math.PI * b) / 0.26) : b < 0.4 ? 0.04 * Math.sin((Math.PI * (b - 0.26)) / 0.14) : 0);
}
/** qué muebles paran lo que cae: alto de la tapa (m), ancho máximo y distancia a él */
export const FALL_FIXED = { low: 0.25, high: 1.3, wide: 3.2, near: 0.45, far: 2.6 };
/** para apartarse al lanzar o chutar a alguien: con menos sitio se echaba encima y las cabezas se montaban (F-03) */
export const AIM_GAP = 1.42;
/** tirando los dos a la vez, a esta distancia las manos se encuentran en medio */
export const TUG_GAP = 0.8;
/** s desde el último golpe en la cabeza de lo que le llueve (rapier3d `hits`); −1 si aún no */
export const lastHit = (hits: number[] | undefined, bt: number) => { let k = -1; for (const h of hits ?? []) if (bt >= h) k = bt - h; return k; };

/** EL POMO (27-12-2026, Luis: «las manos no acaban de contactar con el pomo… que se vea cómo la mano contacta y tira»). Cada puerta marca dónde lo tiene; quien hace `open_door` cerca lleva la mano hasta ahí de verdad
 *  (Gestures.HANDS.open_door) y, como la marca va con la hoja, la mano va con la puerta mientras la abre o la cierra. */
export function markKnob(k: { group: (...a: never[]) => THREE.Object3D } | Record<string, unknown>, leaf: THREE.Object3D, x: number, y: number, z: number): THREE.Object3D { void k; const m = new THREE.Object3D(); m.position.set(x, y, z); m.name = "pomo"; m.userData.knob = true; leaf.add(m); return m; }
export const KNOB_FAR = 2.4;   // más lejos que esto (m, en planta) no es la puerta que abre. Con 1,5 la perdía al quedar abierta y el brazo se levantaba solo otra vez
const KW = new THREE.Vector3(), KR = new THREE.Vector3();
/** el pomo a la vista más cercano a `root`, en coordenadas del mundo, o nada */
export function nearestKnob(root: THREE.Object3D): THREE.Vector3 | null {
  let top = root; while (top.parent) top = top.parent; root.getWorldPosition(KR); let best: THREE.Vector3 | null = null, d0 = KNOB_FAR;
  top.traverseVisible((o) => { if (!o.userData.knob) return; o.getWorldPosition(KW); const d = Math.hypot(KW.x - KR.x, KW.z - KR.z); if (d < d0) { d0 = d; best = KW.clone(); } }); return best;
}
/** dónde se pone él para abrir la puerta de `door: "swing"`: del lado del pomo y pegado a la pared; la hoja viene hacia la cámara sin barrerle y se le ve la mano */
export const DOOR_STAND = { x: 0.86, z: 0.42 }, DOOR_PULL = 0.42, DOOR_S = 1.1;
/** cerrarla (`door: "close"`): empieza entornada hacia la cámara, la empuja con la mano en el pomo y da el portazo a los DOOR_SHUT s */
export const DOOR_AJAR = 0.5, DOOR_SHUT = 0.78;
export const doorClosing = (bt: number) => { const u = cl((bt - 0.36) / (DOOR_SHUT - 0.36), 0, 1); return DOOR_AJAR * (1 - u * u); };

/** MARTILLAZO: la cabeza del clavo, en metros desde los pies del que martillea (el tocón de `Smash.buildBench`), y dónde queda la cabeza del martillo, tumbado, desde su codo. */
export const BENCH = { x: 0.62, y: 0.765, z: 0.6 }, HAMMER_HEAD = [0, -0.864, 0.419] as const;
