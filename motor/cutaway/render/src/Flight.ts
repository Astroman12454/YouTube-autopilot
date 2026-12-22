import * as THREE from "three";

/** Vuelo con los sopladores de hojas de la armadura casera (22-12-2026, vídeo de Times Square). Campo `fly` de la mascota:
 *  up (despega y se queda flotando), hover (flotando), launch (despega y sale por arriba), land (baja y aterriza),
 *  sputter (flota, un soplador falla a tirones y cae al suelo a ~1,7 s) y crash (cae del cielo y se estampa contra el suelo).
 *  `flyLift` = metros sobre el suelo; `flyTilt` = bamboleo del cuerpo. Los chorros salen de las boquillas (`userData.nozzle`). */
export const FLY = ["up", "hover", "launch", "land", "sputter", "crash"] as const;
export const HOVER_M = 0.85;
export const SPUTTER_FALL = 1.7;   // = sfx2: el golpe al caer
export const CRASH_HIT = 0.75;

const ease = (u: number) => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v); };

export function flyLift(mode: string | undefined, bt: number, t: number): number {
  const bob = 0.07 * Math.sin(t * 3.1) + 0.03 * Math.sin(t * 7.3);
  switch (mode) {
    case "up": { const u = ease((bt - 0.15) / 0.8); return u * (HOVER_M + 0.12 * Math.sin(Math.min(1, Math.max(0, bt - 0.95) / 0.5) * Math.PI)) + u * bob; }
    case "hover": return HOVER_M + bob;
    case "launch": { const s = Math.max(0, bt - 0.2); return Math.min(14, 0.5 * s + 2.4 * s * s) + 0.04 * Math.sin(t * 9); }
    case "land": { const u = ease((bt - 0.1) / 0.9); return (1 - u) * (HOVER_M + bob); }
    case "sputter": {
      if (bt >= SPUTTER_FALL) { const s = bt - SPUTTER_FALL; return Math.max(0, HOVER_M - 4.9 * s * s); }
      const jerk = [0.35, 0.8, 1.2].reduce((a, k) => a + (bt > k ? 0.12 * Math.exp(-(bt - k) * 9) : 0), 0);
      return HOVER_M + bob - jerk - 0.08 * Math.max(0, bt - 0.3);
    }
    case "crash": { const s = Math.min(bt, CRASH_HIT); return Math.max(0, 6.5 * (1 - (s / CRASH_HIT) ** 2)); }
    default: return 0;
  }
}

/** Bamboleo al volar: se inclina adelante y oscila de lado (más cuando falla). Rad, eje z (lado) y x (adelante). */
export function flyTilt(mode: string | undefined, bt: number, t: number): [number, number] {
  if (!mode) return [0, 0];
  const lift = flyLift(mode, bt, t);
  if (lift < 0.02 && mode !== "launch") return [0, 0];
  const bad = mode === "sputter" ? 2.4 : mode === "crash" ? 0 : 1;
  return [0.07 * bad * Math.sin(t * 2.3) + (mode === "sputter" ? 0.18 * Math.sin(t * 11) * Math.min(1, bt / 0.6) : 0), mode === "launch" ? 0.12 : 0.08];
}

/** Chorros de los sopladores: hojas secas y rachas de aire que salen de las boquillas hacia abajo; al acercarse al suelo levantan un
 *  remolino de hojas; con `sputter` el chorro izquierdo se corta a tirones y echa bocanadas de humo negro. */
