/** TRAJE ENTERO, NO SOLO EL GORRO (25-12-2026, vídeo de la vela: «it's been to the moon» y el astronauta era un mapache en camiseta con una pecera en la cabeza).
 *  Quien se pone el casco (`hat: "helmet"`, diez veces en diciembre) lleva el traje: todo blanco, guantes y botas, mochila, panel con botones y tubos.
 *  Vale para cualquiera del reparto: se pinta lo que lleva puesto y se le cuelga lo demás. Al quitarse el casco, vuelve su ropa. */
import * as THREE from "three";
import { castMaterials } from "./Cel";
import type { Tailor } from "./Roles";
import { has } from "./upgrades";

type Arm = { sh?: THREE.Object3D; el: THREE.Object3D };
type Leg = { hip: THREE.Object3D; knee: THREE.Object3D };
type Worn = { list: { m: THREE.Mesh; base: THREE.Material; suit: THREE.Material }[]; pack: THREE.Object3D[]; on: boolean; /** lo que cuelga de la ropa de calle (bolsillo, cordones, corbata, tirantes, falda, cazadora): debajo del traje no se ve */ gone?: THREE.Object3D[] };
const WORN = new WeakMap<THREE.Object3D, Worn>();
const SUIT = 0xf4f6fb, GLOVE = 0xdfe6f1, BOOT = 0xb9c3d3, GREY = 0xd3d9e5, RED = 0xe0352f;

/** Lo que lleva en el tronco, por capas: el cuerpo (la primera pieza alta), la cintura (cinturón, elástico, falda: `low`) y lo que cuelga de la ropa de calle (bolsillo, cordones, corbata, tirantes,
 *  cazadora: `loose`). Debajo de un traje o de la chaqueta de un oficio, lo que cuelga no se dibuja: pintado del mismo color, solo se veían rayas rotas (27-12-2026). */
function boxIn(torso: THREE.Object3D, m: THREE.Mesh, B: THREE.Box3): THREE.Box3 { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); return B.copy(m.geometry.boundingBox!).applyMatrix4(new THREE.Matrix4().copy(torso.matrixWorld).invert().multiply(m.matrixWorld)); }   // su caja vista desde el tronco: inclinado hacia delante, el elástico «medía» más y se quedaba del color de la sudadera
function layers(root: THREE.Object3D, torso: THREE.Object3D): { main: THREE.Mesh | null; low: THREE.Mesh[]; loose: THREE.Mesh[] } {
  const B = new THREE.Box3(), S = new THREE.Vector3(), C = new THREE.Vector3(), low: THREE.Mesh[] = [], loose: THREE.Mesh[] = []; let main: THREE.Mesh | null = null; root.updateMatrixWorld(true);
  for (const o of torso.children) { const m = o as THREE.Mesh; if (!m.isMesh || !m.visible || o.userData.head || o.userData.armSide || o.userData.tail || o.userData.addon || o.userData.propName || o.userData.blob) continue;
    boxIn(torso, m, B).getSize(S); if (!main && S.y > 0.55) { main = m; continue; } (B.getCenter(C).y < 0.1 ? low : loose).push(m); }
  return { main, low, loose };
}
function dress(root: THREE.Object3D, k: Tailor): Worn | null {
  const arms = (root.userData.arms as (Arm | undefined)[] | undefined)?.filter((A): A is Arm & { sh: THREE.Object3D } => !!A?.sh), legs = root.userData.legs as Leg[] | undefined, torso = arms?.[0]?.sh.parent, body = torso?.parent; if (!arms || arms.length < 2 || !torso || !body) return null;
  const list: Worn["list"] = [], under = (o: THREE.Object3D, test: (q: THREE.Object3D) => boolean) => { for (let q: THREE.Object3D | null = o; q && q !== body; q = q.parent) if (test(q)) return true; return false; };
  body.traverse((o) => { const m = o as THREE.Mesh, b = m.material as THREE.MeshToonMaterial; if (!m.isMesh || Array.isArray(b) || !b?.color || (b as unknown as { isMeshBasicMaterial?: boolean }).isMeshBasicMaterial || b.transparent || b.side === THREE.BackSide) return;
    if (under(m, (q) => !!(q.userData.head || q.userData.addon || q.userData.propName || q.userData.upright || q.userData.tail || q.userData.blob))) return;
    const hand = under(m, (q) => !!q.userData.handRig), shoe = !!legs?.some((l) => under(m, (q) => q === l.knee)) && !m.userData.limb, v = b.clone(); v.onBeforeCompile = b.onBeforeCompile; v.defines = { ...(b.defines ?? {}) }; v.map = null; v.color.set(hand ? GLOVE : shoe ? BOOT : SUIT); list.push({ m, base: b, suit: v }); });
  // mochila, panel del pecho, tubos y franjas: medidas del tronco (delante, z ≈ 0,22)
  const gone: THREE.Object3D[] = []; if (has("clean_frame")) { const L = layers(root, torso); if (L.main) { gone.push(...L.loose); for (const m of L.low) { const own = list.find((l) => l.m === m), band = m.geometry.type === "CylinderGeometry"; if (band && own) (own.suit as THREE.MeshToonMaterial).color.set(GREY); else gone.push(m); } } }   // del cinturón, la cintura del traje, en gris
  const g = k.group(0, 0, 0, torso); g.userData.addon = true; k.box(0.5, 0.56, 0.2, GREY, 0, 0.34, -0.33, 0.06, g); k.box(0.26, 0.17, 0.09, GREY, 0, 0.31, 0.24, 0.03, g);
  [RED, 0xffc83a, 0x2f8ae0].forEach((c, i) => k.box(0.05, 0.05, 0.03, c, (i - 1) * 0.075, 0.335, 0.285, 0.014, g)); k.box(0.19, 0.03, 0.02, 0x2b3346, 0, 0.27, 0.285, 0.008, g);
  for (const s of [-1, 1]) k.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.11, 0.3, 0.26], [0.24, 0.24, 0.27], [0.35, 0.22, 0.1], [0.34, 0.26, -0.12], [0.2, 0.3, -0.3]].map(([x, y, z]) => new THREE.Vector3(s * x, y, z))), 36, 0.024, 10), 0x9aa5b8, 0, 0, 0, 0.012, g);
  const bands = arms.map((A) => { const b = k.group(0, -0.17, 0, A.sh); b.userData.addon = true; const r = k.mesh(new THREE.TorusGeometry(0.1, 0.024, 10, 28), RED, 0, 0, 0, 0.01, b); r.rotation.x = Math.PI / 2; return b; }), pack = [g, ...bands]; pack.forEach((p) => castMaterials(p, new Set()));
  return { list, pack, on: false, gone };
}
/** CHAQUETA DEL OFICIO (25-12-2026: «the chef» era un mapache con sudadera roja y gorro alto; «a captain yells», una chica con falda y gorra de plato). El gorro trae su
 *  chaqueta: se pinta la parte de arriba (el tronco y las mangas, nunca la piel ni el pelaje) y se le cosen encima los botones y lo suyo, apoyados en la tela de verdad. */
