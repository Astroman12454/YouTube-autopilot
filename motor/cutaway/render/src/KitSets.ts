/* ============================================================================================
 * Kit de escenarios (Luis, 14-12-2026: «añadir una base de escenarios muy amplia al motor»; eligió «kit + catálogo», 60 sitios o más).
 * Los sitios se describen como DATOS en kit_places.json (sala o exterior, medidas, colores, suelo, carteles y dónde va cada objeto) y
 * aquí se construyen con piezas a escala real. Pasan por camera() de Toon3D igual que los escenarios hechos a mano: nada flota, nada
 * atraviesa nada, nada delante del personaje, escala real; las salas salen completas (4 paredes, techo y exterior por las ventanas,
 * completeRoom) y los exteriores con cúpula de cielo, colinas y suelo con detalle en 360°.
 * Todo objeto es un grupo apoyado en el suelo (y = 0) con su `kind` (control de choques); los conjuntos que se tocan por naturaleza
 * (mesa con sillas, escritorio con su silla) son UNA pieza.
 * ========================================================================================== */
import placesData from "./kit_places.json";

/* eslint-disable @typescript-eslint/no-explicit-any */
type O = Record<string, any>;
export type KitPlace = {
  name: string; desc: string; indoor: boolean; deep?: boolean;
  wall?: string; side?: string; ceil?: string; floor?: string; floorTex?: [string, string, string]; ground?: string;
  sky?: [string, string]; horizon?: string; light?: [string, string, string, number]; windows?: boolean; ceilH?: number;
  sign?: [string, string, string]; signY?: number; signX?: number; bare?: boolean; props: [string, number, number, number?, O?][];
};
export const KIT_PLACES: KitPlace[] = (placesData as unknown as { places: KitPlace[] }).places;
const hex = (s: string | undefined, d: number) => (s ? parseInt(s.replace("#", ""), 16) : d);

/** Instala los sitios del kit en los registros de Toon3D (SETS, CAMS, ROOMS, INDOOR, SUN, HORIZON). */
export function installKitSets(A: O) {
  const { THREE } = A;
  for (const p of KIT_PLACES) {
    const name = `toon_${p.name}`;
    if (A.SETS[name]) throw new Error(`kit_places: ${name} ya existe como escenario hecho a mano`);
    const deep = !!p.deep, z0 = deep ? -12.2 : -3.2, hx = deep ? 6.5 : 5.5;
    if (p.indoor) {
      A.ROOMS[name] = { hx, z0, z1: 9.4, ceil: p.ceilH ?? (deep ? 4.6 : 4.0), side: hex(p.side ?? p.wall, 0xe8e0cc), ceilC: hex(p.ceil, 0xf4f2ec) };
      A.INDOOR.add(name);
      A.CAMS[name] = deep ? { pos: [0, 2.6, 8.5], look: [0, 1.5, -5], fov: 46, stand: 0.8, orbit: 0.9 } : { pos: [0, 2.6, 8.5], look: [0, 1.6, -1.5], fov: 44, stand: 0.6, orbit: 0.9 };
      A.SUN[name] = [4, 9, 6];
    } else {
      A.CAMS[name] = { pos: [0, 3.0, 11], look: [0, 2.1, -2], fov: 42, stand: 1.0 };
      A.SUN[name] = [6, 10, 6];
      A.HORIZON[name] = hex(p.horizon ?? p.sky?.[1], 0xe2f3ff);
      if (p.bare) A.BARE.add(name);
    }
    A.SETS[name] = () => build(A, p, name, z0, hx);
  }
  void THREE;
}

function build(A: O, p: KitPlace, name: string, z0: number, hx: number) {
  const { Kit, THREE } = A;
  const k = new Kit(), deep = !!p.deep;
  const L = p.light;
  if (p.indoor) {
    k.light(hex(L?.[0], 0xfff4e0), hex(L?.[1], 0xe8eef6), hex(L?.[2], 0x8a8478), 4, 9, 6, L?.[3] ?? 1.8);
    const fl = A.flat(k, hex(p.floor, 0xd8c8a8), 40, 30 + (-z0 - 3.2), 0, 0, -6 + (z0 + 3.2) / 2);
    if (p.floorTex) fl.material = A.tiles(p.floorTex[0], p.floorTex[1], p.floorTex[2], 16);
    const wall = hex(p.wall, 0xe8e0cc);
    // composición (pantalla vertical): de la pared del fondo solo se ven ±2,5 m; el centro lo tapa el personaje
    const wallUnits = p.props.filter(([, x, z]) => z < z0 + 0.9 && Math.abs(x) < 3.2).map(([, x]) => x);
    const free = (x: number) => !wallUnits.some((w) => Math.abs(w - x) < 1.1);
    const winX = deep ? [-hx / 2 - 0.4, hx / 2 + 0.4] : [-1.9, 1.9].filter(free);
    if (p.windows && winX.length) A.wallWithHoles(k, 2 * hx + 3, 10, z0, wall, winX.map((x) => [x, 1.75, 1.5, 1.3]));
    else k.box(2 * hx + 3, 10, 0.3, wall, 0, 5, z0, 0.05);
    k.box(2 * hx, 0.14, 0.04, A.shade(wall, 0.7), 0, 0.07, z0 + 0.17, 0.005);   // rodapié
    if (!deep) {   // la pared nunca lisa: cuadros y un reloj donde no hay ventana ni mueble alto
      const pics = [-1.9, 1.9].filter((x) => free(x) && !(p.windows && winX.includes(x)));
      const art = ["#8ac0e0", "#f2c84a", "#e88a6a", "#9ad08a"];
      pics.forEach((x, i) => { const f = k.box(1.0, 0.75, 0.05, 0x5a3a24, x, 2.05, z0 + 0.17, 0.01); void f; const pc = A.label(k, [""], 0.86, 0.6, art[(i + p.name.length) % 4], "#000", x, 2.05, z0 + 0.2); void pc; });
      if (free(0) && !p.sign) { const ck = k.group(0, 2.35, z0 + 0.17); k.cyl(0.22, 0.22, 0.05, 0xffffff, 0, 0, 0, ck, 20).rotation.x = Math.PI / 2; k.box(0.02, 0.14, 0.01, 0x1d1d22, 0, 0.05, 0.03, 0.002, ck); k.box(0.1, 0.02, 0.01, 0x1d1d22, 0.04, 0, 0.03, 0.002, ck); }
    }
    if (p.sign) k.focus = A.label(k, [p.sign[0]], Math.min(4, 0.6 + p.sign[0].length * 0.3), 0.6, p.sign[1], p.sign[2], p.signX ?? 0, p.signY ?? (deep ? 3.1 : 2.55), z0 + 0.16);   // signY: por encima de telones y pantallas; insert: plano de detalle del cartel
  } else {
    k.light(); k.ground(hex(p.ground, 0x7cc95a));
    A.skyDome(k, p.sky?.[0] ?? "#5aa8e8", p.sky?.[1] ?? "#dff1ff");
    if (p.floor) A.flat(k, hex(p.floor, 0x9a9a9e), 90, 60, 0, 0.008, -12);   // explanada (plaza, pista…) hasta detrás de la cámara
    if (p.sign) { const sx = p.signX ?? -4.6; const g = k.solid(k.group(sx, 0, -5.4), "pole"); [-0.9, 0.9].forEach((xx) => k.box(0.16, 3.4, 0.16, 0x6a6e76, xx, 1.7, 0, 0.02, g));
      k.box(2.8, 0.85, 0.12, 0x3a3a40, 0, 3.1, 0, 0.02, g); k.focus = A.label(k, [p.sign[0]], 2.6, 0.7, p.sign[1], p.sign[2], sx, 3.1, -5.33); }
  }
  for (const [kind, x, z, ry, o] of p.props) {
    const f = PROPS[kind];
    if (!f) throw new Error(`${name}: objeto «${kind}» no existe en el kit (KitSets.ts → PROPS)`);
    f(A, k, x, z, ry ?? 0, o ?? {});
  }
  return A.camera(k, name);
}

// ------------------------------------------------------------------ biblioteca de objetos (metros, persona = 1,8 m)
type PropFn = (A: O, k: O, x: number, z: number, ry: number, o: O) => void;
const C = (o: O, key: string, d: number) => hex(o[key], d);
const G = (k: O, x: number, z: number, ry: number, kind: string) => { const g = k.solid(k.group(x, 0, z), kind); g.rotation.y = ry; return g; };
const legs4 = (k: O, g: O, w: number, d: number, h: number, c: number, t = 0.05) =>
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => k.box(t, h, t, c, a * (w / 2 - t), h / 2, b * (d / 2 - t), 0.01, g));
const chairIn = (k: O, g: O, x: number, z: number, ry: number, c: number) => {
  const ch = k.group(x, 0, z, g); ch.rotation.y = ry;
  k.box(0.44, 0.05, 0.44, c, 0, 0.45, 0, 0.02, ch); k.box(0.44, 0.48, 0.05, c, 0, 0.72, -0.2, 0.02, ch); legs4(k, ch, 0.44, 0.44, 0.43, 0x6a6e76, 0.03);
};
const books = (k: O, g: O, x0: number, x1: number, y: number, z: number, seed: number) => {
  const cs = [0xd6262e, 0x2a6ad6, 0xffd23a, 0x3a9a4a, 0xf2f2ee, 0x8a4ac8, 0xe8862a];
  for (let x = x0, i = 0; x < x1 - 0.06; i++) { const w = 0.05 + 0.04 * ((seed + i * 7) % 3) / 2, h = 0.22 + 0.06 * ((seed + i * 3) % 3); k.box(w, h, 0.2, cs[(seed + i) % cs.length], x + w / 2, y + h / 2, z, 0.008, g); x += w + 0.008; }
};
const glow = (A: O, m: O, c: number, e = 0.85) => { m.material = A.T(c, e); return m; };

