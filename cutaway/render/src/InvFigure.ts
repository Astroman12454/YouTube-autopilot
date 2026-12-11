// Personaje articulado del estilo 3D (2-12-2026). Sustituye al muñeco de cápsulas: cabeza con cara y expresión, cuello,
// chaqueta, codos, manos, rodillas, botas y accesorios; poses con nombre y respiración/animación ligera.
// Luis: «el personaje está muy mal hecho» → todo plano con gente usa este cuerpo.
import * as THREE from "three";

export type Pose = "stand" | "sit" | "trapped" | "pull" | "crouch" | "walk" | "rappel" | "film" | "point" | "lie" | "carve" | "cheer" | "hold" | "slump" | "sprawl" | "brace";
export type Mood = "calm" | "fear" | "pain" | "resolve" | "relief";
export interface FigOpts {
  shirt: number; pants?: number; skin?: number; hair?: number; pose?: Pose; mood?: Mood; face?: boolean;
  helmet?: number; cap?: number; headset?: boolean; backpack?: number; harness?: boolean; gloves?: number; headlamp?: boolean; hairStyle?: "short" | "long" | "bald";
  sling?: boolean;   // brazo derecho en cabestrillo (tras la amputación: sin mostrar herida)
  trappedArm?: boolean;   // el brazo derecho sigue bajo la roca aunque la pose sea otra (grabar, tallar, sujetar)
}

const mat = (c: number, o: THREE.MeshStandardMaterialParameters = {}) => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, ...o }); m.userData.keep = true; return m; };
const part = (geo: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(geo, m); e.position.set(x, y, z); e.castShadow = true; e.receiveShadow = true; parent.add(e); return e; };
const pivot = (parent: THREE.Object3D, x: number, y: number, z: number) => { const p = new THREE.Group(); p.position.set(x, y, z); parent.add(p); return p; };

interface Limbs { lSh: THREE.Group; rSh: THREE.Group; lEl: THREE.Group; rEl: THREE.Group; lHip: THREE.Group; rHip: THREE.Group; lKn: THREE.Group; rKn: THREE.Group; spine: THREE.Group; neck: THREE.Group; root: THREE.Group }

