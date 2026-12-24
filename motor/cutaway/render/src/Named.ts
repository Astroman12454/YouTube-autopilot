/** LO QUE NOMBRA EL TITULAR, EN EL PLANO (24-12-2026, vídeo de Papá Noel visto entero: «THE REINDEER LOOK AT YOU» y del reno solo se veía media oreja
 *  en el borde). Los sitios llevan la pieza de la que se habla, pero el plano vertical solo enseña unos 4 m del fondo y el plan de planos no sabe
 *  qué se está diciendo. Aquí se busca qué pieza del sitio nombra el beat y desde dónde se la ve con él delante: si en el plano que tocaba no se
 *  ve, la cámara se coloca un poco más a un lado (`SIDE_STEPS`). Función pura del sitio y del texto: siempre sale lo mismo. */
import * as THREE from "three";

export type Piece = { kind: string; box: THREE.Box3; own: boolean; obj?: THREE.Object3D; face?: THREE.Vector3 };   // own: la puso el sitio (no el relleno); face: dónde tiene la cara
/** Palabras del guion que son esa pieza con otro nombre. */
const SAME: Record<string, string[]> = {
  couch: ["sofa"], sofa: ["couch"], present: ["gift", "heap"], gift: ["heap"], santa: ["santa"], fridge: ["fridge", "refrigerator"], refrigerator: ["fridge"], tv: ["tv", "screen"], television: ["tv"], screen: ["tv", "screen", "jumbotron"], cop: ["police"], police: ["police", "cop"],
  oven: ["stove", "oven", "kitchen"], stove: ["kitchen", "oven"], microwave: ["popcorn"], kitchen: ["kitchen"], sink: ["sink", "kitchen"], toilet: ["toilet", "loo"], bathroom: ["toilet", "sink", "bathtub"], tub: ["bathtub"], fireplace: ["fireplace"], chimney: ["fireplace", "chimney"], truck: ["truck", "van", "pickup"], van: ["van"], taxi: ["taxi"], cab: ["taxi"],
  bus: ["bus"], plane: ["jet", "plane"], jet: ["jet"], helicopter: ["chopper"], chopper: ["chopper"], ship: ["warship", "boat"], boat: ["boat", "canoe", "airboat"], pool: ["pool", "water"], ocean: ["water"], sea: ["water"], tree: ["tree", "pine"], snowman: ["snowman"], printer: ["printer"], copier: ["copier"], desk: ["desk"], computer: ["desk", "pc"],
  register: ["counter", "register"], counter: ["counter"], menu: ["menu"], cake: ["cake"], cookie: ["cookie", "heap"], package: ["heap", "box"], laundry: ["dryer", "washer", "heap"], dryer: ["dryer"], washer: ["washer"], bull: ["bull"], cow: ["cow"], moose: ["moose"], deer: ["reindeer"], reindeer: ["reindeer"], sleigh: ["sleigh"], shark: ["shark"], gator: ["gator"], alligator: ["gator"],
  statue: ["statue"], grave: ["gravestone"], tent: ["tent"], stage: ["stage"], mirror: ["mirror"], door: ["door", "revolving"], elevator: ["elevator"], vending: ["vending"], piano: ["piano"], bed: ["bed"], mattress: ["bed"], crib: ["crib"], treadmill: ["treadmill"], grill: ["grill", "smoker"], turkey: ["turkey"], ham: ["ham"], fruitcake: ["fruitcake"], mayor: ["mayor", "statue"], house: ["house"], home: ["house"], barn: ["barn"], rocket: ["rocket"], ladder: ["ladder"], drone: ["drone"], mailbox: ["mailbox"] };
