import * as THREE from "three";

/** FONDOS PINTADOS (24-12-2026, Luis: «mejorar los gráficos hasta que parezca una serie de dibujos animados… los escenarios, hasta el más mínimo detalle»).
 *
 *  En una serie el personaje es de color plano y con línea, y el fondo está PINTADO: la pared no es un color liso, se ven las pinceladas anchas de
 *  guache, una zona un poco más cálida y otra un poco más fría. Es lo que hace que el personaje se despegue del fondo sin tener que rodearlo de nada.
 *  Aquí la pintura va pegada al mundo (cada punto del decorado lleva siempre la misma pincelada, la cámara puede moverse), solo en el decorado
 *  (el reparto, la gente y lo que llevan en la mano se quedan planos) y se apaga a lo lejos, donde solo quedan las manchas anchas. */

let tex: THREE.Texture | null = null;
/** Un metro cuadrado largo de pinceladas (3,2 m, se repite sin costura): gris medio = no cambia nada; más claro o más oscuro = más o menos pintura. */
export function paintTexture(): THREE.Texture {
  if (tex) return tex; const S = 1024, cv = document.createElement("canvas"); cv.width = cv.height = S; const c = cv.getContext("2d")!; let seed = 90210;
  const R = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  c.fillStyle = "rgb(128,128,128)"; c.fillRect(0, 0, S, S);
  if (typeof c.stroke === "function" && typeof c.quadraticCurveTo === "function") { c.lineCap = "round";
    /* brocha ancha y cargada: cada pincelada, una sola mancha alargada con los bordes a la vista; nada de cerdas sueltas, que parecían arañazos */
    const stroke = (x: number, y: number, len: number, w: number, a: number, dark: boolean, k: number) => { const ca = Math.cos(a), sa = Math.sin(a), bow = (R() - 0.5) * len * 0.2;
      for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { if (x + ox + len < -90 || x + ox - len > S + 90 || y + oy + len < -90 || y + oy - len > S + 90) continue;
        c.strokeStyle = `rgba(${dark ? "0,0,0" : "255,255,255"},${k})`; c.lineWidth = w; c.beginPath(); c.moveTo(x + ox - (len / 2) * ca, y + oy - (len / 2) * sa); c.quadraticCurveTo(x + ox - bow * sa, y + oy + bow * ca, x + ox + (len / 2) * ca, y + oy + (len / 2) * sa); c.stroke(); } };
    for (let i = 0; i < 90; i++) stroke(R() * S, R() * S, 260 + R() * 320, 90 + R() * 90, (R() - 0.5) * 0.8, R() < 0.5, 0.05);
    for (let i = 0; i < 170; i++) stroke(R() * S, R() * S, 120 + R() * 220, 34 + R() * 40, (R() - 0.5) * 1.3, R() < 0.5, 0.045);
  }
  tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.NoColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = 4; return tex;
}
export const NIGHT_N = 6;   // lámparas que cuentan a la vez
export const paintUniforms = () => ({ tP: { value: paintTexture() }, camR: { value: new THREE.Matrix3() }, beam: { value: new THREE.Vector4(-1.6, 0.62, 1.25, 0) }, beamK: { value: new THREE.Vector4(0, 0, 0, 0) }, beamC: { value: new THREE.Vector3(1.05, 1, 0.86) }, nightC: { value: new THREE.Vector4(0, 0, 3.6, 0) }, nightA: { value: new THREE.Vector3(0.4, 0.45, 0.85) }, nightL: { value: Array.from({ length: NIGHT_N }, () => new THREE.Vector4()) } });

/** NOCHE DENTRO DE CASA (25-12-2026; Luis: «cómo se ven los fondos, los suelos… el sol, la luna, todo eso»). Antes se bajaban todas las luces a la vez: paredes, muebles y suelo quedaban
 *  del mismo marrón barro. En una serie la casa de noche es azul, con un charco de luz cálida alrededor de quien habla y otro en cada lámpara encendida, con el borde a escalones; lo que da
 *  luz (tele, tulipas, ventanas) no se oscurece. `dark`: con todo apagado solo queda la luna. */