/** Ángulos de cada pose: [x, z] en hombros, [x] en codos, [x, z] en caderas, [x] en rodillas, inclinación del tronco, altura de cadera. */
function applyPose(L: Limbs, pose: Pose, t: number, seed: number, trapped = false) {
  const s = (a: number, f = 1) => Math.sin(t * f + seed + a);
  const set = (o: THREE.Object3D, x = 0, y = 0, z = 0) => o.rotation.set(x, y, z);
  L.root.position.y = 0; set(L.spine, 0.02 * s(0, 1.6)); set(L.neck, 0.03 * s(1, 1.1), 0.08 * s(2, 0.5));
  set(L.lSh, 0.05, 0, 0.12); set(L.rSh, 0.05, 0, -0.12); set(L.lEl, -0.15); set(L.rEl, -0.15);
  set(L.lHip); set(L.rHip); set(L.lKn); set(L.rKn);
  switch (pose) {
    case "sit": L.root.position.y = -0.42; set(L.lHip, -1.5); set(L.rHip, -1.5); set(L.lKn, 1.5); set(L.rKn, 1.5); set(L.lSh, -0.9, 0, 0.15); set(L.rSh, -0.9, 0, -0.15); set(L.lEl, -0.5); set(L.rEl, -0.5); break;
    case "trapped":   // brazo derecho estirado hacia arriba y adelante, con la mano metida bajo la roca (hombro local (0.29,1.66,0) → mano ≈ (0.45,2.3,0.4))
      set(L.spine, 0.02 * s(0, 2.2)); set(L.lSh, -0.5 + 0.2 * s(1, 2.2), 0, 0.35); set(L.lEl, -1.2); set(L.lHip, 0.1); set(L.rHip, -0.15); set(L.rKn, 0.3); break;
    case "pull":
      set(L.spine, -0.12 + 0.06 * s(0, 4), 0, -0.12); set(L.lSh, -1.5 + 0.3 * s(0, 4), 0, 0.1); set(L.lEl, -1.0); set(L.lHip, -0.4); set(L.lKn, 0.6); set(L.rHip, 0.3); break;
    case "crouch": L.root.position.y = -0.38; set(L.lHip, -1.2); set(L.rHip, -1.0); set(L.lKn, 2.0); set(L.rKn, 1.8); set(L.spine, 0.35); set(L.lSh, -0.8, 0, 0.2); set(L.rSh, -1.0, 0, -0.2); set(L.lEl, -1.0); set(L.rEl, -0.9); break;
    case "walk": { const w = Math.sin(t * 5 + seed); set(L.lHip, 0.5 * w); set(L.rHip, -0.5 * w); set(L.lKn, Math.max(0, -w) * 0.8); set(L.rKn, Math.max(0, w) * 0.8); set(L.lSh, -0.4 * w, 0, 0.1); set(L.rSh, 0.4 * w, 0, -0.1); L.root.position.y = 0.03 * Math.abs(Math.cos(t * 5 + seed)); break; }
    case "rappel": set(L.spine, 0.5); set(L.lHip, -1.3); set(L.rHip, -1.1); set(L.lKn, 0.9); set(L.rKn, 0.8); set(L.lSh, -2.6, 0, 0.2); set(L.lEl, -0.3); set(L.rSh, -0.4, 0, -0.3); set(L.rEl, -1.4); break;
    case "film": set(L.rSh, -1.5, 0, -0.1); set(L.rEl, -0.9); set(L.lSh, -1.3, 0, 0.3); set(L.lEl, -1.2); set(L.neck, 0.15); break;
    case "point": set(L.rSh, -1.55, 0, -0.2); set(L.rEl, 0); break;
    case "lie": L.root.position.y = -0.85; L.root.rotation.x = -Math.PI / 2; break;
    case "carve": set(L.lSh, -1.7 + 0.15 * s(0, 6), 0, 0.15); set(L.lEl, -0.4); set(L.spine, 0.1); break;
    case "cheer": set(L.lSh, -2.8, 0, 0.3); set(L.rSh, -2.8, 0, -0.3); set(L.lEl, -0.2 * s(0, 5)); set(L.rEl, -0.2 * s(1, 5)); break;
    case "hold": set(L.lSh, -1.0, 0, 0.3); set(L.rSh, -1.0, 0, -0.3); set(L.lEl, -1.0); set(L.rEl, -1.0); break;
    case "slump": L.root.position.y = -0.42; set(L.lHip, -1.5); set(L.rHip, -1.5); set(L.lKn, 1.5); set(L.rKn, 1.5); set(L.spine, 0.45 + 0.03 * s(0, 1.2)); set(L.neck, 0.4); break;
    case "sprawl":   // BA 5390: tronco fuera del avión, tumbado hacia atrás sobre el techo; brazos arrastrados por el viento
      L.root.rotation.x = -1.35; set(L.spine, 0.12); set(L.neck, 0.25 + 0.05 * s(0, 9));
      set(L.lSh, -2.9 + 0.25 * s(0, 11), 0, 0.35 + 0.15 * s(1, 13)); set(L.rSh, -2.9 + 0.25 * s(2, 12), 0, -0.35 - 0.15 * s(3, 10)); set(L.lEl, -0.3 * s(4, 9)); set(L.rEl, -0.3 * s(5, 8)); break;
    case "brace":   // sujetando algo hacia delante con los dos brazos, echado hacia atrás y rodillas dobladas
      L.root.position.y = -0.18; set(L.spine, -0.32 + 0.04 * s(0, 5)); set(L.lHip, -0.6); set(L.rHip, -0.35); set(L.lKn, 0.9); set(L.rKn, 0.5);
      set(L.lSh, -1.45 + 0.08 * s(1, 6), 0, 0.15); set(L.rSh, -1.45 + 0.08 * s(2, 6), 0, -0.15); set(L.lEl, -0.25); set(L.rEl, -0.25); set(L.neck, 0.15); break;
    default: break;
  }
  if (pose !== "lie" && pose !== "sprawl") L.root.rotation.x = 0;
  if (pose === "trapped" || pose === "pull" || trapped) { L.rSh.rotation.set(-2.58 + 0.03 * s(3, 3), 0, 0.21); L.rEl.rotation.set(0, 0, 0); }
}

