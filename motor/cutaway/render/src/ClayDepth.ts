import * as THREE from "three";

/** Iluminación de acabado en metros del decorado. La cámara puede moverse sin que
 * las sombras o la luz de las lámparas se deslicen sobre las paredes. */
/** FONDO LIMPIO (`clean_frame`, 26-12-2026, Luis: «que se vean tan limpias… que parezca hecho por un estudio»). El suelo y las paredes eran un muestrario de cosas de ordenador: pinceladas, esquinas
 *  en penumbra, un charco de luz degradado alrededor de él, sombras con la forma exacta de cada brazo que parecían manchas de agua, y una mancha negra difuminada bajo los pies. En una serie el
 *  fondo es de color plano, un tono más suave que los personajes, y cada uno pisa un óvalo de sombra. `spots`: x, altura del suelo, z y radio de cada óvalo; `calm`: cuánto baja el color de lo
 *  que queda detrás de ellos y cuánto se aclara; `focusD`: a qué distancia están. */
export const SPOTS_N = 20;
type Room = { z0: number; z1: number; hx: number; ceil: number };
type Mark = { X: number; Z: number };
type Light = [number, number, number, number, number]; // x, y, z, radio y color
const lights: Record<string, Light[]> = {
  toon_coffee: [[-1.6, 2.45, -2.6, 1.8, 0xffb54d], [1.6, 2.45, -2.6, 1.8, 0xffb54d]],
  toon_living: [[-2.5, 2.4, -2.5, 2.6, 0xffad48], [2.4, 1.4, -1.7, 1.6, 0x53bcff]],
  toon_clubhall: [[0, 2.25, -2.85, 2.35, 0xff308f], [-2.3, 0.6, -2.5, 3.4, 0x28caff]],
  toon_streamer: [[0, 2.4, -2.8, 1.9, 0xff315f], [-2.2, 1.2, -2.1, 2.4, 0x21cdff]],
  toon_karaoke: [[-2, 2.1, -2.8, 3, 0xba45ff], [2, 2.2, -2.8, 3, 0x28ddff]],
  toon_techstore: [[0, 2.8, -11.8, 5, 0x3e9bff], [3, 3.6, -5, 3, 0x8cddff]],
};

export function studioUniforms(texture: THREE.DepthTexture) {
  return {
    depthMap: {value: texture}, toWorld: {value: new THREE.Matrix4()},
    tidy: {value: 0}, spots: {value: Array.from({length: SPOTS_N}, () => new THREE.Vector4(0, 0, 0, 0))}, spotAxis: {value: new THREE.Vector2(1, 0)}, calm: {value: new THREE.Vector2(0, 0)}, focusD: {value: 8}, dusk: {value: 0},
    eye: {value: new THREE.Vector3()}, roomLimits: {value: new THREE.Vector4()}, haze: {value: new THREE.Color()},
    marks: {value: Array.from({length: 3}, () => new THREE.Vector2())},
    bulbs: {value: [new THREE.Vector4(), new THREE.Vector4()]},
    colors: {value: [new THREE.Color(), new THREE.Color()]},
  };
}

export function setStudio(u: ReturnType<typeof studioUniforms>, c: THREE.PerspectiveCamera,
                          name: string, room: Room | undefined, horizon: number, cast: Mark[]) {
  u.eye.value.copy(c.position);
  u.toWorld.value.multiplyMatrices(c.matrixWorld, c.projectionMatrixInverse);
  if (room) u.roomLimits.value.set(room.z0 + 0.15, room.z1 - 0.15, room.hx - 0.15, room.ceil);
  else u.roomLimits.value.set(0, 0, 0, 0);
  u.haze.value.setHex(horizon);
  u.marks.value.forEach((v, i) => v.set(cast[i]?.X ?? 1000, cast[i]?.Z ?? 1000));
  for (let i = 0; i < 2; i++) {
    const light = lights[name]?.[i];
    const [x,y,z,r,col] = light ?? [0,0,0,1,0];
    u.bulbs.value[i].set(x, y, z, 1 / (r * r));
    u.colors.value[i].setHex(col);
  }
}