export function setNight(u: Record<string, THREE.IUniform>, o: { x: number; z: number; dark: boolean; lamps: THREE.Vector4[]; street?: boolean } | null) {
  const C = u.nightC.value as THREE.Vector4, L = u.nightL.value as THREE.Vector4[]; if (!o) { C.w = 0; return; }
  C.set(o.x, o.z, o.dark ? 0.01 : 3.7, o.street ? -1 : 1); (u.nightA.value as THREE.Vector3).set(...(o.dark ? [0.33, 0.43, 0.94] : [0.36, 0.42, 0.94]) as [number, number, number]); L.forEach((v, i) => (o.lamps[i] ? v.copy(o.lamps[i]) : v.set(0, 0, 0, 0)));
}
/** Lo que alumbra en la sala (`userData.luz`, KitSets.glows): dónde y hasta dónde; el alcance va en negativo si la luz es fría (nevera, tele). A oscuras, las lámparas no cuentan. */
export function nightLamps(s: THREE.Scene, dark: boolean, street = false): THREE.Vector4[] {
  type Luz = { r: number; x?: number; y: number; z: number; cool: boolean; lamp: boolean };
  const all = (s.userData.luces as { at: THREE.Vector4; lamp: boolean }[] | undefined) ?? (s.userData.luces = (() => { const out: { at: THREE.Vector4; lamp: boolean }[] = []; s.updateMatrixWorld();
    s.children.forEach((o) => { const l = o.userData.luz as Luz | undefined; if (!l?.r) return; const p = o.localToWorld(new THREE.Vector3(l.x ?? 0, l.y, l.z)); out.push({ at: new THREE.Vector4(p.x, p.y, p.z, l.cool ? -l.r : l.r), lamp: l.lamp }); }); if (street) litPanes(s).forEach((at) => out.push({ at, lamp: false }));
    return out.sort((a, b) => Math.hypot(a.at.x, a.at.z - 0.8) - Math.hypot(b.at.x, b.at.z - 0.8)); })());
  return all.filter((q) => !dark || !q.lamp).slice(0, NIGHT_N).map((q) => q.at);
}

/** Cuánto le llega a quien está en (x, z) de esas luces: entera dentro del charco y nada a un tercio más de su radio; la de un escaparate, algo más floja. */
export function poolAt(lamps: THREE.Vector4[], x: number, z: number) { return lamps.reduce((k, l) => { const R = Math.abs(l.w); return R < 0.01 ? k : Math.max(k, (l.w > 0 ? 1 : 0.85) * (1 - THREE.MathUtils.smoothstep(Math.hypot(x - l.x, z - l.z), 0.85 * R, 1.35 * R))); }, 0); }

/** LA LUZ QUE SALE POR LOS CRISTALES (31-12-2026): de noche, la acera de una tienda encendida o de una casa con gente era una mancha azul marino que se comía media pantalla. Cada escaparate, puerta o ventana encendida que mira
 *  a la calle deja su charco en el suelo, como ya hacían las farolas. Se busca en lo montado: un cristal de más de medio metro, de pie, con luz propia y a menos de metro y medio del suelo. */
export function litPanes(s: THREE.Object3D): THREE.Vector4[] {
  const out: { at: THREE.Vector4; k: number }[] = [], B = new THREE.Box3(), S = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3();
  for (const o of s.children) { if (!/street|shop|store|house|cottage|home|bar|motel|diner|deli|kebab|facade|building|hotel|church|porch/.test(String(o.userData.pieza ?? ""))) continue;
    o.traverseVisible((q) => { const m = q as THREE.Mesh, mt = m.material as THREE.MeshBasicMaterial | undefined; if (!m.isMesh || !mt || Array.isArray(mt) || !mt.isMeshBasicMaterial || mt.side === THREE.BackSide || mt.blending === THREE.AdditiveBlending || mt.opacity < 0.7 || q.userData.letras) return; if (!mt.map && 0.3 * mt.color.r + 0.59 * mt.color.g + 0.11 * mt.color.b < 0.4) return;
      B.setFromObject(m); B.getSize(S); const w = Math.max(S.x, S.z); if (w < 0.5 || w > 4 || S.y < 0.5 || S.y > 3 || Math.min(S.x, S.z) > 0.14 || B.min.y > 1.5) return; B.getCenter(C); N.set(0, 0, 1).transformDirection(m.matrixWorld); if (Math.abs(N.y) > 0.4) return; const r = 0.7 + 0.5 * w; out.push({ at: new THREE.Vector4(C.x + N.x * r * 0.62, 0, C.z + N.z * r * 0.62, -r), k: Math.hypot(C.x, C.z - 0.8) }); }); }
  return out.sort((a, b) => a.k - b.k).slice(0, 4).map((q) => q.at);
}
/** `c`: el color del punto; `id`: su número (Cel.ts). Necesita p0 y d0 de ClayDepth.here(), las paredes de la sala (`roomLimits`) y las normales en tN.
 *  Solo pinta lo que no se mueve nunca: suelo, paredes, techo y lo que está a más de 14 m. En un coche o una puerta, la pintura se quedaría quieta
 *  mientras la pieza se va. */