/** Crea el personaje (≈1,95 m). Devuelve el grupo y una función de animación por tiempo. */
export function figure(o: FigOpts, seed = 0): { g: THREE.Group; update: (t: number) => void } {
  const skin = mat(o.skin ?? 0xe2b48c), shirt = mat(o.shirt), pants = mat(o.pants ?? 0x2b3140), boots = mat(0x2a1e16, { roughness: 0.9 }), hairM = mat(o.hair ?? 0x2a1a12, { roughness: 0.95 });
  const glove = o.gloves !== undefined ? mat(o.gloves) : skin;
  const g = new THREE.Group(); const root = pivot(g, 0, 0, 0);
  const hips = pivot(root, 0, 0.98, 0);
  part(new THREE.BoxGeometry(0.42, 0.22, 0.24), pants, hips, 0, 0, 0);
  const spine = pivot(hips, 0, 0.1, 0);
  // tronco: chaqueta algo más ancha arriba, cremallera y cuello
  const chest = part(new THREE.CylinderGeometry(0.25, 0.21, 0.62, 10), shirt, spine, 0, 0.33, 0); chest.scale.z = 0.62;
  part(new THREE.BoxGeometry(0.02, 0.56, 0.01), mat(0x1a1a1a), spine, 0, 0.33, 0.14);
  part(new THREE.CylinderGeometry(0.13, 0.15, 0.1, 10), shirt, spine, 0, 0.67, 0);
  if (o.backpack !== undefined) { const bp = part(new THREE.BoxGeometry(0.36, 0.48, 0.2), mat(o.backpack), spine, 0, 0.36, -0.24); bp.rotation.x = 0.05; part(new THREE.BoxGeometry(0.3, 0.12, 0.08), mat(o.backpack), spine, 0, 0.2, -0.36); }
  if (o.harness) { part(new THREE.TorusGeometry(0.22, 0.025, 6, 16), mat(0xd62828), hips, 0, 0.04, 0).rotation.x = Math.PI / 2; }
  const neck = pivot(spine, 0, 0.72, 0);
  part(new THREE.CylinderGeometry(0.065, 0.075, 0.12, 8), skin, neck, 0, 0.04, 0);
  const head = pivot(neck, 0, 0.27, 0.01);
  const skull = part(new THREE.SphereGeometry(0.2, 18, 14), skin, head); skull.scale.set(0.95, 1.08, 1);
  part(new THREE.SphereGeometry(0.05, 8, 6), skin, head, 0.19, -0.01, 0).scale.set(0.5, 1, 0.8);   // orejas
  part(new THREE.SphereGeometry(0.05, 8, 6), skin, head, -0.19, -0.01, 0).scale.set(0.5, 1, 0.8);
  part(new THREE.SphereGeometry(0.035, 8, 6), skin, head, 0, -0.03, 0.2).scale.set(0.8, 1, 1);    // nariz
  const style = o.hairStyle ?? "short";
  if (style !== "bald") { const hr = part(new THREE.SphereGeometry(0.212, 18, 12, 0, Math.PI * 2, 0, Math.PI * (style === "long" ? 0.62 : 0.5)), hairM, head, 0, 0.02, -0.01); hr.rotation.x = -0.35; hr.scale.set(0.97, 1.08, 1.02);
    if (style === "long") part(new THREE.BoxGeometry(0.36, 0.3, 0.1), hairM, head, 0, -0.12, -0.14); }
  // cara: ojos (blanco + pupila), cejas y boca según el ánimo
  const mood = o.mood ?? "calm"; const faceOn = o.face !== false;
  if (faceOn) {
    for (const sx of [-1, 1]) {
      part(new THREE.SphereGeometry(0.036, 10, 8), mat(0xf4f4f0), head, sx * 0.072, 0.03, 0.176).scale.z = 0.5;
      part(new THREE.SphereGeometry(0.02, 8, 6), mat(0x1a1410), head, sx * 0.072, 0.03, 0.193);
      const br = part(new THREE.BoxGeometry(0.07, 0.014, 0.01), hairM, head, sx * 0.075, 0.085, 0.188);
      br.rotation.z = sx * ({ calm: 0, fear: -0.35, pain: -0.45, resolve: 0.3, relief: -0.1 }[mood]);
    }
    const mouthW = { calm: 0.06, fear: 0.05, pain: 0.08, resolve: 0.07, relief: 0.09 }[mood];
    const mouth = part(new THREE.BoxGeometry(mouthW, mood === "fear" ? 0.035 : 0.014, 0.01), mat(0x5a2420), head, 0, -0.09, 0.19);
    if (mood === "relief") mouth.scale.y = 1.6;
  }
  if (o.helmet !== undefined || o.cap !== undefined) { const hc = o.helmet ?? o.cap!;
    part(new THREE.SphereGeometry(0.225, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), mat(hc, { roughness: 0.4 }), head, 0, 0.04, -0.005).scale.set(1, 1.05, 1.08);
    if (o.cap !== undefined && o.helmet === undefined) part(new THREE.CylinderGeometry(0.12, 0.12, 0.015, 14, 1, false, 0, Math.PI), mat(hc), head, 0, 0.08, 0.16).rotation.set(0, Math.PI / 2, 0); }
  if (o.headlamp) { part(new THREE.BoxGeometry(0.07, 0.05, 0.04), mat(0x222222), head, 0, 0.11, 0.2); part(new THREE.SphereGeometry(0.022, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff6d0, toneMapped: false }), head, 0, 0.11, 0.225); }
  if (o.headset) { part(new THREE.TorusGeometry(0.215, 0.018, 6, 16, Math.PI), mat(0x15171d), head, 0, 0.03, 0).rotation.y = Math.PI / 2;
    for (const sx of [-1, 1]) part(new THREE.CylinderGeometry(0.065, 0.065, 0.05, 10), mat(0x15171d), head, sx * 0.2, -0.01, 0).rotation.z = Math.PI / 2; }
  // brazos: hombro → codo → mano
  const arm = (sx: number) => {
    const sh = pivot(spine, sx * 0.29, 0.58, 0);
    part(new THREE.SphereGeometry(0.085, 10, 8), shirt, sh);
    part(new THREE.CapsuleGeometry(0.068, 0.24, 4, 8), shirt, sh, 0, -0.17, 0);
    const el = pivot(sh, 0, -0.34, 0);
    part(new THREE.CapsuleGeometry(0.058, 0.22, 4, 8), shirt, el, 0, -0.14, 0);
    const hand = part(new THREE.SphereGeometry(0.062, 10, 8), glove, el, 0, -0.3, 0.01); hand.scale.set(0.8, 1.15, 0.7);
    return { sh, el };
  };
  const L = arm(-1), R = arm(1);
  if (o.sling) { part(new THREE.BoxGeometry(0.22, 0.12, 0.2), mat(0x3a5a8a), spine, 0.12, 0.22, 0.14); }
  // piernas: cadera → rodilla → bota
  const leg = (sx: number) => {
    const hp = pivot(hips, sx * 0.12, -0.06, 0);
    part(new THREE.CapsuleGeometry(0.088, 0.3, 4, 8), pants, hp, 0, -0.22, 0);
    const kn = pivot(hp, 0, -0.45, 0);
    part(new THREE.CapsuleGeometry(0.075, 0.3, 4, 8), pants, kn, 0, -0.2, 0);
    part(new THREE.BoxGeometry(0.15, 0.11, 0.28), boots, kn, 0, -0.43, 0.05);
    return { hp, kn };
  };
  const LL = leg(-1), RL = leg(1);
  const limbs: Limbs = { lSh: L.sh, rSh: R.sh, lEl: L.el, rEl: R.el, lHip: LL.hp, rHip: RL.hp, lKn: LL.kn, rKn: RL.kn, spine, neck, root };
  const pose = o.pose ?? "stand";
  if (o.sling) { R.sh.visible = true; }
  const update = (t: number) => { applyPose(limbs, pose, t, seed, !!o.trappedArm); if (o.sling) { R.sh.rotation.set(-1.2, 0, -0.1); R.el.rotation.set(-1.4, 0, 0); } };
  update(0);
  return { g, update };
}
