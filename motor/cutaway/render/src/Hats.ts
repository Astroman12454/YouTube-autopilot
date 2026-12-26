/** SOMBREROS A LA MEDIDA DE CADA CABEZA (24-12-2026, repaso entero del motor, vídeo de Papá Noel en el sofá). Se colocaban según la altura de la
 *  cabeza entera —orejas, moño y gorra incluidos— y salían diminutos: el gorro de Papá Noel era un cono con la borla suelta en el aire, el
 *  birrete una tablilla hundida en el pelo, y las gafas de sol iban por encima de las cejas, con los ojos debajo. Ahora se mide la calavera (de
 *  la propia superficie de la cara) y el bulto del pelo, y cada sombrero se apoya donde va, a su tamaño y con su dibujo. */
import * as THREE from "three";
import { slab, softShape } from "./Cars";
import { beardGeo, mustache } from "./Hair";
import { type Tailor } from "./Roles";

type P = THREE.Object3D;
type Rnd = [number, number, number?];
export type Skull = { c: THREE.Vector3; R: number; f: number; far: number; eyes: THREE.Vector3[]; er: number };
const PI = Math.PI;
/** Centro y radio de la calavera, bulto del pelo (`f`, 1 = calvo), lo que sobresale (orejas, mofletes) y los ojos, en medidas de la cabeza. */
export function skullOf(head: P): Skull | null {
  head.updateWorldMatrix(true, true); let F: { eyes: number[][]; r: number; R: number } | null = null, M: P | null = null;
  head.traverse((o) => { const f = (o as THREE.Mesh).geometry?.userData?.face; if (f && !F) { F = f; M = o; } }); if (!F || !M) return null;
  const G = F as { eyes: number[][]; r: number; R: number }, loc = (x: number, y: number, z: number) => head.worldToLocal((M as unknown as P).localToWorld(new THREE.Vector3(x, y, z)));
  const c = loc(0, 0, 0), R = loc(G.R, 0, 0).distanceTo(c), eyes = G.eyes.map((e) => loc(e[0], e[1], e[2])); let f = 1.02, far = R; const v = new THREE.Vector3();
  const skip = (o: P) => { for (let q: P | null = o; q && q !== head; q = q.parent) if (!q.visible || q.userData.addon || q.userData.jig === "hat") return true; return false; };
  head.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || skip(m)) return; const p = m.geometry.attributes.position, n = Math.max(1, Math.floor(p.count / 400));
    for (let i = 0; i < p.count; i += n) { v.fromBufferAttribute(p, i); head.worldToLocal(m.localToWorld(v)).sub(c); far = Math.max(far, Math.min(v.length(), 1.7 * R)); const h = v.y / R; if (h > 0.4 && h < 0.72 && Math.abs(v.x) < 0.35 * R) f = Math.max(f, Math.abs(v.z) / (R * Math.sqrt(1 - h * h))); } });
  return { c, R, f: Math.min(1.24, f), far, eyes, er: G.r * (eyes[0].distanceTo(eyes[1]) / Math.hypot(G.eyes[0][0] - G.eyes[1][0], G.eyes[0][1] - G.eyes[1][1], G.eyes[0][2] - G.eyes[1][2])) };
}
const lathe = (pts: [number, number][], w: number, seg = 48) => new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(Math.max(0.0005, r * w), h * w)), seg);
const bend = (g: THREE.BufferGeometry, fn: (v: THREE.Vector3) => void) => { const p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); fn(v); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; };
/** Tela con forma de cuerno: tubo que sigue unos puntos y se va estrechando, con un par de pliegues donde se dobla. */
function taper(pts: [number, number, number][], rad: number[], w: number, rings = 30, seg = 36): THREE.BufferGeometry {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x * w, y * w, z * w))), pos: number[] = [], idx: number[] = [], up = new THREE.Vector3(0, 0, 1), n = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0; i <= rings; i++) { const u = i / rings, P = c.getPoint(u), T = c.getTangent(u), q = u * (rad.length - 1), j = Math.min(rad.length - 2, Math.floor(q)), r = (rad[j] + (rad[j + 1] - rad[j]) * (q - j)) * w;
    n.crossVectors(T, up).normalize(); b.crossVectors(n, T).normalize(); const fold = 0.05 * Math.sin(u * PI) * Math.sin(u * 26);
    for (let a = 0; a <= seg; a++) { const t = (a / seg) * PI * 2, R = r * (1 + fold * (0.5 - 0.5 * Math.cos(t))); pos.push(P.x + R * (Math.cos(t) * n.x + Math.sin(t) * b.x), P.y + R * (Math.cos(t) * n.y + Math.sin(t) * b.y), P.z + R * (Math.cos(t) * n.z + Math.sin(t) * b.z)); }
    if (i) for (let a = 0; a < seg; a++) { const k0 = (i - 1) * (seg + 1) + a, k1 = k0 + seg + 1; idx.push(k0, k1, k0 + 1, k0 + 1, k1, k1 + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const N = g.attributes.normal; for (let i = 0; i <= rings; i++) { const p = i * (seg + 1), q = p + seg; const x = N.getX(p) + N.getX(q), y = N.getY(p) + N.getY(q), z = N.getZ(p) + N.getZ(q), L = Math.hypot(x, y, z) || 1; [p, q].forEach((e) => N.setXYZ(e, x / L, y / L, z / L)); }   // sin costura
  g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); return g;
}
const sm = (a: number, b: number, x: number) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
const glassy = (color: number, opacity: number) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false });