export const PAINT_GLSL = `uniform sampler2D tP; uniform mat3 camR; uniform vec4 beam; uniform vec4 beamK; uniform vec3 beamC; uniform vec4 nightC; uniform vec3 nightA; uniform vec4 nightL[${NIGHT_N}];
  vec3 nightRoom(vec3 c, float id){
    if (nightC.w == 0. || id >= 2. || id > 0.5 && id < 1. || d0 > 60.) return c;   // ni el reparto ni lo que da luz
    if (nightC.w < 0.) {   // en la calle: el charco de cada farola, más ancho a ras de suelo y cerrándose hacia la bombilla; el alcance negativo es el escaparate, que solo alumbra la acera
      if (id > 1.49 && id < 2.) return c;   // ni quien pasa por allí
      bool low = p0.y < 0.06; if (low) c += vec3(0.017, 0.016, 0.03) * (1. - smoothstep(0.03, 0.14, dot(c, vec3(0.2126, 0.7152, 0.0722))));   // el asfalto de noche es azul, no negro: con el suelo oscuro del guion se comía media pantalla
      float f = 0.014 + 0.003 * d0, u = 0., v = 0.; for (int i = 0; i < ${NIGHT_N}; i++) if (nightL[i].w != 0. && (nightL[i].w > 0. ? p0.y < 3.8 : low)) { float q = length(p0.xz - nightL[i].xz) / (abs(nightL[i].w) * clamp(1. - p0.y / 4.1, 0.08, 1.)); u = max(u, 1. - smoothstep(0.58 - f, 0.58 + f, q)); v = max(v, 1. - smoothstep(1. - f, 1. + f, q)); }
      return c * mix(vec3(1.), vec3(1.75, 1.55, 1.08), v) * mix(vec3(1.), vec3(1.5, 1.34, 0.96), u) + (low ? vec3(0.05, 0.034, 0.008) * v + vec3(0.05, 0.036, 0.01) * u : vec3(0.)); }   // un azul marino no se calienta multiplicando: lo cálido se suma
    if (roomLimits.w <= 0. || p0.z < roomLimits.x - 0.03) return c;   // ni lo que se ve por la ventana
    float e = 0.012 + 0.003 * d0, r = length(vec3(p0.x - nightC.x, 0.7 * (p0.y - 1.), p0.z - nightC.y)) / nightC.z, a = 1. - smoothstep(0.6 - e, 0.6 + e, r), b = 1. - smoothstep(1. - e, 1. + e, r);
    float ca = 0., cb = 0.; for (int i = 0; i < ${NIGHT_N}; i++) if (nightL[i].w != 0.) { float R = abs(nightL[i].w), q = distance(p0, nightL[i].xyz) / R, u = 1. - smoothstep(0.55 - e, 0.55 + e, q), v = 1. - smoothstep(1. - e, 1. + e, q); if (nightL[i].w > 0.) { a = max(a, u); b = max(b, v); } else { ca = max(ca, u); cb = max(cb, v); } }
    vec3 m = mix(mix(nightA, mix(nightA, vec3(1.02, 0.94, 0.9), 0.52), b), vec3(1.08, 0.99, 0.84), a), cool = mix(mix(nightA, vec3(0.86, 0.98, 1.08), 0.42), vec3(0.88, 1., 1.1), ca); m = mix(m, max(m, cool), cb); b = max(b, cb);
    // lo que está en la sala o cuelga de la pared (un sofá, un cojín, una cortina) no cambia de color a la mitad: el escalón cruzaba el respaldo y parecía una mancha gris (26-12-2026). La penumbra entera es de las paredes, el techo y el suelo
    if (p0.y > (p0.z > roomLimits.x + 0.32 ? 0.05 : 0.2) && p0.z > roomLimits.x + 0.05 && abs(p0.x) < roomLimits.z - 0.32 && p0.y < roomLimits.w - 0.1) { m = mix(mix(nightA, vec3(1.02, 0.94, 0.9), 0.52), vec3(1.08, 0.99, 0.84), a); b = 1.; }
    float lu = dot(c, vec3(0.2126, 0.7152, 0.0722)), k = nightC.w * mix(0.3, 1., smoothstep(0.02, 0.2, lu));   // lo que ya es oscuro casi no baja más: una cocina pintada de azul marino se quedaba en negro
    c = mix(c, vec3(lu), 0.68 * (1. - b) * smoothstep(0.03, 0.2, lu) * nightC.w);   // en la penumbra los colores se apagan antes de teñirse: una pared amarilla por azul daba gris cemento
    return c * mix(vec3(1.), m, k);
  }
  float band(float v, float a, float b, float e){ return smoothstep(a - e, a + e, v) - smoothstep(b - e, b + e, v); }
  float wallBeam(vec3 p){
    float e = 0.012 + 0.002 * d0, w = beam.z, x = p.x - beam.x - (roomLimits.w - p.y) * beam.y, y = p.y;
    if (beamK.x < 0.5) return band(x, 0., w, e) + band(x, w + 0.16, w * 1.38 + 0.16, e);   // dos franjas: la ancha y la estrecha que deja el marco
    if (beamK.x > 2.5) { float q = abs(fract((p.x - beam.x) / beam.y) - 0.5) * beam.y, t = (beamK.z - y) / 1.5, r = w * sqrt(max(t, 0.)), fade = 1. - smoothstep(0.45, 1.15, t); return step(0., t) * fade * (0.55 * (1. - smoothstep(r - e, r + e, q)) + 0.55 * (1. - smoothstep(0.62 * r - e, 0.62 * r + e, q))); }   // focos del techo: un charco en pico bajo cada uno
    float s = band(x, 0., w, e) * band(y, beamK.y, beamK.z, e);
    if (beamK.x < 1.5) { float b = 0.03 + 0.012 * w, m = mix(beamK.y, beamK.z, 0.54); s *= smoothstep(b - e, b + e, abs(x - w * 0.5)) * smoothstep(b - e, b + e, abs(y - m)); if (beamK.w > 0.5) s *= smoothstep(b - e, b + e, abs(y - mix(beamK.y, m, 0.5))); return s; }   // ventana de cuatro o de seis cristales
    return s * band(fract((y - beamK.y) / 0.165), 0.2, 0.84, e / 0.165);   // persiana
  }
  vec3 gouache(vec3 c, float id){
    c = nightRoom(c, id); if (id > 1.5 || id < 0.3 || d0 > 60.) return c;
    bool room = roomLimits.w > 0., back = room && p0.z < roomLimits.x + 0.03;
    if (tidy < 0.5 && (d0 > 14. || abs(p0.y) < 0.04 || back || room && (abs(p0.x) > roomLimits.z - 0.03 || p0.y > roomLimits.w - 0.05 || p0.z > roomLimits.y - 0.03))) {   // en pantalla limpia no hay manchas de pintura: ni se leen (29-12-2026)
      vec3 a = abs(camR * (texture2D(tN, vUv).xyz * 2. - 1.)); vec2 q = a.y > 0.62 ? p0.xz : a.x > a.z ? p0.zy : p0.xy;
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722)), fine = texture2D(tP, q * 0.3125).r - 0.502, wide = texture2D(tP, q.yx * 0.067 + 0.37).r - 0.502;
      // en lo claro, menos: sobre crema o blanco parecían manchas
      c *= 1. + (1. - tidy) * (fine * 0.8 * (1. - smoothstep(9., 30., d0)) + wide * 0.5) * mix(1., 0.3, smoothstep(0.12, 0.5, l)); }
    // la luz que entra (o la de los focos) sobre la pared del fondo y lo que cuelga de ella: wallLight, abajo
    if (beam.w > 0. && room && p0.z < roomLimits.x + 0.1 && p0.y > 0.02) c *= 1. + wallBeam(p0) * beam.w * beamC;
    return c;
  }`;

