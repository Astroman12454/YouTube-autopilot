import * as THREE from "three";

/** Nubes del kit a 146–168 metros. Cada nube es una superficie cerrada y el
 * anillo entero se dibuja en una sola llamada. El color queda en los vértices. */
export function cloudRing(top: string, bottom: string) {
  const zenith = new THREE.Color(top), sky = new THREE.Color(bottom);
  // Mantener las paletas nocturnas y de madrugada sin nubes blancas.
  if (zenith.r + zenith.g + zenith.b < 0.26 || sky.r + sky.g + sky.b < 0.5) return;
  const g = new THREE.SphereGeometry(1, 36, 16);
  const position = g.getAttribute("position");
  const colors = new THREE.Float32BufferAttribute(new Float32Array(position.count * 3), 3);
  const shade = sky.clone().lerp(zenith, 0.36);
  const highlight = new THREE.Color(0xfffcf4).lerp(sky, 0.12);
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i);
    const crest = 0.72 + 0.24 * Math.cos(9*x+0.7) + 0.12 * Math.cos(4*x-0.6);
    position.setY(i, y > 0 ? y * crest : y * 0.32);
    const color = shade.clone().lerp(highlight, THREE.MathUtils.smoothstep(y + 0.2 * x, -0.8, 0.6));
    colors.setXYZ(i, color.r, color.g, color.b);
  }
  g.setAttribute("color", colors);
  const clouds = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({vertexColors:true, fog:false}), 14);
  clouds.userData.decor = true;
  clouds.userData.air = true;
  for (let i = 0; i < clouds.count; i++) {
    const a = (i + 0.46) * 2 * Math.PI / clouds.count;
    const r = i % 2 ? 146 : 168;
    const m = new THREE.Matrix4().makeRotationY(-a);
    m.scale(new THREE.Vector3(14 + (i*3 % 8), 5 + i%4, 8));
    m.setPosition(Math.sin(a)*r, 23 + (i*7 % 14), -Math.cos(a)*r);
    clouds.setMatrixAt(i, m);
  }
  return clouds;
}

/** Fondo lejano (Luis, 20-12-2026: «escenarios, fondos, cielo… mucho más detallados y realistas»): detrás de cada exterior, tres capas
 *  de lejanía a 150–220 m que se van aclarando hacia el color del horizonte (perspectiva aérea): colinas con línea de árboles, mesetas
 *  de desierto o un perfil de ciudad con azoteas. A escala real (colinas de 6–18 m, edificios de 4–9 plantas), en 360° y una llamada
 *  de dibujo por capa. `kind` sale del nombre y la descripción del sitio (`farKind`). */