// Se integra en el sombreador final de FXAA, que llama a here() al empezar.
// Todo el cálculo se hace en luz lineal, antes de convertir la imagen a sRGB.
export const studioShader = `
uniform sampler2D depthMap;
uniform mat4 toWorld;
uniform vec4 roomLimits;
uniform vec3 haze;
uniform vec3 eye;
uniform vec2 marks[3];
uniform vec4 bulbs[2];
uniform vec3 colors[2];
uniform float tidy; uniform vec4 spots[${SPOTS_N}]; uniform vec2 spotAxis; uniform vec2 calm; uniform float focusD; uniform float dusk;
float id0 = 0.;   // de quién es este punto (Cel.ts); lo pone main()

// Este píxel, calculado una sola vez al empezar (24-12-2026) y usado por la tinta, el desenfoque y la luz de estudio:
// su profundidad, su punto en el mundo, su distancia a la cámara y el rayo de la cámara que pasa por él.
vec4 ray0; vec3 p0; float d0; float dep0;
void here() {
  dep0 = texture2D(depthMap, vUv).x;
  ray0 = toWorld * vec4(vUv * 2. - 1., 0., 1.);
  if (dep0 >= 1.) { p0 = eye + vec3(0., 0., 1000.); d0 = 1000.; return; }
  vec4 q = ray0 + toWorld[2] * (dep0 * 2. - 1.);
  p0 = q.xyz / q.w; d0 = length(p0 - eye);
}
float contact(vec2 p) {
  vec2 sole = vec2(abs(p.x) - 0.145, p.y);
  float nearFoot = max(0., 1. - dot(sole * vec2(23., 13.), sole));
  vec2 q = p + vec2(0.13, 0.08);
  float body = max(0., 1. - dot(q * vec2(1.42, 3.75), q));
  return 0.48 * nearFoot * nearFoot + 0.38 * body * body;
}
// más ancho que hondo mirado desde donde está la cámara (1-1-2027: con ella de lado, al revés). Con la w en negativo, ese óvalo sigue hasta el siguiente: la sombra larga de quien está tumbado
vec2 facing(vec2 d) { return vec2(d.x * spotAxis.x - d.y * spotAxis.y, (d.x * spotAxis.y + d.y * spotAxis.x) / 0.6); }
float ovals(vec3 p) {
  float a = 0., w0 = 0.; vec2 q0 = vec2(0.);
  for (int i = 0; i < ${SPOTS_N}; i++) { float w = abs(spots[i].w); if (w <= 0.) break; if (abs(p.y - spots[i].y) > 0.05) { w0 = 0.; continue; }
    vec2 q = facing(p.xz - spots[i].xz); float r = length(q) / w, e = (0.003 + 0.0012 * d0) / w;
    if (w0 > 0.) { vec2 ab = q0 - q; float h = clamp(dot(q0, ab) / max(1e-5, dot(ab, ab)), 0., 1.); r = min(r, length(q0 - ab * h) / mix(w0, w, h)); }
    a = max(a, 1. - smoothstep(1. - e, 1. + e, r)); w0 = spots[i].w < 0. ? w : 0.; q0 = q; }
  return a;
}
// (con focusD enorme, todo es la historia: el mapa de Ohio o el corte de la Tierra) lo de detrás, un tono por debajo de los personajes: menos vivo y algo más claro, para que se despeguen sin rodearlos de nada
vec3 calmer(vec3 c, vec3 p) {
  if (id0 > 1.5 || id0 > 0.5 && id0 < 1.) return c;
  float k = focusD > 60. ? 0. : abs(p.y) < 0.05 ? 0.55 : smoothstep(focusD + 0.35, focusD + 1.5, d0), l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  return mix(mix(c, vec3(l), calm.x * k), roomLimits.w > 0. ? vec3(0.82, 0.8, 0.77) : haze, calm.y * k);   // hacia el blanco de la pared o el del horizonte: hacia un gris quedaba sucio
}
vec3 spill(vec3 p, vec4 bulb, vec3 tint) {
  vec3 v = p - bulb.xyz;
  float falloff = max(0., 1. - dot(v, v) * bulb.w);
  return tint * falloff * falloff;
}
vec3 studio(vec3 rgb) {
  // fiesta o concierto: se apaga el sitio, no la gente (27-12-2026: era un velo morado delante de la camara y las caras salian marrones); las luces encendidas, tampoco
  if (dusk > 0. && !(id0 > 0.5 && id0 < 1.)) rgb = mix(rgb, vec3(0.026, 0.014, 0.075), dusk * (id0 > 1.99 ? 0. : id0 > 1.49 ? 0.4 : 1.));
  if (dep0 >= 1.) return rgb;
  vec3 p = p0;
  vec3 lit = rgb;
  if (roomLimits.w > 0.) {
    // Caída junto a rodapiés y techo. Fuera de una ventana no hay rincón.
    float edge = min(roomLimits.z - abs(p.x), min(p.z - roomLimits.x, roomLimits.y - p.z));
    float height = min(p.y, roomLimits.w - p.y);
    float corner = 1. - smoothstep(0., 0.78, max(edge, height));
    float back = 1. - smoothstep(0.1, 2.3, edge);
    vec3 bounced = spill(p, bulbs[0], colors[0]) + spill(p, bulbs[1], colors[1]);
    float key = 1. - smoothstep(0.1, 3.6, length(p.xz - vec2(0., 0.65)));
    float room = smoothstep(-0.2, 0., edge) * smoothstep(-0.2, 0., height);
    // 24-12-2026: el resto de la sala iba a un 74 % y azulado, y las paredes claras salían de un gris sucio (la oficina color crema se veía
    // cemento). El protagonista sigue llevando la luz buena; la sala conserva su color y solo baja un poco en los rincones.
    vec3 light = mix(vec3(0.99, 0.985, 1.0), vec3(1.25, 1.17, 1.08), key);
    lit *= tidy > 0.5 ? mix(vec3(1.), vec3(1.12, 1.085, 1.04), room) : mix(vec3(1.), light * (1. - 0.26 * corner - 0.05 * back), room);
    // Las letras luminosas y el fondo negro de un cartel conservan su contraste.
    float albedo = dot(rgb, vec3(0.22, 0.7, 0.08));
    float receive = smoothstep(0.004, 0.046, albedo) * (1. - smoothstep(0.42, 0.92, albedo));
    lit += bounced * (0.18 + 0.55 * rgb) * (receive * room);
  } else {
    // Perspectiva aérea gradual. El color procede del horizonte del lugar.
    float farSet = smoothstep(9., 46., d0) * step(d0, 228.);
    lit = mix(rgb * vec3(1.075, 1.035, 1.), haze, 0.19 * farSet);
  }
  if (tidy > 0.5) { lit = calmer(lit, p); if (id0 < 1.5) lit *= mix(vec3(1.), vec3(0.62, 0.62, 0.74), ovals(p)); }
  else if (abs(p.y) < 0.06) {
    float a = max(contact(p.xz - marks[0]), max(contact(p.xz - marks[1]), contact(p.xz - marks[2])));
    lit *= 1. - a * (1. - smoothstep(0.018, 0.06, abs(p.y)));
  }
  // Hombro suave para conservar color en las altas luces y los letreros.
  vec3 over = max(vec3(0.), lit - 0.85);
  return lit - over + over / (1. + 5. * over);
}`;
