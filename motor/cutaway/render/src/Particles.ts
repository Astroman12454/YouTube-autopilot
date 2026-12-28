import * as THREE from "three";
import { cloudShape, puffScale } from "./FxShapes";
import { FALL_AT } from "./Gestures";
import { has } from "./upgrades";

/** Mejora `impact_particles` (backlog n.º 7, 18-12-2026: «escenas más vivas»). Ráfagas cortas EN EL MUNDO 3D, pegadas al
 *  protagonista (así siguen a la cámara en barridos, giros y travellings; la primera versión en 2D se despegaba del personaje):
 *  - cheer, dance → confeti que cae alrededor;
 *  - panic, recoil o sacudida → dos nubecillas que levantan los pies, y se deshacen;
 *  - fall → el polvo, cuando da con la espalda en el suelo (a los FALL_AT s), no al empezar a resbalar.
 *  Rehechas el 24-12-2026 (vídeo de la suegra): eran bolas transparentes de medio metro que cruzaban la sala y cuatro estrellas detrás del titular, y
 *  salían hasta al llevarse la mano a la frente. Las chispas de `point` se quitan: salían siempre a la derecha, señalara adonde señalara.
 *  Piezas reutilizadas (sin crear geometría por fotograma) y deterministas: cada trozo del render paralelo pinta lo mismo. */
export type Burst = "confetti" | "dust" | "thud";
export const BURST_S = 0.7 + FALL_AT;

export const burstFor = (pose: string | undefined, shake: boolean): Burst | null =>
  pose === "cheer" || pose === "dance" ? "confetti" : pose === "fall" ? (has("clean_frame") ? null : "thud") /* el polvo de una caída lo levanta quien se cae, y cuando pega (SpillFx.ts) */ : pose === "panic" || pose === "recoil" || shake ? "dust" : null;

const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const COLORS = [0xffd23a, 0xff4d6d, 0x3ad1ff, 0x7cff6b, 0xffffff, 0xff9a1a];
const N_CONF = 40, N_DUST = 6;

const mat = (c: number) => new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, side: THREE.DoubleSide });

export function buildParticles() {
  const root = new THREE.Group(); root.visible = false; root.userData.air = true; root.renderOrder = 5;
  const conf = Array.from({ length: N_CONF }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.05), mat(COLORS[i % COLORS.length])); root.add(m); return m; });
  const dm = new THREE.MeshToonMaterial({ color: 0xe9dfcd, emissive: 0xe9dfcd, emissiveIntensity: 0.42 }), dust = Array.from({ length: N_DUST }, (_, i) => { const m = new THREE.Mesh(cloudShape(i), dm); root.add(m); return m; });
  const all = [...conf, ...dust];
  /** X, Z = pies del protagonista en el mundo; h = su altura (1,8 m); cam para que estrellas y papelitos miren a cámara. */
  const update = (kind: Burst | null, bt: number, X: number, Z: number, cam: THREE.Camera, seed: number, h = 1.8) => {
    all.forEach((m) => (m.visible = false));
    const t = kind === "thud" ? bt - FALL_AT : bt, S = 0.7; root.visible = !!kind && t >= 0 && t < S;
    if (!root.visible || !kind) return;
    const u = t / S, fade = 1 - u * u;
    if (kind === "confetti") conf.forEach((m, i) => {
      const r1 = rnd(seed + i), r2 = rnd(seed + i * 7.3), r3 = rnd(seed + i * 3.1);
      m.position.set(X + (r1 - 0.5) * 2.6, 0.75 * h + 0.9 + r2 * 0.6 - bt * (1.6 + r3), Z - 0.15 - r3 * 0.9);   // por detrás o al lado: nunca delante de la cara
      m.quaternion.copy(cam.quaternion); m.rotateZ(r3 * 6 + bt * 9 * (r1 > 0.5 ? 1 : -1)); m.rotateX(bt * 11 + i);
      m.visible = true; (m.material as THREE.MeshBasicMaterial).opacity = fade;
    });
    else dust.forEach((m, i) => {   // salen de los pies hacia fuera, se frenan y se deshacen
      const big = kind === "thud", r1 = rnd(seed + i), side = i % 2 ? 1 : -1, v = (u - 0.05 * Math.floor(i / 2)) / 0.85, k = 1 - Math.pow(1 - Math.max(0, Math.min(1, v)), 3), s = (big ? 0.46 : 0.27) * (0.75 + 0.5 * r1) * puffScale(v);
      m.visible = s > 0.02; m.position.set(X + side * ((big ? 0.55 : 0.2) + (big ? 0.55 : 0.34) * k * (0.6 + 0.5 * r1)), 0.1 + (big ? 0.18 : 0.1) * k + 0.1 * Math.floor(i / 2) * k, Z + 0.12 - 0.16 * Math.floor(i / 2));
      m.quaternion.copy(cam.quaternion); m.rotateZ(side * 0.3 * (r1 - 0.5)); m.scale.setScalar(Math.max(0.01, s));
    });
  };
  return { root, update };
}
