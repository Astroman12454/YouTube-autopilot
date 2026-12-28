/** CON QUÉ SE RESBALA O TROPIEZA (28-12-2026): si la frase lo dice —la cáscara de plátano, el jabón, el charco, el hielo, el juguete, la piedra, el aspersor—, está en el suelo y se ve: él lo pisa, y lo que se puede
 *  pisar sale disparado hacia donde se le van los pies. Lo elige `engine/spills.thing`; lo pone SpillFx.ts, en medidas del personaje. Función del tiempo. */
import * as THREE from "three";
import { castMaterials } from "./Cel";
import { dropGeo } from "./FxShapes";

export const THINGS = ["banana", "soap", "puddle", "ice", "toy", "rock", "sprinkler"] as const;
/** Lo que se queda donde está (y no sale volando). */
const STAYS = new Set(["puddle", "ice", "rock", "sprinkler"]);
const mat = (color: number, glow = 0) => new THREE.MeshToonMaterial({ color, ...(glow ? { emissive: color, emissiveIntensity: glow } : {}) });
const DROPS = 8, SPRAY = 14;
export function buildThing(kind: string): THREE.Group {
  const g = new THREE.Group(), add = (geo: THREE.BufferGeometry, c: number, x = 0, y = 0, z = 0, glow = 0) => { const m = new THREE.Mesh(geo, mat(c, glow)); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  if (kind === "banana") {   // cuatro tiras de cáscara abiertas y el rabito
    for (let i = 0; i < 4; i++) { const q = new THREE.Group(); q.rotation.y = 0.5 + (i * Math.PI) / 2; const a = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), mat(i % 2 ? 0xffd23a : 0xf7c22a)); a.scale.set(0.3, 0.07, 0.13); a.position.set(0.14, 0.09, 0); a.rotation.z = -0.42; q.add(a); g.add(q); }
    add(new THREE.CylinderGeometry(0.022, 0.034, 0.1, 10), 0x7a5a24, 0, 0.17, 0).rotation.z = 0.3;
  } else if (kind === "soap") { add(new THREE.CapsuleGeometry(0.08, 0.16, 6, 16), 0xf58ab8, 0, 0.08, 0).rotation.z = Math.PI / 2; g.children[0].scale.set(1, 1, 1.5); [[0.06, 0.18, 0.05, 0.045], [-0.05, 0.17, 0.08, 0.034], [0.0, 0.2, -0.05, 0.028]].forEach(([x, y, z, r]) => add(new THREE.SphereGeometry(r, 12, 10), 0xffffff, x, y, z, 0.4)); }
  else if (kind === "puddle" || kind === "ice") {   // plano, de borde irregular, con su brillo; y las gotas
    const blob = (R: number, c: number, y: number, glow: number, sx = 1.5) => { const s = new THREE.Shape(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2, r = R * (1 + 0.1 * Math.sin(a * 3 + 1) + 0.06 * Math.sin(a * 5)); if (i) s.lineTo(Math.cos(a) * r * sx, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r * sx, Math.sin(a) * r); } const m = add(new THREE.ShapeGeometry(s, 4), c, 0, y, 0, glow); m.rotation.x = -Math.PI / 2; m.castShadow = false; return m; };
    const wet = kind === "puddle"; blob(0.46, wet ? 0x58b4ee : 0xbfe8fb, 0.012, 0.3); const hi = blob(0.11, 0xffffff, 0.018, 0.6, 2.6); hi.position.x = -0.22; hi.position.z = -0.12;
    for (let i = 0; i < DROPS; i++) { const m = add(dropGeo(), wet ? 0x7cc8f4 : 0xe4f6ff, 0, 0, 0, 0.3); m.userData.gota = i; m.visible = false; }
  } else if (kind === "toy") {   // un cochecito
    add(new THREE.BoxGeometry(0.34, 0.1, 0.18), 0xe23a3a, 0, 0.12, 0); add(new THREE.BoxGeometry(0.18, 0.09, 0.16), 0x7cc8f4, -0.02, 0.21, 0); [[-0.1, 0.09], [0.1, 0.09], [-0.1, -0.09], [0.1, -0.09]].forEach(([x, z]) => { const w = add(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 14), 0x2a2a30, x, 0.06, z); w.rotation.x = Math.PI / 2; });
  } else if (kind === "rock") { const r = add(new THREE.SphereGeometry(0.17, 9, 6), 0x9aa0a8, 0, 0.09, 0); r.scale.set(1.15, 0.85, 0.95); add(new THREE.SphereGeometry(0.09, 8, 6), 0x868c94, 0.18, 0.04, 0.05); }
  else {   // el aspersor del césped, regando
    add(new THREE.CylinderGeometry(0.05, 0.075, 0.26, 12), 0x6a7080, 0, 0.13, 0); add(new THREE.CylinderGeometry(0.12, 0.09, 0.09, 16), 0x2f9ad8, 0, 0.3, 0); add(new THREE.SphereGeometry(0.055, 12, 10), 0xffd23a, 0, 0.37, 0);
    for (let i = 0; i < SPRAY; i++) { const m = add(dropGeo(), 0x7cc8f4, 0, 0, 0, 0.3); m.userData.riego = i; } }
  castMaterials(g, new Set()); g.traverse((o) => { o.userData.air = true; }); return g;
}
/** `f`: fotogramas desde que lo pisa; `sd`: hacia dónde se le van los pies; `x`, `z`: dónde lo pisa; `stays`: ha tropezado con ello, no lo ha pisado. */
export function moveThing(g: THREE.Group, kind: string, f: number, sd: number, x = 0, z = 0, stays = false) {
  const fly = !STAYS.has(kind) && !stays, u = Math.max(0, f) / 20; g.position.set(x, 0, z); g.rotation.set(0, 0, 0); g.visible = !fly || u < 1.6;
  if (fly && f > 0) { g.position.set(x + sd * (0.1 + 2.5 * u), Math.max(0, 4 * 1.15 * u * (1 - u)), z + 0.1 * u); g.rotation.z = -sd * u * 13; }
  g.children.forEach((m) => { const r = m.userData.riego as number | undefined; if (r === undefined) return; const v = (((f / 16 + r / SPRAY * 3.7) % 1) + 1) % 1, s = r % 2 ? 1 : -1, w = 0.55 + 0.5 * ((r * 0.618) % 1);   // dos chorros en arco
    m.position.set(s * w * v, 0.36 + 1.5 * v * (1 - v) - 0.34 * v * v, 0.12 * Math.sin(r * 2.1)); m.rotation.z = -s * (0.5 + 2.1 * v); m.scale.setScalar(0.15 * (1 - 0.35 * v)); });
  g.children.forEach((m) => { const i = m.userData.gota as number | undefined; if (i === undefined) return; const v = (f - 0.4 * (i % 3)) / 13, a = (i / DROPS) * Math.PI * 2 + 0.4, far = 0.5 + 0.35 * ((i * 0.37) % 1); m.visible = v > 0 && v < 1; if (!m.visible) return;   // la salpicadura
    m.position.set(Math.cos(a) * far * v * 1.3, 4 * (0.45 + 0.3 * ((i * 0.61) % 1)) * v * (1 - v), Math.sin(a) * far * v * 0.6); m.rotation.z = -Math.cos(a) * (0.6 + 1.6 * v); m.scale.setScalar(0.13 * (1 - 0.5 * v)); });
}