const TOPS: Record<string, { cloth: number; trim: number }> = { chef: { cloth: 0xfbfcff, trim: 0x2b3346 }, captain: { cloth: 0x24386b, trim: 0xf2c23a }, army: { cloth: 0x6f7d46, trim: 0x4e5a30 }, ranger: { cloth: 0x4f8a3c, trim: 0xf2c23a }, ranger_off: { cloth: 0x4f8a3c, trim: 0xf2c23a } };
function tailorTop(root: THREE.Object3D, k: Tailor, kind: string): Worn | null {
  const arms = (root.userData.arms as (Arm | undefined)[] | undefined)?.filter((A): A is Arm & { sh: THREE.Object3D } => !!A?.sh), torso = arms?.[0]?.sh.parent, C = TOPS[kind]; if (!arms || arms.length < 2 || !torso || !C) return null;
  const up = (o: THREE.Object3D, test: (q: THREE.Object3D) => boolean) => { for (let q: THREE.Object3D | null = o; q && q !== torso; q = q.parent) if (test(q)) return true; return false; }, col = (m: THREE.Mesh) => (m.material as THREE.MeshToonMaterial).color;
  const near = (a: THREE.Color, b: THREE.Color) => Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b) < 0.12, box = new THREE.Box3(), mid = new THREE.Vector3(), size = new THREE.Vector3(), body: THREE.Mesh[] = [], sleeve: THREE.Mesh[] = [], bare: THREE.Color[] = [];   // bare: piel (la de las manos) y pelaje (el de la cabeza)
  const own = (m: THREE.Mesh) => bare.some((c) => near(col(m), c));
  root.updateMatrixWorld(true);
  torso.traverse((o) => { const m = o as THREE.Mesh, b = m.material as THREE.MeshToonMaterial; if (!m.isMesh || Array.isArray(b) || !b?.color || (b as unknown as { isMeshBasicMaterial?: boolean }).isMeshBasicMaterial || b.transparent || b.side === THREE.BackSide) return;
    if (up(m, (q) => !!(q.userData.head || q.userData.addon || q.userData.propName || q.userData.upright || q.userData.tail || q.userData.blob || !q.visible && has("clean_frame")))) return;   /* ni lo que está guardado sin verse (la armadura de cartón): los botones se apoyaban en ella y flotaban a un palmo de la barriga (27-12-2026) */ if (up(m, (q) => !!q.userData.handRig)) { if (!bare.length) bare.push(col(m).clone()); return; } (up(m, (q) => arms.some((A) => A.sh === q)) ? sleeve : body).push(m); });
  let big = 0; torso.traverse((o) => { if (!o.userData.head) return; o.traverse((q) => { const m = q as THREE.Mesh, b = m.material as THREE.MeshToonMaterial; if (!m.isMesh || Array.isArray(b) || !b?.color || (b as unknown as { isMeshBasicMaterial?: boolean }).isMeshBasicMaterial || b.transparent || up(m, (z) => !!z.userData.addon)) return; (has("clean_frame") ? boxIn(o, m, box) : box.setFromObject(m)).getSize(size); const v = size.x * size.y * size.z; if (v > big) { big = v; bare[1] = col(m).clone(); } }); });
  const list: Worn["list"] = [], sew = (m: THREE.Mesh) => { const b = m.material as THREE.MeshToonMaterial, v = b.clone(); v.onBeforeCompile = b.onBeforeCompile; v.defines = { ...(b.defines ?? {}) }; v.map = null; v.color.set(C.cloth); list.push({ m, base: b, suit: v }); }, S = torso.getWorldScale(new THREE.Vector3()).y || 1, tops: THREE.Mesh[] = [];
  const low: THREE.Mesh[] = []; let main: THREE.Color | null = null as THREE.Color | null, most = 0;
  const flat = has("clean_frame"); for (const m of body) { if (flat) { boxIn(torso, m, box); box.getCenter(mid); box.getSize(size).multiplyScalar(S); } else { box.setFromObject(m); if (box.isEmpty()) continue; torso.worldToLocal(box.getCenter(mid)); box.getSize(size); } const h = size.y / S; if (own(m)) continue; if (mid.y + h / 2 < 0.12 || h < 0.05) { low.push(m); continue; }   // ni la falda, ni el cinturón, ni lo menudo
    const v = size.x * size.y; if (v > most) { most = v; main = col(m).clone(); } sew(m); tops.push(m); }
  const hue = (c: THREE.Color) => new THREE.Vector3(c.r, c.g, c.b).normalize(); if (main) for (const m of low) { if (flat) { const b = boxIn(torso, m, box); b.min.multiplyScalar(S); b.max.multiplyScalar(S); } else torso.worldToLocal(box.setFromObject(m).getCenter(mid)); if (hue(col(m)).dot(hue(main)) > 0.985 && box.getSize(size).y / S < 0.14 && Math.max(main.r, main.g, main.b) - Math.min(main.r, main.g, main.b) > 0.12) sew(m); }   // el elástico de la sudadera, con ella
  if (!tops.length) return null; for (const m of sleeve) if (!own(m)) sew(m);   // las mangas de cuadros de Earl también
  // dónde está la tela por delante: un rayo contra el tronco, no una medida a ojo (cada uno tiene su barriga)
  const gone = has("clean_frame") ? layers(root, torso).loose.filter((m) => m.geometry.type !== "TorusGeometry") /* el pañuelo del cuello se queda */ : [], cloth = tops.filter((m) => !gone.includes(m)); if (!cloth.length) gone.length = 0;
  const ray = new THREE.Raycaster(), O = new THREE.Vector3(), D = new THREE.Vector3(), front = (x: number, y: number) => { const X = x || 0.004 /* justo en el centro pasa la costura del torno y el rayo se colaba: faltaba un botón */; torso.localToWorld(O.set(X, y, 1.2)); torso.localToWorld(D.set(X, y, 0)).sub(O).normalize(); ray.set(O.clone(), D.clone()); ray.layers.enableAll(); const h = ray.intersectObjects(cloth.length ? cloth : tops, false)[0]; return h ? torso.worldToLocal(h.point.clone()).z : null; };
  const g = k.group(0, 0, 0, torso); g.userData.addon = true; const btn = (x: number, y: number, r: number, c: number) => { const z = front(x, y); if (z === null) return; const b = k.mesh(new THREE.SphereGeometry(r, 16, 12), c, x, y, z, 0.008, g); b.scale.z = 0.55; };
  const ys = [0.13, 0.23, 0.33, 0.43];
  if (kind === "army") { [0.14, 0.26, 0.38].forEach((y) => btn(0, y, 0.016, C.trim)); for (const s of [-1, 1]) { const z = front(s * 0.13, 0.36); if (z !== null) { k.box(0.12, 0.12, 0.03, C.trim, s * 0.13, 0.35, z, 0.02, g); k.box(0.125, 0.035, 0.036, 0x5d6a3a, s * 0.13, 0.405, z, 0.01, g); } } }
  else if (kind.startsWith("ranger")) {   // guardabosques (2-1-2027): banda que brilla con RANGER de lado a lado, placa de estrella y corbata
    const y0 = 0.17, y1 = 0.3, N = 18, X = 0.225, pos: number[] = [], uv: number[] = [], idx: number[] = []; for (let i = 0; i <= N; i++) { const u = i / N, x = -X + 2 * X * u; [y0, y1].forEach((y, j) => { const z = front(x, y) ?? front(x * 0.85, y) ?? 0.18; pos.push(x, y, z + 0.011); uv.push(u, j); }); if (i < N) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    const cv = document.createElement("canvas"); cv.width = 512; cv.height = 150; const c = cv.getContext("2d")!; c.fillStyle = "#e3f23a"; c.fillRect(0, 0, 512, 150); c.fillStyle = "#f4f7fb"; c.fillRect(0, 26, 512, 98); c.fillStyle = "#1b1e28"; c.font = "900 92px Montserrat, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("RANGER", 256, 80, 420); const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, toneMapped: false, side: THREE.DoubleSide })); m.userData.noInk = true; m.renderOrder = 2; g.add(m);
    const z = front(0.12, 0.42); if (z !== null) { const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.021 : 0.045; if (i) st.lineTo(Math.cos(a) * r, Math.sin(a) * r); else st.moveTo(Math.cos(a) * r, Math.sin(a) * r); } st.closePath(); k.mesh(new THREE.ExtrudeGeometry(st, { depth: 0.012, bevelEnabled: false }), C.trim, 0.12, 0.42, z + 0.004, 0.006, g); }
    const zt = front(0, 0.45); if (zt !== null) { k.box(0.055, 0.045, 0.03, 0x2b3a24, 0, 0.5, zt - 0.006, 0.012, g); k.box(0.05, 0.16, 0.018, 0x2b3a24, 0, 0.4, (front(0, 0.38) ?? zt) + 0.006, 0.01, g); } }
  else for (const s of [-1, 1]) ys.forEach((y) => btn(s * 0.075, y, kind === "captain" ? 0.021 : 0.017, C.trim));
  if (kind === "chef") { const z = front(0, 0.5) ?? 0.2; k.box(0.17, 0.055, 0.05, RED, 0, 0.515, z - 0.01, 0.024, g); for (const s of [-1, 1]) { const q = k.box(0.05, 0.1, 0.03, RED, s * 0.028, 0.45, z + 0.012, 0.014, g); q.rotation.z = s * 0.35; } }   // pañuelo al cuello
  const cuffs = kind === "captain" ? arms.map((A) => { const b = k.group(0, 0.02, 0, A.sh); b.userData.addon = true; const e = k.box(0.17, 0.05, 0.15, C.trim, 0, 0.035, 0, 0.022, b); e.rotation.z = 0; return b; }) : [];   // charreteras
  const pack = [g, ...cuffs]; pack.forEach((q) => castMaterials(q, new Set())); return { list, pack, on: false, gone };
}
const TOPPED = new WeakMap<THREE.Object3D, Map<string, Worn | null>>();
function topPass(root: THREE.Object3D, hat: string | undefined, kit: (() => Tailor) | null) {
  const want = has("cel_look") && hat && TOPS[hat] ? hat : undefined; let M = TOPPED.get(root); if (!M) { if (!want || !kit) return; TOPPED.set(root, (M = new Map())); }
  M.forEach((w, q) => { if (w?.on && q !== want) { w.on = false; w.gone?.forEach((o) => { o.visible = true; }); w.pack.forEach((o) => { o.visible = false; }); w.list.forEach((l) => { l.m.material = l.base; }); } });
  if (!want || !kit && !M.has(want)) return; if (!M.has(want)) M.set(want, tailorTop(root, kit!(), want)); const w = M.get(want); if (!w || w.on) return; w.on = true; w.gone?.forEach((o) => { o.visible = false; }); w.pack.forEach((o) => { o.visible = true; }); w.list.forEach((l) => { l.m.material = l.suit; });
}
export function suitPass(root: THREE.Object3D, hat: string | undefined, kit: (() => Tailor) | null) {
  if (hat === "helmet") topPass(root, undefined, kit);   // primero se quita la chaqueta que llevara
  helmetPass(root, hat, kit); if (hat !== "helmet") topPass(root, hat, kit);
}
function helmetPass(root: THREE.Object3D, hat: string | undefined, kit: (() => Tailor) | null) {
  const want = hat === "helmet" && has("cel_look"); let w = WORN.get(root); if (!w) { if (!want || !kit) return; const d = dress(root, kit()); if (!d) return; WORN.set(root, (w = d)); w.pack.forEach((p) => { p.visible = false; }); }
  if (w.on === want) return; w.on = want; w.pack.forEach((p) => { p.visible = want; }); w.gone?.forEach((o) => { o.visible = !want; }); w.list.forEach((q) => { q.m.material = want ? q.suit : q.base; });
}