export const PROPS: Record<string, PropFn> = {
  // ---- vídeo «proposal war» (14-12-2026): gente, tanque, maizal y cosas que vuelan (userData.air)
  figure(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "person"); const shirt = C(o, "c", 0xe8508a), skin = 0xe8b48a, pants = C(o, "pants", 0x2a3a5a);
    if (o.dress) { [-0.1, 0.1].forEach((s) => k.box(0.09, 0.45, 0.09, skin, s, 0.225, 0, 0.03, g)); const d = new A.THREE.Mesh(new A.THREE.ConeGeometry(0.36, 0.95, 16), A.T(shirt)); d.position.y = 0.87; d.castShadow = true; g.add(d); }
    else [-0.12, 0.12].forEach((s) => k.box(0.18, 0.85, 0.2, pants, s, 0.425, 0, 0.05, g));
    k.box(0.44, 0.55, 0.26, shirt, 0, 1.12, 0, 0.1, g); [-1, 1].forEach((s) => k.box(0.1, 0.55, 0.1, o.dress ? skin : shirt, s * 0.29, 1.08, 0, 0.04, g).rotation.z = s * 0.14);
    k.ball(0.2, skin, 0, 1.58, 0, g); [-0.07, 0.07].forEach((e) => k.ball(0.025, 0x1d1d22, e, 1.61, 0.19, g)); k.box(0.1, 0.02, 0.02, 0x8a2a2a, 0, 1.5, 0.19, 0.005, g);
    if (o.hair) { const h = C(o, "hairC", 0x6a3a1a); k.ball(0.21, h, 0, 1.66, -0.05, g); if (o.dress) k.box(0.36, 0.42, 0.14, h, 0, 1.45, -0.14, 0.07, g); }
    if (o.cap) { const c = C(o, "capC", 0x2a4a2a); k.cyl(0.21, 0.21, 0.12, c, 0, 1.76, 0, g, 16); k.box(0.3, 0.03, 0.18, 0x1d1d22, 0, 1.71, 0.18, 0.01, g); k.ball(0.035, 0xf2c84a, 0, 1.77, 0.21, g); }
    if (o.medals) for (let i = 0; i < 6; i++) k.ball(0.028, [0xf2c84a, 0xd6262e, 0x2a6ad6][i % 3], -0.14 + (i % 3) * 0.07, 1.25 - Math.floor(i / 3) * 0.08, 0.14, g);
    if (o.focus) { k.focus = k.group(0, o.focusY ?? 1.25, 0, g); k.focus.userData.dist = 3.6; }   // plano de detalle (insert): busto
    if (o.veil) { const v = k.box(0.42, 0.5, 0.06, 0xffffff, 0, 1.55, -0.2, 0.03, g); void v; k.box(0.3, 0.05, 0.2, 0xffffff, 0, 1.8, -0.02, 0.02, g); } },
  tank(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "vehicle"); const c = C(o, "c", 0x6a7a3a), d = A.shade(c, 0.75);
    [-1, 1].forEach((s) => { k.box(3.6, 0.7, 0.5, 0x2a2a26, 0, 0.35, s * 0.85, 0.3, g); for (let i = -2; i <= 2; i++) k.cyl(0.24, 0.24, 0.52, 0x55554a, i * 0.68, 0.35, s * 0.85, g, 14).rotation.x = Math.PI / 2; });
    k.box(3.8, 0.55, 1.75, c, 0, 0.92, 0, 0.14, g); k.box(1.9, 0.6, 1.4, c, -0.2, 1.47, 0, 0.2, g); const gun = k.cyl(0.11, 0.11, 2.2, d, 1.7, 1.52, 0, g, 12); gun.rotation.z = Math.PI / 2; k.cyl(0.15, 0.15, 0.25, d, 2.75, 1.52, 0, g, 12).rotation.z = Math.PI / 2;
    k.cyl(0.36, 0.36, 0.12, d, -0.45, 1.82, 0, g, 18);
    if (o.star !== false) A.label(k, ["\u2605"], 0.4, 0.4, "#6a7a3a", "#ffffff", x + Math.sin(ry) * 0.71 - Math.cos(ry) * 0.2, 1.47, z + Math.cos(ry) * 0.71 + Math.sin(ry) * 0.2, ry);
    if (o.driver) { const h = k.group(-0.45, 1.85, 0, g); k.box(0.42, 0.45, 0.28, 0x55662a, 0, 0.22, 0, 0.1, h); k.ball(0.2, 0xe8b48a, 0, 0.62, 0, h); k.ball(0.22, 0x44542a, 0, 0.72, -0.03, h).scale.set(1.05, 0.75, 1.05); [-0.07, 0.07].forEach((e) => k.ball(0.025, 0x1d1d22, e, 0.63, 0.19, h)); k.box(0.12, 0.03, 0.02, 0x8a2a2a, 0, 0.54, 0.19, 0.005, h);
      const arm = k.group(0.24, 0.35, 0, h); k.box(0.1, 0.5, 0.1, 0x55662a, 0, 0.25, 0, 0.04, arm); k.ball(0.07, 0xe8b48a, 0, 0.55, 0, arm); arm.rotation.z = -0.5; k.ups.push((t: number) => { arm.rotation.z = -0.5 + 0.35 * Math.sin(t * 7); }); } },
  drone(A, k, x, z, ry, o) { const g = k.group(x, o.y ?? 3.0, z); g.userData.air = true; g.rotation.y = ry; const s = o.s ?? 1; g.scale.setScalar(s);
    k.box(0.5, 0.18, 0.5, 0x3a3e46, 0, 0, 0, 0.07, g); const rots: O[] = []; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { k.box(0.06, 0.04, 0.42, 0x1d1d22, a * 0.3, 0.02, b * 0.3, 0.01, g).rotation.y = a * b * 0.78; const r = k.group(a * 0.46, 0.12, b * 0.46, g); k.box(0.46, 0.015, 0.05, 0x8a8e96, 0, 0, 0, 0.005, r); rots.push(r); });
    k.box(0.01, 0.35, 0.01, 0x1d1d22, 0, -0.26, 0, 0.001, g); k.box(0.3, 0.2, 0.22, 0xd6262e, 0, -0.52, 0, 0.04, g);
    const ring = new A.THREE.Mesh(new A.THREE.TorusGeometry(0.11, 0.028, 8, 20), A.T(0xf2c84a, 0.5)); ring.position.set(0, -0.33, 0); g.add(ring); k.ball(0.055, 0xdff8ff, 0, -0.2, 0, g);
    k.focus = g;
    k.ups.push((t: number) => { g.position.y = (o.y ?? 3.0) + 0.12 * Math.sin(t * 2.4); g.position.x = x + 0.15 * Math.sin(t * 1.3); rots.forEach((r, i) => { r.rotation.y = t * 30 + i; }); }); },
  jet(A, k, x, z, ry, o) { const g = k.group(x, o.y ?? 4.2, z); g.userData.air = true; g.rotation.y = ry; g.scale.setScalar(o.s ?? 0.8); const c = 0x8a94a4;
    const body = k.cyl(0.28, 0.34, 2.6, c, 0, 0, 0, g, 14); body.rotation.z = Math.PI / 2; const nose = new A.THREE.Mesh(new A.THREE.ConeGeometry(0.28, 0.8, 14), A.T(c)); nose.rotation.z = -Math.PI / 2; nose.position.x = 1.7; g.add(nose);
    k.ball(0.22, 0x6ac8f0, 0.7, 0.24, 0, g).scale.set(1.8, 0.8, 0.9); k.box(0.9, 0.07, 2.6, c, -0.2, -0.05, 0, 0.03, g); k.box(0.45, 0.06, 1.3, c, -1.2, 0, 0, 0.02, g); [-0.28, 0.28].forEach((s) => k.box(0.45, 0.65, 0.05, 0x6a7484, -1.15, 0.45, s, 0.02, g));
    const f = new A.THREE.Mesh(new A.THREE.ConeGeometry(0.2, 0.9, 12), A.T(0xffa02a, 0.9)); f.rotation.z = Math.PI / 2; f.position.x = -1.8; g.add(f);
    k.ups.push((t: number) => { g.position.x = x + 0.5 * Math.sin(t * 0.9 + z); g.position.y = (o.y ?? 4.2) + 0.15 * Math.sin(t * 3 + x); f.scale.y = 1 + 0.25 * Math.sin(t * 30); }); },
  chopper(A, k, x, z, ry, o) { const g = k.group(x, o.y ?? 4.0, z); g.userData.air = true; g.rotation.y = ry; g.scale.setScalar(o.s ?? 0.7); const c = C(o, "c", 0xf4f4f2);
    k.ball(0.9, c, 0, 0, 0, g).scale.set(1.45, 1, 1); k.ball(0.55, 0x6ac8f0, 0.85, 0.08, 0, g).scale.set(1, 0.9, 1.1); k.box(2.8, 0.28, 0.28, c, -2.1, 0.2, 0, 0.08, g); k.box(0.08, 0.9, 0.3, 0xd6262e, -3.4, 0.45, 0, 0.03, g);
    [-0.55, 0.55].forEach((s) => { k.box(2.2, 0.08, 0.08, 0x1d1d22, 0, -1.05, s, 0.02, g); k.box(0.06, 0.35, 0.06, 0x1d1d22, 0, -0.88, s, 0.01, g); });
    const rot = k.group(0, 0.95, 0, g); [0, Math.PI / 2].forEach((a) => { k.box(4.6, 0.04, 0.2, 0x1d1d22, 0, 0, 0, 0.02, rot).rotation.y = a; });
    if (o.text) { const l = A.label(k, [o.text], 1.3, 0.45, "#d6262e", "#ffffff", 0, 0, 0); l.removeFromParent(); l.position.set(-0.2, -0.1, 0.92); g.add(l); }
    k.ups.push((t: number) => { rot.rotation.y = t * 22; g.position.y = (o.y ?? 4.0) + 0.15 * Math.sin(t * 1.8); }); },
  crop_words(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "hill"); const w = o.w ?? 5.6, h = o.h ?? 2.8; const tilt = k.group(0, 0, 0, g); tilt.rotation.x = -0.75;
    k.box(w + 0.5, h + 0.3, 0.3, 0x5a7a2a, 0, (h + 0.3) / 2, -0.1, 0.1, tilt); const l = A.label(k, o.text ?? ["MARRY", "ME"], w, h, "#5a7a2a", "#ffe27a", 0, 0, 0); l.removeFromParent(); l.position.set(0, h / 2 + 0.15, 0.08); tilt.add(l);
    k.focus = l; },
  corn(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "plant"); for (let i = 0; i < (o.n ?? 6); i++) { const cx = (i - (o.n ?? 6) / 2) * 0.38 + 0.19, cz = (i % 2) * 0.28, hh = 1.7 + 0.2 * ((i * 7) % 3) / 2; k.cyl(0.035, 0.045, hh, 0x6a9a2a, cx, hh / 2, cz, g, 6);
      [-1, 1].forEach((s) => { const lf = k.box(0.4, 0.03, 0.1, 0x7ab03a, cx + s * 0.17, hh * (s > 0 ? 0.45 : 0.68), cz, 0.01, g); lf.rotation.z = s * 0.5; }); k.box(0.09, 0.26, 0.09, 0xf2c84a, cx + 0.07, hh * 0.62, cz + 0.05, 0.04, g); } },
  firework(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); k.box(0.4, 0.1, 0.4, 0x6a4a2a, 0, 0.05, 0, 0.02, g); k.cyl(0.1, 0.1, 0.55, 0xd6262e, 0, 0.35, 0, g, 12); k.cyl(0.105, 0.105, 0.08, 0xffd23a, 0, 0.45, 0, g, 12);
    const b = k.group(x + (o.dx ?? 0), o.y ?? 4.3, z - 0.5); b.userData.air = true; const cols = [0xff4a6a, 0xffd23a, 0x4ad6ff, 0x8aff6a];
    for (let i = 0; i < 28; i++) { const a = (i / 14) * Math.PI * 2, rr = i < 14 ? 1.2 : 0.65; k.ball(0.07, cols[i % 4], Math.cos(a) * rr, Math.sin(a) * rr, 0, b).material = A.T(cols[i % 4], 0.95); }
    k.ups.push((t: number) => { const p = (t * 0.7) % 1; b.scale.setScalar(0.35 + 0.75 * Math.min(1, p * 2.2)); b.visible = p < 0.92; }); void o; },
  heart(A, k, x, z, ry, o) { const g = k.group(x, o.y ?? 3.2, z); g.userData.air = true; g.rotation.y = ry; const c = 0xff3a6a;
    [-0.17, 0.17].forEach((s) => k.ball(0.22, c, s, 0.1, 0, g)); const tip = new A.THREE.Mesh(new A.THREE.ConeGeometry(0.34, 0.46, 18), A.T(c, 0.35)); tip.rotation.z = Math.PI; tip.position.y = -0.14; g.add(tip);
    k.ups.push((t: number) => { g.scale.setScalar((o.s ?? 1) * (1 + 0.12 * Math.sin(t * 6))); }); },
  // ---- muebles
  table(A, k, x, z, ry, o) { const w = o.w ?? 1.4, d = o.d ?? 0.8, h = o.h ?? 0.75, c = C(o, "c", 0xc89a62); const g = G(k, x, z, ry, "table"); k.box(w, 0.06, d, c, 0, h, 0, 0.02, g); legs4(k, g, w, d, h, A.shade(c, 0.7)); },
  dining(A, k, x, z, ry, o) { const c = C(o, "c", 0xb07a48), w = o.w ?? 1.6; const g = G(k, x, z, ry, "table"); k.box(w, 0.06, 0.9, c, 0, 0.75, 0, 0.02, g); legs4(k, g, w, 0.9, 0.75, A.shade(c, 0.7));
    for (let i = 0; i < Math.round(w / 0.7); i++) { const cx = -w / 2 + 0.4 + i * (w - 0.8) / Math.max(1, Math.round(w / 0.7) - 1); chairIn(k, g, cx, -0.75, 0, C(o, "chair", 0x8a5a34)); chairIn(k, g, cx, 0.75, Math.PI, C(o, "chair", 0x8a5a34)); }
    if (o.plates !== false) for (let i = -1; i <= 1; i += 2) k.cyl(0.13, 0.13, 0.02, 0xffffff, i * w / 4, 0.79, 0, g, 16); },
  chair(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "chair"); chairIn(k, g, 0, 0, 0, C(o, "c", 0x3a6ad6)); },
  stool(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "chair"); k.cyl(0.2, 0.2, 0.07, C(o, "c", 0xd6262e), 0, 0.76, 0, g, 16); k.cyl(0.04, 0.04, 0.74, 0x8a8e96, 0, 0.37, 0, g, 8); k.cyl(0.18, 0.2, 0.04, 0x6a6e76, 0, 0.02, 0, g, 16); },
  desk_pc(A, k, x, z, ry, o) { const c = C(o, "c", 0xe8dcc4); const g = G(k, x, z, ry, "desk"); k.box(1.4, 0.05, 0.7, c, 0, 0.74, 0, 0.02, g); k.box(0.05, 0.72, 0.66, A.shade(c, 0.8), -0.66, 0.36, 0, 0.01, g); k.box(0.05, 0.72, 0.66, A.shade(c, 0.8), 0.66, 0.36, 0, 0.01, g);
    k.box(0.6, 0.38, 0.04, 0x1d1d22, 0, 1.0, -0.2, 0.02, g); glow(A, k.box(0.54, 0.32, 0.01, 0x6ab8f0, 0, 1.0, -0.175, 0.005, g), 0x6ab8f0, 0.7); k.box(0.06, 0.12, 0.06, 0x1d1d22, 0, 0.82, -0.2, 0.01, g); k.box(0.45, 0.02, 0.15, 0x3a3a40, 0, 0.775, 0.1, 0.005, g);
    if (o.mug !== false) k.cyl(0.04, 0.04, 0.1, 0xffffff, 0.45, 0.82, 0.05, g, 10);
    const ch = k.group(0, 0, 0.62, g); k.box(0.5, 0.08, 0.5, 0x2a2a30, 0, 0.48, 0, 0.03, ch); k.box(0.48, 0.6, 0.08, 0x2a2a30, 0, 0.82, 0.22, 0.03, ch); k.cyl(0.03, 0.03, 0.4, 0x8a8e96, 0, 0.24, 0, ch, 8); k.box(0.56, 0.04, 0.06, 0x3a3a40, 0, 0.03, 0, 0.01, ch); k.box(0.06, 0.04, 0.56, 0x3a3a40, 0, 0.03, 0, 0.01, ch); },
  school_desk(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "desk"); k.box(0.7, 0.04, 0.5, C(o, "c", 0xd8b888), 0, 0.7, 0, 0.01, g); legs4(k, g, 0.7, 0.5, 0.68, 0x6a6e76, 0.03); chairIn(k, g, 0, 0.5, Math.PI, C(o, "chair", 0x2a6ad6)); },
  sofa(A, k, x, z, ry, o) { const c = C(o, "c", 0x6a8ab8), w = o.w ?? 2.0; const g = G(k, x, z, ry, "sofa"); k.box(w, 0.42, 0.85, c, 0, 0.25, 0, 0.1, g); k.box(w, 0.55, 0.2, c, 0, 0.7, -0.33, 0.08, g);
    [-1, 1].forEach((s) => k.box(0.2, 0.6, 0.85, A.shade(c, 0.9), s * (w / 2 - 0.1), 0.3, 0, 0.08, g)); for (let i = 0; i < 2; i++) k.box(w / 2 - 0.25, 0.12, 0.6, A.shade(c, 1.08), (i - 0.5) * (w / 2 - 0.2), 0.52, 0.05, 0.05, g); },
  armchair(A, k, x, z, ry, o) { PROPS.sofa(A, k, x, z, ry, { ...o, w: 1.0 }); },
  bed(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "bed"); const w = o.w ?? 1.6; k.box(w + 0.1, 0.35, 2.1, C(o, "frame", 0x8a5a34), 0, 0.18, 0, 0.04, g); k.box(w + 0.1, 1.0, 0.1, C(o, "frame", 0x8a5a34), 0, 0.5, -1.05, 0.04, g);
    k.box(w, 0.22, 2.0, 0xf4f4f2, 0, 0.45, 0.02, 0.06, g); k.box(w + 0.02, 0.12, 1.3, C(o, "c", 0x3a8ad6), 0, 0.58, 0.35, 0.05, g); [-1, 1].forEach((s) => k.box(w / 2 - 0.15, 0.14, 0.4, 0xffffff, s * w / 4, 0.62, -0.7, 0.06, g)); },
  hosp_bed(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "bed"); k.box(1.0, 0.1, 2.1, 0xd8dade, 0, 0.6, 0, 0.02, g); legs4(k, g, 0.9, 2.0, 0.58, 0x8a8e96, 0.04); k.box(0.95, 0.15, 2.0, 0xffffff, 0, 0.72, 0, 0.05, g); k.box(0.96, 0.1, 1.2, C(o, "c", 0x8ac8e8), 0, 0.82, 0.35, 0.04, g);
    k.box(1.0, 0.55, 0.06, 0xb8bcc4, 0, 0.9, -1.05, 0.02, g); [-1, 1].forEach((s) => k.box(0.03, 0.18, 1.0, 0xb8bcc4, s * 0.5, 0.9, 0.3, 0.01, g)); k.box(0.36, 0.14, 0.2, 0xffffff, 0, 0.86, -0.75, 0.05, g);
    const iv = k.group(-0.75, 0, -0.7, g); k.cyl(0.015, 0.015, 1.9, 0x8a8e96, 0, 0.95, 0, iv, 6); k.cyl(0.22, 0.22, 0.03, 0x8a8e96, 0, 0.02, 0, iv, 10); k.box(0.14, 0.22, 0.05, 0xdff4ff, 0, 1.7, 0.05, 0.03, iv);
    const mo = k.group(0.8, 0, -0.8, g); k.cyl(0.02, 0.02, 1.4, 0x8a8e96, 0, 0.7, 0, mo, 6); k.cyl(0.22, 0.22, 0.03, 0x8a8e96, 0, 0.02, 0, mo, 10); k.box(0.4, 0.3, 0.12, 0x2a2a30, 0, 1.5, 0, 0.02, mo); glow(A, k.box(0.34, 0.24, 0.01, 0x1a3a2a, 0, 1.5, 0.065, 0.005, mo), 0x3ad06a, 0.6); },
  bookshelf(A, k, x, z, ry, o) { const w = o.w ?? 1.6, h = o.h ?? 2.0, c = C(o, "c", 0x8a5a34); const g = G(k, x, z, ry, "shelf"); k.box(w, h, 0.05, A.shade(c, 0.8), 0, h / 2, -0.15, 0.01, g); [-1, 1].forEach((s) => k.box(0.05, h, 0.35, c, s * (w / 2 - 0.025), h / 2, 0, 0.01, g));
    for (let y = 0.05, i = 0; y < h; y += h / 5, i++) { k.box(w, 0.04, 0.35, c, 0, y, 0, 0.005, g); if (y + 0.3 < h) books(k, g, -w / 2 + 0.06, w / 2 - 0.06, y + 0.02, 0, i * 5 + (o.seed ?? 0)); } },
  store_shelf(A, k, x, z, ry, o) { const w = o.w ?? 2.4, h = o.h ?? 1.7; const g = G(k, x, z, ry, "shelf"); k.box(w, h, 0.1, 0xe8e8e4, 0, h / 2, 0, 0.01, g); k.box(w, 0.12, 0.9, 0xd8d8d4, 0, 0.06, 0, 0.01, g);
    const cs = o.colors ? o.colors.map((s: string) => hex(s, 0)) : [0xd6262e, 0xffd23a, 0x2a6ad6, 0x3ad06a, 0xff7ab4, 0xe8862a];
    for (let y = 0.15, r = 0; y < h - 0.2; y += 0.42, r++) [-1, 1].forEach((s) => { k.box(w, 0.03, 0.4, 0xc8c8c4, 0, y, s * 0.24, 0.005, g); for (let xx = -w / 2 + 0.15, i = 0; xx < w / 2 - 0.1; xx += 0.22, i++) k.box(0.17, 0.24 + 0.06 * (i % 2), 0.28, cs[(i + r * 2) % cs.length], xx + 0.05, y + 0.15 + 0.03 * (i % 2), s * 0.24, 0.02, g); }); },
  counter(A, k, x, z, ry, o) { const w = o.w ?? 3.0, c = C(o, "c", 0x8a5a34), top = C(o, "top", 0xe8e2d6); const g = G(k, x, z, ry, "counter"); k.box(w, 1.0, 0.7, c, 0, 0.5, 0, 0.04, g); k.box(w + 0.1, 0.06, 0.8, top, 0, 1.03, 0, 0.02, g);
    if (o.register) { k.box(0.4, 0.22, 0.35, 0x2a2a30, w / 2 - 0.5, 1.17, 0, 0.03, g); glow(A, k.box(0.28, 0.14, 0.02, 0x3ad06a, w / 2 - 0.5, 1.36, -0.05, 0.005, g), 0x3ad06a, 0.7); }
    if (o.bell) k.ball(0.06, 0xd8a838, -w / 2 + 0.4, 1.08, 0.1, g);
    if (o.items) for (let i = 0; i < 4; i++) k.cyl(0.06, 0.05, 0.18, [0xd6262e, 0xffd23a, 0x3a9a4a, 0xffffff][i], -w / 2 + 0.4 + i * 0.25, 1.15, 0.05, g, 10); },
  fridge(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "appliance"); k.box(0.8, 1.85, 0.7, C(o, "c", 0xf4f4f2), 0, 0.925, 0, 0.06, g); k.box(0.78, 0.02, 0.02, 0xb8bcc4, 0, 1.25, 0.36, 0.005, g); [0.9, 1.5].forEach((y) => k.box(0.04, 0.3, 0.04, 0xb8bcc4, 0.3, y, 0.37, 0.01, g)); },
  stove(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "appliance"); k.box(0.75, 0.9, 0.65, C(o, "c", 0xf4f4f2), 0, 0.45, 0, 0.04, g); k.box(0.6, 0.4, 0.02, 0x1d1d22, 0, 0.45, 0.33, 0.02, g); [[-0.18, -0.15], [0.18, -0.15], [-0.18, 0.15], [0.18, 0.15]].forEach(([a, b]) => k.cyl(0.1, 0.1, 0.02, 0x2a2a30, a, 0.91, b, g, 14)); k.box(0.75, 0.15, 0.05, 0xe8e8e4, 0, 1.0, -0.3, 0.02, g); },
  kitchen_run(A, k, x, z, ry, o) { const w = o.w ?? 4.0, c = C(o, "c", 0xf2f2ee), top = C(o, "top", 0x8a8e96); const g = G(k, x, z, ry, "counter"); k.box(w, 0.9, 0.62, c, 0, 0.45, 0, 0.03, g); k.box(w + 0.04, 0.05, 0.66, top, 0, 0.925, 0, 0.01, g);
    for (let xx = -w / 2 + 0.3; xx < w / 2 - 0.2; xx += 0.6) k.box(0.02, 0.6, 0.01, A.shade(c, 0.85), xx, 0.45, 0.315, 0.002, g);
    k.box(w, 0.7, 0.35, c, 0, 1.95, -0.12, 0.03, g); const sk = k.box(0.6, 0.02, 0.4, 0xb8bcc4, -w / 4, 0.94, 0, 0.01, g); void sk; k.cyl(0.02, 0.02, 0.3, 0xb8bcc4, -w / 4, 1.1, -0.2, g, 8); },
  lockers(A, k, x, z, ry, o) { const n = o.n ?? 6, c = C(o, "c", 0x3a6ad6); const g = G(k, x, z, ry, "lockers"); for (let i = 0; i < n; i++) { const xx = (i - (n - 1) / 2) * 0.42; k.box(0.4, 1.85, 0.45, i % 2 ? c : A.shade(c, 0.93), xx, 0.925, 0, 0.02, g);
    [1.55, 1.5, 1.45].forEach((y) => k.box(0.22, 0.015, 0.01, A.shade(c, 0.7), xx, y, 0.23, 0.002, g)); k.box(0.03, 0.1, 0.02, 0xd8d8d4, xx + 0.14, 1.0, 0.235, 0.005, g); } },
  bench(A, k, x, z, ry, o) { const w = o.w ?? 1.8, c = C(o, "c", 0xb07a48); const g = G(k, x, z, ry, "bench"); k.box(w, 0.06, 0.4, c, 0, 0.45, 0, 0.02, g); [-1, 1].forEach((s) => k.box(0.06, 0.43, 0.36, 0x6a6e76, s * (w / 2 - 0.15), 0.215, 0, 0.01, g)); if (o.back !== false) { k.box(w, 0.35, 0.05, c, 0, 0.82, -0.18, 0.02, g); [-1, 1].forEach((s) => k.box(0.05, 0.4, 0.05, 0x6a6e76, s * (w / 2 - 0.15), 0.65, -0.18, 0.01, g)); } },
  pew(A, k, x, z, ry, o) { const w = o.w ?? 3.2, c = C(o, "c", 0x7a4a2a); const g = G(k, x, z, ry, "bench"); k.box(w, 0.07, 0.45, c, 0, 0.45, 0, 0.02, g); k.box(w, 0.6, 0.06, c, 0, 0.78, -0.2, 0.02, g); [-1, 1].forEach((s) => k.box(0.07, 1.0, 0.5, A.shade(c, 0.85), s * w / 2, 0.5, 0, 0.03, g)); },
  podium(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "podium"); k.box(0.7, 1.15, 0.5, C(o, "c", 0x7a4a2a), 0, 0.575, 0, 0.04, g); k.box(0.8, 0.06, 0.55, A.shade(C(o, "c", 0x7a4a2a), 1.15), 0, 1.18, -0.02, 0.02, g); if (o.text) A.label(k, [o.text], 0.6, 0.2, o.bg ?? "#1d3a6a", "#ffffff", x, 0.8, z + 0.26, ry);
    const m = k.group(0, 1.2, -0.1, g); k.cyl(0.008, 0.008, 0.3, 0x1d1d22, 0, 0.15, 0, m, 6); k.ball(0.03, 0x1d1d22, 0, 0.32, 0.05, m); },
  judge_bench(A, k, x, z, ry, o) { const w = o.w ?? 3.4, c = C(o, "c", 0x6a3a1e); const g = G(k, x, z, ry, "desk"); k.box(w, 0.4, 1.6, A.shade(c, 0.8), 0, 0.2, -0.3, 0.03, g); k.box(w, 1.5, 0.12, c, 0, 0.75, 0.45, 0.03, g); k.box(w + 0.1, 0.07, 0.5, A.shade(c, 1.2), 0, 1.52, 0.3, 0.02, g);
    const ch = k.group(0, 0.4, -0.55, g); k.box(0.7, 1.4, 0.15, 0x3a1a1a, 0, 0.9, -0.2, 0.05, ch); k.box(0.65, 0.12, 0.6, 0x3a1a1a, 0, 0.5, 0.05, 0.04, ch); k.cyl(0.03, 0.03, 0.44, 0x2a2a30, 0, 0.22, 0, ch, 8);
    const gv = k.group(0.9, 1.56, 0.3, g); k.cyl(0.04, 0.04, 0.12, 0x6a3a1e, 0, 0.04, 0, gv, 10).rotation.z = Math.PI / 2; k.cyl(0.01, 0.01, 0.18, 0x6a3a1e, 0.0, 0.04, 0.1, gv, 6).rotation.x = Math.PI / 2;
    if (o.text) A.label(k, [o.text], 1.6, 0.3, "#d8b060", "#3a1a1a", x, 1.0, z + 0.52, ry); },
  rows(A, k, x, z, ry, o) { const n = o.n ?? 5, r = o.r ?? 2, c = C(o, "c", 0xb8202a); const g = G(k, x, z, ry, "seats");
    for (let j = 0; j < r; j++) for (let i = 0; i < n; i++) { const xx = (i - (n - 1) / 2) * 0.6, zz = j * 1.0, y = j * (o.rise ?? 0.3); if (y > 0 && i === 0) k.box(n * 0.6 + 0.1, y, 1.0, 0x3a2a3a, 0, y / 2, zz, 0.02, g);
      k.box(0.52, 0.14, 0.5, c, xx, y + 0.42, zz, 0.06, g); k.box(0.52, 0.6, 0.12, c, xx, y + 0.75, zz + 0.22, 0.06, g); k.box(0.06, 0.4, 0.5, 0x2a2a30, xx - 0.29, y + 0.2, zz, 0.01, g); }
    if (o.rise === 0 || !o.rise) for (let j = 0; j < r; j++) k.box(0.06, 0.4, 0.5, 0x2a2a30, ((n - 1) / 2) * 0.6 + 0.29, 0.2, j * 1.0, 0.01, g); },
  stage(A, k, x, z, ry, o) { const w = o.w ?? 6, d = o.d ?? 2.2, h = o.h ?? 0.6, c = C(o, "c", 0x6a4a2a); const g = G(k, x, z, ry, "stage"); k.box(w, h, d, c, 0, h / 2, 0, 0.03, g); k.box(w + 0.05, 0.05, 0.05, A.shade(c, 1.3), 0, h, d / 2, 0.01, g);
    if (o.curtain !== false) { const cc = C(o, "curtain", 0xb8202a); for (let i = 0; i < 2; i++) { const s = i ? 1 : -1; for (let f = 0; f < 4; f++) k.box(0.32, 3.6, 0.2, A.shade(cc, f % 2 ? 0.85 : 1), s * (w / 2 - 0.2 - f * 0.3), h + 1.8, -d / 2 + 0.15, 0.1, g); } k.box(w, 0.6, 0.25, cc, 0, h + 3.4, -d / 2 + 0.15, 0.08, g); } },
  big_screen(A, k, x, z, ry, o) { const w = o.w ?? 6, h = o.h ?? 2.8; const g = G(k, x, z, ry, "screen"); k.box(w + 0.3, h + 0.3, 0.12, 0x1d1d22, 0, (o.y ?? 2.4), 0, 0.02, g); [-1, 1].forEach((s) => k.box(0.12, (o.y ?? 2.4) - h / 2 + 0.15, 0.12, 0x1d1d22, s * w / 2, ((o.y ?? 2.4) - h / 2 + 0.15) / 2, 0, 0.01, g));
    glow(A, k.box(w, h, 0.02, C(o, "c", 0xdff0ff), 0, o.y ?? 2.4, 0.07, 0.005, g), C(o, "c", 0xdff0ff), 0.8); if (o.text) A.label(k, [o.text], w * 0.8, h * 0.4, o.bg ?? "#dff0ff", o.fg ?? "#1d3a6a", x, o.y ?? 2.4, z + 0.09, ry, true); },
  arcade(A, k, x, z, ry, o) { const c = C(o, "c", 0x8a2ad6); const g = G(k, x, z, ry, "machine"); k.box(0.7, 1.8, 0.7, c, 0, 0.9, 0, 0.04, g); k.box(0.7, 0.3, 0.3, A.shade(c, 1.2), 0, 1.05, 0.45, 0.04, g);
    glow(A, k.box(0.5, 0.42, 0.02, 0x3ad0ff, 0, 1.45, 0.36, 0.01, g), [0x3ad0ff, 0xff4ab4, 0x3ad06a][(o.i ?? 0) % 3], 0.9); glow(A, k.box(0.66, 0.16, 0.02, 0xffd23a, 0, 1.72, 0.36, 0.01, g), 0xffd23a, 0.9); k.ball(0.04, 0xd6262e, -0.1, 1.22, 0.52, g); k.ball(0.03, 0xffd23a, 0.12, 1.22, 0.52, g); },
  slot_machine(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "machine"); k.box(0.65, 1.5, 0.6, C(o, "c", 0xd6262e), 0, 0.75, 0, 0.04, g); glow(A, k.box(0.5, 0.3, 0.02, 0xfff2c0, 0, 1.15, 0.31, 0.01, g), 0xfff2c0, 0.8); [-0.15, 0, 0.15].forEach((xx, i) => k.box(0.12, 0.2, 0.02, [0xffd23a, 0xd6262e, 0x3ad06a][i], xx, 1.15, 0.325, 0.01, g));
    k.cyl(0.015, 0.015, 0.4, 0xb8bcc4, 0.36, 1.1, 0.1, g, 6); k.ball(0.05, 0xd6262e, 0.36, 1.32, 0.1, g); glow(A, k.box(0.65, 0.12, 0.6, 0xffd23a, 0, 1.56, 0, 0.03, g), 0xffd23a, 0.7); },
  pool_table(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "table"); k.box(2.5, 0.12, 1.4, 0x6a3a1e, 0, 0.78, 0, 0.03, g); k.box(2.3, 0.02, 1.2, C(o, "c", 0x2a8a4a), 0, 0.85, 0, 0.005, g); legs4(k, g, 2.3, 1.2, 0.74, 0x4a2a14, 0.12);
    [[0.6, 0.2, 0xd6262e], [0.7, -0.1, 0xffd23a], [0.8, 0.05, 0x2a6ad6], [-0.6, 0, 0xffffff]].forEach(([a, b, c]) => k.ball(0.03, c as number, a as number, 0.89, b as number, g)); },
  barber_chair(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "chair"); k.cyl(0.28, 0.32, 0.08, 0x8a8e96, 0, 0.04, 0, g, 16); k.cyl(0.06, 0.06, 0.4, 0xb8bcc4, 0, 0.28, 0, g, 10); k.box(0.6, 0.15, 0.6, C(o, "c", 0xd6262e), 0, 0.55, 0, 0.06, g);
    k.box(0.6, 0.75, 0.15, C(o, "c", 0xd6262e), 0, 0.98, -0.25, 0.06, g); [-1, 1].forEach((s) => k.box(0.08, 0.06, 0.5, 0xb8bcc4, s * 0.32, 0.75, 0, 0.02, g)); k.box(0.4, 0.06, 0.25, 0x2a2a30, 0, 0.25, 0.4, 0.02, g); },
  mirror_station(A, k, x, z, ry, o) { const w = o.w ?? 1.4; const g = G(k, x, z, ry, "counter"); k.box(w, 0.85, 0.45, C(o, "c", 0xf2f2ee), 0, 0.425, 0, 0.03, g); k.box(w, 1.1, 0.05, 0xd8dade, 0, 1.6, -0.2, 0.03, g); glow(A, k.box(w - 0.1, 1.0, 0.02, 0xcfe9ff, 0, 1.6, -0.17, 0.01, g), 0xcfe9ff, 0.35);
    for (let i = 0; i < 3; i++) k.cyl(0.04, 0.04, 0.18, [0xff7ab4, 0x3a8ad6, 0xffd23a][i], -w / 2 + 0.3 + i * 0.2, 0.94, 0.05, g, 10); },
  tv(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "tv"); k.box(1.6, 0.55, 0.45, C(o, "c", 0x5a3a24), 0, 0.275, 0, 0.03, g); k.box(1.3, 0.75, 0.06, 0x1d1d22, 0, 1.0, 0, 0.02, g); k.box(0.3, 0.1, 0.2, 0x1d1d22, 0, 0.6, 0, 0.01, g);
    glow(A, k.box(1.2, 0.66, 0.01, 0x3a8ad6, 0, 1.0, 0.035, 0.005, g), C(o, "screen", 0x5ab0f0), 0.75); },
  board(A, k, x, z, ry, o) { const w = o.w ?? 2.8, h = o.h ?? 1.2, ys = o.y ?? 1.6; const g = G(k, x, z, ry, "board"); k.box(w + 0.1, h + 0.1, 0.06, C(o, "frame", 0xb8bcc4), 0, ys, 0, 0.02, g);
    k.box(w, h, 0.02, C(o, "c", 0xf8f8f4), 0, ys, 0.035, 0.005, g); [-1, 1].forEach((s) => k.box(0.06, ys - h / 2, 0.06, 0x8a8e96, s * w / 3, (ys - h / 2) / 2, 0, 0.01, g));
    if (o.text) A.label(k, Array.isArray(o.text) ? o.text : [o.text], w * 0.9, h * 0.7, o.bg ?? "#f8f8f4", o.fg ?? "#1d3a6a", x + Math.sin(ry) * 0.05, ys, z + Math.cos(ry) * 0.05, ry); },
  plant(A, k, x, z, ry, o) { const s = o.s ?? 1; const g = G(k, x, z, ry, "plant"); k.cyl(0.2 * s, 0.15 * s, 0.4 * s, C(o, "pot", 0xc86a3a), 0, 0.2 * s, 0, g, 14); [[0, 0.85, 0, 0.32], [0.18, 0.7, 0.05, 0.24], [-0.16, 0.72, -0.05, 0.25], [0.02, 1.08, 0.04, 0.22]].forEach(([a, b, c, r], i) => k.ball(r * s, [0x3f9a44, 0x4caf50, 0x388e3c, 0x5cbf5a][i], a * s, b * s, c * s, g)); },
  water_cooler(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "appliance"); k.box(0.35, 1.0, 0.35, 0xf2f2ee, 0, 0.5, 0, 0.03, g); const b = k.cyl(0.15, 0.15, 0.45, 0x8ac8f0, 0, 1.25, 0, g, 16); b.material = A.T(0x8ac8f0, 0.25); k.box(0.06, 0.05, 0.05, 0x2a6ad6, -0.06, 0.8, 0.19, 0.01, g); k.box(0.06, 0.05, 0.05, 0xd6262e, 0.06, 0.8, 0.19, 0.01, g); void o; },
  vending(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "machine"); k.box(1.0, 1.85, 0.8, C(o, "c", 0xd6262e), 0, 0.925, 0, 0.04, g); glow(A, k.box(0.62, 1.3, 0.02, 0xdff4ff, -0.12, 1.1, 0.41, 0.01, g), 0xdff4ff, 0.5);
    for (let r = 0; r < 5; r++) for (let i = 0; i < 4; i++) k.box(0.11, 0.17, 0.05, [0xffd23a, 0x3a8ad6, 0xd6262e, 0x3ad06a, 0xff7ab4][(r + i) % 5], -0.36 + i * 0.16, 0.6 + r * 0.24, 0.39, 0.01, g); k.box(0.2, 0.5, 0.02, 0x2a2a30, 0.34, 1.3, 0.41, 0.01, g); },
  atm(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "machine"); k.box(0.7, 1.6, 0.6, C(o, "c", 0x2a4a8a), 0, 0.8, 0, 0.04, g); glow(A, k.box(0.4, 0.3, 0.02, 0x3ad0ff, 0, 1.25, 0.31, 0.01, g), 0x3ad0ff, 0.7); k.box(0.4, 0.05, 0.15, 0x1d1d22, 0, 0.95, 0.35, 0.01, g); A.label(k, ["ATM"], 0.5, 0.16, "#2a4a8a", "#ffffff", x + Math.sin(ry) * 0.31, 1.5, z + Math.cos(ry) * 0.31, ry); },
  treadmill(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "machine"); k.box(0.8, 0.22, 1.8, 0x2a2a30, 0, 0.11, 0, 0.04, g); k.box(0.6, 0.02, 1.5, 0x1d1d22, 0, 0.23, 0.05, 0.005, g); [-1, 1].forEach((s) => k.box(0.06, 1.2, 0.06, 0x8a8e96, s * 0.36, 0.7, -0.8, 0.01, g));
    k.box(0.8, 0.3, 0.15, 0x2a2a30, 0, 1.35, -0.8, 0.03, g); glow(A, k.box(0.4, 0.14, 0.01, 0xd6262e, 0, 1.4, -0.72, 0.005, g), C(o, "c", 0xff3a3a), 0.9); },
  weight_bench(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "machine"); k.box(0.35, 0.1, 1.3, C(o, "c", 0x2a2a30), 0, 0.45, 0, 0.04, g); legs4(k, g, 0.3, 1.1, 0.42, 0x8a8e96, 0.05); [-1, 1].forEach((s) => k.box(0.05, 1.2, 0.05, 0x8a8e96, s * 0.55, 0.6, -0.55, 0.01, g));
    const bar = k.cyl(0.02, 0.02, 1.8, 0xb8bcc4, 0, 1.15, -0.55, g, 8); bar.rotation.z = Math.PI / 2; [-1, 1].forEach((s) => { const p = k.cyl(0.22, 0.22, 0.06, 0x1d1d22, s * 0.75, 1.15, -0.55, g, 18); p.rotation.z = Math.PI / 2; }); },
  dumbbells(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "rack"); k.box(1.6, 0.8, 0.5, 0x2a2a30, 0, 0.4, 0, 0.03, g); for (let i = 0; i < 6; i++) { const xx = -0.65 + i * 0.26; const b = k.cyl(0.02, 0.02, 0.3, 0xb8bcc4, xx, 0.9, 0, g, 8); b.rotation.x = Math.PI / 2; [-1, 1].forEach((s) => k.ball(0.06, 0x1d1d22, xx, 0.9, s * 0.15, g)); } void o; },
  hoop(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "pole"); k.box(0.18, 3.0, 0.18, 0x6a6e76, 0, 1.5, 0, 0.02, g); k.box(0.12, 0.12, 0.7, 0x6a6e76, 0, 2.95, 0.35, 0.02, g); k.box(1.8, 1.05, 0.05, 0xf4f4f2, 0, 3.3, 0.72, 0.02, g); k.box(0.6, 0.45, 0.02, 0xd6262e, 0, 3.15, 0.75, 0.005, g);
    const r = new A.THREE.Mesh(new A.THREE.TorusGeometry(0.23, 0.02, 8, 24), A.T(0xff6a1a)); r.rotation.x = Math.PI / 2; r.position.set(0, 3.05, 1.0); g.add(r); void o; },
  toilet(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "fixture"); k.box(0.4, 0.4, 0.5, 0xf8f8f6, 0, 0.2, 0.05, 0.12, g); k.cyl(0.22, 0.2, 0.08, 0xf8f8f6, 0, 0.44, 0.1, g, 18); k.box(0.45, 0.4, 0.18, 0xf8f8f6, 0, 0.62, -0.2, 0.05, g); void o; },
  bathtub(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "fixture"); k.box(1.7, 0.55, 0.8, 0xf8f8f6, 0, 0.275, 0, 0.15, g); const w = k.box(1.5, 0.02, 0.6, 0x8ac8f0, 0, 0.5, 0, 0.005, g); w.material = A.T(0x9fd8ff, 0.3); k.cyl(0.02, 0.02, 0.25, 0xb8bcc4, -0.75, 0.65, 0, g, 8); void o; },
  sink_vanity(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "counter"); k.box(1.0, 0.85, 0.5, C(o, "c", 0xf2f2ee), 0, 0.425, 0, 0.03, g); k.cyl(0.18, 0.15, 0.06, 0xf8f8f6, 0, 0.88, 0.02, g, 18); k.cyl(0.015, 0.015, 0.2, 0xb8bcc4, 0, 0.98, -0.18, g, 8);
    k.box(0.8, 0.9, 0.04, 0xd8dade, 0, 1.6, -0.22, 0.02, g); glow(A, k.box(0.72, 0.82, 0.01, 0xcfe9ff, 0, 1.6, -0.195, 0.005, g), 0xcfe9ff, 0.35); },
  piano(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "piano"); k.box(1.5, 1.25, 0.6, C(o, "c", 0x1d1d22), 0, 0.625, 0, 0.04, g); k.box(1.5, 0.08, 0.3, 0x1d1d22, 0, 0.72, 0.42, 0.02, g); k.box(1.4, 0.03, 0.18, 0xf8f8f6, 0, 0.775, 0.45, 0.005, g);
    for (let i = 0; i < 20; i++) if (i % 7 !== 2 && i % 7 !== 6) k.box(0.025, 0.02, 0.1, 0x1d1d22, -0.65 + i * 0.07, 0.795, 0.42, 0.002, g); legs4(k, g, 1.4, 0.5, 0.0001, 0x1d1d22); },
  mic_stand(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "pole"); k.cyl(0.18, 0.2, 0.03, 0x2a2a30, 0, 0.015, 0, g, 14); k.cyl(0.012, 0.012, 1.5, 0x2a2a30, 0, 0.76, 0, g, 6); k.ball(0.05, 0x3a3a40, 0, 1.55, 0.06, g); void o; },
  amp(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "speaker"); k.box(0.7, 1.0 * (o.s ?? 1), 0.45, 0x1d1d22, 0, 0.5 * (o.s ?? 1), 0, 0.04, g); k.cyl(0.22, 0.22, 0.02, 0x3a3a40, 0, 0.55 * (o.s ?? 1), 0.23, g, 18).rotation.x = Math.PI / 2; },
  news_desk(A, k, x, z, ry, o) { const w = o.w ?? 3.0, c = C(o, "c", 0x1d3a6a); const g = G(k, x, z, ry, "desk"); k.box(w, 0.9, 0.8, c, 0, 0.45, 0, 0.06, g); k.box(w + 0.1, 0.05, 0.9, 0xf4f4f2, 0, 0.92, 0, 0.02, g);
    glow(A, k.box(w * 0.9, 0.15, 0.02, 0x3ad0ff, 0, 0.55, 0.41, 0.005, g), 0x3ad0ff, 0.9); [-0.6, 0.6].forEach((xx) => chairIn(k, g, xx, -0.7, 0, 0x2a2a30)); if (o.text) A.label(k, [o.text], w * 0.6, 0.3, o.bg ?? "#d6262e", "#ffffff", x, 0.6, z + 0.42, ry); },
  tv_camera(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "camera"); [0, 2.1, 4.2].forEach((a) => { const l = k.cyl(0.02, 0.02, 1.3, 0x2a2a30, 0.35 * Math.sin(a), 0.62, 0.35 * Math.cos(a), g, 6); l.rotation.set(0.28 * Math.cos(a), 0, -0.28 * Math.sin(a)); });
    k.box(0.35, 0.35, 0.6, 0x2a2a30, 0, 1.4, 0, 0.04, g); k.cyl(0.1, 0.12, 0.25, 0x1d1d22, 0, 1.4, -0.4, g, 14).rotation.x = Math.PI / 2; glow(A, k.ball(0.03, 0xd6262e, 0.12, 1.6, -0.3, g), 0xff2a2a, 1.0); void o; },
  studio_light(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "pole"); k.cyl(0.2, 0.22, 0.03, 0x2a2a30, 0, 0.015, 0, g, 12); k.cyl(0.02, 0.02, 2.2, 0x2a2a30, 0, 1.1, 0, g, 6); k.box(0.5, 0.4, 0.25, 0x2a2a30, 0, 2.3, 0, 0.04, g); glow(A, k.box(0.42, 0.32, 0.02, 0xfff4d0, 0, 2.3, 0.13, 0.01, g), 0xfff4d0, 1.0); void o; },
  lab_bench(A, k, x, z, ry, o) { const w = o.w ?? 2.4; const g = G(k, x, z, ry, "counter"); k.box(w, 0.9, 0.75, 0xe8e8e4, 0, 0.45, 0, 0.03, g); k.box(w + 0.06, 0.05, 0.8, 0x1d1d22, 0, 0.925, 0, 0.01, g);
    [[-0.8, 0x3ad06a], [-0.4, 0xff7ab4], [0.1, 0x3ad0ff], [0.5, 0xffd23a]].forEach(([xx, c], i) => { const f = k.cyl(i % 2 ? 0.05 : 0.09, 0.09, 0.22, 0xdff4ff, (xx as number) * w / 2.4, 1.06, 0, g, 12); f.material = A.T(0xdff4ff, 0.2); k.cyl(0.07, 0.08, 0.08, c as number, (xx as number) * w / 2.4, 1.0, 0, g, 12).material = A.T(c as number, 0.5); });
    const mi = k.group(0.9 * w / 2.4, 0.95, 0, g); k.box(0.16, 0.04, 0.2, 0x2a2a30, 0, 0.02, 0, 0.01, mi); k.box(0.04, 0.3, 0.04, 0x2a2a30, 0, 0.17, -0.06, 0.01, mi); k.cyl(0.03, 0.03, 0.14, 0x2a2a30, 0, 0.3, 0.0, mi, 8); },
  server_rack(A, k, x, z, ry, o) { const n = o.n ?? 3; const g = G(k, x, z, ry, "machine"); for (let i = 0; i < n; i++) { const xx = (i - (n - 1) / 2) * 0.65; k.box(0.6, 2.0, 0.9, 0x1d1d22, xx, 1.0, 0, 0.03, g);
    for (let r = 0; r < 12; r++) { k.box(0.5, 0.1, 0.02, 0x2a2a30, xx, 0.3 + r * 0.14, 0.46, 0.005, g); glow(A, k.box(0.03, 0.03, 0.01, 0x3ad06a, xx + 0.18, 0.3 + r * 0.14, 0.475, 0.002, g), (r + i) % 4 ? 0x3ad06a : 0xffb02a, 1.0); } } },
  display_case(A, k, x, z, ry, o) { const w = o.w ?? 1.8; const g = G(k, x, z, ry, "counter"); k.box(w, 0.6, 0.6, C(o, "c", 0x8a5a34), 0, 0.3, 0, 0.03, g); const gl = k.box(w - 0.04, 0.5, 0.56, 0xdff4ff, 0, 0.86, 0, 0.01, g); gl.material = A.T(0xdff4ff, 0.25);
    const it = o.items ?? "cakes"; for (let i = 0; i < Math.floor(w / 0.32); i++) { const xx = -w / 2 + 0.22 + i * 0.32; if (it === "cakes") { k.cyl(0.1, 0.1, 0.1, [0xff9ac8, 0x8a4a2a, 0xfff2c0][i % 3], xx, 0.67, 0, g, 14); k.ball(0.025, 0xd6262e, xx, 0.74, 0, g); } else k.box(0.12, 0.12, 0.12, [0xffd23a, 0xb8bcc4, 0x3a8ad6][i % 3], xx, 0.68, 0, 0.02, g); } },
  pedestal(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "pedestal"); k.box(0.6, 1.0, 0.6, 0xf2f0ea, 0, 0.5, 0, 0.03, g); const it = o.item ?? "vase";
    if (it === "vase") { k.cyl(0.1, 0.16, 0.35, 0x3a6ad6, 0, 1.18, 0, g, 16); k.cyl(0.06, 0.1, 0.12, 0x3a6ad6, 0, 1.4, 0, g, 16); } else if (it === "bust") { k.box(0.3, 0.2, 0.2, 0xd8d4cc, 0, 1.1, 0, 0.05, g); k.ball(0.14, 0xd8d4cc, 0, 1.36, 0, g); } else k.ball(0.22, 0xffd23a, 0, 1.22, 0, g);
    if (o.text) A.label(k, [o.text], 0.5, 0.14, "#f2f0ea", "#1d1d22", x + Math.sin(ry) * 0.31, 0.75, z + Math.cos(ry) * 0.31, ry); },
  teller(A, k, x, z, ry, o) { const w = o.w ?? 4.0; const g = G(k, x, z, ry, "counter"); k.box(w, 1.1, 0.7, C(o, "c", 0x6a3a1e), 0, 0.55, 0, 0.04, g); k.box(w + 0.1, 0.06, 0.8, 0xe8e2d6, 0, 1.13, 0, 0.02, g);
    const gl = k.box(w, 0.9, 0.03, 0xdff4ff, 0, 1.62, -0.1, 0.01, g); gl.material = A.T(0xdff4ff, 0.2); for (let i = 0; i <= Math.round(w / 1.3); i++) k.box(0.06, 0.9, 0.06, 0xd8a838, -w / 2 + i * w / Math.round(w / 1.3), 1.62, -0.1, 0.01, g); },
  po_boxes(A, k, x, z, ry, o) { const w = o.w ?? 3.0; const g = G(k, x, z, ry, "wallunit"); k.box(w, 2.0, 0.3, 0xb8a888, 0, 1.0, 0, 0.02, g); for (let r = 0; r < 8; r++) for (let i = 0; i < Math.floor(w / 0.3); i++) { const xx = -w / 2 + 0.18 + i * 0.3; k.box(0.26, 0.2, 0.02, 0xd8b060, xx, 0.25 + r * 0.23, 0.16, 0.01, g); k.ball(0.015, 0x3a2a14, xx + 0.08, 0.25 + r * 0.23, 0.175, g); } void o; },
  dentist_chair(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "chair"); k.box(0.5, 0.4, 0.5, 0xd8dade, 0, 0.2, 0, 0.03, g); const c = C(o, "c", 0x3ab8c8); const seat = k.group(0, 0.45, 0, g); seat.rotation.x = -0.25; k.box(0.62, 0.15, 1.7, c, 0, 0.1, 0.1, 0.07, seat); k.box(0.62, 0.15, 0.6, c, 0, 0.45, -0.7, 0.07, seat).rotation.x = -0.9;
    const arm = k.group(0.7, 0, -0.4, g); k.cyl(0.03, 0.03, 1.6, 0xd8dade, 0, 0.8, 0, arm, 8); k.cyl(0.2, 0.2, 0.04, 0xd8dade, 0, 0.02, 0, arm, 12); const lamp = k.box(0.35, 0.12, 0.2, 0xf4f4f2, -0.35, 1.7, 0.2, 0.04, arm); glow(A, lamp, 0xfff8e0, 0.7); k.box(0.6, 0.04, 0.04, 0xd8dade, -0.2, 1.62, 0.1, 0.01, arm); },
  cages(A, k, x, z, ry, o) { const n = o.n ?? 3; const g = G(k, x, z, ry, "wallunit"); for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) { const xx = (i - (n - 1) / 2) * 0.85, y = r * 0.8; k.box(0.8, 0.75, 0.7, 0xd8dade, xx, y + 0.375, 0, 0.02, g);
    for (let b = -3; b <= 3; b++) k.box(0.015, 0.6, 0.015, 0x8a8e96, xx + b * 0.1, y + 0.375, 0.36, 0.002, g); if ((i + r) % 2 === 0) { k.ball(0.15, [0xd8a060, 0xf4f4f2, 0x3a2a1e][(i + r) % 3], xx, y + 0.18, 0.05, g); k.ball(0.09, [0xd8a060, 0xf4f4f2, 0x3a2a1e][(i + r) % 3], xx + 0.13, y + 0.3, 0.12, g); } } void o; },
  fish_tank(A, k, x, z, ry, o) { const w = o.w ?? 1.4; const g = G(k, x, z, ry, "counter"); k.box(w, 0.8, 0.5, 0x2a2a30, 0, 0.4, 0, 0.03, g); const t = k.box(w, 0.6, 0.45, 0x6ad0ff, 0, 1.12, 0, 0.01, g); t.material = A.T(0x6ad0ff, 0.45);
    for (let i = 0; i < 5; i++) { const f = k.ball(0.04, [0xff8a2a, 0xffd23a, 0xff4ab4][i % 3], -w / 2 + 0.2 + i * (w - 0.4) / 4, 1.0 + 0.08 * (i % 3), 0.15, g); f.scale.set(1.6, 1, 0.6); const ph = i * 1.3; k.ups.push((tt: number) => { f.position.x = -w / 2 + 0.2 + ((i * (w - 0.4) / 4 + tt * 0.15 * (i % 2 ? 1 : -1)) % (w - 0.4) + (w - 0.4)) % (w - 0.4); f.position.y = 1.0 + 0.08 * (i % 3) + 0.03 * Math.sin(tt * 2 + ph); }); } void o; },
  booth(A, k, x, z, ry, o) { const c = C(o, "c", 0xd6262e); const g = G(k, x, z, ry, "booth"); k.box(1.0, 0.06, 0.7, 0xf2f2ee, 0, 0.75, 0, 0.02, g); k.cyl(0.05, 0.05, 0.72, 0xb8bcc4, 0, 0.36, 0, g, 8); k.cyl(0.25, 0.25, 0.03, 0xb8bcc4, 0, 0.015, 0, g, 12);
    [-1, 1].forEach((s) => { k.box(0.5, 0.45, 1.3, c, s * 0.82, 0.225, 0, 0.06, g); k.box(0.15, 0.7, 1.3, c, s * 1.0, 0.8, 0, 0.06, g); }); [-0.25, 0.25].forEach((xx) => k.cyl(0.12, 0.12, 0.02, 0xffffff, xx, 0.79, 0, g, 14)); },
  pizza_oven(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "oven"); k.box(1.6, 0.9, 1.3, 0xb8a888, 0, 0.45, 0, 0.03, g); const d = k.ball(0.75, 0xc8643a, 0, 0.9, 0, g); d.scale.set(1, 0.75, 0.85); const m = k.box(0.6, 0.35, 0.1, 0x1d1d22, 0, 1.08, 0.62, 0.08, g); glow(A, m, 0xff7a2a, 0.7); k.cyl(0.12, 0.12, 0.6, 0x8a8e96, 0, 1.6, -0.2, g, 10); void o; },
  menu_board(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "board"); k.box(2.4, 1.0, 0.06, 0x1d1d22, 0, 2.6, 0, 0.02, g); [-1, 1].forEach((s) => k.box(0.05, 2.1, 0.05, 0x2a2a30, s * 1.0, 1.05, 0, 0.01, g));
    A.label(k, o.text ?? ["MENU", "BURGER $5 · FRIES $2", "SHAKE $3"], 2.2, 0.85, o.bg ?? "#1d1d22", o.fg ?? "#ffd23a", x + Math.sin(ry) * 0.04, 2.6, z + Math.cos(ry) * 0.04, ry, true); },
  car_show(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "platform"); k.cyl(1.9, 1.9, 0.12, 0xd8dade, 0, 0.06, 0, g, 32); const c = k.group(0, 0.12, 0, g); const car = k.car(C(o, "c", 0xd6262e), 0, 0, 0).g; car.removeFromParent(); car.userData.kind = undefined; c.add(car); k.ups.push((t: number) => { c.rotation.y = ry + t * 0.25; }); },
  luggage_cart(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "cart"); k.box(1.0, 0.06, 0.55, 0xd8a838, 0, 0.25, 0, 0.01, g); [-1, 1].forEach((s) => k.box(0.04, 1.6, 0.04, 0xd8a838, s * 0.48, 1.05, 0, 0.01, g)); k.box(1.0, 0.04, 0.04, 0xd8a838, 0, 1.85, 0, 0.01, g);
    [[-0.25, 0.45, 0x2a6ad6], [0.25, 0.42, 0xd6262e], [0, 0.85, 0x3a3a40]].forEach(([xx, y, c]) => k.box(0.42, 0.36, 0.45, c as number, xx as number, (y as number) + 0.05, 0, 0.05, g)); [-1, 1].forEach((s) => k.cyl(0.1, 0.1, 0.05, 0x1d1d22, s * 0.4, 0.1, 0, g, 12).rotation.z = Math.PI / 2); void o; },
  elevator(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "wallunit"); k.box(1.6, 2.6, 0.12, 0xb8bcc4, 0, 1.3, 0, 0.02, g); [-1, 1].forEach((s) => k.box(0.6, 2.2, 0.03, 0xd8dade, s * 0.31, 1.1, 0.07, 0.01, g)); glow(A, k.box(0.3, 0.12, 0.02, 0x1d1d22, 0, 2.4, 0.08, 0.01, g), 0xff8a2a, 0.8); k.ball(0.04, 0xfff2c0, 0.95, 1.2, 0.08, g); void o; },
  ticket_booth(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "booth"); k.box(1.6, 2.4, 1.4, C(o, "c", 0xd6262e), 0, 1.2, 0, 0.06, g); const w = k.box(1.0, 0.7, 0.03, 0xdff4ff, 0, 1.45, 0.71, 0.01, g); w.material = A.T(0xdff4ff, 0.3); k.box(1.8, 0.2, 1.6, 0xffd23a, 0, 2.5, 0, 0.04, g); if (o.text) A.label(k, [o.text], 1.3, 0.3, "#ffd23a", "#1d1d22", x + Math.sin(ry) * 0.81, 2.5, z + Math.cos(ry) * 0.81, ry); },
  seats_train(A, k, x, z, ry, o) { const n = o.n ?? 4, c = C(o, "c", 0x2a6ad6); const g = G(k, x, z, ry, "seats"); for (let i = 0; i < n; i++) { const xx = (i - (n - 1) / 2) * 0.5; k.box(0.46, 0.12, 0.45, c, xx, 0.45, 0, 0.05, g); k.box(0.46, 0.6, 0.1, c, xx, 0.8, -0.2, 0.05, g); } k.box(n * 0.5, 0.39, 0.4, 0xb8bcc4, 0, 0.195, 0, 0.02, g); },
  grab_pole(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "pole"); k.cyl(0.025, 0.025, (o.h ?? 2.4), 0xd8a838, 0, (o.h ?? 2.4) / 2, 0, g, 8); },
  trophy_case(A, k, x, z, ry, o) { const w = o.w ?? 1.8; const g = G(k, x, z, ry, "shelf"); k.box(w, 1.9, 0.45, 0x6a3a1e, 0, 0.95, 0, 0.03, g); const gl = k.box(w - 0.1, 1.6, 0.02, 0xdff4ff, 0, 1.0, 0.22, 0.005, g); gl.material = A.T(0xdff4ff, 0.2);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { const xx = -w / 2 + 0.3 + i * (w - 0.6) / 3, y = 0.35 + r * 0.55; k.box(0.12, 0.06, 0.12, 0x2a2a30, xx, y, 0, 0.01, g); k.cyl(0.08, 0.03, 0.18, 0xd8a838, xx, y + 0.13, 0, g, 12).material = A.T(0xd8a838, 0.35); } void o; },
  // ---- exterior
  tree(A, k, x, z, ry, o) { k.tree(x, z, o.s ?? 1.6, C(o, "c", 0x4caf50), o.i ?? Math.round(x * 7 + z)); void ry; },
  pine(A, k, x, z, ry, o) { k.pine(x, z, o.s ?? 1.4, C(o, "c", 0x2e8b4a), o.i ?? Math.round(x * 5 + z)); void ry; },
  bush(A, k, x, z, ry, o) { k.bush(x, z, o.s ?? 1.0, C(o, "c", 0x3f9a44), o.i ?? Math.round(x * 3 + z)); void ry; },
  house(A, k, x, z, ry, o) { k.house(x, z, C(o, "c", 0xf2e2c4), C(o, "roof", 0x8a3a2a), ry, o.s ?? 1.6, !!o.chimney); },
  car(A, k, x, z, ry, o) { k.car(C(o, "c", 0x2a6ad6), x, z, ry, !!o.truck); },
  fence(A, k, x, z, ry, o) { k.fence(x, x + (o.w ?? 6), z); void ry; },
  flag(A, k, x, z, ry, o) { k.flag(x, z, o.h ?? 4); void ry; },
  lamp(A, k, x, z, ry, o) { A.streetLamp(k, x, z, !!o.on); void ry; },
  palm(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "tree"); const s = o.s ?? 1; for (let i = 0; i < 8; i++) { const seg = k.cyl(0.16 * s, 0.19 * s, 0.75 * s, 0x9a7a4a, 0.04 * i * i * s * 0.25, (0.37 + i * 0.72) * s, 0, g, 10); seg.rotation.z = -0.03 * i; }
    const top = k.group(0.04 * 49 * s * 0.25, 5.9 * s, 0, g); for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.28, l = k.box(2.2 * s, 0.05, 0.42 * s, 0x3a9a4a, Math.cos(a) * 1.0 * s, -0.25 * s, Math.sin(a) * 1.0 * s, 0.05, top); l.rotation.set(0, -a, -0.45); } k.ball(0.18 * s, 0x6a4a2a, 0, -0.1, 0.1, top); },
  park_bench(A, k, x, z, ry, o) { PROPS.bench(A, k, x, z, ry, { c: "#7a4a2a", w: 1.8, ...o }); },
  picnic(A, k, x, z, ry, o) { const c = C(o, "c", 0xb07a48); const g = G(k, x, z, ry, "table"); k.box(1.8, 0.06, 0.8, c, 0, 0.76, 0, 0.02, g); [-1, 1].forEach((s) => { k.box(1.8, 0.05, 0.3, c, 0, 0.45, s * 0.65, 0.02, g); [-0.7, 0.7].forEach((xx) => { const l = k.box(0.08, 0.95, 0.08, A.shade(c, 0.75), xx, 0.45, s * 0.3, 0.01, g); l.rotation.x = s * 0.45; }); }); },
  trash_can(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); k.cyl(0.28, 0.24, 0.9, C(o, "c", 0x2f6a3a), 0, 0.45, 0, g, 14); k.cyl(0.3, 0.3, 0.06, A.shade(C(o, "c", 0x2f6a3a), 0.8), 0, 0.92, 0, g, 14); },
  fountain(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "fountain"); k.cyl(2.2, 2.3, 0.55, 0xd8d4cc, 0, 0.275, 0, g, 32); const w = k.cyl(2.0, 2.0, 0.04, 0x6ac8f0, 0, 0.5, 0, g, 32); w.material = A.T(0x6ac8f0, 0.35); k.cyl(0.25, 0.35, 1.4, 0xd8d4cc, 0, 1.0, 0, g, 16); k.cyl(0.8, 0.6, 0.18, 0xd8d4cc, 0, 1.75, 0, g, 24);
    const jet = k.cyl(0.05, 0.12, 0.9, 0xbfe8ff, 0, 2.3, 0, g, 10); jet.material = A.T(0xbfe8ff, 0.5); k.ups.push((t: number) => { jet.scale.y = 0.85 + 0.15 * Math.sin(t * 6); }); void o; },
  slide(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "playground"); legs4(k, g, 1.2, 1.2, 1.8, 0xd6262e, 0.08); k.box(1.3, 0.08, 1.3, 0xffd23a, 0, 1.8, 0, 0.02, g); [-1, 1].forEach((s) => k.box(0.06, 0.7, 1.3, 0x2a6ad6, s * 0.62, 2.2, 0, 0.02, g));
    const sl = k.box(0.6, 0.06, 2.6, 0x3ad06a, 0, 0.95, 1.65, 0.02, g); sl.rotation.x = 0.66; const lad = k.group(0, 0, -0.85, g); [-1, 1].forEach((s) => k.box(0.05, 1.85, 0.05, 0x2a6ad6, s * 0.25, 0.92, 0, 0.01, lad)); for (let i = 1; i < 6; i++) k.box(0.5, 0.04, 0.04, 0x2a6ad6, 0, i * 0.3, 0, 0.01, lad); void o; },
  swings(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "playground"); [-1.4, 1.4].forEach((xx) => [-1, 1].forEach((s) => { const l = k.cyl(0.05, 0.05, 2.6, 0xd6262e, xx, 1.19, s * 0.55, g, 8); l.rotation.x = s * 0.42; }));
    const top = k.cyl(0.06, 0.06, 3.0, 0xd6262e, 0, 2.37, 0, g, 8); top.rotation.z = Math.PI / 2; [-0.6, 0.6].forEach((xx, i) => { const sw = k.group(xx, 2.37, 0, g); [-0.2, 0.2].forEach((s) => k.cyl(0.01, 0.01, 1.85, 0x8a8e96, s, -0.93, 0, sw, 4)); k.box(0.5, 0.05, 0.22, 0x1d1d22, 0, -1.86, 0, 0.02, sw); k.ups.push((t: number) => { sw.rotation.x = 0.25 * Math.sin(t * 1.6 + i * 1.7); }); }); void o; },
  sandbox(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "playground"); [[0, -1], [0, 1]].forEach(([a, b]) => k.box(2.4, 0.25, 0.12, 0xb07a48, a, 0.125, b * 1.14, 0.02, g)); [-1, 1].forEach((s) => k.box(0.12, 0.25, 2.4, 0xb07a48, s * 1.14, 0.125, 0, 0.02, g)); k.box(2.2, 0.16, 2.2, 0xf0dca0, 0, 0.08, 0, 0.05, g);
    k.cyl(0.08, 0.1, 0.12, 0xd6262e, 0.4, 0.22, 0.2, g, 10); void o; },
  tent(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "tent"); const c = C(o, "c", 0xe8862a); const t = new A.THREE.Mesh(new A.THREE.ConeGeometry(1.4, 1.6, 4), A.T(c)); t.position.set(0, 0.8, 0); t.rotation.y = Math.PI / 4; t.scale.set(1.2, 1, 1); t.castShadow = true; g.add(t); k.box(0.5, 0.9, 0.02, A.shade(c, 0.55), 0, 0.45, 0.86, 0.02, g); void o; },
  campfire(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "fire"); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28; k.ball(0.14, 0x8a8e96, Math.cos(a) * 0.5, 0.08, Math.sin(a) * 0.5, g); } for (let i = 0; i < 4; i++) { const l = k.cyl(0.06, 0.06, 0.7, 0x6a4a2a, 0, 0.12, 0, g, 8); l.rotation.set(Math.PI / 2, 0, (i / 4) * Math.PI); }
    k.fire(x, z, o.s ?? 0.6, 3); },
  logs(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "bench"); const l = k.cyl(0.22, 0.22, 1.8, 0x8a5a34, 0, 0.22, 0, g, 12); l.rotation.z = Math.PI / 2; void o; },
  barn(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "building"); const c = C(o, "c", 0xb8302a); k.box(7, 4.5, 6, c, 0, 2.25, 0, 0.08, g); const r = new A.THREE.Mesh(new A.THREE.CylinderGeometry(3.5, 3.5, 6.2, 4, 1, false), A.T(0x3a3a40)); r.rotation.set(Math.PI / 2, 0, Math.PI / 4); r.scale.set(1.05, 1, 0.55); r.position.set(0, 4.5, 0); r.castShadow = true; g.add(r);
    k.box(2.6, 3.0, 0.08, 0xf4f4f2, 0, 1.5, 3.02, 0.02, g); k.box(2.4, 2.8, 0.06, A.shade(c, 0.85), 0, 1.5, 3.05, 0.02, g); [-1, 1].forEach((s) => { const b = k.box(3.4, 0.1, 0.04, 0xf4f4f2, 0, 1.5, 3.09, 0.005, g); b.rotation.z = s * 0.82; }); k.box(1.0, 1.0, 0.08, 0xf4f4f2, 0, 4.3, 3.02, 0.02, g); },
  silo(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "building"); k.cyl(1.6, 1.6, 9, C(o, "c", 0xb8bcc4), 0, 4.5, 0, g, 24); const d = k.ball(1.6, 0x8a8e96, 0, 9, 0, g); d.scale.y = 0.6; for (let y = 1; y < 9; y += 1.5) k.cyl(1.63, 1.63, 0.06, 0x8a8e96, 0, y, 0, g, 24); },
  hay(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "hay"); const h = k.cyl(0.65, 0.65, 1.2, 0xe8c45a, 0, 0.65, 0, g, 20); h.rotation.z = Math.PI / 2; [-0.3, 0.3].forEach((xx) => { const b = k.cyl(0.66, 0.66, 0.04, 0xc8a03a, xx, 0.65, 0, g, 20); b.rotation.z = Math.PI / 2; }); void o; },
  cow(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "animal"); k.box(1.6, 0.75, 0.7, 0xf4f4f2, 0, 1.0, 0, 0.25, g); [[-0.3, 0.2], [0.4, -0.2]].forEach(([a, b]) => k.box(0.45, 0.4, 0.02, 0x1d1d22, a, 1.1, b > 0 ? 0.36 : -0.36, 0.1, g)); legs4(k, g, 1.3, 0.55, 0.65, 0xf4f4f2, 0.14);
    const h = k.group(0.95, 1.25, 0, g); k.box(0.45, 0.42, 0.38, 0xf4f4f2, 0, 0, 0, 0.12, h); k.box(0.22, 0.2, 0.32, 0xffb0b8, 0.2, -0.12, 0, 0.08, h); [-1, 1].forEach((s) => { k.box(0.06, 0.18, 0.06, 0xe8d8a8, -0.05, 0.27, s * 0.14, 0.02, h); k.ball(0.04, 0x1d1d22, 0.18, 0.08, s * 0.12, h); });
    k.ups.push((t: number) => { h.rotation.z = 0.12 * Math.sin(t * 1.1 + x); }); void o; },
  tractor(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "vehicle"); const c = C(o, "c", 0x3a9a4a); k.box(1.8, 0.8, 1.1, c, 0.3, 1.0, 0, 0.1, g); k.box(1.0, 1.0, 1.0, c, -0.55, 1.85, 0, 0.06, g); const gl = k.box(0.95, 0.7, 0.98, 0xdff4ff, -0.55, 1.95, 0, 0.02, g); gl.material = A.T(0xdff4ff, 0.25);
    [-1, 1].forEach((s) => { const bw = k.cyl(0.75, 0.75, 0.4, 0x1d1d22, -0.6, 0.75, s * 0.78, g, 20); bw.rotation.x = Math.PI / 2; const fw = k.cyl(0.42, 0.42, 0.3, 0x1d1d22, 0.95, 0.42, s * 0.7, g, 16); fw.rotation.x = Math.PI / 2; [bw, fw].forEach((w) => { const hub = k.cyl(w === bw ? 0.35 : 0.2, w === bw ? 0.35 : 0.2, 0.42, 0xffd23a, w.position.x, w.position.y, w.position.z, g, 12); hub.rotation.x = Math.PI / 2; }); });
    k.cyl(0.06, 0.06, 0.8, 0x2a2a30, 0.8, 1.8, 0.3, g, 8); void o; },
  umbrella(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "umbrella"); k.cyl(0.03, 0.03, 2.3, 0xf4f4f2, 0, 1.15, 0, g, 8); const c = new A.THREE.Mesh(new A.THREE.ConeGeometry(1.3, 0.5, 10), A.T(C(o, "c", 0xd6262e))); c.position.set(0, 2.35, 0); c.castShadow = true; g.add(c);
    const s = new A.THREE.Mesh(new A.THREE.ConeGeometry(1.31, 0.5, 10, 1, true, 0, Math.PI / 5), A.T(0xffffff)); s.position.copy(c.position); g.add(s); },
  towel(A, k, x, z, ry, o) { A.flat(k, C(o, "c", 0x3a8ad6), 0.9, 1.8, x, 0.02, z).rotation.z = ry; void o; },
  lifeguard(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "tower"); legs4(k, g, 1.4, 1.4, 1.9, 0xf4f4f2, 0.1); k.box(1.6, 0.1, 1.6, 0xf4f4f2, 0, 1.95, 0, 0.02, g); k.box(1.6, 1.0, 1.6, 0xd6262e, 0, 2.5, -0.1, 0.05, g); k.box(1.2, 0.5, 0.05, 0xdff4ff, 0, 2.6, 0.72, 0.01, g); k.box(1.9, 0.15, 1.9, 0xf4f4f2, 0, 3.08, 0, 0.03, g);
    A.label(k, ["LIFEGUARD"], 1.1, 0.22, "#d6262e", "#ffffff", x + Math.sin(ry) * 0.71, 2.2, z + Math.cos(ry) * 0.71, ry); void o; },
  cooler(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); k.box(0.7, 0.4, 0.42, C(o, "c", 0x2a6ad6), 0, 0.2, 0, 0.06, g); k.box(0.72, 0.08, 0.44, 0xf4f4f2, 0, 0.43, 0, 0.03, g); },
  sandcastle(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); k.box(0.8, 0.3, 0.8, 0xe8c88a, 0, 0.15, 0, 0.05, g); [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]].forEach(([a, b]) => k.cyl(0.12, 0.14, 0.45, 0xe8c88a, a, 0.45, b, g, 10)); k.cyl(0.18, 0.2, 0.5, 0xdcbc7e, 0, 0.55, 0, g, 12); k.box(0.01, 0.2, 0.12, 0xd6262e, 0, 0.92, 0.06, 0.001, g); void o; },
  water(A, k, x, z, ry, o) { const m = A.flat(k, C(o, "c", 0x3a98d8), o.w ?? 200, o.d ?? 120, x, 0.012, z); m.material = A.T(C(o, "c", 0x3a98d8), 0.12); m.userData.water = true; void ry; },
  goalposts(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "pole"); k.cyl(0.08, 0.08, 3.0, 0xffd23a, 0, 1.5, 0, g, 10); const cb = k.cyl(0.07, 0.07, 5.6, 0xffd23a, 0, 3.0, 0, g, 10); cb.rotation.z = Math.PI / 2; [-1, 1].forEach((s) => k.cyl(0.06, 0.06, 4.5, 0xffd23a, s * 2.8, 5.25, 0, g, 10)); void o; },
  bleachers(A, k, x, z, ry, o) { const w = o.w ?? 8, r = o.r ?? 5; const g = G(k, x, z, ry, "seats"); for (let j = 0; j < r; j++) { k.box(w, 0.08, 0.5, 0xb8bcc4, 0, 0.45 + j * 0.45, -j * 0.7, 0.01, g); k.box(w, 0.45 + j * 0.45, 0.06, 0x8a8e96, 0, (0.45 + j * 0.45) / 2, -j * 0.7 + 0.25, 0.01, g); }
    k.box(w, 0.45 * r + 0.1, 0.08, 0x8a8e96, 0, (0.45 * r + 0.1) / 2, -(r - 1) * 0.7 - 0.3, 0.01, g); if (o.crowd) for (let j = 0; j < r; j++) for (let i = 0; i < w / 0.7; i++) if ((i * 7 + j * 3) % 4 === 0) { const c = [0xd6262e, 0x2a6ad6, 0xffd23a, 0x3a9a4a][(i + j) % 4]; k.box(0.32, 0.45, 0.25, c, -w / 2 + 0.35 + i * 0.7, 0.72 + j * 0.45, -j * 0.7, 0.08, g); k.ball(0.13, 0xe8b890, -w / 2 + 0.35 + i * 0.7, 1.08 + j * 0.45, -j * 0.7, g); } },
  scoreboard(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "pole"); [-1, 1].forEach((s) => k.box(0.25, 4.0, 0.25, 0x6a6e76, s * 1.6, 2.0, 0, 0.02, g)); k.box(4.4, 2.0, 0.3, 0x1d1d22, 0, 5.0, 0, 0.05, g);
    A.label(k, o.text ?? ["HOME 0  AWAY 0"], 4.0, 1.4, "#1d1d22", "#ffd23a", x + Math.sin(ry) * 0.16, 5.0, z + Math.cos(ry) * 0.16, ry, true); },
  court_lines(A, k, x, z, ry, o) { const c = C(o, "c", 0xffffff); A.flat(k, c, o.w ?? 14, 0.08, x, 0.02, z); A.flat(k, c, 0.08, o.d ?? 8, x, 0.02, z - (o.d ?? 8) / 2); const ci = new A.THREE.Mesh(new A.THREE.RingGeometry(1.7, 1.78, 40), A.T(c)); ci.rotation.x = -Math.PI / 2; ci.position.set(x, 0.021, z); ci.userData.plane = true; k.s.add(ci); void ry; },
  golf_flag(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "pole"); k.cyl(0.02, 0.02, 2.2, 0xf4f4f2, 0, 1.1, 0, g, 6); const f = k.box(0.6, 0.38, 0.01, C(o, "c", 0xd6262e), 0.3, 1.98, 0, 0.002, g); k.ups.push((t: number) => { f.rotation.y = 0.2 * Math.sin(t * 3); }); A.flat(k, 0x1d1d22, 0.12, 0.12, x, 0.015, z); },
  pool(A, k, x, z, ry, o) { const w = o.w ?? 8, d = o.d ?? 4; const g = G(k, x, z, ry, "pool"); [[0, -1], [0, 1]].forEach(([, b]) => k.box(w + 0.6, 0.12, 0.3, 0xe8e2d6, 0, 0.06, b * (d / 2 + 0.15), 0.02, g)); [-1, 1].forEach((s) => k.box(0.3, 0.12, d, 0xe8e2d6, s * (w / 2 + 0.15), 0.06, 0, 0.02, g));
    const wt = k.box(w, 0.04, d, 0x4ac0e8, 0, 0.04, 0, 0.005, g); wt.material = A.T(0x4ac0e8, 0.3); const ld = k.group(w / 2 - 0.6, 0, -d / 2 - 0.15, g); [-0.25, 0.25].forEach((s) => { const r = k.cyl(0.025, 0.025, 1.0, 0xb8bcc4, s, 0.5, 0, ld, 8); void r; }); },
  lounger(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "chair"); k.box(0.65, 0.08, 1.4, C(o, "c", 0xf4f4f2), 0, 0.35, 0.15, 0.03, g); const b = k.box(0.65, 0.08, 0.7, C(o, "c", 0xf4f4f2), 0, 0.6, -0.75, 0.03, g); b.rotation.x = 0.8; legs4(k, g, 0.6, 1.6, 0.32, 0xb8bcc4, 0.04); },
  grill(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "appliance"); k.box(1.0, 0.8, 0.55, 0x2a2a30, 0, 0.4, 0, 0.04, g); const lid = k.cyl(0.32, 0.32, 1.0, 0x1d1d22, 0, 0.95, 0, g, 16, ); lid.rotation.z = Math.PI / 2; lid.scale.set(1, 1, 0.85); k.smoke(x, 1.4, z, 0x9a9a9a, 2); void o; },
  storefront(A, k, x, z, ry, o) { const w = o.w ?? 7, h = o.h ?? 4.5, c = C(o, "c", 0xd8a878); const g = G(k, x, z, ry, "building"); k.box(w, h, 4, c, 0, h / 2, 0, 0.06, g); k.box(w + 0.2, 0.4, 4.2, A.shade(c, 0.75), 0, h + 0.2, 0, 0.04, g);
    const gl = k.box(w * 0.6, 1.9, 0.05, 0x9fd8ff, -w * 0.12, 1.4, 2.02, 0.01, g); gl.material = A.T(0x9fd8ff, 0.35); k.box(1.1, 2.3, 0.06, 0x6a4a2a, w * 0.33, 1.15, 2.02, 0.02, g);
    const aw = k.box(w * 0.66, 0.1, 1.0, C(o, "awning", 0xd6262e), -w * 0.12, 2.75, 2.45, 0.02, g); aw.rotation.x = 0.35; if (o.text) A.label(k, [o.text], w * 0.8, 0.7, o.bg ?? "#fff8e8", o.fg ?? "#1d1d22", x + Math.sin(ry) * 2.04, h - 0.6, z + Math.cos(ry) * 2.04, ry); },
  dumpster(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); k.box(1.9, 1.2, 1.1, C(o, "c", 0x2f6a3a), 0, 0.65, 0, 0.05, g); const l = k.box(1.95, 0.08, 1.15, A.shade(C(o, "c", 0x2f6a3a), 0.8), 0, 1.3, -0.05, 0.02, g); l.rotation.x = -0.15; [-1, 1].forEach((s) => k.cyl(0.07, 0.07, 0.06, 0x1d1d22, s * 0.8, 0.07, 0.45, g, 10).rotation.x = Math.PI / 2); },
  cone(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "cone"); k.box(0.36, 0.04, 0.36, 0xff6a1a, 0, 0.02, 0, 0.01, g); const c = new A.THREE.Mesh(new A.THREE.ConeGeometry(0.15, 0.7, 14), A.T(0xff6a1a)); c.position.y = 0.39; g.add(c); k.cyl(0.11, 0.13, 0.1, 0xffffff, 0, 0.4, 0, g, 14); void o; },
  barrier(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "barrier"); [-1, 1].forEach((s) => k.box(0.06, 1.0, 0.5, 0xb8bcc4, s * 0.7, 0.5, 0, 0.01, g)); for (let i = 0; i < 2; i++) k.box(1.6, 0.18, 0.04, i ? 0xffffff : 0xff6a1a, 0, 0.6 + i * 0.25, 0.03, 0.01, g); void o; },
  girders(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "pile"); for (let i = 0; i < 4; i++) { const b = k.box(4.0, 0.25, 0.25, 0xd6262e, 0, 0.13 + Math.floor(i / 2) * 0.26, (i % 2) * 0.35 - 0.17, 0.02, g); void b; } k.box(0.2, 0.2, 0.8, 0x8a6a3a, -1.5, 0.1, 0, 0.01, g); void o; },
  porta_potty(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "booth"); k.box(1.1, 2.2, 1.1, C(o, "c", 0x3a8ad6), 0, 1.1, 0, 0.05, g); k.box(1.2, 0.12, 1.2, 0xf4f4f2, 0, 2.26, 0, 0.04, g); k.box(0.7, 1.8, 0.03, A.shade(C(o, "c", 0x3a8ad6), 0.85), 0, 1.0, 0.56, 0.02, g); k.box(0.2, 0.08, 0.02, 0xd6262e, 0.2, 1.1, 0.58, 0.01, g); },
  excavator(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "vehicle"); k.box(2.6, 0.6, 1.8, 0x2a2a30, 0, 0.3, 0, 0.1, g); k.box(2.0, 1.0, 1.6, 0xffb02a, -0.2, 1.1, 0, 0.08, g); k.box(0.9, 1.0, 1.0, 0xffb02a, 0.5, 2.0, 0.3, 0.06, g); const gl = k.box(0.85, 0.7, 0.05, 0xdff4ff, 0.5, 2.1, 0.81, 0.01, g); gl.material = A.T(0xdff4ff, 0.25);
    const arm = k.group(0.9, 1.4, -0.3, g); const a1 = k.box(0.3, 0.3, 2.6, 0xffb02a, 0, 0.9, 0.9, 0.04, arm); a1.rotation.x = 0.7; const a2 = k.box(0.25, 2.0, 0.25, 0xffb02a, 0, 1.2, 2.2, 0.04, arm); a2.rotation.x = -0.25; k.box(0.7, 0.5, 0.6, 0x6a6e76, 0, 0.25, 2.4, 0.04, arm); arm.position.x = 1.2; arm.rotation.y = Math.PI / 2; void o; },
  dock(A, k, x, z, ry, o) { const w = o.w ?? 2.4, d = o.d ?? 8; const g = G(k, x, z, ry, "dock"); k.box(w, 0.12, d, 0xa8845a, 0, 0.5, 0, 0.02, g); for (let zz = -d / 2 + 0.4; zz < d / 2; zz += 0.3) k.box(w, 0.005, 0.015, 0x7a5a3a, 0, 0.565, zz, 0.001, g);
    for (let zz = -d / 2 + 0.3; zz <= d / 2; zz += 2) [-1, 1].forEach((s) => k.cyl(0.12, 0.12, 0.9, 0x7a5a3a, s * (w / 2 - 0.1), 0.45, zz, g, 10)); },
  boat(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "boat"); const c = C(o, "c", 0xf4f4f2); k.box(1.4, 0.6, 3.6, c, 0, 0.3, 0, 0.25, g); k.box(1.3, 0.1, 3.4, 0xd6262e, 0, 0.56, 0, 0.03, g); k.box(1.0, 0.6, 1.0, c, 0, 0.9, -0.5, 0.08, g); const w = k.box(0.9, 0.35, 0.04, 0xdff4ff, 0, 1.05, 0.0, 0.01, g); w.material = A.T(0xdff4ff, 0.25);
    k.ups.push((t: number) => { g.position.y = 0.05 * Math.sin(t * 1.4 + x); g.rotation.z = 0.03 * Math.sin(t * 1.1); }); void o; },
  cactus(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "plant"); const s = o.s ?? 1, c = 0x4a9a4a; k.cyl(0.25 * s, 0.28 * s, 2.6 * s, c, 0, 1.3 * s, 0, g, 12); k.ball(0.25 * s, c, 0, 2.6 * s, 0, g); [-1, 1].forEach((d, i) => { k.cyl(0.15 * s, 0.15 * s, 0.6 * s, c, d * 0.4 * s, (1.2 + i * 0.4) * s, 0, g, 10).rotation.z = Math.PI / 2; k.cyl(0.15 * s, 0.15 * s, 0.8 * s, c, d * 0.65 * s, (1.55 + i * 0.4) * s, 0, g, 10); k.ball(0.15 * s, c, d * 0.65 * s, (1.95 + i * 0.4) * s, 0, g); }); },
  rock(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "rock"); const s = o.s ?? 1; const r = new A.THREE.Mesh(new A.THREE.DodecahedronGeometry(0.8 * s, 0), A.T(C(o, "c", 0xa89a8a))); r.position.y = 0.45 * s; r.scale.set(1.3, 0.7, 1); r.castShadow = true; g.add(r); },
  snowman(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); k.ball(0.5, 0xffffff, 0, 0.45, 0, g); k.ball(0.36, 0xffffff, 0, 1.15, 0, g); k.ball(0.25, 0xffffff, 0, 1.65, 0, g); const n = new A.THREE.Mesh(new A.THREE.ConeGeometry(0.05, 0.25, 8), A.T(0xff7a1a)); n.rotation.x = Math.PI / 2; n.position.set(0, 1.65, 0.33); g.add(n);
    [-0.08, 0.08].forEach((xx) => k.ball(0.03, 0x1d1d22, xx, 1.73, 0.22, g)); k.cyl(0.2, 0.2, 0.3, 0x1d1d22, 0, 1.98, 0, g, 14); k.cyl(0.28, 0.28, 0.03, 0x1d1d22, 0, 1.84, 0, g, 14); k.box(0.7, 0.1, 0.08, 0xd6262e, 0, 1.4, 0.15, 0.03, g); void o; },
  ferris(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "ride"); const R = o.r ?? 7; [-1, 1].forEach((s) => [-1, 1].forEach((d) => { const l = k.box(0.25, R + 1.3, 0.25, 0xf4f4f2, s * 1.8, (R + 1.3) / 2 * Math.cos(0.22) + 0.125 * Math.sin(0.22), d * 0.6, 0.02, g); l.rotation.z = -s * 0.22; }));
    const wh = k.group(0, R + 1.2, 0, g); const ring = new A.THREE.Mesh(new A.THREE.TorusGeometry(R, 0.12, 8, 48), A.T(0xd6262e)); wh.add(ring); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28; const sp = k.box(0.06, R, 0.06, 0xf4f4f2, Math.sin(a) * R / 2, Math.cos(a) * R / 2, 0, 0.01, wh); sp.rotation.z = -a; }
    const cabs: O[] = []; for (let i = 0; i < 12; i++) { const c = k.group(0, 0, 0, wh); k.box(0.9, 0.8, 0.9, [0xffd23a, 0x3a8ad6, 0x3ad06a, 0xff7ab4][i % 4], 0, -0.5, 0, 0.08, c); cabs.push(c); }
    k.ups.push((t: number) => { wh.rotation.z = t * 0.15; cabs.forEach((c, i) => { const a = (i / 12) * 6.28; c.position.set(Math.sin(a) * R, Math.cos(a) * R, 0.5); c.rotation.z = -wh.rotation.z; }); }); },
  carnival_tent(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "tent"); const r = o.r ?? 3; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28; k.box(r * 0.53, 2.6, 0.08, i % 2 ? 0xd6262e : 0xffffff, Math.sin(a) * r * 0.97, 1.3, Math.cos(a) * r * 0.97, 0.01, g).rotation.y = a; }
    const roof = new A.THREE.Mesh(new A.THREE.ConeGeometry(r * 1.05, 2.2, 12), A.T(0xd6262e)); roof.position.y = 3.7; roof.castShadow = true; g.add(roof); k.cyl(0.03, 0.03, 0.8, 0xffd23a, 0, 5.1, 0, g, 6); void o; },
  food_truck(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "vehicle"); const c = C(o, "c", 0xffd23a); k.box(5.4, 2.4, 2.2, c, 0, 1.6, 0, 0.12, g); k.box(1.4, 1.4, 2.1, c, 2.9, 1.1, 0, 0.12, g); const w = k.box(2.4, 0.9, 0.05, 0x2a2a30, -0.4, 1.9, 1.11, 0.02, g); void w;
    const aw = k.box(2.6, 0.06, 0.8, 0xd6262e, -0.4, 2.55, 1.45, 0.01, g); aw.rotation.x = -0.2; k.box(2.4, 0.08, 0.35, 0xb8bcc4, -0.4, 1.42, 1.25, 0.01, g); [-1.8, 1.6, 2.9].forEach((xx) => [-1, 1].forEach((s) => { const wh = k.cyl(0.4, 0.4, 0.3, 0x1d1d22, xx, 0.4, s * 1.0, g, 16); wh.rotation.x = Math.PI / 2; }));
    if (o.text) A.label(k, [o.text], 2.4, 0.5, "#d6262e", "#ffffff", x + Math.sin(ry) * 1.12 - Math.cos(ry) * 0.4, 2.95, z + Math.cos(ry) * 1.12 + Math.sin(ry) * 0.4, ry); },
  stall(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "stall"); const c = C(o, "c", 0x3a8ad6); k.box(2.2, 0.9, 0.9, 0xb07a48, 0, 0.45, 0, 0.03, g); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => k.box(0.06, 2.4, 0.06, 0x8a6a3a, a * 1.05, 1.2, b * 0.42, 0.01, g));
    for (let i = 0; i < 4; i++) k.box(0.55, 0.05, 1.1, i % 2 ? 0xffffff : c, -0.825 + i * 0.55, 2.45, 0, 0.01, g); for (let i = 0; i < 6; i++) k.ball(0.11, [0xd6262e, 0xff8a2a, 0x3a9a4a, 0xffd23a][i % 4], -0.8 + i * 0.32, 0.98, 0.1 * (i % 2), g); void o; },
  bus_shelter(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "shelter"); [[-1.4, -0.6], [1.4, -0.6], [-1.4, 0.6], [1.4, 0.6]].forEach(([a, b]) => k.box(0.08, 2.4, 0.08, 0x6a6e76, a, 1.2, b, 0.01, g)); k.box(3.1, 0.1, 1.5, 0x6a6e76, 0, 2.45, 0, 0.02, g);
    const bk = k.box(2.8, 1.8, 0.03, 0xdff4ff, 0, 1.3, -0.6, 0.01, g); bk.material = A.T(0xdff4ff, 0.2); k.box(2.0, 0.06, 0.35, 0x8a8e96, 0, 0.5, -0.4, 0.01, g); A.label(k, ["BUS"], 0.5, 0.3, "#2a6ad6", "#ffffff", x + 1.4, 2.2, z + 0.65); void o; },
  statue(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "statue"); const c = C(o, "c", 0x6ab89a); k.box(1.6, 1.4, 1.6, 0xd8d4cc, 0, 0.7, 0, 0.04, g); k.box(0.6, 1.1, 0.4, c, 0, 1.95, 0, 0.12, g); k.ball(0.26, c, 0, 2.75, 0, g); const arm = k.box(0.14, 0.9, 0.14, c, 0.38, 2.75, 0, 0.05, g); arm.rotation.z = -0.4; k.ball(0.1, c, 0.62, 3.2, 0, g);
    if (o.text) A.label(k, [o.text], 1.2, 0.25, "#d8d4cc", "#3a3a40", x + Math.sin(ry) * 0.81, 0.8, z + Math.cos(ry) * 0.81, ry); },
  hydrant(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); k.cyl(0.13, 0.15, 0.6, 0xd6262e, 0, 0.3, 0, g, 12); k.ball(0.13, 0xd6262e, 0, 0.6, 0, g); [-1, 1].forEach((s) => k.cyl(0.05, 0.05, 0.12, 0xd6262e, s * 0.17, 0.42, 0, g, 8).rotation.z = Math.PI / 2); void o; },
  mailbox(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); k.box(0.08, 1.0, 0.08, 0x6a4a2a, 0, 0.5, 0, 0.01, g); k.box(0.25, 0.25, 0.5, C(o, "c", 0x2a4a8a), 0, 1.12, 0, 0.1, g); k.box(0.03, 0.15, 0.08, 0xd6262e, 0.14, 1.22, 0.05, 0.01, g); },
  meter(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "pole"); k.cyl(0.04, 0.04, 1.2, 0x6a6e76, 0, 0.6, 0, g, 8); k.box(0.22, 0.32, 0.16, 0x8a8e96, 0, 1.35, 0, 0.06, g); glow(A, k.box(0.12, 0.08, 0.02, 0x3ad06a, 0, 1.4, 0.085, 0.005, g), 0x3ad06a, 0.7); void o; },
  sign_post(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "pole"); k.box(0.1, 2.6, 0.1, 0x8a8e96, 0, 1.3, 0, 0.01, g); k.box(1.4, 0.55, 0.06, C(o, "c", 0x2a8a4a), 0, 2.4, 0, 0.02, g); if (o.text) A.label(k, [o.text], 1.3, 0.45, o.bg ?? "#2a8a4a", o.fg ?? "#ffffff", x + Math.sin(ry) * 0.07, 2.4, z + Math.cos(ry) * 0.07, ry); },
  gravestone(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "stone"); k.box(0.6, 0.85, 0.15, 0xa8a8a4, 0, 0.42, 0, 0.12, g); void o; },
  car_lift(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "lift"); [-1, 1].forEach((s) => k.box(0.35, 3.0, 0.35, 0xd6262e, s * 1.6, 1.5, 0, 0.03, g)); [-1, 1].forEach((s) => k.box(0.15, 0.12, 2.4, 0xd6262e, s * 0.75, 1.5, 0, 0.02, g)); const car = k.car(C(o, "c", 0x2a6ad6), 0, 0, 0).g; car.removeFromParent(); car.userData.kind = undefined; car.position.set(0, 1.56, 0); g.add(car); },
  tool_wall(A, k, x, z, ry, o) { const w = o.w ?? 3.0; const g = G(k, x, z, ry, "wallunit"); k.box(w, 0.9, 0.6, 0xd6262e, 0, 0.45, 0, 0.03, g); k.box(w, 1.2, 0.04, 0x8a6a4a, 0, 1.7, -0.28, 0.01, g); for (let i = 0; i < 8; i++) k.box(0.05, 0.3 + 0.1 * (i % 3), 0.04, [0x8a8e96, 0x2a6ad6, 0xffd23a, 0x1d1d22][i % 4], -w / 2 + 0.3 + i * (w - 0.6) / 7, 1.7, -0.24, 0.01, g); void o; },
  tire_stack(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "pile"); for (let i = 0; i < (o.n ?? 4); i++) { const t = new A.THREE.Mesh(new A.THREE.TorusGeometry(0.33, 0.13, 8, 20), A.T(0x1d1d22)); t.rotation.x = Math.PI / 2; t.position.y = 0.13 + i * 0.26; g.add(t); } },
  shopping_cart(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "cart"); k.box(0.55, 0.45, 0.85, 0xb8bcc4, 0, 0.75, 0, 0.02, g); legs4(k, g, 0.5, 0.75, 0.53, 0x8a8e96, 0.03); k.box(0.55, 0.04, 0.04, 0xd6262e, 0, 1.0, 0.5, 0.01, g); void o; },
  conveyor(A, k, x, z, ry, o) { PROPS.counter(A, k, x, z, ry, { w: 2.4, c: "#2a2a30", top: "#1d1d22", register: true, ...o }); },
  crib(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "bed"); k.box(1.3, 0.1, 0.7, 0xf4f4f2, 0, 0.45, 0, 0.02, g); legs4(k, g, 1.3, 0.7, 1.0, 0xf4f4f2, 0.05); for (let i = -6; i <= 6; i++) [-1, 1].forEach((s) => k.box(0.025, 0.5, 0.025, 0xf4f4f2, i * 0.1, 0.75, s * 0.33, 0.005, g)); k.box(1.2, 0.12, 0.62, 0xbfe2f8, 0, 0.55, 0, 0.04, g); void o; },
  // ---- guerra de nieve (ORYNAX, 14-12-2026)
  snowbot(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); const c = C(o, "c", 0xff6a1a); [-1, 1].forEach((s) => k.box(0.22, 0.34, 1.15, 0x23232a, s * 0.5, 0.17, 0, 0.1, g));
    k.box(0.85, 0.55, 0.85, c, 0, 0.55, -0.1, 0.14, g); const au = k.cyl(0.24, 0.24, 1.3, 0x8a8e96, 0, 0.27, 0.72, g, 14); au.rotation.z = Math.PI / 2;
    k.box(1.36, 0.14, 0.34, c, 0, 0.56, 0.7, 0.04, g); k.box(0.62, 0.46, 0.3, 0x2a2a32, 0, 1.08, 0.02, 0.08, g);
    [-1, 1].forEach((s) => glow(A, k.ball(0.075, 0x6ae8ff, s * 0.14, 1.12, 0.19, g), 0x6ae8ff)); k.box(0.24, 0.035, 0.03, 0x6ae8ff, 0, 0.96, 0.18, 0.005, g);
    const ch = k.cyl(0.09, 0.12, 0.6, c, 0.36, 1.1, -0.35, g, 10); ch.rotation.z = -0.5; const an = k.cyl(0.015, 0.015, 0.34, 0x8a8e96, -0.2, 1.48, 0, g, 6); void an; glow(A, k.ball(0.055, 0xd6262e, -0.2, 1.68, 0, g), 0xd6262e);
    if (o.focus) { const f = k.group(0, 1.08, 0.2, g); k.focus = f; } },
  snow_missile(A, k, x, z, ry, o) { const g = k.group(x, o.y ?? 2.2, z); g.userData.air = true; g.rotation.y = ry; k.ball(0.22, 0xf8fbff, 0, 0, 0, g); [[0, 0.22], [0, -0.22]].forEach(([a, b]) => k.box(0.16, 0.12, 0.04, 0xd6262e, -0.2 + a, b, 0, 0.01, g));
    [0.36, 0.55, 0.72].forEach((d, i) => k.ball(0.09 - i * 0.022, [0xffb02a, 0xff7a1a, 0xd6262e][i], -d, 0, 0, g)); if (o.focus) { g.userData.dist = 3.2; k.focus = g; } },
  snow_pile(A, k, x, z, ry, o) { const s = o.s ?? 1; const g = G(k, x, z, ry, "pile"); [[0, 0.3, 0, 0.62], [0.55, 0.2, 0.1, 0.42], [-0.55, 0.18, 0.05, 0.4], [0.15, 0.72, -0.05, 0.36], [-0.25, 0.55, 0.05, 0.34]].forEach(([a, b, c, r]) => k.ball(r * s, 0xf6f9ff, a * s, b * s, c * s, g));
    if (o.shovel) { const h = k.cyl(0.03, 0.03, 1.2, 0x8a5a34, 0.1 * s, 1.35 * s, 0.1, g, 8); h.rotation.z = -0.35; k.box(0.36, 0.34, 0.05, 0xd6262e, -0.1 * s, 0.85 * s, 0.34 * s, 0.02, g); } },
  mega_gift(A, k, x, z, ry, o) { const s = o.s ?? 1; const g = G(k, x, z, ry, "prop"); const c = C(o, "c", 0xd6262e), r = 0xffd23a; k.box(1.7 * s, 1.5 * s, 1.3 * s, c, 0, 0.75 * s, 0, 0.05, g); k.box(1.8 * s, 0.24 * s, 1.4 * s, A.shade(c, 0.85), 0, 1.55 * s, 0, 0.05, g);
    k.box(0.26 * s, 1.72 * s, 1.44 * s, r, 0, 0.86 * s, 0, 0.02, g); k.box(1.84 * s, 0.25 * s, 0.26 * s, r, 0, 1.56 * s, 0.6 * s, 0.02, g); [-1, 1].forEach((d) => k.ball(0.2 * s, r, d * 0.22 * s, 1.82 * s, 0, g));
    if (o.tag) { const m = A.label(k, Array.isArray(o.tag) ? o.tag : [o.tag], 0.68 * s, 0.48 * s, "#ffffff", "#1d1d22", x + Math.sin(ry) * (0.74 * s) + 0.49 * s, 0.62 * s, z + Math.cos(ry) * (0.74 * s), ry); m.userData.dist = 4.6 * s; k.focus = m; } },
  frozen_ham(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "prop"); k.box(1.25, 0.6, 0.85, 0xc89a62, 0, 0.3, 0, 0.03, g); k.box(1.3, 0.05, 0.9, 0x8ad0f0, 0, 0.62, 0, 0.02, g);
    const ham = k.ball(0.42, 0xd8707a, -0.08, 0.98, 0, g); ham.scale.set(1.35, 0.9, 0.95); const rind = k.ball(0.34, 0xf2d8c0, -0.45, 0.98, 0, g); rind.scale.set(0.5, 0.95, 0.95); const bone = k.cyl(0.08, 0.08, 0.42, 0xfaf4e4, 0.6, 1.1, 0, g, 10); bone.rotation.z = -1.1; k.ball(0.12, 0xfaf4e4, 0.8, 1.2, 0, g);
    [[-0.3, 1.34, 0.12], [0.12, 1.36, -0.05], [0.3, 1.2, 0.3], [-0.55, 1.15, 0.28]].forEach(([a, b, c]) => k.box(0.14, 0.14, 0.14, 0xcdf0ff, a, b, c, 0.03, g));
    const m = A.label(k, o.text ?? ["FROZEN", "SHOULDER"], 1.0, 0.45, "#ffffff", "#1d4a9a", x + Math.sin(ry) * 0.44, 0.31, z + Math.cos(ry) * 0.44, ry); m.userData.dist = 4.0; k.focus = m; },
  steamroller(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "vehicle"); const c = C(o, "c", 0xffc41a); const dr = k.cyl(0.62, 0.62, 1.5, 0x8a909a, 1.15, 0.62, 0, g, 24); dr.rotation.x = Math.PI / 2;
    const hub = k.cyl(0.2, 0.2, 1.56, 0x3a3e46, 1.15, 0.62, 0, g, 14); hub.rotation.x = Math.PI / 2; k.box(1.7, 0.55, 1.2, c, -0.25, 0.9, 0, 0.08, g);
    [-1, 1].forEach((s) => { const w = k.cyl(0.46, 0.46, 0.3, 0x1d1d22, -0.85, 0.46, s * 0.62, g, 18); w.rotation.x = Math.PI / 2; }); k.box(0.7, 0.12, 0.2, c, 0.7, 1.25, 0, 0.02, g);
    [-1, 1].forEach((s) => k.box(0.07, 1.1, 0.07, 0x2a2a30, -0.6, 1.7, s * 0.5, 0.01, g)); k.box(1.1, 0.1, 1.2, c, -0.45, 2.28, 0, 0.04, g); glow(A, k.ball(0.09, 0xff8a1a, -0.45, 2.42, 0, g), 0xff8a1a); },
  snow_flat(A, k, x, z, ry, o) { const g = G(k, x, z, ry, "pile"); const d = k.cyl(0.75, 0.8, 0.08, 0xfafdff, 0, 0.04, 0, g, 24); d.scale.z = 0.8; const n = k.cyl(0.02, 0.07, 0.34, 0xff7a1a, 0.25, 0.13, 0.2, g, 8); n.rotation.z = Math.PI / 2;
    [-0.18, 0.08].forEach((a) => k.ball(0.06, 0x1d1d22, a, 0.11, -0.06, g)); k.cyl(0.24, 0.24, 0.05, 0x1d1d22, -0.62, 0.1, -0.2, g, 16); k.cyl(0.15, 0.15, 0.2, 0x1d1d22, -0.62, 0.22, -0.2, g, 16); void o; },
};
