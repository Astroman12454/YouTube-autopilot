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
export const paintUniforms = () => ({ tP: { value: paintTexture() }, camR: { value: new THREE.Matrix3() }, beam: { value: new THREE.Vector4(-1.6, 0.62, 1.25, 0) } });

/** `c`: el color del punto; `id`: su número (Cel.ts). Necesita p0 y d0 de ClayDepth.here(), las paredes de la sala (`roomLimits`) y las normales en tN.
 *  Solo pinta lo que no se mueve nunca: suelo, paredes, techo y lo que está a más de 14 m. En un coche o una puerta, la pintura se quedaría quieta
 *  mientras la pieza se va. */
export const PAINT_GLSL = `uniform sampler2D tP; uniform mat3 camR; uniform vec4 beam;
  vec3 gouache(vec3 c, float id){
    if (id > 1.5 || id < 0.3 || d0 > 60.) return c;
    bool room = roomLimits.w > 0., back = room && p0.z < roomLimits.x + 0.03;
    if (d0 > 14. || abs(p0.y) < 0.04 || back || room && (abs(p0.x) > roomLimits.z - 0.03 || p0.y > roomLimits.w - 0.05 || p0.z > roomLimits.y - 0.03)) {
      vec3 a = abs(camR * (texture2D(tN, vUv).xyz * 2. - 1.)); vec2 q = a.y > 0.62 ? p0.xz : a.x > a.z ? p0.zy : p0.xy;
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722)), fine = texture2D(tP, q * 0.3125).r - 0.502, wide = texture2D(tP, q.yx * 0.067 + 0.37).r - 0.502;
      // en lo claro, menos: sobre crema o blanco parecían manchas
      c *= 1. + (fine * 0.8 * (1. - smoothstep(9., 30., d0)) + wide * 0.5) * mix(1., 0.3, smoothstep(0.12, 0.5, l)); }
    // luz de ventana en diagonal sobre la pared del fondo (y lo que cuelga de ella): dos franjas, la ancha y la estrecha que deja el marco
    if (beam.w > 0. && room && p0.z < roomLimits.x + 0.1 && p0.y > 0.02) {
      float u = p0.x - beam.x - (roomLimits.w - p0.y) * beam.y, e = 0.012 + 0.002 * d0, z = beam.z;
      float s = smoothstep(-e, e, u) - smoothstep(z - e, z + e, u) + smoothstep(z + 0.16 - e, z + 0.16 + e, u) - smoothstep(z * 1.38 + 0.16 - e, z * 1.38 + 0.16 + e, u);
      c *= 1. + s * beam.w * vec3(1.05, 1., 0.86); }
    return c;
  }`;
