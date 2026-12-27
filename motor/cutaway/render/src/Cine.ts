import { CINE_T } from "./CineCast";
import * as THREE from "three";
import { type CineSet } from "./CineStreet";
import { SPOTS_N } from "./ClayDepth";

/** EL PASE DE CINE (27-12-2026, en prueba). Con el color, las normales y la profundidad del plano ya dibujados: reflejo plano del suelo mojado (la escena vista desde debajo del charco), luz de contorno
 *  de los neones en los personajes, niebla con volumen, lluvia y etalonaje. Va antes del resplandor, de la línea y del final. */
const MAXL = 7, VS = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const NZ = `float h13(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float h12(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vn3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 e = vec2(0., 1.);
    return mix(mix(mix(h13(i), h13(i + e.yxx), f.x), mix(h13(i + e.xyx), h13(i + e.yyx), f.x), f.y), mix(mix(h13(i + e.xxy), h13(i + e.yxy), f.x), mix(h13(i + e.xyy), h13(i + e.yyy), f.x), f.y), f.z); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h12(i), h12(i + vec2(1., 0.)), f.x), mix(h12(i + vec2(0., 1.)), h12(i + vec2(1., 1.)), f.x), f.y); }`;
const COMMON = `uniform sampler2D tD; uniform mat4 iVP; uniform vec3 eye; uniform float t; uniform vec4 LP[${MAXL}]; uniform vec4 LC[${MAXL}]; varying vec2 vUv; ${NZ}
  vec3 world(vec2 uv, float d){ vec4 p = iVP * vec4(vec3(uv, d) * 2. - 1., 1.); return p.xyz / p.w; }
  /* luz que llega a un punto del aire: cada foco con su caída y, en las farolas, solo dentro del cono */
  vec3 air(vec3 p){ vec3 s = vec3(0.); for (int i = 0; i < ${MAXL}; i++) { vec3 v = p - LP[i].xyz; float d2 = dot(v, v), k = LC[i].w / (.25 + d2); if (LP[i].w > 0.) k *= 2.6 * smoothstep(cos(LP[i].w), 1., -v.y / sqrt(d2 + 1e-4)) + .06; s += LC[i].rgb * k; } return s; }`;

