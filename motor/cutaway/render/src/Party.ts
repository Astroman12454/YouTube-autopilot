import * as THREE from "three";
import { has } from "./upgrades";

/** Luces de fiesta (19-12-2026, «gráficos al máximo» para los vídeos de fiesta, boda, discoteca, concierto…). Campo del beat:
 *  `"lights": "party"` → 4 focos de colores que barren la sala desde arriba con su charco de luz en el suelo, bola de espejos
 *  girando con destellos por todo el sitio y la luz del escenario bajada y teñida. Vale en interiores y exteriores (de noche luce más).
 *  Determinista (mismo t → misma imagen en cada trozo del render paralelo) y sin geometría nueva por fotograma.
 *  Debe llamarse DESPUÉS de Atmos.update (que devuelve las luces a su estado original cada fotograma). */
export const LIGHTS = ["party"] as const;
const COLORS = [0xff3fb4, 0x35e0ff, 0xffd23a, 0x7dff4a];
const N_SPARK = 140;

function beamTexture() {
  const cv = document.createElement("canvas"); cv.width = 4; cv.height = 64; const c = cv.getContext("2d")!;
  const g = c.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, "rgba(255,255,255,0.95)"); g.addColorStop(1, "rgba(255,255,255,0.05)");
  c.fillStyle = g; c.fillRect(0, 0, 4, 64); return new THREE.CanvasTexture(cv);
}
function poolTexture() {
  const cv = document.createElement("canvas"); cv.width = cv.height = 64; const c = cv.getContext("2d")!;
  const g = c.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.6, "rgba(255,255,255,0.45)"); g.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = g; c.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv);
}
function mirrorTexture() {
  const cv = document.createElement("canvas"); cv.width = 128; cv.height = 64; const c = cv.getContext("2d")!;
  for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) { const v = 150 + ((x * 37 + y * 91) % 100); c.fillStyle = `rgb(${v},${v},${v + 10})`; c.fillRect(x * 8 + 0.5, y * 8 + 0.5, 7, 7); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function buildParty() {
  const root = new THREE.Group(); root.userData.air = true; root.userData.party = true; root.visible = false;
  const add = (m: THREE.Material) => Object.assign(m, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const beamTex = beamTexture(), poolTex = poolTexture();
  const beams = COLORS.map((c) => {
    const geo = new THREE.CylinderGeometry(0.06, 0.95, 1, 20, 1, true); geo.translate(0, -0.5, 0);   // vértice arriba, base abajo
    const m = new THREE.Mesh(geo, add(new THREE.MeshBasicMaterial({ color: c, map: beamTex, opacity: 0.22, side: THREE.DoubleSide })));
    const pool = new THREE.Mesh(new THREE.CircleGeometry(1.35, 28), add(new THREE.MeshBasicMaterial({ color: c, map: poolTex, opacity: 0.55 })));
    pool.rotation.x = -Math.PI / 2;
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.3, 14), new THREE.MeshStandardMaterial({ color: 0x1c1c22, emissive: c, emissiveIntensity: 0.6 }));
    [m, pool, lamp].forEach((o) => { o.frustumCulled = false; o.renderOrder = 5; root.add(o); });
    return { m, pool, lamp };
  });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 16), new THREE.MeshStandardMaterial({ map: mirrorTexture(), metalness: 0.9, roughness: 0.18, emissive: 0x6a6a80, emissiveIntensity: 0.55 }));
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 6), new THREE.MeshBasicMaterial({ color: 0x222222 }));
  root.add(ball, cord);
  // velo oscuro delante de la cámara: la sala queda en penumbra y los focos destacan (lo de detrás del velo se dibuja después)
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ color: 0x120a24, transparent: true, opacity: 0.3, depthTest: false, depthWrite: false, toneMapped: false }));
  veil.renderOrder = 4; veil.frustumCulled = false; root.add(veil);
  // destellos de la bola: puntos fijos en una esfera grande que gira con ella
  const pos = new Float32Array(N_SPARK * 3), col = new Float32Array(N_SPARK * 3);
  for (let i = 0; i < N_SPARK; i++) {
    const u = (Math.sin(i * 12.9898) * 43758.5453) % 1, v = (Math.sin(i * 78.233) * 12543.123) % 1;
    const th = Math.abs(u) * Math.PI * 2, ph = Math.acos(1 - 2 * Math.abs(v)) * 0.85 + 0.25;
    pos.set([Math.sin(ph) * Math.cos(th), -Math.cos(ph), Math.sin(ph) * Math.sin(th)], i * 3);
    const c = new THREE.Color(i % 3 ? 0xffffff : COLORS[i % 4]); col.set([c.r, c.g, c.b], i * 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const sparks = new THREE.Points(g, add(new THREE.PointsMaterial({ size: 0.11, map: poolTex, vertexColors: true, opacity: 0.9 })));
  sparks.frustumCulled = false; sparks.renderOrder = 5; root.add(sparks);

  // en la calle no hay techo del que colgar una bola (27-12-2026: colgaba de un hilo que se perdía en el cielo): dos postes detrás de la gente y una guirnalda de bombillas de colores
  const yard = new THREE.Group(), WIRE = 0x3a3e4a, HANG = [[-2.5, 3.25], [0, 2.95], [2.5, 3.25]] as const, bulbs: THREE.Mesh[] = []; yard.visible = false; root.add(yard);
  { const toon = (c: number, e = 0) => new THREE.MeshToonMaterial({ color: c, emissive: c, emissiveIntensity: e }); [-2.5, 2.5].forEach((x) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 3.35, 14), toon(WIRE)); q.position.set(x, 1.675, 0); yard.add(q); });
    for (const lane of [0, 1]) { const at = (u: number) => new THREE.Vector3(-2.5 + 5 * u, HANG[0][1] - lane * 0.02 - (0.42 + 0.2 * lane) * 4 * u * (1 - u), lane * 0.5), L = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 17 }, (_, i) => at(i / 16))), 48, 0.013, 6), toon(WIRE)); yard.add(L);
      for (let i = 0; i < 11; i++) { const p = at((i + 0.5 + 0.25 * lane) / 11.5), b = new THREE.Mesh(new THREE.SphereGeometry(0.075, 18, 14), toon(COLORS[(i + lane * 2) % COLORS.length], 0.75)); b.position.copy(p).add(new THREE.Vector3(0, -0.095, 0)); b.scale.set(1, 1.2, 1); const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.036, 0.05, 12), toon(WIRE)); cap.position.copy(p).add(new THREE.Vector3(0, -0.02, 0)); yard.add(b, cap); bulbs.push(b); } } }

  /** cx, cz: dónde está el protagonista (los focos barren a su alrededor); top: altura del techo (o 7 m fuera). */
  const update = (s: THREE.Scene, on: boolean, t: number, cx: number, cz: number, top: number, roomR: number, cam?: THREE.Camera, indoor = true) => {
    if (!root.parent) s.add(root);
    root.visible = on;
    if (!on) return;
    s.traverse((o) => {   // bajar y teñir la luz del sitio (Atmos la restaura en el siguiente fotograma)
      const l = o as THREE.Light;
      if (!l.isLight) return;
      const T = has("clean_frame"); l.intensity *= T ? 0.72 : (l as THREE.HemisphereLight).isHemisphereLight || (l as THREE.AmbientLight).isAmbientLight ? 0.42 : 0.45;   // con el sitio ya apagado aparte, la luz de la gente baja menos
      l.color.lerp(new THREE.Color(0x8a6cff), T ? 0.24 : 0.35);
    });
    const yTop = top - 0.25;
    beams.forEach(({ m, pool, lamp }, i) => {
      const ax = cx + (i - 1.5) * 2.2, az = cz - 3.6 - (i % 2) * 1.4;   // detrás del protagonista: no tapan la cara
      const ph = t * (0.9 + 0.17 * i) + i * 1.9;
      const fx = cx + Math.sin(ph) * Math.min(3.2, roomR), fz = cz - 1.4 + Math.cos(ph * 0.8) * 1.3;
      const dir = new THREE.Vector3(fx - ax, -yTop, fz - az), len = dir.length();
      m.position.set(ax, yTop, az); m.scale.set(1, len, 1);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.normalize());
      lamp.position.set(ax, yTop + 0.05, az); lamp.quaternion.copy(m.quaternion);
      pool.position.set(fx, 0.02 + i * 0.002, fz);
      const pulse = 0.75 + 0.25 * Math.sin(t * 6.3 + i * 2.1);
      (m.material as THREE.MeshBasicMaterial).opacity = 0.15 * pulse; (pool.material as THREE.MeshBasicMaterial).opacity = 0.55 * pulse;
    });
    if (cam) { cam.updateMatrixWorld(); veil.position.set(0, 0, -0.5).applyMatrix4(cam.matrixWorld); veil.quaternion.setFromRotationMatrix(cam.matrixWorld); }
    const tidy = has("clean_frame"); beams.forEach(({ m, pool }) => { if (tidy) { (m.material as THREE.MeshBasicMaterial).opacity *= indoor ? 1.7 : 1.3; (pool.material as THREE.MeshBasicMaterial).opacity *= indoor ? 1.6 : 1.25; } });   // el sitio se apaga en el último paso (ClayDepth.dusk), con los focos ya dibujados
    veil.visible = !!cam && !tidy; (veil.material as THREE.MeshBasicMaterial).opacity = indoor ? 0.45 : 0.25;
    const by = Math.min(yTop - 0.6, 2.9);
    ball.position.set(cx + 1.6, by, cz - 3.4); ball.rotation.y = t * 0.9;
    cord.position.set(cx + 1.6, (by + yTop) / 2 + 0.17, cz - 3.4); cord.scale.set(1, Math.max(0.05, yTop - by - 0.34), 1);
    const out = !indoor && has("clean_frame"); ball.visible = cord.visible = sparks.visible = !out; yard.visible = out; if (out) { yard.position.set(cx, 0, cz - 2.9); bulbs.forEach((q, i) => { (q.material as THREE.MeshToonMaterial).emissiveIntensity = 0.45 + 0.4 * Math.max(0, Math.sin(t * 4.2 + (i % 4) * (Math.PI / 2))); }); }
    sparks.position.copy(ball.position); sparks.rotation.y = t * 0.9; sparks.scale.setScalar(Math.min(5, roomR + 1));
    (sparks.material as THREE.PointsMaterial).opacity = 0.65 + 0.3 * Math.sin(t * 9.1);
  };
  return { root, update };
}
