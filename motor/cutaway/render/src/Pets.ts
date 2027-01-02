/** PERRO Y GATO DE VERDAD (rehechos el 24-12-2026; vídeo real «borracho a la carrera»: el perro policía perseguía a Earl con las cuatro patas
 *  como palos). Cada pata tiene dos huesos y la pezuña pisa el suelo (cinemática inversa), y el lomo se mueve:
 *   - `run`: galope — empujan las de atrás, el cuerpo se estira en el aire, caen las de delante, el lomo se encoge; orejas y cola al viento.
 *   - `walk`: trote en diagonal, con los pies clavados al suelo mientras apoyan (usa la distancia andada).
 *   - quietos: respiran, miran a los lados, ladean la cabeza, mueven la cola con todo el culo si están contentos.
 *   - `sit`, `plead` (se sienta y pide con las dos patas), `wave`/`point`/`give`/`salute` (levanta la pata), `cheer`/`jump`/`dance` (botes),
 *     `eat`/`drink` (cabeza al suelo), `lie`/`fall` (tumbado, reventado), susto (el perro se encoge y tiembla; el gato arquea el lomo).
 *  Todo es función del tiempo; el paso de una pose a otra se mezcla en 0,22 s. */
import * as THREE from "three";
import { spline } from "./Gait";
import { has } from "./upgrades";
import { still, wild } from "./Beast";

type O = any; // eslint-disable-line @typescript-eslint/no-explicit-any
export type PetSpec = { h: number; fur: number; fur2: number; ear: "flop" | "point"; len: number; tail: "wag" | "curl"; collar: number; nose: number };
type PP = { pose: string; mood?: string; bt: number; fx: number; from?: string; heading?: number; dist?: number };
/** Postura: altura e inclinación del lomo, estiramiento, cabeza, cola y dónde va cada pata (x hacia delante, y altura), en unidades del modelo. */
type St = { x: number; y: number; pitch: number; st: number; neck: number; nod: number; look: number; tilt: number; jaw: number; tz: number; tx: number; ez: number; ex: number; wig: number; sq: number; f: [number, number][]; shut: number };
const A = 0.2, B = 0.22, HIP = 0.42, TAU = Math.PI * 2, fr = (x: number) => x - Math.floor(x);
const rnd = (i: number) => { const v = Math.sin(i * 91.7 + 17.3) * 43758.5453; return v - Math.floor(v); };
const sm = (u: number) => { const k = Math.min(1, Math.max(0, u)); return k * k * (3 - 2 * k); };
const mix = (a: St, b: St, k: number): St => { const o = {} as Record<string, unknown>; for (const q of Object.keys(b) as (keyof St)[]) o[q] = q === "f" ? b.f.map((v, i) => [a.f[i][0] + (v[0] - a.f[i][0]) * k, a.f[i][1] + (v[1] - a.f[i][1]) * k]) : (a[q] as number) + ((b[q] as number) - (a[q] as number)) * k; return o as St; };

export const PET_STRIDE = { run: 1.25, walk: 0.62 };   // metros por ciclo del perro (el gato, según su tamaño)