/** Cristal de burbuja: casi invisible de frente y blanco azulado en el borde, que es donde se ve una pecera. */
const bubble = () => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: "varying float f; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); f = 1. - abs(dot(normalize(normalMatrix * normal), normalize(-p.xyz))); gl_Position = projectionMatrix * p; }", fragmentShader: "varying float f; void main(){ gl_FragColor = vec4(mix(vec3(.72, .9, 1.), vec3(1.), f), .08 + .72 * pow(f, 3.2)); }" }); m.opacity = 0.5; return m; };

/** Gorro de Papá Noel de radio `w`, con la punta caída a un lado. Lo llevan él (Roles) y quien se lo ponga. */
export function floppyHat(k: Tailor, g: P, w: number, red = 0xd6262e, W = 0xf6f6f2) {
  const dome = k.mesh(new THREE.SphereGeometry(0.9 * w, 32, 12, 0, PI * 2, 0, PI / 2), red, 0, 0, 0, 0.012, g); dome.scale.y = 0.6;   // lo que hay debajo del doblez: sin él se veían el pelo y las orejas
  k.mesh(taper([[0, -0.04, 0], [-0.03, 0.22, 0], [0.04, 0.46, 0.01], [0.3, 0.68, 0.05], [0.68, 0.68, 0.12], [1.0, 0.42, 0.2], [1.16, 0.04, 0.25]], [0.93, 0.87, 0.68, 0.42, 0.29, 0.2, 0.12], w), red, 0, 0, 0, 0.026, g);
  const br = k.mesh(new THREE.TorusGeometry(0.93 * w, 0.17 * w, 14, 44), W, 0, 0, 0, 0.012, g); br.rotation.x = PI / 2; br.scale.z = 1.12;
  k.mesh(new THREE.SphereGeometry(0.215 * w, 18, 12), W, 1.19 * w, -0.1 * w, 0.27 * w, 0.012, g);
}
export function buildHats(k: Tailor, head: P, S: Skull): Record<string, P> {
  const { c, R } = S, w = R * S.f, out: Record<string, P> = {}, up = (h: number) => { const g = k.group(c.x, c.y + h * R, c.z, head); g.userData.addon = true; g.visible = false; return g; };
  const ball = (r: number, col: number, x: number, y: number, z: number, g: P, line = 0.012) => k.mesh(new THREE.SphereGeometry(r, 18, 12), col, x, y, z, line, g);
  { // vaquero: ala levantada a los lados, copa con su pliegue, cinta y hebilla
    const g = up(0.44), br = 0x9a6234; g.rotation.x = -0.07;
    k.mesh(bend(lathe([[0.84, -0.03], [1.5, -0.03], [1.56, 0.005], [1.5, 0.04], [0.84, 0.04]], w, 64), (v) => { v.z *= 0.94; v.y += 0.55 * w * Math.pow(Math.max(0, (Math.abs(v.x) / w - 0.82) / 0.78), 1.9) - 0.13 * w * Math.pow(Math.max(0, (Math.abs(v.z) / w - 0.85) / 0.6), 1.4); }), br, 0, 0, 0, 0.02, g);
    k.mesh(bend(lathe([[0.9, 0], [0.88, 0.25], [0.82, 0.5], [0.72, 0.72], [0.5, 0.84], [0.25, 0.86], [0, 0.86]], w, 48), (v) => { const t = sm(0.3 * w, 0.8 * w, v.y); v.x *= 1 - t * (v.z > 0 ? 0.26 : 0.1); v.y -= 0.17 * w * t * Math.exp(-((v.x / (0.2 * w)) ** 2)); }), br, 0, 0, 0, 0.02, g);
    k.mesh(lathe([[0.905, 0.02], [0.915, 0.03], [0.905, 0.2], [0.89, 0.21]], w, 48), 0x3a2414, 0, 0, 0, 0, g); k.box(0.2 * w, 0.15 * w, 0.04 * w, 0xf2c84a, 0, 0.115 * w, 0.905 * w, 0.01, g); out.cowboy = g; }
  { // cocinero: banda y globo de tela con sus pliegues
    const g = up(0.5); g.rotation.set(-0.04, 0, 0.07); k.mesh(bend(lathe([[0.84, -0.08], [0.88, -0.08], [0.9, 0.44], [0.8, 0.48]], w, 72), (v) => { const a = Math.atan2(v.x, v.z), q = 1 + 0.016 * Math.cos(a * 18); v.x *= q; v.z *= q; }), 0xf1f1f4, 0, 0, 0, 0.018, g);
    k.mesh(bend(new THREE.SphereGeometry(1.08 * w, 60, 28), (v) => { const a = Math.atan2(v.x, v.z), u = v.y / (1.08 * w), q = (1 + 0.05 * Math.cos(a * 9) * (1 - Math.abs(u))) * (u < -0.35 ? 1 - 0.25 * sm(-0.35, -1, u) : 1); v.x *= q; v.z *= q; v.y = v.y * 0.6 + 0.05 * w * Math.sin(a * 3 + 1) * Math.max(0, u); }), 0xfdfdfb, 0, 0.9 * w, 0, 0.02, g); out.chef = g; }
  { // fiesta: cucurucho con lunares, volante y pompón
    const g = up(0.72); g.rotation.z = -0.13; const H = 1.3 * w, r0 = 0.66 * w, col = [0xffd23a, 0x35d0ff, 0xffffff]; k.mesh(new THREE.ConeGeometry(r0, H, 40), 0xff3a8a, 0, H / 2, 0, 0.02, g);
    for (let j = 0, i = 0; j < 5; j++) for (let q = 0; q < 8 - j; q++, i++) { const u = 0.15 + 0.165 * j, a = ((q + (j % 2) * 0.5) / (8 - j)) * PI * 2 + 0.35, r = r0 * (1 - u) + 0.004, d = k.mesh(new THREE.SphereGeometry(0.075 * w * (1.1 - 0.5 * u), 12, 8), col[i % 3], Math.sin(a) * r, u * H, Math.cos(a) * r, 0, g); d.scale.z = 0.3; d.rotation.set(-0.45 * Math.cos(a), a, 0, "YXZ"); }
    for (let i = 0; i < 18; i++) { const a = (i / 18) * PI * 2; ball(0.1 * w, i % 2 ? 0xffd23a : 0xffffff, Math.sin(a) * r0, 0.02 * w, Math.cos(a) * r0, g, 0.01); }
    [[0, 0.02, 0], [0.09, -0.03, 0.05], [-0.09, -0.02, 0.05], [0, -0.02, -0.1], [0.02, 0.11, 0.02]].forEach(([x, y, z]) => ball(0.12 * w, 0xffd23a, x * w, H + y * w, z * w, g, 0.01)); out.party = g; }
  { // astronauta: burbuja de cristal con sus brillos y el aro del traje
    const g = up(0), r = Math.min(1.72 * R, S.far * 1.1); const gl = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 28), bubble()); gl.renderOrder = 4; g.add(gl);
    for (const [t, a, l, y] of [[0.05, 2.25, 0.85, 0], [0.028, 2.45, 0.45, 0]] as [number, number, number, number][]) { const q = new THREE.Mesh(new THREE.TorusGeometry(r * (t > 0.04 ? 0.8 : 0.66), t * r, 8, 24, l), glassy(0xffffff, 0.8)); q.position.set(0, y, r * 0.56); q.rotation.z = a; q.scale.z = 0.3; q.renderOrder = 5; g.add(q); }
    [[0.74, 0.08, 0xf2f3f6, -0.66], [0.72, 0.036, 0xd6262e, -0.745]].forEach(([rr, t, col, y]) => { const q = k.mesh(new THREE.TorusGeometry(rr * r, t * r, 12, 40), col, 0, y * r, 0, 0.016, g); q.rotation.x = PI / 2; }); k.box(0.2 * r, 0.12 * r, 0.1 * r, 0x2a6ad6, 0.0, -0.64 * r, 0.8 * r, 0.01, g); out.helmet = g; }
  { // birrete: casquete, tabla en rombo, botón y borla que cuelga
    const g = up(0.48), ink = 0x262833, gold = 0xffc83a; g.rotation.set(0.05, 0, -0.08); k.mesh(lathe([[0.87, -0.1], [0.9, -0.06], [0.88, 0.34], [0.8, 0.42], [0, 0.42]], w, 44), ink, 0, 0, 0, 0.018, g);
    const b = k.box(1.92 * w, 0.08 * w, 1.92 * w, ink, 0, 0.47 * w, 0, 0.012, g); b.rotation.y = PI / 4; ball(0.075 * w, gold, 0, 0.53 * w, 0, g, 0.008);
    const ex = 0.98 * w, ez = 0.34 * w, y = 0.525 * w; k.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, y, 0], [ex * 0.55, y, ez * 0.5], [ex * 0.98, y, ez], [ex * 1.04, y - 0.12 * w, ez * 1.05], [ex * 1.04, y - 0.5 * w, ez * 1.05]].map(([a, d, e]) => new THREE.Vector3(a, d, e))), 30, 0.022 * w, 7), gold, 0, 0, 0, 0.006, g);
    ball(0.06 * w, gold, ex * 1.04, y - 0.5 * w, ez * 1.05, g, 0.008); k.mesh(new THREE.CylinderGeometry(0.05 * w, 0.1 * w, 0.34 * w, 12), gold, ex * 1.04, y - 0.7 * w, ez * 1.05, 0.01, g); out.grad = g; }
  { // gafas de sol: en los ojos de verdad, con patillas y su brillo
    const g = k.group(0, 0, 0, head); g.userData.addon = true; g.visible = false; const e = S.eyes, d = Math.abs(e[1].x - e[0].x), mx = (e[0].x + e[1].x) / 2, ey = (e[0].y + e[1].y) / 2, ez = (e[0].z + e[1].z) / 2, a = Math.min(0.48 * d, S.er * 1.5), b = S.er * 1.18, off = d / 2 + a * 0.1, z = ez + 0.045, blk = 0x17181f;
    const root = k.group(mx, ey, z, g);
    [-1, 1].forEach((s) => { const L = k.group(s * off, 0, 0, root); L.rotation.y = s * 0.2; const pts: Rnd[] = [[-a * 0.92, b * 0.86, 0.012], [a * 1.06, b, 0.014], [a * 0.94, -b * 0.42, 0.03], [a * 0.42, -b, 0.035], [-a * 0.42, -b * 0.96, 0.035], [-a * 0.9, -b * 0.3, 0.03]]; const pp = s > 0 ? pts : pts.map(([x, y, r]) => [-x, y, r] as Rnd).reverse();
      k.mesh(slab(softShape(pp), 0.022, 0.006), blk, 0, 0, 0, 0.012, L); [[-0.32, 0.2], [0.02, 0.09]].forEach(([x, t]) => { const q = new THREE.Mesh(new THREE.ShapeGeometry(softShape(([[x * a - 0.3 * a, -b * 0.5], [x * a - 0.3 * a + t * a * 1.6, -b * 0.5], [x * a + 0.3 * a + t * a * 1.6, b * 0.62], [x * a + 0.3 * a, b * 0.62]] as Rnd[]).map(([u, v]) => [u, v, 0.003] as Rnd)), 6), glassy(0xffffff, 0.42)); q.position.z = 0.0135; L.add(q); });
      const x0 = s * (off + a * 0.98), x1 = s * R * 1.02, z0 = 0, z1 = c.z - z + 0.02, len = Math.hypot(x1 - x0, z1 - z0), t = k.box(0.018, 0.03, len, blk, (x0 + x1) / 2, b * 0.62, (z0 + z1) / 2, 0.006, root); t.rotation.y = Math.atan2(x1 - x0, z1 - z0); });
    k.box(Math.max(0.02, 2 * (off - a * 0.9)), 0.022, 0.02, blk, 0, b * 0.55, 0.004, 0.006, root); out.sunglasses = g; }
  { // Papá Noel: gorro de tela que se dobla y cae a un lado, con la borla colgando. De pie medía lo que otra cabeza: empujaba toda la imagen
    // hacia abajo y los pies se salían del cuadro (vídeo del sofá, 24-12-2026)
    const g = up(0.52); g.rotation.set(-0.1, 0, 0.05); floppyHat(k, g, w); out.santa = g; }
  { // 26-12-2026: gorro de dormir azul (el pueblo en pijama)
    const g = up(0.52); g.rotation.set(-0.1, 0, -0.06); floppyHat(k, g, w, 0x5a8ad6, 0xfff2c0); out.nightcap = g; }
  { // sombrero de detective: ala corta caída por delante, copa hundida y cinta oscura
    const g = up(0.42), fe = 0x8a7048; g.rotation.set(-0.02, 0, -0.07); k.mesh(bend(lathe([[0.84, -0.03], [1.3, -0.05], [1.36, -0.02], [1.3, 0.015], [0.84, 0.04]], w, 60), (v) => { v.y += (v.z > 0 ? -0.16 : 0.12) * w * Math.pow(Math.max(0, (Math.abs(v.z) / w - 0.8) / 0.56), 1.5); }), fe, 0, 0, 0, 0.02, g);
    k.mesh(bend(lathe([[0.9, 0], [0.88, 0.25], [0.83, 0.5], [0.74, 0.7], [0.5, 0.8], [0.25, 0.82], [0, 0.82]], w, 48), (v) => { const t = sm(0.3 * w, 0.8 * w, v.y); v.x *= 1 - t * (v.z > 0 ? 0.3 : 0.08); v.y -= 0.2 * w * t * Math.exp(-((v.x / (0.18 * w)) ** 2)); }), fe, 0, 0, 0, 0.02, g); k.mesh(lathe([[0.905, 0.02], [0.92, 0.03], [0.905, 0.22], [0.89, 0.23]], w, 48), 0x3a2a1c, 0, 0, 0, 0, g); out.fedora = g; }
  { // gafas y tubo de buceo
    const g = k.group(0, 0, 0, head); g.userData.addon = true; g.visible = false; const e = S.eyes, d = Math.abs(e[1].x - e[0].x), mx = (e[0].x + e[1].x) / 2, ey = (e[0].y + e[1].y) / 2, ez = (e[0].z + e[1].z) / 2, a = d / 2 + S.er * 1.75, b = S.er * 1.6, root = k.group(mx, ey, ez + 0.05, g);
    const fr = k.mesh(new THREE.TorusGeometry(1, 0.13, 12, 44), 0xffc22a, 0, 0, 0, 0.012, root); fr.scale.set(a, b, 0.5); const gl = new THREE.Mesh(new THREE.CircleGeometry(1, 40), glassy(0x9adcf6, 0.34)); gl.scale.set(a, b, 1); gl.position.z = 0.004; root.add(gl);
    const st = k.mesh(new THREE.TorusGeometry(R * 1.03, 0.028, 8, 44), 0x1d1d22, c.x - mx, 0, c.z - ez - 0.05, 0, root); st.rotation.x = PI / 2; k.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[a * 0.35, -b * 2.1, -0.02], [a * 0.95, -b * 2.15, -0.06], [a * 1.42, -b * 0.8, -0.12], [a * 1.46, b * 1.2, -0.16], [a * 1.4, b * 3.0, -0.2]].map(([x, y, z]) => new THREE.Vector3(x, y, z))), 34, 0.036, 12), 0xe0452e, 0, 0, 0, 0.012, root); out.snorkel = g; }
  { // corona: aro con siete puntas, bolas, piedras y forro rojo
    const g = up(0.56), r = 0.86 * w, n = 7, N = n * 12, pos: number[] = [], idx: number[] = [], gold = 0xffc62a; g.rotation.z = -0.1; for (let i = 0; i <= N; i++) { const a = (i / N) * PI * 2, q = 1 - Math.abs((((i / N) * n) % 1) * 2 - 1), top = (0.24 + 0.4 * q) * w; pos.push(Math.sin(a) * r, 0, Math.cos(a) * r, Math.sin(a) * r * 1.09, top, Math.cos(a) * r * 1.09); if (i < N) { const b = i * 2; idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); const band = k.mesh(geo, gold, 0, 0, 0, 0, g); band.material = (band.material as THREE.Material).clone(); (band.material as THREE.Material).side = THREE.DoubleSide; band.castShadow = band.receiveShadow = false;
    k.mesh(new THREE.SphereGeometry(0.84 * w, 26, 10, 0, PI * 2, 0, PI / 2), 0xb51d2e, 0, -0.02 * w, 0, 0, g).scale.y = 0.42; [[0.015, 1.0, 0.05], [0.2, 1.045, 0.028]].forEach(([y, q, t]) => { const m = k.mesh(new THREE.TorusGeometry(r * q, t * w, 10, N), gold, 0, y * w, 0, 0.01, g); m.rotation.x = PI / 2; });
    for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * PI * 2, b = (i / n) * PI * 2; ball(0.07 * w, gold, Math.sin(a) * r * 1.1, 0.67 * w, Math.cos(a) * r * 1.1, g, 0.01); const m = ball(0.07 * w, [0xe0283a, 0x2f7fe8, 0x2fb866][i % 3], Math.sin(b) * r * 1.03, 0.11 * w, Math.cos(b) * r * 1.03, g, 0.008); m.scale.set(1, 1.15, 0.6); m.rotation.y = b; }
    out.crown = g; }
  // 25-12-2026: barba de treinta años (y con nido y pájaro), velo de novia y cascos de quien atiende
  const beard = (g: P) => { k.mesh(beardGeo(2.75, 7, 0.26, -0.63, false, 0.3, -0.06).clone().scale(R, R, R), 0xe9ebf0, 0, 0, 0, 0.02, g); mustache(k, g, 0xfbfbfd, 0.52 * R, 0, -0.235 * R, 1.06 * R, 1); };   // el bigote, de manillar y pegado a la nariz: la boca se ve entre él y la barba   // de una pieza y con mechones (24-12-2026): hecha de bolas parecía una mazorca
  { const g = up(0); beard(g); out.beard = g; }
  { const g = up(0); beard(g); const n = k.group(0, 0.9 * w, 0, g); for (let i = 0; i < 30; i++) { const a = i * 2.4, q = k.box(0.62 * w, 0.055 * w, 0.055 * w, i % 3 ? 0x8a5a2e : 0xb0783e, Math.cos(a) * 0.55 * w, 0.05 * w * (i % 5), Math.sin(a) * 0.55 * w, 0.004, n); q.rotation.set(0.25 * Math.sin(i), -a + PI / 2 + 0.3 * Math.sin(i * 3), 0.25 * Math.cos(i * 2)); } const b = k.group(0.05 * w, 0.42 * w, 0.05 * w, n), c = 0x3a8ae0; ball(0.32 * w, c, 0, 0, 0, b).scale.set(1.1, 0.95, 0.95); ball(0.22 * w, c, 0.17 * w, 0.34 * w, 0.08 * w, b); ball(0.2 * w, 0xffe2b0, 0.03 * w, -0.06 * w, 0.2 * w, b, 0.006); const bk = k.mesh(new THREE.ConeGeometry(0.075 * w, 0.2 * w, 8), 0xffa52a, 0.32 * w, 0.32 * w, 0.24 * w, 0.006, b); bk.rotation.set(PI / 2, 0, -0.6); [[0.1, 0.27], [0.3, 0.2]].forEach(([x, z]) => ball(0.035 * w, 0x17181f, x * w, 0.4 * w, z * w, b, 0)); ball(0.15 * w, 0xf4f0e0, -0.32 * w, 0.0, 0.25 * w, n, 0.006); g.userData.whole = true; out.nest = g; }
  { const g = up(0.5); const v = k.mesh(new THREE.CylinderGeometry(0.93 * w, 1.55 * w, 2.5 * w, 36, 1, true, PI * 0.42, PI * 1.16), 0xffffff, 0, -1.0 * w, -0.06 * w, 0, g); v.material = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.82, side: THREE.DoubleSide }); k.mesh(new THREE.SphereGeometry(0.93 * w, 28, 12, 0, PI * 2, 0, PI / 2), 0xffffff, 0, 0.22 * w, -0.06 * w, 0.012, g).scale.y = 0.62; for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.6; ball(0.13 * w, [0xffffff, 0xff9ac0, 0xfff0a0][i % 3], Math.sin(a) * 0.92 * w, 0.28 * w, Math.cos(a) * 0.9 * w, g, 0.008); } out.veil = g; }
  { // capitán: plato blanco ancho, banda negra con cordón dorado, visera y ancla (25-12-2026)
    const g = up(0.6); g.rotation.x = -0.12; k.mesh(lathe([[0.9, -0.14], [0.92, -0.12], [0.9, -0.02], [0.93, 0], [0.93, 0.22], [0.9, 0.24]], w, 48), 0x1d2438, 0, 0, 0, 0.012, g); k.mesh(lathe([[0.9, 0.2], [1.02, 0.3], [1.2, 0.46], [1.22, 0.53], [1.1, 0.6], [0.6, 0.66], [0, 0.67]], w, 48), 0xf6f6f2, 0, 0, 0, 0.02, g); k.mesh(new THREE.TorusGeometry(0.94 * w, 0.03 * w, 8, 44), 0xf2c84a, 0, 0.18 * w, 0, 0.004, g).rotation.x = PI / 2;
    const vs = k.mesh(new THREE.SphereGeometry(1.16 * w, 30, 8, 0, PI, PI * 0.42, PI * 0.1), 0x14161e, 0, -0.1 * w, 0.0, 0.012, g); vs.scale.set(0.84, 0.5, 1.22); vs.rotation.x = 0.16; (vs.material as THREE.Material).side = THREE.DoubleSide; ball(0.13 * w, 0xf2c84a, 0, 0.3 * w, 1.02 * w, g, 0.008).scale.z = 0.4; k.box(0.05 * w, 0.26 * w, 0.04 * w, 0xf2c84a, 0, 0.32 * w, 1.06 * w, 0.006, g); out.captain = g; }
  // casco de soldado, uno por bando
  for (const [n, c, d] of [["army", 0x55733a, 0x3f5a28], ["army2", 0xc8a464, 0x9a7c44]] as const) { const g = up(0.43); g.rotation.x = -0.07; k.mesh(lathe([[1.06, -0.2], [1.24, -0.23], [1.26, -0.17], [1.14, -0.08], [1.1, 0.1], [1.04, 0.3], [0.93, 0.5], [0.76, 0.69], [0.54, 0.83], [0.28, 0.91], [0, 0.93]], w, 46), c, 0, 0, 0, 0.02, g); k.mesh(new THREE.TorusGeometry(1.09 * w, 0.035 * w, 8, 44), d, 0, 0.08 * w, 0, 0.004, g).rotation.x = PI / 2; [-1, 1].forEach((s) => { const b = k.box(0.05 * w, 0.62 * w, 0.03 * w, 0x3a2a1a, s * 1.0 * w, -0.5 * w, 0.16 * w, 0.004, g); b.rotation.z = -s * 0.12; }); (out as Record<string, THREE.Object3D>)[n] = g; }
  { // cartero: plato azul, banda más oscura, visera negra y un sobre blanco en la chapa (25-12-2026)
    const g = up(0.46); g.rotation.x = -0.05; k.mesh(lathe([[0.9, -0.02], [0.93, 0], [0.93, 0.22], [0.9, 0.24]], w, 48), 0x1b3a78, 0, 0, 0, 0.012, g); k.mesh(lathe([[0.9, 0.2], [1.02, 0.3], [1.16, 0.44], [1.17, 0.52], [1.05, 0.6], [0.6, 0.66], [0, 0.67]], w, 48), 0x2f6fd0, 0, 0, 0, 0.02, g);
    const vs = k.mesh(new THREE.SphereGeometry(1.16 * w, 30, 8, 0, PI, PI * 0.42, PI * 0.1), 0x14161e, 0, -0.1 * w, 0.0, 0.012, g); vs.scale.set(0.84, 0.5, 1.22); vs.rotation.x = 0.16; (vs.material as THREE.Material).side = THREE.DoubleSide;
    const b = k.group(0, 0.33 * w, 1.05 * w, g); b.rotation.x = -0.25; k.box(0.52 * w, 0.36 * w, 0.05 * w, 0xffffff, 0, 0, 0, 0.008, b); [-1, 1].forEach((s) => { const l = k.box(0.31 * w, 0.03 * w, 0.02 * w, 0xd6262e, s * 0.125 * w, 0.075 * w, 0.032 * w, 0, b); l.rotation.z = s * 0.62; }); out.mail = g; }
  { // pamela de paja: ala ancha con ondas, copa baja, cinta y flor (26-12-2026)
    const g = up(0.4), straw = 0xf2d28a; g.rotation.set(-0.1, 0, -0.05); k.mesh(bend(lathe([[0.86, 0.02], [1.46, -0.06], [1.81, -0.155], [1.85, -0.125], [1.48, -0.01], [0.86, 0.08]], w, 72), (v) => { const a = Math.atan2(v.x, v.z), q = Math.max(0, Math.hypot(v.x, v.z) / w - 0.95); v.y += 0.085 * w * q * Math.sin(a * 5 + 0.6) + 0.03 * w * q * Math.sin(a * 2); }), straw, 0, 0, 0, 0.02, g);
    k.mesh(lathe([[0.95, 0.0], [0.94, 0.26], [0.86, 0.46], [0.66, 0.6], [0.36, 0.66], [0, 0.67]], w, 48), straw, 0, 0, 0, 0.02, g); k.mesh(lathe([[0.965, 0.0], [0.98, 0.02], [0.965, 0.2], [0.95, 0.21]], w, 48), 0xe0406a, 0, 0, 0, 0, g);
    const f = k.group(0.62 * w, 0.13 * w, 0.78 * w, g); f.rotation.set(0.1, 0.62, 0); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2, p = ball(0.105 * w, 0xffffff, Math.cos(a) * 0.12 * w, Math.sin(a) * 0.12 * w, 0.02, f, 0.008); p.scale.z = 0.45; } ball(0.085 * w, 0xffc62e, 0, 0, 0.05 * w, f, 0.008); out.sunhat = g; }
  { // visera de tenis: cinta y ala curva, con el pelo por fuera
    const g = up(0.36); g.rotation.x = -0.1; k.mesh(lathe([[1.0, 0.0], [1.03, 0.01], [1.03, 0.2], [1.0, 0.21]], w, 52), 0xffffff, 0, 0, 0, 0.012, g); const vs = k.mesh(new THREE.SphereGeometry(1, 36, 8, 0, PI, PI * 0.42, PI * 0.1), 0x14a8a0, 0, 0.02 * w, 0.0, 0.014, g); vs.scale.set(0.98 * w, 0.62 * w, 1.72 * w); vs.rotation.x = 0.12; (vs.material as THREE.Material).side = THREE.DoubleSide; out.visor = g; }
  { // cascos de pinchadiscos: aro acolchado por encima y dos cazoletas grandes en las orejas
    const g = up(0.02), r = Math.min(1.2 * w, Math.max(1.06 * w, S.far * 0.99)), ink = 0x23262f; k.mesh(new THREE.TorusGeometry(r, 0.1 * w, 12, 44, PI), ink, 0, 0.03 * w, -0.05 * w, 0.014, g); k.mesh(new THREE.TorusGeometry(r * 1.0, 0.13 * w, 12, 26, PI * 0.42), 0xffc62e, 0, 0.05 * w, -0.05 * w, 0.012, g).rotation.z = PI * 0.29;
    [-1, 1].forEach((s) => { const e = k.group(s * (r + 0.02 * w), 0.0, -0.05 * w, g); e.rotation.z = PI / 2; k.mesh(new THREE.CylinderGeometry(0.4 * w, 0.4 * w, 0.2 * w, 30), ink, 0, 0, 0, 0.014, e); k.mesh(new THREE.CylinderGeometry(0.3 * w, 0.3 * w, 0.05 * w, 26), 0xffc62e, 0, -s * 0.12 * w, 0, 0.01, e); }); out.headphones = g; }
  { const g = up(0); const h = k.mesh(new THREE.TorusGeometry(1.12 * w, 0.06 * w, 10, 34, PI), 0x26262c, 0, 0.02 * w, -0.05 * w, 0.01, g); void h; [-1, 1].forEach((s) => { const e = k.mesh(new THREE.CylinderGeometry(0.26 * w, 0.26 * w, 0.16 * w, 20), 0xd6262e, s * 1.13 * w, 0, -0.05 * w, 0.012, g); e.rotation.z = PI / 2; }); k.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(1.13 * w, -0.1 * w, 0), new THREE.Vector3(1.05 * w, -0.5 * w, 0.55 * w), new THREE.Vector3(0.45 * w, -0.72 * w, 1.05 * w)]), 18, 0.03 * w, 7), 0x26262c, 0, 0, 0, 0.004, g); ball(0.09 * w, 0x26262c, 0.42 * w, -0.72 * w, 1.07 * w, g, 0.006); out.headset = g; }
  return out;
}