const NO_SUN = /basement|cellar|\bbar\b|\bpub\b|\bclub\b|nightclub|disco|casino|arcade|bowling|cinema|movie theat|\btheater\b|tunnel|bunker|vault|warehouse|supermarket|grocery|\bstore\b|\bshop\b|\bmall\b|costco|aisle|\bmart\b|boutique|showroom|museum|gallery|airport|terminal|subway|elevator|lobby|locker|\bspa\b|salon|restroom|bathroom|backstage|studio(?! (?:apartment|flat))|arena|garage|storage/i;
const OFFICE = /\boffice|\bboss\b|police|precinct|principal|detective|\bclass(room)?\b|clinic|\b(ho|mo)tel\b/i;   // donde hay persianas
export interface WallLight { kind: number; x: number; slope: number; w: number; y0: number; y1: number; panes: number }
/** QUÉ LUZ LE DA A CADA PARED (26-12-2026, repaso de los 12 vídeos del día: las mismas dos franjas en diagonal, en el mismo sitio, en todas las habitaciones de los dos canales, también en
 *  el supermercado y de noche). Donde entra el sol: franjas, la ventana de cuatro o de seis cristales o, si lo dice el guion, la persiana, a un lado o a otro; donde no hay ventanas, los focos del techo. Lo decide
 *  el sitio y el vídeo (Town.ts) y no cambia de un plano a otro. `about`: lo que dicen todos los planos de ese sitio (Same.ts), el que lo presenta el primero; `H`: alto de la pared; `glazed`: esa
 *  pared ya tiene ventanas; sin semilla, las franjas de siempre. */