/** CHALECO DE PERRO DE RESCATE (2-1-2027): rojo, con sus letras a los dos lados y las cinchas. Va cosido al lomo, así que se mueve con él (`outfit: {kind: "rescue", text}`). */
export function rescueVest(k: O, root: THREE.Object3D, text = "SEARCH") {
  const sp = root.userData.spine as THREE.Object3D | undefined; if (!sp) return; const g = k.group(0.0, 0.075, 0, sp), R = 0.2, L = 0.36, C = 0xd8303a; const a = k.mesh(new THREE.CylinderGeometry(R, R, L, 34, 1, true, -1.95, 3.9), C, 0, 0, 0, 0.012, g); a.rotation.set(0, 0, Math.PI / 2); a.rotateY(Math.PI); (a.material as THREE.Material).side = THREE.DoubleSide;
  [-1, 1].forEach((d) => { const b = k.mesh(new THREE.TorusGeometry(R + 0.004, 0.014, 8, 40), 0x8a1a24, d * L * 0.48, 0, 0, 0.004, g); b.rotation.y = Math.PI / 2; }); k.box(0.16, 0.035, 0.05, 0x8a1a24, 0, R + 0.012, 0, 0.014, g);
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = 150; const c = cv.getContext("2d")!; c.fillStyle = "#ffffff"; c.beginPath(); c.roundRect(6, 6, 500, 138, 26); c.fill(); c.fillStyle = "#1b1e28"; c.font = "900 100px Montserrat, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, 256, 80, 440); const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  [-1, 1].forEach((d) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.088), new THREE.MeshBasicMaterial({ map, toneMapped: false, transparent: true })); m.position.set(0, 0.0, d * (R + 0.006)); m.rotation.y = d > 0 ? 0 : Math.PI; m.userData.noInk = true; m.renderOrder = 2; g.add(m); });
}
export function buildPet(k: O, sp: PetSpec, who: string, T: (c: number) => THREE.Material, OUT: (w: number) => THREE.Material) {
  const dog = who !== "cat", root = k.group(0, 0, 0) as THREE.Group; root.userData.air = true;
  const body = k.group(0, 0, 0, root) as THREE.Group, spine = (root.userData.spine = k.group(0, HIP, 0, body)) as THREE.Group, L = sp.len, X4 = L * 0.42;
  const trunk = new THREE.Mesh(new THREE.CapsuleGeometry(0.165, L, 6, 16), T(sp.fur)); trunk.rotation.z = Math.PI / 2; trunk.position.y = 0.07; trunk.castShadow = true;
  trunk.add(new THREE.Mesh(trunk.geometry, OUT(0.03))); spine.add(trunk);
  const chest = k.ball(dog ? 0.185 : 0.16, sp.fur, X4 * 0.9, 0.07, 0, spine), rump = k.ball(dog ? 0.172 : 0.165, sp.fur, -X4 * 1.02, 0.075, 0, spine);
  const belly = k.ball(0.15, sp.fur2, 0, 0, 0.03, spine); belly.scale.set(L * 2.1, 0.62, 0.9); const bib = k.ball(0.12, sp.fur2, X4 + 0.1, 0.02, 0, spine); bib.scale.set(0.75, 1.15, 0.95);
  if (dog) { const pt = k.ball(0.14, 0x9a6a2a, -0.06, 0.15, 0, spine); pt.scale.set(1.5, 0.75, 1.12); }   // mancha en el lomo
  else [-0.18, 0, 0.18].forEach((x) => { const s = k.mesh(new THREE.TorusGeometry(0.168, 0.016, 6, 18, Math.PI * 0.9), 0x5a5a64, x, 0.07, 0, 0, spine); s.rotation.set(0.05 * Math.PI, Math.PI / 2, 0); });   // rayas
  const legs = [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([fx, fz]) => {
    const hip = k.group(fx * X4, 0, fz * 0.095, spine) as THREE.Group; k.cyl(fx < 0 ? 0.075 : 0.062, 0.05, A, sp.fur, 0, -A / 2, 0, hip); if (fx < 0) k.ball(0.085, sp.fur, 0.01, -0.03, 0, hip).scale.set(1, 1.15, 0.75);
    const knee = k.group(0, -A, 0, hip) as THREE.Group; k.ball(0.05, sp.fur, 0, 0, 0, knee); k.cyl(0.046, 0.038, B - 0.045, sp.fur, 0, -(B - 0.045) / 2, 0, knee);
    const paw = k.group(0, -B + 0.042, 0, knee) as THREE.Group; k.ball(0.058, sp.fur2, 0.02, 0, 0, paw).scale.set(1.35, 0.72, 1.05); return { hip, knee, paw, fx, fz }; });
  const neck = k.group(L * 0.5, 0.14, 0, spine) as THREE.Group; k.cyl(0.11, 0.12, 0.045, sp.collar, 0, 0.02, 0, neck); k.ball(0.03, 0xffd23a, 0.03, -0.02, 0.1, neck);
  k.cyl(0.095, 0.125, 0.2, sp.fur, 0.0, -0.02, 0, neck);
  const head = k.group(0.06, 0.2, 0, neck) as THREE.Group; k.ball(0.2, sp.fur, 0, 0, 0, head).scale.set(1, 0.95, 1.05);
  k.ball(0.1, sp.fur2, 0.15, -0.06, 0, head).scale.set(dog ? 1.2 : 0.7, 0.75, 1); k.ball(0.04, sp.nose, dog ? 0.27 : 0.22, -0.03, 0, head);
  const jaw = k.group(0.1, -0.1, 0, head) as THREE.Group; k.ball(0.07, sp.fur2, 0.04, 0, 0, jaw).scale.set(1.3, 0.5, 0.9);
  const tongue = k.box(0.1, 0.015, 0.06, 0xe85a7a, 0.1, dog ? -0.02 : 0.03, 0, 0.005, jaw); tongue.visible = dog;
  const maw = k.ball(0.082, 0x7a1f2a, 0.178, -0.125, 0, head) as THREE.Mesh; maw.scale.set(0.72, 1.12, 0.88); maw.visible = false; const fangs = [-1, 1].map((s) => { const f = k.cyl(0.014, 0.001, 0.05, 0xffffff, 0.232, -0.088, 0.036 * s, head) as THREE.Mesh; f.visible = false; return f; });   // boca por dentro (bostezo)
  const ears = [-1, 1].map((s) => { const g = k.group(-0.02, sp.ear === "flop" ? 0.1 : 0.15, (sp.ear === "flop" ? 0.17 : 0.13) * s, head) as THREE.Group;
    const m = sp.ear === "point" ? k.mesh(new THREE.ConeGeometry(0.07, 0.14, 4), sp.fur, 0, 0.06, 0, 0.02, g) : k.mesh(new THREE.CapsuleGeometry(0.05, 0.14, 4, 8), 0x9a6a2a, 0, -0.08, 0.02 * s, 0.02, g);
    if (sp.ear === "point") m.rotation.x = 0.25 * s; return g; });
  // el blanco del ojo no depende de la luz del sitio (25-12-2026: en la azotea de noche salía gris y no se le leía la cara)
  const er = dog ? 0.05 : 0.058, WH = new THREE.MeshBasicMaterial({ color: 0xfbfbf6 }), BK = new THREE.MeshBasicMaterial({ color: 0x1d1d22 });
  const eyes = [-1, 1].map((s) => { const e = k.ball(er, 0xffffff, 0.15, 0.06, 0.08 * s, head) as THREE.Mesh; e.material = WH; const pu = k.ball(er * 0.52, 0x1d1d22, 0.04, 0, 0, e) as THREE.Mesh; pu.material = BK; pu.position.set(er * 0.7, 0, 0); if (!dog) pu.scale.set(1, 1.25, 0.8); const hi = k.ball(er * 0.17, 0xffffff, 0, 0, 0, e) as THREE.Mesh; hi.material = WH; hi.position.set(er * 1.12, er * 0.3, er * 0.16); hi.userData.noInk = true; return e; });
  const lids = [-1, 1].map((s) => { const l = k.mesh(new THREE.SphereGeometry(er * 1.08, 16, 8, 0, TAU, 0, Math.PI / 2), sp.fur, 0.15, 0.06, 0.08 * s, 0.01, head) as THREE.Mesh; l.rotation.z = -0.9; return l; });
  // OJOS CERRADOS, UNA RAYA (25-12-2026, «she yawns»: los párpados eran dos bolas grises con su contorno): arco hacia abajo pegado a la cara, como en los dibujos
  const shutEyes = [-1, 1].map((s) => { const pts = [-1, -0.5, 0, 0.5, 1].map((q) => { const z = 0.08 * s + 0.05 * q, y = 0.045 + 0.022 * q * q; return new THREE.Vector3(0.2 * Math.sqrt(Math.max(0, 1 - (y / 0.19) ** 2 - (z / 0.21) ** 2)) + 0.004, y, z); });
    const m = k.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 18, 0.0085, 8), 0x1d1d22, 0, 0, 0, 0, head) as THREE.Mesh; m.material = BK; m.userData.noInk = true; m.visible = false; return m; });
  const brows = [-1, 1].map((s) => { const b = k.box(0.02, 0.018, 0.07, dog ? 0x7a4a1a : 0x4a4a52, 0.17, 0.135, 0.085 * s, 0.006, head) as THREE.Mesh; return b; });
  const tailG = k.group(-L * 0.55, 0.13, 0, spine) as THREE.Group, tl = dog ? 0.26 : 0.4;
  if (dog) { k.mesh(new THREE.CapsuleGeometry(0.036, tl, 4, 8), sp.fur, 0, tl / 2, 0, 0.02, tailG); k.ball(0.042, sp.fur2, 0, tl + 0.01, 0, tailG); }
  else {   // la gata (25-12-2026): cola en gancho de una pieza, orejas rosas por dentro, rayas en la frente y bigotes
    const cv = new THREE.CatmullRomCurve3([[0, -0.02, 0], [-0.035, 0.12, 0], [-0.02, 0.26, 0], [0.05, 0.37, 0], [0.14, 0.4, 0]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    k.mesh(new THREE.TubeGeometry(cv, 26, 0.036, 10), sp.fur, 0, 0, 0, 0.02, tailG); k.ball(0.044, sp.fur2, 0.145, 0.4, 0, tailG); k.ball(0.037, sp.fur, 0, -0.02, 0, tailG);
    ears.forEach((g, i) => { const c = k.mesh(new THREE.ConeGeometry(0.042, 0.095, 4), sp.nose, 0.032, 0.05, 0, 0, g) as THREE.Mesh; c.rotation.x = 0.25 * (i ? 1 : -1); });
    [-0.05, 0, 0.05].forEach((z) => { const st = k.mesh(new THREE.CapsuleGeometry(0.011, 0.055, 3, 6), 0x5a5a64, 0.1, 0.165, z, 0, head) as THREE.Mesh; st.rotation.z = 0.95; });
    [-1, 1].forEach((sd) => [0.22, 0, -0.22].forEach((a) => { const w = k.cyl(0.0045, 0.003, 0.15, 0x3a3a44, 0.19, -0.055 + a * 0.07, sd * 0.14, head) as THREE.Mesh; w.rotation.set(sd * (Math.PI / 2 - a), 0, 0.12); w.userData.noInk = true; })); }

  const feet0 = (): [number, number][] => legs.map((l) => [l.fx * X4 + (l.fx < 0 ? -0.02 : 0.02), 0]);
  const base = (): St => ({ x: 0, y: HIP - 0.012, pitch: 0, st: 1, neck: 0.12, nod: 0, look: 0, tilt: 0, jaw: dog ? -0.12 : 0, tz: 0.55, tx: 0, ez: 0, ex: 0, wig: 0, sq: 1, shut: 0, f: feet0() });
  /** Pie en su ciclo: apoyo recto hacia atrás y vuelo por delante. */
  const step = (q: number, beta: number, H: number, lift: number): [number, number] => { if (q < beta) return [H * (1 - (2 * q) / beta), 0]; const r = (q - beta) / (1 - beta);
    return [spline([0, 0.16, 0.5, 0.84, 1], [-H, -H * 1.12, 0, H * 1.18, H], r), Math.max(0, spline([0, 0.22, 0.5, 0.8, 1], [0, lift * 0.75, lift, lift * 0.5, 0], r))]; };
  function state(pose: string, p: PP, t: number, open: number, bt: number): St {
    const s = base(), S = root.scale.x || 0.6, mood = p.mood ?? "neutral", scared = ["panic", "recoil", "shiver", "hide"].includes(pose) || ["shock", "scared"].includes(mood), happy = ["happy", "love"].includes(mood) || pose === "cheer", w = happy ? 19 : 9;
    const size = sp.h / 0.62 * 0.35 + 0.65;
    if (pose === "run") {
      const D = PET_STRIDE.run * size, u = fr(p.dist !== undefined ? p.dist / D : t * 2.7), beta = 0.25, H = p.dist !== undefined ? (D * beta) / 2 / S : 0.2;
      legs.forEach((l, i) => { const q = fr(u - (l.fx < 0 ? 0 : 0.45) - (l.fz > 0 ? 0.075 : 0)), [x, y] = step(q, beta, H, 0.17); s.f[i] = [l.fx * X4 + x + (l.fx < 0 ? 0.04 : 0.02), y]; });
      s.pitch = 0.17 * Math.cos(TAU * (u - 0.24)); s.y = HIP - 0.035 - 0.05 * Math.cos(2 * TAU * (u - 0.13)); s.st = 1 + 0.12 * Math.cos(TAU * (u - 0.35));
      s.neck = -0.18 - 0.7 * s.pitch + 0.08 * Math.sin(TAU * u); s.jaw = -0.34 - 0.1 * Math.sin(TAU * u); s.tz = 1.25 + 0.3 * Math.sin(TAU * (u - 0.2)); s.tx = 0.25 * Math.sin(TAU * u);
      s.ez = -0.95 + 0.45 * Math.sin(TAU * (u - 0.1)); s.ex = 0.25; return s;
    }
    if (pose === "walk") {
      const D = PET_STRIDE.walk * size, u = fr(p.dist !== undefined ? p.dist / D : t * 2.1), beta = 0.54, H = p.dist !== undefined ? (D * beta) / 2 / S : 0.13;
      legs.forEach((l, i) => { const [x, y] = step(fr(u + (l.fx * l.fz > 0 ? 0 : 0.5)), beta, H, 0.1); s.f[i] = [l.fx * X4 + x, y]; });
      s.y = HIP - 0.03 + 0.014 * Math.cos(2 * TAU * u); s.pitch = 0.02 * Math.sin(2 * TAU * u); s.neck = 0.06 + 0.05 * Math.sin(2 * TAU * u); s.wig = 0.05 * Math.sin(TAU * u); s.tx = 0.6 * Math.sin(t * w); s.ex = 0.08 * Math.sin(2 * TAU * u); return s;
    }
    // quieto: respira, mira a un lado y a otro (gestos secos, no un vaivén) y ladea la cabeza
    const g = t / 1.7 + p.fx * 3, n = Math.floor(g), e = sm((g - n) * 1.7 / 0.16), at = (i: number, a: number) => (rnd(i * 7 + a) - 0.5) * 2, LK = at(n - 1, 1) * (1 - e) + at(n, 1) * e, NK = at(n - 1, 2) * (1 - e) + at(n, 2) * e, TK = at(n - 1, 3) * (1 - e) + at(n, 3) * e;
    s.y += 0.005 * Math.sin(t * 3.1); s.look = 0.34 * LK; s.nod = 0.1 * NK; s.tilt = dog ? 0.3 * Math.max(0, Math.abs(TK) - 0.35) * Math.sign(TK) : 0.1 * TK; s.jaw = dog && !scared ? -0.16 - 0.07 * Math.sin(t * 13) : 0;
    const live = still() < 1, a0 = live ? alive(t) : null; if (a0) { s.look = 1.05 * a0.yaw; s.nod = -a0.pitch; s.tilt = (dog ? 1 : 0.6) * a0.tilt; s.y += 0.004 * Math.sin(t * 2.2); if (dog && !happy && !scared) s.jaw = -0.12 - (0.05 + 0.06 * Math.sin(t * 13)) * Math.max(0, Math.min(1, 1.6 * Math.sin(t * 0.8) + 0.5)); }   // quieto de verdad y, de golpe, otra cosa (Beast.ts, 27-12-2026)
    s.tx = dog ? (happy ? 0.95 : 0.5) * (live && !happy ? 0.3 + 0.7 * Math.max(0, Math.min(1, 1.6 * Math.sin(t * 0.85 + 1) + 0.6)) : 1) * Math.sin(t * w) : 0.35 * Math.sin(t * 1.3); s.tz = dog ? 0.55 : 0.5 + 0.35 * Math.sin(t * 0.9); s.wig = dog && happy ? 0.1 * Math.sin(t * w + 0.8) : 0; s.ex = dog ? (a0 ? -0.2 * a0.ear : 0.05 * Math.sin(t * 3)) : 0;
    if (scared) { s.look *= 0.3; s.tilt = 0; s.jaw = 0; if (dog) { s.y = HIP - 0.13 + 0.004 * Math.sin(t * 61); s.x = 0.006 * Math.sin(t * 57); s.pitch = -0.05; s.neck = -0.42; s.tz = 2.75; s.tx = 0; s.ex = -0.45; } else { s.y = HIP + 0.02; s.sq = 1.16; s.st = 0.86; s.neck = 0.25; s.tz = 0.05; s.tx = 0.05 * Math.sin(t * 31); s.f = legs.map((l) => [l.fx * X4 * 0.72, 0]); } return s; }
    if (["sit", "plead", "kneel", "wave", "point", "give", "salute", "think", "raise_hand", "thumbs_up", "yawn"].includes(pose)) {
      s.pitch = 0.56; s.y = 0.29; s.x = -0.03; s.f = [[-0.05, 0], [-0.03, 0], [0.24, 0], [0.24, 0]]; s.neck = -0.36; s.tz = 1.1; s.wig *= 0.4;
      if (pose === "plead") { s.pitch = 0.86; s.y = 0.33; const q = 0.03 * Math.sin(t * 9); s.f[2] = [0.36, 0.4 + q]; s.f[3] = [0.36, 0.4 - q]; s.neck = -0.62; s.nod = 0.16; s.tilt = 0.18 * Math.sin(t * 2.2); s.f[0][0] = 0.02; s.f[1][0] = 0.04; }
      else if (pose === "yawn") { const y = sm((bt - 0.1) / 0.32) * (1 - sm((bt - 1.25) / 0.22)); s.look *= 1 - y; s.tilt = 0; s.neck += 0.3 * y; s.nod = 0.3 * y; s.jaw = -1.05 * y; s.shut = y; s.tz = 1.1 + 0.4 * y; s.ex = -0.2 * y; }   // bostezo: cabeza atrás, ojos cerrados y la boca de par en par (25-12-2026, «She yawns»)
      else if (pose !== "sit" && pose !== "kneel" && pose !== "think") s.f[3] = [0.44, 0.36 + (pose === "wave" ? 0.07 * Math.sin(t * 12) : 0.015 * Math.sin(t * 4))];
      return s;
    }
    if (["cheer", "jump", "dance", "clap", "laugh"].includes(pose)) {   // botes: se agacha, salta estirado y amortigua al caer
      const q = fr(bt * 1.7), air = q < 0.72 ? Math.sin((q / 0.72) * Math.PI) : 0, land = q >= 0.72 ? Math.sin(((q - 0.72) / 0.28) * Math.PI) : 0, y = 0.3 * air;
      s.y = HIP - 0.01 + y - 0.11 * land; s.pitch = 0.3 * Math.cos((q / 0.72) * Math.PI) * (q < 0.72 ? 1 : 0); s.sq = 1 - 0.1 * land; s.f = legs.map((l) => [l.fx * (X4 + 0.12 * air), Math.max(0, y - 0.02 - 0.05 * air)]); s.neck = 0.2; s.jaw = -0.4; s.ez = 0; s.ex = 0.9 * (q < 0.36 ? 0.1 : air) + 0.1; s.tz = 0.4; s.tx = Math.sin(t * 24); return s; }
    if (["eat", "drink", "grab", "write"].includes(pose)) { s.neck = -1.3 + 0.06 * Math.sin(t * 11); s.look = 0; s.tilt = 0; s.jaw = -0.25 * Math.abs(Math.sin(t * 11)); s.pitch = -0.1; s.y -= 0.03; return s; }
    if (pose === "sleep" || pose === "faint") { const br = Math.sin(t * 2.1); s.y = 0.12; s.sq = 1 + 0.035 * br; s.f = [[-0.6, 0.02], [-0.56, 0.02], [0.62, 0.02], [0.58, 0.02]]; s.neck = -0.95; s.nod = -0.12 + 0.03 * br; s.look = 0; s.tilt = 0.16; s.jaw = 0; s.shut = 1; s.tz = 1.95; s.tx = 0; s.ex = -0.15; return s; }   // dormido: ojos cerrados, boca cerrada y respirando despacio (25-12-2026: dormía con los ojos abiertos y jadeando)
    if (["lie", "fall", "faint", "sleep"].includes(pose)) { s.y = 0.12 + 0.012 * Math.sin(t * 15); s.f = [[-0.6, 0.02], [-0.56, 0.02], [0.62, 0.02], [0.58, 0.02]]; s.neck = -0.75; s.look = 0; s.tilt = 0.12; s.jaw = dog ? -0.45 - 0.12 * Math.sin(t * 15) : 0; s.tz = 1.75; s.tx = 0.1 * Math.sin(t * 2); s.ex = -0.2; return s; }
    if (["angry"].includes(mood) || ["punch", "push", "scream"].includes(pose)) { s.pitch = -0.1; s.y -= 0.05; s.neck = -0.1 + 0.03 * Math.sin(t * 23); s.look *= 0.2; s.tilt = 0; s.tz = 0.25; s.tx = 0.08 * Math.sin(t * 26); s.jaw = -0.12 - 0.04 * Math.sin(t * 30); }
    if (["sad", "cry"].includes(mood)) { s.neck = -0.45; s.tz = 2.5; s.tx = 0.08 * Math.sin(t * 2); s.ex = -0.12; }
    void open; return s;
  }
  const V = new THREE.Vector2(), alive = (t: number) => wild(t, dog ? 17 : 29, dog ? "curious" : "calm");
  const apply = (s: St, open: number, scared: boolean, mood: string, t: number) => {
    const bark = Math.min(1, Math.max(0, open) * 1.4); s.y += 0.03 * bark; s.pitch += 0.05 * bark;
    spine.position.set(s.x, s.y, 0); spine.rotation.set(0, s.wig, s.pitch); spine.scale.set(1, s.sq, 1); trunk.scale.set(1, s.st, 1); belly.scale.x = L * 2.1 * s.st;
    chest.position.x = X4 * 0.9 * s.st; rump.position.x = -X4 * 1.02 * s.st; bib.position.x = X4 * s.st + 0.1; neck.position.x = L * 0.5 * s.st; tailG.position.x = -L * 0.55 * s.st;
    const c = Math.cos(-s.pitch), n = Math.sin(-s.pitch);
    legs.forEach((l, i) => { const hx = l.fx * X4 * s.st; l.hip.position.x = hx; const dx = s.f[i][0] - s.x, dy = s.f[i][1] - s.y; V.set(dx * c - dy * n - hx, (dx * n + dy * c) / s.sq);
      const d = Math.min(A + B - 0.002, Math.max(Math.abs(A - B) + 0.03, V.length())), a0 = Math.atan2(V.x, -V.y), al = Math.acos(Math.max(-1, Math.min(1, (A * A + d * d - B * B) / (2 * A * d)))), be = Math.PI - Math.acos(Math.max(-1, Math.min(1, (A * A + B * B - d * d) / (2 * A * B)))), sg = l.fx;
      l.hip.rotation.z = a0 + sg * al; l.knee.rotation.z = -sg * be; l.paw.rotation.z = -(l.hip.rotation.z + l.knee.rotation.z + s.pitch) - (s.f[i][1] > 0.02 ? 0.6 * Math.min(1, s.f[i][1] / 0.12) : 0); });   // en el aire la pezuña cuelga
    neck.rotation.set(0, 0, s.neck - 0.15 * bark + 0.35 * bark); head.rotation.set(s.tilt, head.rotation.y + s.look - (still() < 1 ? 0.92 * s.wig : 0), s.nod - s.neck * 0.55 - s.pitch * 0.55);   // menea el culo, no la cara
    jaw.rotation.z = Math.min(s.jaw, -0.6 * bark); tailG.rotation.set(s.tx, 0, s.tz); tailG.scale.setScalar(!dog && scared ? 1.5 : 1);
    const a1 = still() < 1 && !scared && s.shut < 0.4 ? alive(t) : null;
    ears.forEach((g, i) => { const sd = i ? 1 : -1, fl = a1 ? 0.55 * a1.flick[i ? 1 : 0] : 0; if (sp.ear === "flop") g.rotation.set(-sd * (s.ex - fl), 0, s.ez); else g.rotation.set(scared ? sd * 0.7 : sd * (fl - (a1 ? 0.12 * a1.ear : 0)), 0, scared ? 0.35 : 0.15 * s.ez); });
    const blink = s.shut > 0.4 || Math.sin(t * 1.6 + who.length) > 0.985 || (a1?.blink ?? 0) > 0.55, wide = !dog && s.jaw < -0.35; maw.visible = wide; fangs.forEach((f) => { f.visible = wide; }); if (!dog) tongue.visible = wide; const smug = !dog && !scared && mood !== "happy", low = smug || ["sad", "cry", "bored", "stoned"].includes(mood);
    lids.forEach((l) => { l.visible = low && !blink; l.rotation.z = dog ? -0.9 : -0.42; }); shutEyes.forEach((q) => { q.visible = blink; }); eyes.forEach((e) => { e.scale.setScalar(scared ? 1.35 : 1); e.visible = !blink; });   // al cerrar los ojos la pupila asomaba por delante del párpado
    brows.forEach((b, i) => { const sd = i ? 1 : -1, a = mood === "angry" ? 1 : scared || ["sad", "cry"].includes(mood) ? -1 : 0; b.rotation.x = -sd * 0.55 * a; b.position.y = (scared ? 0.175 : 0.14) - (a > 0 ? 0.012 : 0); });
  };
  const pose = (p: PP, t: number, open: number, X: number, Z: number) => {
    root.position.set(X, 0, Z); const go = p.pose === "run" || p.pose === "walk", right = p.fx > 0.5;   // quieto mira hacia el centro del plano y a cámara; andando, hacia donde va
    const toR = go && p.heading !== undefined ? Math.sin(p.heading) > 0 : !right, sway = still(0.1) * 0.05 * Math.sin(t * 0.7);
    body.rotation.y = go ? (p.heading !== undefined ? p.heading - Math.PI / 2 : right ? Math.PI : 0) : right ? Math.PI + 0.55 + sway : -0.55 + sway;
    head.rotation.set(0, go ? (p.heading === undefined ? (right ? 0.5 : -0.5) : Math.cos(p.heading) > 0.6 ? 0 : toR ? -0.5 : 0.5) : right ? 0.75 : -0.75, 0);
    const mood = p.mood ?? "neutral", scared = ["panic", "recoil", "shiver", "hide"].includes(p.pose) || ["shock", "scared"].includes(mood), bt = Math.max(0, p.bt), k2 = p.from !== undefined && p.from !== p.pose ? sm(bt / 0.22) : 1;
    const now = state(p.pose, p, t, open, bt); apply(k2 < 1 ? mix(state(p.from!, p, t, open, bt + 1), now, k2) : now, open, scared, mood, t);
  };
  pose({ pose: "stand", bt: 1, fx: 0 }, 0, 0, 0, 0); root.updateMatrixWorld(true);
  root.scale.setScalar(sp.h / new THREE.Box3().setFromObject(root).max.y); root.visible = false;
  // CABEZONES, COMO TODOS EN LA SERIE (25-12-2026, hoja de mascotas): con la cabeza a escala real, al lado de la gente parecían de otro dibujo y en el móvil no se les veía la cara.
  // Después de medir: el cuerpo se queda como estaba (y las patas, donde las esperan las piezas del sitio).
  if (has("cel_look")) { const big = dog ? 1.36 : 1.5; head.scale.setScalar(big); head.position.set(0.06 + 0.05 * (big - 1), 0.2 + 0.17 * (big - 1), 0); }
  return { root, pose };
}