export type FarKind = "hills" | "city" | "desert" | "none";
export const farKind = (text: string): FarKind => {
  const t = text.toLowerCase();
  if (/\b(sea|ocean|beach|cruise|boat|ship|island|pier|boardwalk|space|moon|planet|heaven|cloud|sky|underwater|pixel|arcade|void|lair)/.test(t)) return "none";
  if (/\b(desert|rodeo|canyon|western|mesa|route|cactus|ranch|texas)/.test(t)) return "desert";
  if (/\b(city|street|downtown|times|vegas|hollywood|mall|parking|rooftop|gas|station|stadium|arena|nascar|airport|highway|drive|plaza|avenue|subway|skyline|store|market|diner|motel|hospital|office|bank|court)/.test(t)) return "city";
  return "hills";
};
const rnd = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
export function farBackdrop(kind: FarKind, ground: THREE.ColorRepresentation, horizon: THREE.ColorRepresentation, seed = 1) {
  if (kind === "none") return null;
  const hz = new THREE.Color(horizon), land = new THREE.Color(ground), root = new THREE.Group(), R = rnd(seed * 7919 + 17);
  if (hz.r + hz.g + hz.b < 0.5) return null;   // paletas de noche: sin capas claras
  root.userData.decor = true; root.userData.air = true; root.userData.clouds = true;   // de noche se oculta con las nubes (Atmos)
  const base = kind === "city" ? new THREE.Color(0x5a6a94) : kind === "desert" ? new THREE.Color(0xb8743e) : land.clone().multiplyScalar(0.62).lerp(new THREE.Color(0x2f6a4a), 0.35);
  [[150, 0.42, 1.0], [185, 0.64, 1.25], [220, 0.82, 1.6]].forEach(([r, air, tall], li) => {
    const pos: number[] = [], col: number[] = [], idx: number[] = [], c0 = base.clone().lerp(hz, air), c1 = c0.clone().lerp(new THREE.Color(0xffffff), 0.1);
    const push = (a: number, y: number, top: boolean) => { pos.push(Math.sin(a) * r, y, -Math.cos(a) * r); const c = top ? c1 : c0; col.push(c.r, c.g, c.b); };
    const quad = (a0: number, a1: number, h0: number, h1: number) => { const n = pos.length / 3; push(a0, -2, false); push(a1, -2, false); push(a1, h1, true); push(a0, h0, true); idx.push(n, n + 1, n + 2, n, n + 2, n + 3); };
    if (kind === "city") {
      let a = R() * 0.1;
      while (a < Math.PI * 2) { const w = (7 + R() * 16) / r, h = (li === 0 ? 7 : 9) + R() * R() * 15 * tall, gap = R() < 0.25 ? (2 + R() * 6) / r : 0;
        quad(a, a + w, h, h); if (R() < 0.35) quad(a + w * 0.3, a + w * 0.7, h + 1.5 + R() * 2.5, h + 1.5 + R() * 2.5);   // casetón o depósito en la azotea
        a += w + gap; }
    } else {
      const N = 240, p1 = R() * 6.28, p2 = R() * 6.28, p3 = R() * 6.28, f = 3 + Math.floor(R() * 3);
      const H = (a: number) => { const s = 0.5 + 0.28 * Math.sin(f * a + p1) + 0.16 * Math.sin((f * 2 + 1) * a + p2) + 0.06 * Math.sin((f * 5 + 2) * a + p3);
        const y = kind === "desert" ? Math.min(0.62, Math.max(0.12, s * 1.5 - 0.3)) : s;   // mesetas: cimas planas y valles abiertos
        const trees = kind === "hills" && li === 0 ? 0.9 * Math.abs(Math.sin(a * 190 + p3)) : 0;   // línea de árboles en la capa cercana
        return (3 + 9 * y) * tall + trees; };
      for (let i = 0; i < N; i++) { const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2; quad(a0, a1, H(a0), H(a1)); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide })); m.userData.decor = true; m.userData.air = true; m.renderOrder = -1; root.add(m);
  });
  return root;
}

/** Cielo pintado: degradado con una franja luminosa sobre el horizonte y nubes altas en pinceladas suaves (antes, un degradado liso). */
export function paintedSky(top: string, bottom: string, seed = 1) {
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = 256; const c = cv.getContext("2d")!;
  const A = new THREE.Color(top), B = new THREE.Color(bottom), glow = B.clone().lerp(new THREE.Color(0xfff2d8), 0.35), R = rnd(seed * 104729 + 3);
  // degradado fila a fila (sin createLinearGradient: check_sets corre en Node con un lienzo mínimo)
  const stops: [number, THREE.Color][] = [[0, A.clone().multiplyScalar(0.88)], [0.43, A], [0.48, A.clone().lerp(B, 0.5)], [0.505, glow], [0.53, B], [1, B]];
  for (let y = 0; y < 256; y++) { const v = y / 255; let k = 0; while (k < stops.length - 2 && v > stops[k + 1][0]) k++;
    const [v0, c0] = stops[k], [v1, c1] = stops[k + 1]; c.fillStyle = `#${c0.clone().lerp(c1, Math.min(1, Math.max(0, (v - v0) / (v1 - v0)))).getHexString()}`; c.fillRect(0, y, 512, 1); }
  if (typeof c.ellipse === "function" && A.r + A.g + A.b > 0.26 && B.r + B.g + B.b > 0.5) {   // nubes altas solo de día
    const w = new THREE.Color(0xffffff).lerp(B, 0.15).getStyle();
    for (let i = 0; i < 16; i++) { const x = R() * 512, y = 74 + R() * 44, rx = 22 + R() * 50, ry = 1.2 + R() * 2.2;
      c.globalAlpha = 0.06 + R() * 0.09; c.fillStyle = w;
      for (let k = 0; k < 4; k++) { c.beginPath(); c.ellipse(x + (R() - 0.5) * rx, y + (R() - 0.5) * 5, rx * (0.5 + R() * 0.5), ry, -0.06, 0, Math.PI * 2); c.fill();
        if (x < 80) { c.beginPath(); c.ellipse(x + 512, y, rx, ry, -0.06, 0, Math.PI * 2); c.fill(); } } }   // costura: lo que cae en el borde se repite al otro lado
    c.globalAlpha = 1;
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; return tex;
}