export function wallLight(about: string[], seed: number, H: number, glazed = false): WallLight {
  if (!seed) return { kind: 0, x: -1.6, slope: 0.62, w: 1.25, y0: 0, y1: 0, panes: 0 }; let h = seed >>> 0; const own = about[0]; for (let i = 0; i < own.length; i++) h = (Math.imul(h ^ own.charCodeAt(i), 16777619) + 0x9e37) >>> 0; h ^= h >>> 13; const R = (n: number) => { const v = Math.sin((h % 9973) * 0.731 + n * 12.9898) * 43758.5453; return v - Math.floor(v); };
  const side = R(1) < 0.5 ? -1 : 1, top = Math.min(H - 0.15, 3.3);
  if (NO_SUN.test(own) || about.filter((q) => NO_SUN.test(q)).length * 3 > about.length) return { kind: 3, x: 0.9 * R(2), slope: 1.7 + 0.7 * R(3), w: 0.62 + 0.16 * R(4), y0: 0, y1: Math.min(H, 3.6), panes: 0 };
  const kind = about.some((q) => /\bblinds?\b/i.test(q)) ? 2 : glazed ? 0 : [0, 1, OFFICE.test(own) ? 2 : 0, 3][Math.floor(R(5) * 4) % 4] /* con ventanas en esa misma pared, solo franjas: la sombra de otra ventana encima de la ventana era un lío */, slope = side * (0.42 + 0.26 * R(6)), w = 1.25 + 0.45 * R(7), y1 = top - 0.25 * R(8), y0 = Math.max(0.75, y1 - 1.45 - 0.35 * R(9));
  if (kind === 0) return { kind: 0, x: side > 0 ? -1.9 + 0.8 * R(2) : 0.9 + 0.8 * R(2), slope: side * (0.5 + 0.2 * R(6)), w: 1.0 + 0.5 * R(7), y0: 0, y1: 0, panes: 0 };
  // la mancha de la ventana cae a un lado del protagonista, a la altura de la cabeza o por encima; `x` se da arriba del todo de la pared y la inclinación la lleva a su sitio
  const mid = side * (0.95 + 0.5 * R(2)), x = mid - w / 2 - (H - (y0 + y1) / 2) * slope; return { kind: kind === 2 ? 2 : 1, x, slope, w, y0, y1, panes: kind === 3 ? 1 : 0 };
}
/** Pone la luz de la pared en el pase final. `sky`: de día, al atardecer (naranja) o de noche (la luna, solo si el sitio tiene ventanas). */
export function setBeam(u: Record<string, THREE.IUniform>, L: WallLight | null, sky: "day" | "sunset" | "moon" = "day") {
  const b = u.beam.value as THREE.Vector4; if (!L || sky !== "day" && L.kind === 3) { b.w = 0; return; }
  b.set(L.x, L.slope, L.w, sky === "day" ? (L.kind === 0 ? 0.24 : L.kind === 3 ? 0.26 : L.kind === 2 ? 0.5 : 0.3) : sky === "sunset" ? 0.42 : 0.62); (u.beamK.value as THREE.Vector4).set(L.kind, L.y0, L.y1, L.panes);
  (u.beamC.value as THREE.Vector3).set(...(sky === "day" ? [1.05, 1, 0.86] : sky === "sunset" ? [1.25, 0.86, 0.42] : [0.72, 0.98, 1.3]) as [number, number, number]);
}
