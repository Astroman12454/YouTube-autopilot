import * as THREE from "three";

/** Mejora `impact_particles` (backlog n.º 7, 18-12-2026: «escenas más vivas»). Ráfagas de 0,7 s EN EL MUNDO 3D, pegadas al
 *  protagonista (así siguen a la cámara en barridos, giros y travellings; la primera versión en 2D se despegaba del personaje):
 *  - cheer → confeti que cae alrededor;
 *  - panic, recoil, facepalm o sacudida → nube de polvo en los pies y cuatro estrellitas girando por encima de la gorra;
 *  - point → chispas que salen a la altura de la mano.
 *  Piezas reutilizadas (sin crear geometría por fotograma) y deterministas: cada trozo del render paralelo pinta lo mismo. */
export type Burst = "confetti" | "dust" | "sparks";
export const BURST_S = 0.7;

export const burstFor = (pose: string | undefined, shake: boolean): Burst | null =>
  pose === "cheer" || pose === "dance" ? "confetti" : pose === "point" ? "sparks" : pose === "panic" || pose === "fall" || pose === "recoil" || pose === "facepalm" || shake ? "dust" : null;

const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const COLORS = [0xffd23a, 0xff4d6d, 0x3ad1ff, 0x7cff6b, 0xffffff, 0xff9a1a];
const N_CONF = 40, N_DUST = 10, N_STAR = 4, N_SPARK = 12;

function starGeo(r: number) {
  const s = new THREE.Shape();
  for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + (k * Math.PI) / 5, rr = k % 2 ? r * 0.45 : r; k ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  return new THREE.ShapeGeometry(s);
}
const mat = (c: number) => new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, side: THREE.DoubleSide });

export function buildParticles() {
  const root = new THREE.Group(); root.visible = false; root.userData.air = true; root.renderOrder = 5;
  const conf = Array.from({ length: N_CONF }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.05), mat(COLORS[i % COLORS.length])); root.add(m); return m; });
  const dust = Array.from({ length: N_DUST }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), mat(0xe9e2d4)); root.add(m); return m; });
  const sg = starGeo(0.09);
  const stars = Array.from({ length: N_STAR }, () => { const m = new THREE.Mesh(sg, mat(0xffd23a)); const o = new THREE.Mesh(starGeo(0.115), mat(0x1d1d22)); o.position.z = -0.004; m.add(o); root.add(m); return m; });
  const sparks = Array.from({ length: N_SPARK }, (_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.025, 0.025), mat(i % 3 ? 0xffd23a : 0xffffff)); root.add(m); return m; });
  const all = [...conf, ...dust, ...stars, ...sparks];
  /** X, Z = pies del protagonista en el mundo; h = su altura (1,8 m); cam para que estrellas y papelitos miren a cámara. */
  const update = (kind: Burst | null, bt: number, X: number, Z: number, cam: THREE.Camera, seed: number, h = 1.8) => {
    all.forEach((m) => (m.visible = false));
    root.visible = !!kind && bt >= 0 && bt < BURST_S;
    if (!root.visible || !kind) return;
    const u = bt / BURST_S, fade = 1 - u * u;
    const show = (m: THREE.Mesh, op: number) => { m.visible = true; (m.material as THREE.MeshBasicMaterial).opacity = op; };
    if (kind === "confetti") conf.forEach((m, i) => {
      const r1 = rnd(seed + i), r2 = rnd(seed + i * 7.3), r3 = rnd(seed + i * 3.1);
      m.position.set(X + (r1 - 0.5) * 2.6, 0.75 * h + 0.9 + r2 * 0.6 - bt * (1.6 + r3), Z - 0.15 - r3 * 0.9);   // por detrás o al lado: nunca delante de la cara
      m.quaternion.copy(cam.quaternion); m.rotateZ(r3 * 6 + bt * 9 * (r1 > 0.5 ? 1 : -1)); m.rotateX(bt * 11 + i);
      show(m, fade);
    });
    else if (kind === "dust") {
      dust.forEach((m, i) => {
        const r1 = rnd(seed + i), side = i % 2 ? 1 : -1, d = (0.12 + 0.5 * r1) * Math.min(1, u * 2.2);
        m.position.set(X + side * (0.18 + d), 0.06 + 0.12 * r1 * u, Z + (rnd(seed + i * 5) - 0.5) * 0.5);
        m.scale.setScalar(0.6 + 1.3 * u * (0.6 + r1)); show(m, 0.85 * fade);
      });
      stars.forEach((m, i) => {
        const a = bt * 7 + (i * Math.PI) / 2;
        m.position.set(X + Math.cos(a) * 0.38, h * 1.06 + 0.06 * Math.sin(a * 2), Z + Math.sin(a) * 0.38);
        m.quaternion.copy(cam.quaternion); show(m, fade);
      });
    } else sparks.forEach((m, i) => {
      const r1 = rnd(seed + i), a = -0.8 + r1 * 1.6, L = 0.12 + 0.45 * u, ox = X + 0.55, oy = 0.72 * h;
      m.position.set(ox + Math.cos(a) * L, oy + Math.sin(a) * L, Z + 0.05);
      m.rotation.set(0, 0, a); show(m, fade);
    });
  };
  return { root, update };
}