export type CinePass = { rt: THREE.WebGLRenderTarget; reflect: (r: THREE.WebGLRenderer, s: THREE.Scene, c: THREE.PerspectiveCamera, set: CineSet, before: (v: THREE.Camera) => void) => void; run: (r: THREE.WebGLRenderer, c: THREE.PerspectiveCamera, set: CineSet, t: number) => void };
export function cinePass(w: number, h: number, color: THREE.Texture, normals: THREE.Texture, depth: THREE.Texture, spots: THREE.IUniform): CinePass {
  const o = { type: THREE.HalfFloatType, samples: 0 } as const, rt = new THREE.WebGLRenderTarget(w, h, { ...o, depthBuffer: false }), rt0 = rt.clone(), R = new THREE.WebGLRenderTarget(Math.round(w * 0.6), Math.round(h * 0.6), o), fw = Math.round(w / 3), fh = Math.round(h / 3), F1 = new THREE.WebGLRenderTarget(fw, fh, { ...o, depthBuffer: false }), F2 = new THREE.WebGLRenderTarget(fw, fh, { ...o, depthBuffer: false });
  const LP = { value: Array.from({ length: MAXL }, () => new THREE.Vector4(0, -99, 0, 0)) }, LC = { value: Array.from({ length: MAXL }, () => new THREE.Vector4()) }, iVP = { value: new THREE.Matrix4() }, eye = { value: new THREE.Vector3() }, T = { value: 0 }, rVP = { value: new THREE.Matrix4() }, vM = { value: new THREE.Matrix4() }, D = { value: depth };
  const base = { tD: D, iVP, eye, t: T, LP, LC }, mk = (fragmentShader: string, u: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ uniforms: { ...base, ...u }, vertexShader: VS, fragmentShader, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
  // niebla: se avanza por el rayo y en cada paso se suma la luz que hay en el aire; más densa a ras de suelo y con jirones que se mueven
  const fog = mk(`${COMMON} void main(){ vec3 P = world(vUv, texture2D(tD, vUv).x), v = P - eye; float L = min(length(v), 26.); v = normalize(v); float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), A = 1.; vec3 S = vec3(0.); const int N = 30; float ds = L / float(N);
      for (int i = 0; i < N; i++) { vec3 p = eye + v * ds * (float(i) + j); float n = vn3(p * vec3(.55, .9, .55) + vec3(t * .22, -t * .05, t * .1)) * .65 + vn3(p * 1.7 + vec3(-t * .3, 0., 0.)) * .35, den = (.01 + .05 * exp(-max(p.y, 0.) * .8)) * smoothstep(.18, .85, n) * 1.7 + .004;
        S += A * (vec3(.02, .035, .085) + air(p) * 1.05) * den * ds; A *= exp(-den * ds * .85); } gl_FragColor = vec4(S, A); }`, {});
  const soft = (tex: THREE.Texture, dx: number, dy: number) => mk(`uniform sampler2D tF; uniform vec2 px; varying vec2 vUv; void main(){ vec4 a = texture2D(tF, vUv) * .28; for (int i = 1; i < 4; i++) { float k = i == 1 ? .19 : i == 2 ? .11 : .06; a += (texture2D(tF, vUv + px * float(i)) + texture2D(tF, vUv - px * float(i))) * k; } gl_FragColor = a; }`, { tF: { value: tex }, px: { value: new THREE.Vector2(dx / fw, dy / fh) } });
  const main = mk(`uniform sampler2D tC; uniform sampler2D tN; uniform sampler2D tR; uniform sampler2D tF; uniform mat4 rVP; uniform mat4 vM; uniform float asp; uniform vec4 spots[${SPOTS_N}]; ${COMMON}
    /* ondas de las gotas en el charco */
    vec2 rings(vec2 p){ vec2 g = vec2(0.); for (int k = 0; k < 2; k++) { vec2 q = p / .42 + float(k) * 7.31, c = floor(q); for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { vec2 e = c + vec2(float(i), float(j)); float a = h12(e + float(k) * 19.), u = t * 1.5 + a * 5., n = floor(u), f = u - n; vec2 at = e + .2 + .6 * vec2(h12(e + n * 3.1), h12(e + n * 5.7 + 2.)), v = q - at; float d = length(v), r = f * .85; g += v / max(d, .02) * sin((d - r) * 34.) * exp(-abs(d - r) * 14.) * (1. - f) * (1. - f); } } return g; }
    /* rincones: lo que queda debajo de la visera, la barbilla o el brazo recibe menos luz */
    float ao(vec3 P, vec3 n, float far){ float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), o = 0.; for (int i = 0; i < 16; i++) { float a = (float(i) + j) * 2.39996, r = sqrt((float(i) + .5) / 16.) * .3 / far; vec2 u = vUv + r * vec2(cos(a), sin(a) * asp); vec3 v = world(u, texture2D(tD, u).x) - P; float l = length(v); o += max(dot(n, v) / (l + .001) - .12, 0.) * smoothstep(.34, .06, l); } return clamp(1. - o * .16, 0., 1.); }
    void main(){ vec4 C = texture2D(tC, vUv); for (int i = 1; i < 5 && !(C.r + C.g + C.b < 1e4); i++) C = vec4(texture2D(tC, vUv + vec2(dFdx(vUv.x), dFdy(vUv.y)) * float(i) * 2.).rgb, C.a); /* un píxel roto toma el color del de al lado */ float d = texture2D(tD, vUv).x; vec3 P = world(vUv, d), V = normalize(eye - P), c = C.rgb; float far = length(eye - P); vec4 n0 = texture2D(tN, vUv); vec3 n = normalize(transpose(mat3(vM)) * (n0.xyz * 2. - 1.));
      bool who = C.a > 1.9;
      if (who && C.a < 2.9) {   // el personaje, dentro de la escena: algo más oscuro y con el filo del color de cada neón
        c = c * mix(1., ao(P, n, far), .85); }
      else if (who) c *= mix(.72, .97, ao(P, n, far)) * vec3(.97, .95, 1.);
      if (d < 1. && !who && abs(P.y) < .02 && n.y > .8) {   // el suelo mojado
        float pud = smoothstep(.5, .62, .62 * vn(P.xz * .8 + 3.) + .38 * vn(P.xz * 2.3 + 9.)), grain = vn(P.xz * 46.) - .5; vec2 rg = rings(P.xz), sl = (rg * .035 + .006 * vec2(vn(P.xz * 7. + t), vn(P.xz * 7. - t + 5.))) * (.35 + .65 * pud) + vec2(grain, vn(P.zx * 46. + 7.) - .5) * mix(.03, .0015, pud);
        vec4 q = rVP * vec4(P.x, 0., P.z, 1.); vec2 u = q.xy / q.w * .5 + .5 + sl * vec2(1., asp) * .9; float sp = mix(.034, .003, pud) * (1. + .5 * grain); vec3 r = vec3(0.); float w = 0.;
        for (int i = -5; i <= 5; i++) { float k = float(i), g = exp(-k * k * .09); vec2 off = vec2((h12(gl_FragCoord.xy + k) - .5) * sp * .5, k * sp); r += min(texture2D(tR, u + off).rgb, vec3(4.)) * g; w += g; } r /= w;
        float fr = .05 + .95 * pow(1. - max(V.y, 0.), 4.); c = c * mix(.85, .32, pud) + r * mix(.3 + .45 * fr, .55 + .4 * fr, pud) + pud * max(0., rg.x + rg.y) * vec3(.05, .06, .09);
        float sh = 1.; for (int i = 0; i < ${SPOTS_N}; i++) if (spots[i].w > 0.) { vec2 e = (P.xz - spots[i].xz) / (spots[i].w * vec2(1.25, .95)); sh *= 1. - .62 * exp(-dot(e, e) * 1.6); } c *= sh; }   // sombra de contacto
      vec4 f = texture2D(tF, vUv); c = c * mix(f.a, 1., who ? .75 : 0.) + f.rgb * (who ? .22 : 1.);
      // lluvia: cuatro cortinas a distinta distancia, cada una tapada por lo que tiene delante y encendida por la luz que atraviesa
      vec3 dir = -V; for (int i = 0; i < 4; i++) { float z = i == 0 ? 2.1 : i == 1 ? 3.6 : i == 2 ? 6. : 9.5, s = z / max(-0.0001 + abs(dir.z), .2); if (s > far) continue; vec3 p = eye + dir * s; float X = (p.x + p.y * .055) / (.085 + .01 * z), id = floor(X), a = h12(vec2(id, float(i) * 13.)), Y = (p.y + t * (8.5 + a * 2.)) / 1.9 + a * 17., k = h12(vec2(id, floor(Y) + 3.)), y = fract(Y), x = abs(fract(X) - .3 - .4 * k);
        float line = smoothstep(.5, 0., x / (.07 + .012 * z)) * smoothstep(0., .1, y) * smoothstep(.3, .12, y) * step(.5, k); c += line * (vec3(.1, .13, .2) + min(air(p), vec3(1.4)) * 1.1) * (i == 0 ? .75 : 1.1); }
      // etalonaje: sombras azul verdosas, luces cálidas, hombro suave y esquinas recogidas (la cara del que habla, intacta)
      float l = dot(c, vec3(.2126, .7152, .0722)); vec3 g = c * mix(vec3(.8, .98, 1.16), vec3(1.07, 1., .92), smoothstep(.03, .5, l)); g = mix(vec3(dot(g, vec3(.2126, .7152, .0722))), g, 1.14); g = max(g - .012, 0.) * 1.32; g = mix(g, g * (1. + g * .12) / (1. + g * .32), .9); c = mix(g, c, who ? .45 : 0.);
      vec2 e = vUv - .5; c *= 1. - .5 * smoothstep(.32, .85, length(e * vec2(1., .82)) * 1.15) * (who ? .3 : 1.);
      if (!(c.r + c.g + c.b < 1e4)) c = vec3(0.05); gl_FragColor = vec4(min(c, vec3(40.)), C.a); }`, { tC: { value: color }, tN: { value: normals }, tR: { value: R.texture }, tF: { value: F1.texture }, rVP, vM, spots, asp: { value: w / h } });
  // ENFOQUE: ellos nítidos y el fondo un punto fuera de foco; los puntos de luz se abren en círculos. Lo del personaje no se corre sobre la pared
  const focus = mk(`${COMMON} uniform sampler2D tC; uniform vec2 px; void main(){ vec4 C = texture2D(tC, vUv); float d = texture2D(tD, vUv).x; vec3 P = world(vUv, d); float b = C.a > 1.9 ? 0. : smoothstep(-1.6, -9., P.z) * 7.5; if (b < .4) { gl_FragColor = C; return; }
      vec3 s = C.rgb; float w = 1.; for (int i = 1; i < 28; i++) { float a = float(i) * 2.39996, r = sqrt(float(i) / 28.) * b; vec4 q = texture2D(tC, vUv + px * r * vec2(cos(a), sin(a))); float g = (q.a > 1.9 ? 0. : 1.) * (1. + 2. * dot(min(q.rgb, vec3(3.)), vec3(.33))); s += q.rgb * g; w += g; } gl_FragColor = vec4(s / w, C.a); }`, { tC: { value: rt0.texture }, px: { value: new THREE.Vector2(1 / w, 1 / h) } });
  const sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), main); quad.frustumCulled = false; sc.add(quad); const v = new THREE.PerspectiveCamera(), steps: [THREE.ShaderMaterial, THREE.WebGLRenderTarget][] = [[fog, F1], [soft(F1.texture, 1.4, 0), F2], [soft(F2.texture, 0, 1.4), F1], [main, rt0], [focus, rt]];
  return { rt,
    reflect(r, s, c, set, before) {   // la misma escena vista desde el otro lado del suelo
      c.updateMatrixWorld(); const p = new THREE.Vector3().setFromMatrixPosition(c.matrixWorld), rot = new THREE.Matrix4().extractRotation(c.matrixWorld), look = new THREE.Vector3(0, 0, -1).applyMatrix4(rot).add(p); v.position.set(p.x, -p.y, p.z); v.up.set(0, 1, 0).applyMatrix4(rot); v.up.y *= -1; v.up.negate(); v.lookAt(look.x, -look.y, look.z); v.near = c.near; v.far = c.far; v.layers.mask = c.layers.mask; v.updateMatrixWorld(); v.projectionMatrix.copy(c.projectionMatrix); v.projectionMatrix.elements[9] *= -1; v.projectionMatrixInverse.copy(v.projectionMatrix).invert(); v.matrixWorldInverse.copy(v.matrixWorld).invert(); rVP.value.multiplyMatrices(v.projectionMatrix, v.matrixWorldInverse);
      set.ground.visible = false; try { before(v); r.setRenderTarget(R); r.render(s, v); } finally { set.ground.visible = true; } },
    run(r, c, set, t) { T.value = t; CINE_T.value = t; eye.value.setFromMatrixPosition(c.matrixWorld); vM.value.copy(c.matrixWorldInverse); iVP.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse).invert(); set.lights.slice(0, MAXL).forEach((l, i) => { LP.value[i].set(l.p.x, l.p.y, l.p.z, l.cone ?? 0); LC.value[i].set(l.c.r, l.c.g, l.c.b, l.k); });
      for (const [m, to] of steps) { quad.material = m; r.setRenderTarget(to); r.render(sc, cam); } } };
}
/** Mientras se dibuja, del sitio de dibujos solo quedan las luces y el reparto; las luces de siempre bajan para que manden las de la calle. Devuelve cómo dejarlo todo como estaba. */
export function cineStage(s: THREE.Scene): () => void {
  const hid: THREE.Object3D[] = [], dim: [THREE.Light, number][] = [], bg = s.background, fog = s.fog; s.background = new THREE.Color(0x070b18); s.fog = null;
  s.traverse((o) => { const l = o as THREE.Light; if (l.isLight && !l.userData.cine) { dim.push([l, l.intensity]); l.intensity *= (l as THREE.PointLight).isPointLight || (l as THREE.SpotLight).isSpotLight ? 0 : 0.22; } });
  for (const o of s.children) { if (!o.visible || o.userData.cine || (o as THREE.Light).isLight) continue; let cast = false; o.traverse((q) => { const m = (q as THREE.Mesh).material as THREE.Material | undefined; if (m && !Array.isArray(m) && m.defines && "CEL_CAST" in m.defines) cast = true; }); if (!cast) { o.visible = false; hid.push(o); } }
  return () => { hid.forEach((o) => { o.visible = true; }); dim.forEach(([l, k]) => { l.intensity = k; }); s.background = bg; s.fog = fog; };
}