export function buildJets(scene: THREE.Scene, root: THREE.Object3D) {
  const g = new THREE.Group(); g.userData.air = true; g.visible = false; scene.add(g);
  const T = (c: number, o = 1) => new THREE.MeshToonMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o >= 1 });
  const leafG = new THREE.PlaneGeometry(0.07, 0.045);
  const leafCols = [0xd8892a, 0xc2a03a, 0x8a5a2a, 0x6aa03a, 0xe0b040];
  const N = 22;
  const leaves = [...Array(N)].map((_, i) => { const m = new THREE.Mesh(leafG, new THREE.MeshToonMaterial({ color: leafCols[i % 5], side: THREE.DoubleSide })); g.add(m); return m; });
  const airM = T(0xffffff, 0.45);
  const streaks = [...Array(10)].map(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.34, 0.018), airM); g.add(m); return m; });
  const smokeM = T(0x2a2a2e, 0.7);
  const smoke = [...Array(5)].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), smokeM); g.add(m); return m; });
  let noz: THREE.Object3D[] | null = null;
  const tmp = new THREE.Vector3();
  const hash = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  return {
    update(on: boolean, mode: string | undefined, bt: number, t: number) {
      g.visible = on && !!mode;
      if (!g.visible) return;
      if (!noz) { noz = []; root.traverse((o) => { if (o.userData.nozzle) noz!.push(o); }); noz.sort((a, b) => (a.userData.nozzle as number) - (b.userData.nozzle as number)); }
      if (!noz.length) { g.visible = false; return; }
      const lift = flyLift(mode, bt, t);
      const dead = mode === "sputter" && bt >= SPUTTER_FALL;
      const crashOff = mode === "crash" && bt >= CRASH_HIT;
      const landed = mode === "land" && lift < 0.03;
      const leftOff = (k: number) => mode === "sputter" && k === 0 && (bt > 0.3 && (Math.sin(bt * 17) > -0.2 || bt > 1.25));
      const pos = noz.map((n) => n.getWorldPosition(new THREE.Vector3()));
      const live = (k: number) => !dead && !crashOff && !landed && !leftOff(k);
      leaves.forEach((m, i) => {
        const k = i % pos.length, u = (t * 1.6 + hash(i)) % 1, p0 = pos[k];
        m.visible = live(k) || (dead || crashOff || landed ? u > 0.5 && hash(i + 7) > 0.5 : false);
        if (!m.visible) return;
        const fall = 1.8 * u;   // baja desde la boquilla
        const ground = Math.max(0, p0.y - fall);
        const spread = (0.15 + 0.9 * u) * (hash(i + 3) - 0.5) * 2;
        const onGround = p0.y - fall <= 0.03;
        const out = onGround ? (fall - p0.y) * 1.4 : 0;   // al tocar el suelo salen hacia fuera
        const ang = hash(i + 11) * Math.PI * 2;
        m.position.set(p0.x + spread * 0.5 + Math.cos(ang) * out, onGround ? 0.03 + 0.25 * Math.abs(Math.sin(t * 6 + i)) * Math.max(0, 1 - out) : ground, p0.z + spread * 0.25 + Math.sin(ang) * out * 0.6);
        m.rotation.set(t * 7 + i, t * 5 + i * 2, t * 3);
        m.scale.setScalar(1.4 * (1 - 0.5 * u));
      });
      streaks.forEach((m, i) => {
        const k = i % pos.length, u = (t * 3.2 + hash(i + 40)) % 1, p0 = pos[k];
        m.visible = live(k) && lift > 0.05; if (!m.visible) return;
        m.position.set(p0.x + (hash(i + 5) - 0.5) * 0.12, p0.y - 0.2 - 1.2 * u, p0.z + (hash(i + 9) - 0.5) * 0.1);
        m.scale.set(1, 1 + u, 1); (m.material as THREE.MeshToonMaterial).opacity = 0.45 * (1 - u);
      });
      smoke.forEach((m, i) => {
        const u = (t * 1.3 + i / smoke.length) % 1;
        m.visible = mode === "sputter" && bt > 0.3 && !dead; if (!m.visible) return;
        const p0 = pos[0]; tmp.set(p0.x - 0.1 - 0.5 * u, p0.y - 0.1 + 0.4 * u, p0.z - 0.1);
        m.position.copy(tmp); m.scale.setScalar(0.6 + 2.2 * u);
      });
    },
  };
}