/** Trozos de nombre que no dicen nada por sí solos («mega_gift» es un regalo; «sign_post», un cartel cualquiera). */
const DULL = new Set(["big", "mega", "giant", "guy", "pal", "stand", "set", "post", "sign", "rack", "stack", "pile", "wall", "case", "one", "run", "wheel", "figure", "haze", "rows", "line", "lines", "lights", "light", "small", "open", "sky", "show", "block", "store", "studio", "float", "holiday", "family", "contest", "sale", "candle"]);
const one = (w: string) => (w.length > 4 && w.endsWith("ies") ? w.slice(0, -3) + "y" : w.length > 4 && /(s|x|ch|sh)es$/.test(w) ? w.slice(0, -2) : w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w);
export const wordsIn = (text: string) => [...new Set(text.toLowerCase().replace(/[^a-z ]/g, " ").split(/\s+/).filter((w) => w.length > 1).map(one))];
/** Piezas del sitio que nombra el texto (las que puso el sitio; el relleno no cuenta). */
export function namedPieces(list: Piece[], text: string): Piece[] {
  const words = wordsIn(text); if (!words.length) return [];
  return list.filter((p) => { if (!p.own) return false; const tk = p.kind.split("_").map(one); return words.some((w) => (tk.includes(w) && !DULL.has(w)) || (SAME[w] ?? []).some((q) => tk.includes(q))); });
}

export type Body = { u: number; half: number; top: number; low: number; z: number };   // silueta del personaje en pantalla
const P = new THREE.Vector3(), RAY = new THREE.Ray(), HIT = new THREE.Vector3();
/** Cuánto se ve de una pieza (0–1): dentro del cuadro, por debajo del titular y sin nadie ni nada delante. Una pieza enorme cuenta como vista con un
 *  buen trozo; una diminuta al fondo, no. */
export function howSeen(p: Piece, cam: THREE.PerspectiveCamera, me: Body[], all: Piece[], zoom = 1, titleV = 0.3): number {
  // en el corte de relleno la imagen se acerca (Framing.punchIn, con la coronilla fija): lo de los lados se sale
  const cx = me.reduce((a, m) => a + m.u, 0) / Math.max(1, me.length), cy = Math.max(...me.map((m) => m.top), -9), zu = (u: number) => zoom * u + (1 - zoom) * cx, zv = (v: number) => zoom * v + (1 - zoom) * cy;
  const b = p.box, eye = cam.position; let u0 = 9, u1 = -9, v0 = 9, v1 = -9;
  for (let i = 0; i < 8; i++) { P.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).project(cam); if (P.z > 1) return 0; P.set(zu(P.x), zv(P.y), 0); u0 = Math.min(u0, P.x); u1 = Math.max(u1, P.x); v0 = Math.min(v0, P.y); v1 = Math.max(v1, P.y); }
  const area = (u1 - u0) * (v1 - v0); if (area < 0.012) return 0; const mid = b.max.z - 0.25 * (b.max.z - b.min.z), N = 8; let ok = 0;
  const near = all.filter((q) => q !== p && q.box.max.z > b.min.z && !q.box.isEmpty());
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x = b.min.x + ((i + 0.5) / N) * (b.max.x - b.min.x), y = b.min.y + ((j + 0.5) / N) * (b.max.y - b.min.y); P.set(x, y, mid).project(cam); P.set(zu(P.x), zv(P.y), 0);
    if (Math.abs(P.x) > 0.96 || P.y > titleV || P.y < -0.62) continue; if (me.some((m) => mid < m.z && Math.abs(P.x - zu(m.u)) < m.half * zoom && P.y < zv(m.top) && P.y > zv(m.low))) continue;
    RAY.origin.copy(eye); RAY.direction.set(x, y, mid).sub(eye); const L = RAY.direction.length(); RAY.direction.normalize(); if (near.some((q) => RAY.intersectBox(q.box, HIT) && HIT.distanceTo(eye) < L - 0.15 && !q.box.containsPoint(eye))) continue; ok++; }
  // a quien tiene cara se le tiene que ver la cara: del reno se veía el cuerpo y la cabeza quedaba detrás del gorro (24-12-2026)
  let hidden = 1; if (p.face) { P.copy(p.face).project(cam); P.set(zu(P.x), zv(P.y), 0); if (Math.abs(P.x) > 0.9 || P.y > titleV + 0.02 || me.some((m) => p.face!.z < m.z && Math.abs(P.x - zu(m.u)) < m.half * zoom + 0.06 && P.y < zv(m.top) + 0.08 && P.y > zv(m.low))) hidden = 0.4; }
  return hidden * Math.min(1, ((ok / (N * N)) * area) / Math.min(area * 0.7, 0.55)) * Math.min(1, area / 0.05);   // entera o casi (del reno asomaba medio cuerpo, sin la cabeza, y contaba como visto)
}
