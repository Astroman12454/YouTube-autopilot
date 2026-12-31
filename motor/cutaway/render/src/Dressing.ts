/** Relleno automático de escenarios (19-12-2026, Luis: «hay escenarios muy vacíos, mejóralo todo»).
 *  Tras montar un sitio del kit, mira cuánto hay en la franja que se ve detrás del protagonista y, si está pobre, añade piezas del
 *  tema del sitio (por palabras de su nombre y descripción) y figurantes haciendo lo que se hace allí. Cada pieza se prueba y se quita
 *  si choca con otra, se sale de la sala o queda delante del personaje: las normas comunes (nada flota, nada atraviesa, escala real)
 *  las sigue comprobando `camera()` como siempre. En interiores pone además una alfombra o marcas en el suelo de delante (plana: no tapa).
 *  Determinista (semilla = nombre del sitio). El sitio puede pedir `"dress": false` para quedarse como está. */
import * as THREE from "three";
import { drawPoster, nextPoster, plainWords, posterTheme } from "./Art";
import { groundGrid, groundKind } from "./Ground";
import { repaintable } from "./Sharp";
import { has } from "./upgrades";
import { fine } from "./Hd";
import { roomText, sidePicture, wallLife, wallView } from "./WallLife";
import { sameSpot, SEABED } from "./Same";

type O = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
type Theme = { keys: RegExp; props: string[]; figs: O[]; rug?: string[] | null; in?: boolean };   // in: solo en interiores

const isLaw = (text: string) => /courtroom|courthouse|courtclerk|\bjudge bench|\bjury\b/i.test(text);

const HOME_RUG = ["#7a3a5a", "#e8c8a0"], OFFICE_FIGS: O[] = [{ sit: true }, { act: "drink" }, { dress: true }, { phone: true }];
const THEMES: Theme[] = [
  // lo que el sitio ES manda sobre las palabras sueltas de su descripción (24-12-2026)
  { keys: /^(?!.*\blake\b).*\b(living room|bedroom|apartment)\b/i, props: ["plant", "armchair", "bookshelf", "plant"], figs: [{}], rug: HOME_RUG, in: true },
  // hoja con los 349 interiores (25-12-2026): estantes de refrescos en la barbería y en la tienda de móviles, un árbol dentro del asador, bocas de incendio en Wall Street, una librería en el ascensor
  { keys: /\bbbq\b|barbecue|smokehouse/i, props: ["table", "plant", "bench", "table"], figs: [{ sit: true, act: "eat" }, { act: "drink" }, { cap: true, act: "eat" }, { phone: true }], rug: null, in: true },
  { keys: /wall street|trading floor|stock exchange/i, props: ["desk_pc", "plant", "water_cooler", "desk_pc"], figs: [{ phone: true, dress: true }, { dress: true }, { sit: true }], rug: null, in: true },
  { keys: /\belevator (with|where|car)\b|inside (a|an|the) [a-z ]*elevator|jammed [a-z ]*elevator/i, props: ["plant"], figs: [{ phone: true }, { dress: true }, {}, { dress: true, phone: true }], rug: null, in: true },
  { keys: /barber|tattoo|\b(tech|phone|pawn|mattress|donut|comic book|video game|jewelry|thrift) (store|shop|parlor)\b|pawnshop/i, props: ["plant", "bench", "plant"], figs: [{ phone: true }, {}, { dress: true }], rug: null, in: true },
  { keys: /courtroom|courthouse|\bjudge bench|\bjury\b/i, props: ["bench", "plant", "bookshelf", "bench"], figs: [{ sit: true }, { dress: true }, { sit: true, dress: true }, {}], rug: ["#6a1a2a", "#e8c07a"], in: true },
  { keys: /police station|\bjail\b|precinct/i, props: ["bench", "plant", "water_cooler", "desk_pc"], figs: [{ sit: true }, {}, { phone: true }], rug: null, in: true },
  { keys: /\bclassroom|\bdaycare|kindergarten|lecture hall/i, props: ["school_desk", "bookshelf", "plant", "school_desk"], figs: [{ sit: true, act: "read" }, { dress: true }, { sit: true }], rug: ["#2a4a8a", "#f2c84a"], in: true },
  { keys: /\boffice\b.*\bparty\b|\bparty\b.*\boffice\b|office (white elephant|holiday)/i, props: ["plant", "water_cooler", "desk_pc", "plant"], figs: [{ act: "drink" }, { dress: true, act: "drink" }, { phone: true }, {}], rug: ["#3a4a6a", "#8aa0c8"], in: true },
  { keys: /\bdiner\b|\bpizza|\bbuffet\b|\bbistro\b/i, props: ["table", "plant", "chair", "table"], figs: [{ sit: true, act: "eat" }, { dress: true, act: "drink" }, { sit: true, act: "drink" }, { phone: true }], rug: null, in: true },
  { keys: /emergency room|\bpharmacy\b|blood donation|\bmedical\b|orthodontist|\bdental\b|\bdentist\b/i, props: ["plant", "water_cooler", "bench"], figs: [{ sit: true, act: "read" }, { dress: true }, { sit: true }], rug: ["#2a8a7a", "#bfe8e0"], in: true },
  { keys: /\bzoo\b/i, props: ["tree", "bush", "rock", "park_bench", "pine"], figs: [{ phone: true }, {}, { cap: true }], rug: null },
  // sitios de la calle con lo suyo ya a la vista (24-12-2026): poco relleno y del tema
  { keys: /skate ?park|\bskate\b/i, props: ["cone", "bench"], figs: [{ cap: true }, { phone: true }, { cap: true }], rug: null },
  { keys: /\bgolf\b/i, props: ["bush", "bush", "park_bench"], figs: [{ cap: true }, {}, { cap: true }], rug: null },
  { keys: /\b(farm|barn|ranch|rodeo|corn maze|pumpkins?)\b/i, props: ["hay", "pumpkins", "hay"], figs: [{ cap: true }, {}], rug: null },
  { keys: /\b(protest|parade)\b/i, props: ["lamp", "hydrant"], figs: [{ phone: true }, { cap: true }, {}], rug: null },
  { keys: /christmas trees?\b.*\b(sale|stand|farm)|trees? for sale/i, props: ["pine", "pine", "xmas_tree"], figs: [{ cap: true }, { phone: true }, {}], rug: null },
  // aparcamientos (21-12-2026: el del centro comercial caía en «tienda» y el del estadio en «pasillo del estadio»: casi vacíos)
  { keys: /roof ?top|\broof\b/i, props: ["ac_unit", "plant", "roof_vent", "plant"], figs: [{ phone: true }, { act: "drink" }, {}], rug: null },   // en una azotea no hay bocas de incendio ni buzones (25-12-2026)
  { keys: /parking|\blot\b|tailgate|drive-?in/i, props: ["car", "shopping_cart", "car", "lamp", "cone", "car", "trash_can"], figs: [{ phone: true }, { act: "drink" }, {}, { cap: true }], rug: null },
  { keys: /\b(bar|pub|beer|saloon|tavern|lounge|wine|cocktails?)s?\b/i, props: ["stool", "table", "plant", "stool", "bench"], figs: [{ act: "drink" }, { sit: true, act: "drink" }, { dress: true, act: "drink" }, { phone: true }], rug: null },
  { keys: /club|disco|\brave\b|\bdance|party|\bprom\b|promgym/i, props: ["speaker", "plant", "velvet_rope", "speaker"], figs: [{ act: "drink" }, { dress: true, act: "drink" }, {}, { phone: true }], rug: null },
  { keys: /desert|canyon|dune|mesa/i, props: ["cactus", "rock", "cactus", "rock", "cactus"], figs: [{ cap: true }], rug: null },
  { keys: /construction|building site|work site|roadwork/i, props: ["cone", "barrier", "girders", "porta_potty", "cone"], figs: [{ cap: true, capC: "#f2c21a" }, { cap: true, capC: "#f2c21a" }], rug: null },
  { keys: /goalposts|yard lines|football field|soccer field|baseball diamond|\bend ?zone\b/i, props: ["bench", "cooler", "cone", "bench"], figs: [{ cap: true }, { cap: true }], rug: null },   // el césped, antes que el pasillo del estadio: en medio del campo salía una maceta (26-12-2026)
  { keys: /concourse|stadium|arena|ballpark|food hall|\bsection \d/i, props: ["trash_can", "vending", "plant", "trash_can"], figs: [{ phone: true }, { act: "eat" }, { ketchup: true }, { dress: true, act: "drink" }], rug: null },
  { keys: /basement|garage|attic|storage/i, props: ["case_stack", "plant", "armchair", "tire_stack"], figs: [{}], rug: ["#7a4a3a", "#c89a6a"] },
  { keys: /\balley\b|back street|dumpster/i, props: ["trash_bags", "trash_can", "cone"], figs: [{ phone: true }], rug: null },
  { keys: /convention|comic|\bexpo\b|\bcon\b|\bbooths?\b|\bfair\b|countyfair|themepark/i, props: ["stall", "display_case", "plant", "stall"], figs: [{ phone: true }, { dress: true }, {}, { cap: true }], rug: ["#2a3a8a", "#ffd23a"] },
  { keys: /baseball|field|football|soccer|pitch/i, props: ["bench", "cooler", "cone", "bench"], figs: [{ cap: true }, { cap: true }], rug: null },
  { keys: /\b(arcade|gamer|gaming)\b/i, props: ["arcade", "arcade", "vending", "plant"], figs: [{}, { cap: true }, {}], rug: ["#3a1a6a", "#35e0ff"] },
  { keys: /backstage|\bstudio\b|tvstudio|\btv (news|game|courtroom|infomercial)|infomercial|newsroom|soundstage/i, props: ["road_case", "rack", "mic_stand", "studio_light", "road_case"], figs: [{ phone: true }, {}], rug: null },
  { keys: /cinema|theater|theatre|movie/i, props: ["plant", "ticket_booth", "trash_can"], figs: [{ dress: true }, {}, {}], rug: ["#8a1a24", "#f2c84a"] },
  { keys: /\b(camp|campsite|forest|woods|lake|park|picnic)\b/i, props: ["tree", "bush", "logs", "rock", "pine"], figs: [{ cap: true }, {}], rug: null },
  { keys: /beach|boardwalk|\bpier\b|\bshore|\bcoast\b|spring break/i, props: ["umbrella", "towel", "cooler", "palm", "lounger"], figs: [{}, { dress: true }, { cap: true }], rug: null },
  { keys: /casino|vegas|slot/i, props: ["slot_machine", "slot_machine", "plant", "stool"], figs: [{ dress: true }, {}, { phone: true }], rug: ["#6a1424", "#f2c84a"] },
  { keys: /\b(basketball|gym|fitness|crossfit|tennis court|volleyball court)\b/i, props: ["bench", "cooler", "weight_bench", "water_cooler"], figs: [{}, { cap: true }], rug: null },
  { keys: /\b(bus|street|city|sidewalk|town|downtown|square|plaza|suburb)\b/i, props: ["lamp", "trash_can", "hydrant", "mailbox", "park_bench", "tree"], figs: [{ phone: true }, {}, { dress: true }], rug: null },
  { keys: /cemetery|graveyard|funeral/i, props: ["gravestone", "gravestone", "tree", "gravestone", "bush"], figs: [{ dress: true }, {}], rug: null },
  { keys: /church|chapel|wedding/i, props: ["pew", "plant", "pew", "plant"], figs: [{ dress: true }, {}, { dress: true }], rug: ["#a01a2a", "#f2e2b0"] },
  { keys: /\b(office|cubicle|corporate|hr|accounting|accountants?|meeting|boardroom|desks?)\b/i, props: ["plant", "water_cooler", "desk_pc", "bookshelf"], figs: [{ sit: true }, { act: "drink" }, { dress: true }, { phone: true }], rug: ["#3a4a6a", "#8aa0c8"] },
  { keys: /kitchen|restaurant|diner|bistro|cafe|café|bakery|fast ?food|burger|pizza|taco|nacho/i, props: ["table", "plant", "chair", "table"], figs: [{ sit: true, act: "eat" }, { dress: true, act: "drink" }, { sit: true, act: "drink" }, { phone: true }], rug: null },
  { keys: /store|shop|\bmall|market|costco|warehouse|black friday|aisle/i, props: ["store_shelf", "shopping_cart", "plant", "store_shelf"], figs: [{ phone: true }, {}, { dress: true }], rug: null },
  { keys: /hospital|clinic|dentist|doctor/i, props: ["plant", "water_cooler", "bench"], figs: [{ sit: true, act: "read" }, { dress: true }, { sit: true }], rug: ["#2a8a7a", "#bfe8e0"] },
  { keys: /school|class|college|graduat/i, props: ["school_desk", "bookshelf", "plant", "school_desk"], figs: [{ sit: true, act: "read" }, { dress: true }, { sit: true }], rug: ["#2a4a8a", "#f2c84a"] },
  { keys: /hotel|lobby|reception/i, props: ["plant", "armchair", "luggage_cart", "bench"], figs: [{ phone: true }, { dress: true }], rug: ["#6a1a2a", "#e8c07a"] },
  { keys: /\b(home|house|living|bedroom|apartment|den)\b/i, props: ["plant", "armchair", "bookshelf", "plant"], figs: [{}], rug: ["#7a3a5a", "#e8c8a0"] },
  { keys: /farm|barn|ranch|rodeo/i, props: ["hay", "hay", "fence", "tree"], figs: [{ cap: true }], rug: null },
];
const GENERIC_IN: Theme = { keys: /./, props: ["plant", "bench", "plant", "water_cooler"], figs: [{}, { phone: true }, { act: "drink" }, { sit: true, act: "read" }], rug: null };
const GENERIC_OUT: Theme = { keys: /./, props: ["tree", "bush", "lamp", "park_bench", "trash_can"], figs: [{}, { phone: true }, { act: "drink" }, { act: "eat" }], rug: null };

export const rnd = (i: number) => { const v = Math.sin(i * 91.7 + 17.3) * 43758.5453; return v - Math.floor(v); };
const seedOf = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

/** Caja de todo lo que ya hay (sólidos marcados con `kind`), sin suelos ni planos. */
function solidBoxes(root: THREE.Object3D): THREE.Box3[] {
  const out: THREE.Box3[] = [];
  root.updateMatrixWorld(true);
  root.traverse((o) => { if (o.userData.kind && o.userData.kind !== "crowd") { const b = new THREE.Box3().setFromObject(o); if (!b.isEmpty()) out.push(o.userData.kind === "mascot" ? b.expandByScalar(0.4) : b); } });   // las mascotas gesticulan: con aire alrededor
  root.traverse((o) => { if (o.userData.kind === "crowd") { const b = new THREE.Box3().setFromObject(o); if (!b.isEmpty()) out.push(b); } });
  return out;
}

/** ALFOMBRA (rehecha el 24-12-2026). Era un lienzo de 256 puntos estirado a 4,6 m —borroso en primer término— con tres círculos, y todas
 *  las casas tenían la misma, morada. Ahora: tres modelos (con cenefa y medallón, de zigzag, a franjas), flecos en los lados cortos y
 *  cinco juegos de color; el del tema del sitio, si lo trae, manda en uno de cada dos. */
const RUGS = [["#7a3a5a", "#f0dcb4", "#d8625a"], ["#2f5f8a", "#f2e6c8", "#e0a03a"], ["#9a342e", "#f2dcae", "#2f6a5a"], ["#3a6a4a", "#f2e6c8", "#cf5a3a"], ["#54448a", "#f0e2d0", "#ee8f5c"]];
/** LA ALFOMBRA, DE FONDO (31-12-2026): zigzags crema y naranja sobre morado, a todo color y a los pies de los personajes, eran lo que más se veía del plano. El dibujo se queda, tono sobre tono y con algo del color del suelo. */
export function calmRug([p0, p1, p2]: string[], floor: number): string[] {
  if (!has("clean_frame")) return [p0, p1, p2]; const C = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)), F = [floor >> 16, (floor >> 8) & 255, floor & 255], mix = (a: number[], b: number[], k: number) => a.map((v, i) => v + (b[i] - v) * k), gray = (a: number[], k: number) => { const g = 0.3 * a[0] + 0.59 * a[1] + 0.11 * a[2]; return a.map((v) => v + (g - v) * k); }, hex = (a: number[]) => "#" + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
  const b = mix(gray(C(p0), 0.22), F, 0.1); return [hex(b), hex(mix(gray(C(p1), 0.15), b, 0.56)), hex(mix(gray(C(p2), 0.15), b, 0.5))];
}
function rug(A: O, k: O, cols: string[] | null, x: number, z: number, w: number, d: number, seed = 0, floor = 0x8a5a34) {
  // el juego de color, el primero que no se confunda con el suelo
  const dist = (a: string) => { const n = parseInt(a.slice(1), 16); return Math.hypot((n >> 16) - (floor >> 16), ((n >> 8) & 255) - ((floor >> 8) & 255), (n & 255) - (floor & 255)); };
  const own = cols && seed % 2 ? [cols[0], cols[1], cols[2] ?? "#d8625a"] : null, k0 = Math.floor(seed / 2), pal = own ?? RUGS.map((_, i) => RUGS[(k0 + i) % RUGS.length]).find((q) => dist(q[0]) > 70) ?? RUGS[1], F = 0.13, U = 210, W2 = Math.round((w + 2 * F) * U), H2 = Math.round(d * U);
  const m = canvasMesh(A, w + 2 * F, d, (c) => {
    c.clearRect(0, 0, W2, H2); const f = F * U, a = f, b = W2 - f, wi = b - a, [p0, p1, p2] = calmRug(pal, floor);
    c.strokeStyle = p1; c.lineWidth = 3.2; for (let y = 6; y < H2; y += 9) for (const [x0, x1] of [[a + 2, 4], [b - 2, W2 - 4]]) { c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y + (rnd(y + x0) - 0.5) * 7); c.stroke(); }   // flecos
    c.fillStyle = p0; c.fillRect(a, 0, wi, H2);
    const band = (o: number, t: number, col: string) => { c.strokeStyle = col; c.lineWidth = t; c.strokeRect(a + o + t / 2, o + t / 2, wi - 2 * o - t, H2 - 2 * o - t); };
    const rombo = (cx: number, cy: number, rx: number, ry: number, col: string) => { c.fillStyle = col; c.beginPath(); c.moveTo(cx - rx, cy); c.lineTo(cx, cy - ry); c.lineTo(cx + rx, cy); c.lineTo(cx, cy + ry); c.fill(); };
    const kind = Math.floor(seed / 3) % 3, mx = a + wi / 2, my = H2 / 2;
    if (kind === 0) {   // cenefa de rombos y medallón
      band(14, 9, p1); band(74, 6, p1);
      const N = Math.round((wi - 130) / 46), M = Math.round((H2 - 130) / 46);
      for (let i = 0; i <= N; i++) for (const y of [48, H2 - 48]) rombo(a + 65 + (i * (wi - 130)) / N, y, 13, 13, i % 2 ? p2 : p1);
      for (let i = 0; i <= M; i++) for (const xx of [a + 48, b - 48]) rombo(xx, 65 + (i * (H2 - 130)) / M, 13, 13, i % 2 ? p2 : p1);
      [[0.33, p1], [0.285, p0], [0.25, p2], [0.17, p1], [0.11, p0]].forEach(([r, col]) => rombo(mx, my, wi * (r as number), H2 * (r as number) * 1.12, col as string));
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) { rombo(mx + sx * wi * 0.33, my + sy * H2 * 0.27, 40, 32, p1); rombo(mx + sx * wi * 0.33, my + sy * H2 * 0.27, 24, 19, p2); }
    } else if (kind === 1) {   // zigzag
      const n = 7, h = H2 / n, st = wi / 10;
      for (let j = -1; j <= n; j++) { c.strokeStyle = [p1, p2, p0][(j + 3) % 3]; c.lineWidth = h * 0.42; c.lineJoin = "miter"; c.beginPath(); for (let i = -1; i <= 11; i++) { const X = Math.max(a, Math.min(b, a + i * st)), Y = (j + 0.5) * h + (i % 2 ? -h * 0.34 : h * 0.34); if (i < 0) c.moveTo(X, Y); else c.lineTo(X, Y); } c.stroke(); }
      band(0, 16, p0); band(16, 5, p1);
    } else {   // franjas anchas y finas
      const T = [0, 0.05, 0.075, 0.15, 0.165, 0.18, 0.27, 0.295, 0.375, 0.39], col = [p1, p0, p2, p0, p1, p0, p2, p0, p1, p0];
      T.forEach((t0, i) => { const t1 = T[i + 1] ?? 0.5; c.fillStyle = col[i]; c.fillRect(a + t0 * wi, 0, (t1 - t0) * wi + 1, H2); c.fillRect(b - t1 * wi - 1, 0, (t1 - t0) * wi + 1, H2); });
      for (let i = 0, n = Math.round(H2 / 44); i < n; i++) for (const [u, r, col] of [[0.225, 13, p1], [0.775, 13, p1], [0.335, 19, i % 2 ? p2 : p1], [0.665, 19, i % 2 ? p2 : p1]] as [number, number, string][]) rombo(a + u * wi, (i + 0.5) * (H2 / n), r, r + 1, col);   // el centro, liso: ahí van los pies
      band(0, 7, p0);
    }
    for (let i = 0; i < 900; i++) { c.fillStyle = i % 2 ? "rgba(0,0,0,.05)" : "rgba(255,255,255,.07)"; c.fillRect(a + rnd(i) * wi, rnd(i + 0.5) * H2, 9, 2); }   // trama
  }, W2, H2);
  m.rotation.x = -Math.PI / 2; m.position.set(x, 0.012, z); m.receiveShadow = true; m.userData.plane = true; m.name = "alfombra"; k.s.add(m);
}

function canvasMesh(A: O, w: number, d: number, draw: (c: CanvasRenderingContext2D) => void, px = 256, py = 256) {
  const cv = document.createElement("canvas"); cv.width = px; cv.height = py; if (Math.max(px, py) < 700) fine(cv); draw(cv.getContext("2d")!);
  const tex = repaintable(new A.THREE.CanvasTexture(cv), px, py, draw); tex.colorSpace = A.THREE.SRGBColorSpace;
  return new A.THREE.Mesh(groundGrid(w, d), new A.THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, transparent: true }));
}

/** Sol que entra por la ventana y se dibuja en el suelo, con la cruz del marco (24-12-2026): el sitio con ventanas lo lleva de día; de noche o
 *  con tormenta se quita (`userData.deDia`, Atmos). Es luz (suma), así que respeta el color de la madera o la baldosa. */
function sunPatch(A: O, k: O, stand: number, seed: number) {
  const side = seed % 2 ? 1 : -1, P = (u: number, v: number) => [side * (0.42 + 0.92 * u + 0.4 * v), 0, stand + 0.45 + 1.9 * v], q: number[] = [], idx: number[] = [];   // u: ancho de la hoja; v: hacia la cámara
  for (const u of [0, 0.53]) for (const v of [0, 0.53]) { const n = q.length / 3; q.push(...P(u, v), ...P(u + 0.47, v), ...P(u + 0.47, v + 0.47), ...P(u, v + 0.47)); idx.push(n, n + 2, n + 1, n, n + 3, n + 2); }
  const geo = new A.THREE.BufferGeometry(); geo.setAttribute("position", new A.THREE.Float32BufferAttribute(q, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  // una sola malla con su propio material: así no se funde con el resto del sitio y se puede quitar de noche
  const m = new A.THREE.Mesh(geo, new A.THREE.MeshBasicMaterial({ color: 0xffdf9e, transparent: true, opacity: 0.17, blending: A.THREE.AdditiveBlending, depthWrite: false, side: A.THREE.DoubleSide }));
  m.position.y = 0.02; m.name = "sol_ventana"; m.userData.deDia = true; m.userData.plane = true; k.s.add(m);
}

/** Marcas pintadas en el suelo de los sitios GRANDES, según lo que son (25-12-2026): al almacén, al aeropuerto y al garaje les tocaba la misma pista con un círculo y
 *  un número dentro, y la tienda al por mayor parecía una cancha. Cancha: círculo central y línea de medio campo. Nave o garaje: pasillo amarillo de seguridad, juntas del
 *  hormigón y flecha. Terminal o estación: cenefa de baldosa oscura. Bolera: puntos y flechas de la zona de tiro. */
function floorMarks(A: O, k: O, stand: number, seed: number, text: string) {
  const W = 6.4, L = 14, K = 3, u = 256 / W, H = Math.round(L * u), Z = (z: number) => (z + 9.5) * u, X = (x: number) => (x + W / 2) * u;   // z: metros respecto a sus pies (+ = hacia la cámara)
  const kind = /bowling/i.test(text) ? "bolera" : /concourse|terminal|train station/i.test(text) ? "terminal" : /basketball|promgym|prom in the gym/i.test(text) ? "cancha" : /\bgym\b|crossfit/i.test(text) ? "goma" : "nave";
  const m = canvasMesh(A, W, L, (c) => {
    c.scale?.(K, K); c.clearRect(0, 0, 256, H);
    const line = (x0: number, z0: number, x1: number, z1: number, w: number, col: string) => { c.strokeStyle = col; c.lineWidth = w * u; c.beginPath(); c.moveTo(X(x0), Z(z0)); c.lineTo(X(x1), Z(z1)); c.stroke(); };
    const arrow = (x: number, z: number, s: number, col: string) => { c.fillStyle = col; c.beginPath(); ([[0, -1], [0.55, -0.25], [0.2, -0.25], [0.2, 1], [-0.2, 1], [-0.2, -0.25], [-0.55, -0.25]] as [number, number][]).forEach(([a, b], i) => (i ? c.lineTo(X(x + a * s), Z(z + b * s)) : c.moveTo(X(x + a * s), Z(z + b * s)))); c.fill(); };
    if (kind === "cancha") { const w = "rgba(255,255,255,.62)"; line(-3.2, -0.5, 3.2, -0.5, 0.1, w); c.strokeStyle = w; c.lineWidth = 0.1 * u; c.beginPath(); c.arc(X(0), Z(-0.5), 1.55 * u, 0, Math.PI * 2); c.stroke(); c.fillStyle = ["rgba(210,60,50,.22)", "rgba(50,110,210,.22)", "rgba(240,170,40,.24)"][seed % 3]; c.beginPath(); c.arc(X(0), Z(-0.5), 1.5 * u, 0, Math.PI * 2); c.fill(); }
    else if (kind === "terminal") for (const sd of [-1, 1]) { line(sd * 1.95, -9.5, sd * 1.95, 4.5, 0.34, "rgba(40,48,72,.42)"); line(sd * 1.95, -9.5, sd * 1.95, 4.5, 0.05, "rgba(255,255,255,.4)"); for (let z = -9; z < 4.4; z += 0.9) { c.fillStyle = "rgba(255,214,58,.62)"; c.beginPath(); c.moveTo(X(sd * 1.95), Z(z - 0.14)); c.lineTo(X(sd * 1.95 + 0.12), Z(z)); c.lineTo(X(sd * 1.95), Z(z + 0.14)); c.lineTo(X(sd * 1.95 - 0.12), Z(z)); c.fill(); } }
    else if (kind === "bolera") { for (const z of [0.9, 0.2]) for (let i = -3; i <= 3; i++) { c.fillStyle = "rgba(60,34,16,.6)"; c.beginPath(); c.arc(X(i * 0.42), Z(z), 0.05 * u, 0, Math.PI * 2); c.fill(); } for (let i = -3; i <= 3; i++) arrow(i * 0.42, -2 - (3 - Math.abs(i)) * 0.22, 0.16, "rgba(60,34,16,.55)"); }
    else if (kind === "goma") { for (let z = -9; z < 4.5; z += 1.2) line(-3.2, z, 3.2, z, 0.03, "rgba(10,12,20,.42)"); for (let x = -3; x < 3.2; x += 1.2) line(x, -9.5, x, 4.5, 0.03, "rgba(10,12,20,.42)");   // losetas de goma con motas de color
      if (!has("clean_frame")) for (let i = 0; i < 520; i++) { c.fillStyle = ["rgba(90,170,255,.5)", "rgba(255,255,255,.4)", "rgba(255,150,70,.45)"][i % 3]; c.fillRect(rnd(i + seed) * 256, rnd(i * 1.7 + 9) * H, 1.5, 1.1); } }
    else { for (let z = -9; z < 4.5; z += 2.7) line(-3.2, z, 3.2, z, 0.022, "rgba(30,34,48,.34)"); line(0.75, -9.5, 0.75, 4.5, 0.022, "rgba(30,34,48,.26)");
      for (const sd of [-1, 1]) { line(sd * 1.9, -9.5, sd * 1.9, 4.5, 0.15, "rgba(30,34,48,.3)"); line(sd * 1.9, -9.5, sd * 1.9, 4.5, 0.11, "rgba(255,206,48,.9)"); } arrow(-1.12, 1.35, 0.52, "rgba(255,255,255,.62)"); }
  }, 256 * K, H * K);
  m.rotation.x = -Math.PI / 2; m.position.set(0, 0.011, stand - 2.5); m.receiveShadow = true; m.userData.plane = true; m.name = "marcas"; k.s.add(m);
}

/** Huella de zapato en el suelo: suela y tacón (rx, ry en puntos de la calcomanía; `a` = hacia dónde anda). */
const footprint = (c: CanvasRenderingContext2D, x: number, y: number, u: number, a: number, col: string) => { c.save?.(); c.translate?.(x, y); c.rotate?.(a); c.fillStyle = col;
  c.beginPath(); c.ellipse(0, -0.055 * u, 0.052 * u, 0.092 * u, 0, 0, Math.PI * 2); c.fill(); c.beginPath(); c.ellipse(0, 0.105 * u, 0.04 * u, 0.045 * u, 0, 0, Math.PI * 2); c.fill(); c.restore?.(); };
/** Campo de fútbol americano: líneas de yardas de lado a lado, marcas cortas en el centro y los números, pintados en la hierba. */
function yardLines(A: O, k: O, stand: number) {
  const W = 9, L = 18, K = 3, u = 256 / W, H = Math.round(L * u), X = (x: number) => (x + W / 2) * u, Z = (z: number) => (z + 13) * u;
  const m = canvasMesh(A, W, L, (c) => { c.scale?.(K, K); c.clearRect(0, 0, 256, H); c.strokeStyle = "rgba(255,255,255,.9)"; c.fillStyle = "rgba(255,255,255,.9)"; const line = (x0: number, z0: number, x1: number, z1: number, w: number) => { c.lineWidth = w * u; c.beginPath(); c.moveTo(X(x0), Z(z0)); c.lineTo(X(x1), Z(z1)); c.stroke(); };
    for (let i = 0; i < 8; i++) { const z = 3.4 - i * 2.2; line(-4.5, z, 4.5, z, 0.11); for (let j = 1; j < 5; j++) for (const x of [-0.75, 0.75]) line(x - 0.12, z - j * 0.44, x + 0.12, z - j * 0.44, 0.06);
      if (i % 2) for (const sd of [-1, 1]) { c.save?.(); c.translate?.(X(sd * 1.75), Z(z - 0.05)); c.font = `800 ${0.95 * u}px Montserrat, Arial, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(String([50, 40, 30, 20][(i - 1) / 2]).split("").join(" "), 0, -0.62 * u); c.restore?.(); } } }, 256 * K, H * K);
  m.rotation.x = -Math.PI / 2; m.position.set(0, 0.014, stand - 4); m.receiveShadow = true; m.userData.plane = true; m.name = "yardas"; k.s.add(m);
}
/** Exterior: por dónde se pasa. En la hierba, un caminito de losas; en la arena, un rastro de huellas; en la tierra, rodadas de coche (24-12-2026:
 *  era una tira marrón que se cortaba en seco a los pies del protagonista, y salía también en azoteas, asfalto y playas). Va desde la cámara hasta el fondo. */
function groundDetail(A: O, k: O, stand: number, seed: number, kind: SurfaceKind, text = "") {
  if (kind !== "grass" && kind !== "sand" && kind !== "dirt" || SEABED.test(text)) return;   // en el fondo del lago no hay rodadas de coche
  const yards = kind === "grass" && /\bfootball\b|gridiron|end ?zone|touchdown/i.test(text); if (yards) { yardLines(A, k, stand); return; } if (kind === "grass" && /\b(golf|soccer|baseball|ball ?field|battlefield|race ?track|stadium|crop circle|swamp|jungle|prehistoric|dinosaur|corn ?field|maze|savanna|safari|river ?bank|lake ?shore|cliff|volcano|mountain|forest|woods|camp ?site)\b/i.test(text)) return;   // en un campo de juego no hay caminito de losas
  const W = 7, L = 16, K = 3, u = 256 / W, H = Math.round(L * u), R = (i: number) => rnd(seed * 3 + i * 7.77);
  const X = (z: number) => { const v = (z + 12) / 16; return 0.35 - 0.5 * v - 2.1 * v * v; };   // m: al fondo, detrás de él; delante, a su izquierda
  const m = canvasMesh(A, W, L, (c) => {
    c.scale?.(K, K); c.clearRect(0, 0, 256, H); const P = (z: number, dx = 0): [number, number] => [(X(z) + dx + W / 2) * u, (z + 12) * u], slope = (z: number) => Math.atan2(X(z - 0.2) - X(z + 0.2), 0.4);
    if (kind === "grass") for (let i = 0, z = -11.6; z < 3.9; z += 0.62 + 0.1 * R(i), i++) {
      const [x, y] = P(z, (i % 2 ? 0.13 : -0.13) + 0.08 * (R(i + 40) - 0.5)), rr = (0.23 + 0.07 * R(i + 80)) * u, n = 8, a0 = R(i + 90) * 3, q = Array.from({ length: n }, (_, j) => rr * (0.82 + 0.3 * R(i * 11 + j)));
      const shape = (dx: number, dy: number, s1: number) => { c.beginPath(); for (let j = 0; j <= n; j++) { const a = a0 + (j / n) * Math.PI * 2, b = a - Math.PI / n, r0 = q[j % n] * s1, rb = Math.max(q[j % n], q[(j + n - 1) % n]) * s1 * 1.06; if (!j) c.moveTo(x + dx + Math.cos(a) * r0 * 1.12, y + dy + Math.sin(a) * r0); else c.quadraticCurveTo(x + dx + Math.cos(b) * rb * 1.12, y + dy + Math.sin(b) * rb, x + dx + Math.cos(a) * r0 * 1.12, y + dy + Math.sin(a) * r0); } };
      shape(0, 1.6, 1.12); c.fillStyle = "rgba(20,60,20,.34)"; c.fill(); shape(0, 0, 1); c.fillStyle = "rgba(150,144,134,1)"; c.fill(); c.strokeStyle = "rgba(48,46,48,.9)"; c.lineWidth = 1.1; c.stroke(); shape(-0.4, -0.9, 0.82); c.fillStyle = i % 3 ? "rgba(206,200,188,1)" : "rgba(192,184,170,1)"; c.fill();
      if (R(i + 60) < 0.4) { c.strokeStyle = "rgba(90,86,80,.7)"; c.lineWidth = 0.8; c.beginPath(); c.moveTo(x - rr * 0.4, y - rr * 0.2); c.lineTo(x + rr * 0.05, y + rr * 0.1); c.lineTo(x + rr * 0.3, y - rr * 0.05); c.stroke(); }
    }
    else if (kind === "sand") for (let i = 0, z = -11.6; z < 3.9; z += 0.4, i++) { const [x, y] = P(z, i % 2 ? 0.13 : -0.13); footprint(c, x + 0.5, y + 0.7, u, slope(z), "rgba(255,250,225,.5)"); footprint(c, x, y, u, slope(z), "rgba(132,96,48,.34)"); }
    else for (const sd of [-0.62, 0.62]) for (let z = -11.8; z < 4; z += 0.16) { const [x, y] = P(z, sd); c.save?.(); c.translate?.(x, y); c.rotate?.(slope(z)); c.fillStyle = "rgba(70,44,20,.20)"; c.beginPath(); c.moveTo(-3.6, -1); c.lineTo(0, 0.8); c.lineTo(3.6, -1); c.lineTo(3.6, 1); c.lineTo(0, 2.8); c.lineTo(-3.6, 1); c.fill(); c.restore?.(); }
  }, 256 * K, H * K);
  m.rotation.x = -Math.PI / 2; m.position.set(0, 0.0095, stand - 4); m.receiveShadow = true; m.userData.plane = true; m.name = "camino"; k.s.add(m);   // entre la hierba (0,8 cm) y la calzada (1,4): a la misma altura que ella, las losas y el asfalto parpadeaban (27-12-2026)
}

/** Suelo de los LADOS en exteriores (20-12-2026): manchas, grietas y matices suaves en gris/oscuro/claro que valen para cualquier suelo
 *  (hierba, asfalto, arena), para que al girar la cámara no aparezca un plano liso de un solo color. Plano: no tapa nada. */
function sideGround(A: O, k: O, stand: number, seed: number, kind: SurfaceKind) {
  if (has("clean_frame")) return;   // fondo limpio: ni motas ni grietas
  const K = 3;
  for (const side of [-1, 1]) {
    const m = canvasMesh(A, 9, 16, (c) => {
      c.scale?.(K, K); c.clearRect(0, 0, 256, 256);
      for (let i = 0; i < 150; i++) { const x = (Math.sin(i * 12.9 + seed + side * 5) * .5 + .5) * 256, y = (Math.sin(i * 78.2 + seed - side * 3) * .5 + .5) * 256;   // motas y guijarros (24-12-2026: eran óvalos oscuros de metro y medio)
        c.fillStyle = i % 3 === 0 ? `rgba(255,255,255,${.10 + (i % 4) * .03})` : `rgba(0,0,0,${.07 + (i % 5) * .02})`;
        c.beginPath(); c.ellipse(x, y, 0.9 + (i % 7) * .45, 0.5 + (i % 4) * .22, i % 3 * 0.3, 0, Math.PI * 2); c.fill(); }
      c.strokeStyle = "rgba(0,0,0,.14)"; c.lineWidth = 1;
      if (kind === "paved" || kind === "path" || kind === "roof") for (let j = 0; j < 6; j++) { c.beginPath(); let x = 30 + j * 40, y = 20 + (j * 37) % 200; c.moveTo(x, y); for (let q = 0; q < 5; q++) { x += 10 + (q * 7 + j) % 14 - 7; y += 14; c.lineTo(x, y); } c.stroke(); }
    }, 256 * K, 256 * K);
    m.rotation.x = -Math.PI / 2; m.position.set(side * 7.2, 0.013, stand - 6); m.receiveShadow = true; m.userData.plane = true; m.name = "suelo_lado"; k.s.add(m);
  }
}

/** Suelo de DELANTE del protagonista (21-12-2026, auditoría de los 406 escenarios: el 40 % de abajo del vertical era un color liso
 *  —asfalto, pista, suelo— entre los pies y los subtítulos). Una calcomanía plana de 8 × 4,6 m desde sus pies hacia la cámara con lo que
 *  hay en ese suelo de verdad: grietas, manchas de aceite, una tapa de alcantarilla y una raya pintada en el asfalto; tréboles, flores y
 *  hojas en la hierba; huellas y conchas en la arena; pisadas en la nieve; rozaduras y un charco de luz en un interior.
 *  Sutil (no compite con el personaje) y plana (no tapa nada). Determinista por sitio. */
export type SurfaceKind = "moon" | "roof" | "paved" | "path" | "grass" | "sand" | "snow" | "dirt" | "court" | "floor" | "none";
const dyed = (c: number) => { const q = [(c >> 16) & 255, (c >> 8) & 255, c & 255]; return (Math.max(...q) - Math.min(...q)) / 255; };
export function surfaceOf(text: string, indoor: boolean, ground?: number, floor?: number): SurfaceKind {
  if (/openocean|oceanrace|oceanlose/i.test(text)) return "none";   // en alta mar no hay alcantarillas ni grietas (24-12-2026)
  if (/surface of the moon|lunar (surface|base|lander)|^(toon_)?moon(?![a-z])|walk(ing|s)? on the moon|\bmoon base\b/i.test(text)) return "moon";   // en la Luna no hay alcantarillas ni rayas pintadas. Solo en la de verdad: «con una pata en la luna» llenó de cráteres una azotea (25-12-2026)
  if (!indoor && /rooftop|\broof\b|cruise ?ship|\bdeck\b/i.test(text)) return "roof";   // en una azotea o la cubierta de un barco, tampoco
  if (/pickleball/i.test(text)) return "none";   // la pista de pickleball pinta su propio suelo reglamentario: sin calcomanía de «pista» (arco de baloncesto) delante
  // pista pintada solo donde se juega: ni juzgados («COURTroom»), ni bares («dRINK»), ni la guarida del jefe final o el rodeo («ARENA»)
  if (/basketball|tennis|volleyball|promgym|prom in the gym/i.test(text) && !/polling|\bbeach\b/i.test(text)) return "court";   // 25-12-2026: un gimnasio de pesas no tiene rayas de cancha
  if (indoor) return "floor";
  const g = groundKind(floor ?? ground ?? 0x7cc95a);
  if (g === "paved" && dyed(floor ?? ground ?? 0) > 0.2) return "none";   // un suelo azul, granate o morado no es asfalto: es el mar, el cielo, un plató o un ataúd (31-12-2026: al mar le salía una raya amarilla de carretera)
  if (g === "sand" && !/beach|sea|coast|island|ocean|shore|lake|pool|spring/i.test(text)) return "dirt";   // arena de rodeo o desierto: sin conchas
  if (g === "paved" && /yard|porch|lawn|garden|patio|villa|pool|zoo|market|square|plaza|\bpark\b|fair|boardwalk|harbor|wedding|castle|temple|cemetery|great ?wall/i.test(text) && !/junk|ship|rail|lumber|parking/i.test(text)) return "path";   // paseos y caminos de casa: ni alcantarilla ni rayas de aparcamiento
  return g;
}
export function foreGround(A: O, k: O, stand: number, seed: number, kind: SurfaceKind, y = 0.016, text = "") {
  const field = /\b(football|golf|soccer|baseball|ball ?field|stadium|race ?track|touchdown|end ?zone)\b/i.test(text);   // césped de campo: segado, sin florecillas ni hojas
  if (kind === "none" || kind === "floor") return; const tidy = has("clean_frame"); k.s.userData.foreDone = true; if (tidy && (kind === "path" || kind === "grass")) return;   // fondo limpio (26-12-2026): de lo que hay en el suelo, solo lo que está puesto a propósito (una raya, unas huellas)
  if (tidy && kind === "paved") {   // la raya de la calzada, en su propia pieza: cada plano la pone por debajo del subtítulo (Tidy.lowStripe)
    const white = seed % 3, s = new A.THREE.Mesh(new A.THREE.PlaneGeometry(3.125, 0.172), new A.THREE.MeshStandardMaterial({ color: white ? 0xffffff : 0xffd246, transparent: true, opacity: white ? 0.62 : 0.8, roughness: 0.95 }));
    s.rotation.x = -Math.PI / 2; s.position.set(-2.125, y, stand + 3.917); s.receiveShadow = true; Object.assign(s.userData, { plane: true, stripe: true, noInk: true }); s.name = "suelo_delante"; k.s.add(s); return;
  }
  const R = (i: number) => rnd(seed * 7 + i * 13.37);
  const K = 3, m = canvasMesh(A, 8, 4.6, (c) => {   // K: tres veces más nítida; a 64 puntos por metro los bordes salían a escalones en primer término
    c.scale?.(K, K); c.clearRect(0, 0, 512, 296);
    const dot = (x: number, y: number, rx: number, ry: number, col: string, a = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, Math.PI * 2); c.fill(); };
    const crack = (x: number, y: number, n: number, col: string, lw = 4) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(x, y); for (let q = 0; q < n; q++) { x += 14 + R(x + q) * 18; y += (R(y + q * 3) - 0.5) * 26; c.lineTo(x, y); } c.stroke(); };
    const leaf = (i: number, big = 1) => { const x = 20 + R(i + 60) * 470, y = 16 + R(i + 70) * 262, a = R(i + 80) * 6.3, L = (5.2 + 2.6 * R(i + 90)) * big, col = ["#c8702c", "#e0a83a", "#b4552c"][i % 3], p = (u: number, v: number): [number, number] => [x + Math.cos(a) * u - Math.sin(a) * v, y + (Math.sin(a) * u + Math.cos(a) * v) * 0.8];
      c.beginPath(); c.moveTo(...p(-L, 0)); c.quadraticCurveTo(...p(-L * 0.2, -L * 0.85), ...p(L, 0)); c.quadraticCurveTo(...p(-L * 0.2, L * 0.85), ...p(-L, 0)); c.fillStyle = col; c.fill(); c.strokeStyle = "rgba(70,34,12,.7)"; c.lineWidth = 0.7; c.beginPath(); c.moveTo(...p(-L * 1.35, 0)); c.lineTo(...p(L * 0.75, 0)); c.stroke(); };
    if (kind === "moon") {   // cráteres con su borde iluminado, polvo y huellas de bota
      if (!tidy) for (let i = 0; i < 60; i++) dot(R(i) * 512, R(i + 60) * 296, 3 + R(i + 5) * 9, 2 + R(i + 6) * 5, i % 2 ? "rgba(255,255,255,.10)" : "rgba(0,0,0,.10)", R(i) * 3);
      for (let i = 0; i < 5; i++) { const x = 40 + R(i + 11) * 430, y = 40 + R(i + 21) * 220, r = 16 + R(i + 31) * 30; dot(x, y, r * 1.15, r * 0.66, "rgba(255,255,255,.24)"); dot(x, y - 2, r, r * 0.55, "rgba(30,32,48,.38)"); dot(x + r * 0.14, y + r * 0.1, r * 0.72, r * 0.36, "rgba(255,255,255,.08)"); }
      for (let i = 0; i < 7; i++) { const x = 90 + i * 52, y = 226 + (i % 2) * 26; dot(x, y, 11, 6, "rgba(20,22,36,.34)", -0.2); c.fillStyle = "rgba(255,255,255,.16)"; for (let j = -1; j < 2; j++) c.fillRect(x - 7, y + j * 3.4, 14, 1.4); }
    } else if (kind === "roof") {   // tela asfáltica con sus juntas, parches y charquitos
      for (let j = 1; j < 4; j++) { c.fillStyle = "rgba(0,0,0,.20)"; c.fillRect(0, j * 74, 512, 3); c.fillStyle = "rgba(255,255,255,.10)"; c.fillRect(0, j * 74 + 3, 512, 2); }
      if (!tidy) for (let i = 0; i < 5; i++) { c.fillStyle = "rgba(0,0,0,.12)"; c.fillRect(R(i) * 440, R(i + 7) * 240, 50 + R(i + 3) * 50, 30 + R(i + 4) * 24); }
      if (!tidy) for (let i = 0; i < 26; i++) dot(R(i + 100) * 512, R(i + 110) * 296, 6 + R(i + 120) * 14, 4 + R(i + 130) * 7, i % 2 ? "rgba(255,255,255,.07)" : "rgba(0,0,0,.08)", R(i)); if (!tidy) { dot(380, 200, 58, 20, "rgba(150,200,235,.28)"); dot(366, 194, 26, 7, "rgba(255,255,255,.30)"); }
    } else if (kind === "paved" || kind === "path") { const road = kind === "paved";
      // 24-12-2026 (vídeo del cubo de basura): las manchas de aceite eran óvalos oscuros de dos metros que parecían agujeros, y la alcantarilla, una sombra
      for (let i = 0; i < 4; i++) crack(R(i) * 400, 40 + R(i + 9) * 220, 7, "rgba(0,0,0,.26)", 1.8);
      if (road) for (let i = 0; i < 5; i++) { const x = 50 + R(i + 20) * 410, y = 40 + R(i + 30) * 215, r = 7 + R(i + 40) * 9; for (let j = 0; j < 5; j++) dot(x + (R(i * 9 + j) - 0.5) * r * 2, y + (R(i * 9 + j + 4) - 0.5) * r * 1.3, r * (0.35 + 0.5 * R(i * 9 + j + 2)), r * (0.25 + 0.35 * R(i * 9 + j + 7)), "rgba(20,20,30,.075)", R(i + j)); }   // goterones de aceite
      for (let i = 0; i < 60; i++) dot(R(i + 100) * 512, R(i + 110) * 296, 1 + R(i + 120) * 2.6, 0.8 + R(i + 130) * 1.8, i % 2 ? "rgba(255,255,255,.20)" : "rgba(0,0,0,.16)", R(i));   // gravilla
      if (road) { const X = 404, Y = 206; dot(X, Y, 24, 24, "rgba(18,20,30,.34)"); dot(X, Y, 22, 22, "rgba(124,130,146,.95)"); c.strokeStyle = "rgba(30,33,46,.9)"; c.lineWidth = 1.6; for (const r of [22, 18.4]) { c.beginPath(); c.arc(X, Y, r, 0, Math.PI * 2); c.stroke(); }
        for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (Math.hypot(a * 5, b * 5) < 16) { c.fillStyle = "rgba(30,33,46,.62)"; c.fillRect(X + a * 5 - 1.5, Y + b * 5 - 1.5, 3, 3); } c.strokeStyle = "rgba(255,255,255,.42)"; c.lineWidth = 1.3; c.beginPath(); c.arc(X, Y, 20.2, Math.PI * 1.05, Math.PI * 1.6); c.stroke(); }   // tapa de alcantarilla con su aro y su dibujo
      if (road) { c.fillStyle = seed % 3 ? "rgba(255,255,255,.5)" : "rgba(255,206,58,.62)"; c.fillRect(20, 246, 200, 11); } if (road) for (let i = 0; i < 26; i++) { c.fillStyle = "rgba(110,114,128,.5)"; c.fillRect(20 + R(i + 300) * 198, 246 + R(i + 310) * 9, 1 + R(i + 320) * 5, 0.8 + R(i + 330) * 1.6); }   // raya pintada, con la pintura desgastada
      for (let i = 0; i < (road ? 4 : 6); i++) leaf(i, 0.95); for (let i = 0; i < 6; i++) dot(R(i + 160) * 512, R(i + 170) * 296, 1.7, 1.3, "rgba(60,58,72,.4)", R(i));   // hojas que trae el viento y algún chicle: eran óvalos rojos, blancos y amarillos de un palmo que nadie sabía qué eran (26-12-2026)
    } else if (kind === "court") {
      c.strokeStyle = "rgba(255,255,255,.5)"; c.lineWidth = 8; c.beginPath(); c.moveTo(0, 230); c.lineTo(512, 230); c.stroke();
      c.lineWidth = 6; c.beginPath(); c.arc(256, 296, 120, Math.PI, Math.PI * 2); c.stroke();
      if (!tidy) for (let i = 0; i < 14; i++) dot(R(i) * 512, R(i + 9) * 296, 7 + R(i + 3) * 8, 1.1, "rgba(0,0,0,.12)", R(i + 5) * 3);   // rozaduras de zapatillas (de un palmo, no de medio metro)
    } else if (kind === "grass") {
      for (let i = 0; i < 30; i++) dot(R(i) * 512, R(i + 9) * 296, 22 + R(i + 3) * 30, 12 + R(i + 4) * 14, i % 2 ? "rgba(30,90,30,.24)" : "rgba(190,240,120,.2)", R(i + 5) * 3);   // rodales
      if (!field) for (let i = 0; i < 6; i++) leaf(i);   // hojas caídas, con su forma y su nervio (eran óvalos)
    } else if (kind === "sand" || kind === "dirt") {
      for (let i = 0; i < 9; i++) { const y = 282 - i * 28, x = 300 + (i % 2 ? 9 : -9) + i * 9; footprint(c, x + 0.7, y + 1, 64, 0.3, "rgba(255,250,225,.4)"); footprint(c, x, y, 64, 0.3, "rgba(104,72,34,.34)"); }   // pisadas (eran óvalos de medio metro)
      if (!tidy) for (let i = 0; i < 40; i++) dot(R(i) * 512, R(i + 9) * 296, 2 + R(i + 3) * 4, 1.5 + R(i + 4) * 3, kind === "sand" ? "rgba(255,245,220,.5)" : "rgba(90,70,50,.4)", R(i));
      if (kind === "sand") for (let i = 0; i < 4; i++) dot(80 + R(i + 50) * 360, 60 + R(i + 60) * 180, 7, 5, "rgba(255,200,190,.8)");   // conchas
      else if (!tidy || /barn|farm|ranch|rodeo|stable|\bhay\b|horse|corral/i.test(text)) {   // tierra: surcos de rastrillo, huellas de herradura y briznas de paja
        c.strokeStyle = "rgba(70,45,20,.22)"; c.lineWidth = 3; for (let j = 0; j < 7; j++) { c.beginPath(); c.arc(256, 560, 300 + j * 26, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
        for (let i = 0; i < 9; i++) { const x = 70 + R(i + 150) * 380, y = 30 + R(i + 160) * 240; c.strokeStyle = "rgba(60,38,18,.4)"; c.lineWidth = 4; c.beginPath(); c.arc(x, y, 9, Math.PI * 0.15, Math.PI * 0.85, true); c.stroke(); }
        c.strokeStyle = "rgba(232,200,90,.85)"; c.lineWidth = 2.5; for (let i = 0; i < 26; i++) { const x = R(i + 170) * 512, y = R(i + 180) * 296, a = R(i + 190) * 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 16 * Math.cos(a), y + 16 * Math.sin(a)); c.stroke(); }
      }
    } else if (kind === "snow") {
      for (let i = 0; i < 11; i++) { const y = 284 - i * 27, x = 196 + (i % 2 ? 10 : -10) + i * 10; footprint(c, x + 0.8, y + 1.2, 68, 0.35, "rgba(255,255,255,.8)"); footprint(c, x, y, 68, 0.35, "rgba(96,124,176,.42)"); }
      if (!tidy) for (let i = 0; i < 20; i++) dot(R(i) * 512, R(i + 9) * 296, 10 + R(i + 3) * 20, 4, "rgba(150,170,210,.12)", R(i));
    }
    // Interior: nada (24-12-2026). Llevaba «rozaduras» —óvalos de más de un metro que parecían hojas o sombras sin dueño— y un «charco de
    // luz» que se cortaba en seco a los pies (una raya horizontal en todas las habitaciones), aclaraba solo la mitad de delante y, al
    // estirarse, dibujaba anillos. La baldosa, la madera y la moqueta ya traen su dibujo, y la luz sobre el protagonista la pone `studio()`.
  }, 512 * K, 296 * K);
  m.rotation.x = -Math.PI / 2; m.position.set(0, y, stand + 2.3); m.receiveShadow = true; m.userData.plane = true; m.name = "suelo_delante"; k.s.add(m);
}

/** Pared del fondo: cuadros, pósteres y estantes donde está libre (una pared lisa se ve vacía en vertical). */
function wallDecor(A: O, k: O, b: DressBounds, seed: number, theme = ""): number {
  const wallZ = b.z0 + 0.17, busy: THREE.Box3[] = [];
  k.s.updateMatrixWorld(true);
  k.s.traverse((o: THREE.Object3D) => { const me = o as THREE.Mesh; if (!me.isMesh) return; const bx = new THREE.Box3().setFromObject(me); const sz = bx.getSize(new THREE.Vector3());
    if (sz.x > 5 || sz.y > 5 || bx.min.z > wallZ + 1.2) return; busy.push(bx); });
  const ART = [["#f2a65a", "#e85a4a", "#ffe2a8"], ["#5aa8e8", "#2a5aa8", "#dff1ff"], ["#9ad08a", "#3a8a4a", "#f4f2d8"], ["#c88ae8", "#6a3aa8", "#ffd6f0"], ["#ffd23a", "#e8862a", "#2a2a35"]];
  let n = 0;
  for (let i = 0; i < 8 && n < 4; i++) {
    const w = 0.7 + ((seed + i) % 3) * 0.15, h = w * 0.75, x = -2.6 + ((i * 3 + seed) % 8) * 0.74, y = (has("cel_look") && wallView(b).top > 1.55 ? wallView(b).top : b.z0 < -8 ? 2.6 : 2.17) - h / 2 - ((seed + i) % 3) * 0.09;   // con el borde de arriba por debajo del titular (24-12-2026: colgaban a 1,85–2,3 m y no se veían nunca)
    const me = new THREE.Box3(new THREE.Vector3(x - w / 2 - 0.15, y - h / 2 - 0.15, wallZ - 0.1), new THREE.Vector3(x + w / 2 + 0.15, y + h / 2 + 0.15, wallZ + 0.6));
    if (busy.some((bx) => bx.intersectsBox(me))) continue;
    const pal = ART[(seed + i) % ART.length], style = (seed + i * 7) % 3;
    const g = k.group(x, y, wallZ); g.userData.air = true; g.name = "cuadro"; g.userData.wallSign = true; if (theme) g.userData.words = true;   // con letras cuenta como letrero: entero o fuera («E THE / OPLE», 27-12-2026). Se quita cuando cae detrás del titular (Toon3D, 23-12-2026)
    if (has("cel_look") && !theme) { sidePicture(k, g, seed + n * 3 + 2, w, h); busy.push(me); n++; continue; }   // con línea de tinta, como los demás
    k.box(w + 0.08, h + 0.08, 0.04, 0x3a2a1e, 0, 0, 0, 0.01, g);
    const pic = canvasMesh(A, w, h, (c) => {
      if (drawPoster(c, theme, nextPoster(theme, seed + n), pal)) return;   // lo que tendría ese sitio en la pared
      c.fillStyle = pal[2]; c.fillRect(0, 0, 256, 192);
      if (style === 0) { c.fillStyle = pal[0]; c.beginPath(); c.arc(170, 80, 40, 0, Math.PI * 2); c.fill(); c.fillStyle = pal[1]; c.beginPath(); c.moveTo(0, 192); c.lineTo(90, 70); c.lineTo(170, 192); c.fill(); c.beginPath(); c.moveTo(110, 192); c.lineTo(200, 100); c.lineTo(256, 192); c.fill(); }
      else if (style === 1) { c.fillStyle = pal[0]; c.beginPath(); c.arc(70, 60, 26, 0, Math.PI * 2); c.fill(); c.fillStyle = pal[1]; c.beginPath(); c.moveTo(0, 192); c.quadraticCurveTo(128, 70, 256, 192); c.fill(); }   // colina con sol (las barras parecían gráficas)
      else { c.fillStyle = pal[0]; c.beginPath(); c.arc(90, 96, 60, 0, Math.PI * 2); c.fill(); c.fillStyle = pal[1]; c.beginPath(); c.arc(170, 96, 44, 0, Math.PI * 2); c.fill(); }
    }, 256, 192);
    (pic.material as THREE.MeshStandardMaterial).transparent = false; pic.position.z = 0.025; g.add(pic);
    busy.push(me); n++;
  }
  return n;
}

/** Lo que el sitio trae puesto no se tapa con el relleno (24-12-2026: un árbol delante de la caravana, una papelera delante del toro, un
 *  figurante delante del muñeco de nieve). Con la cámara del plano central, cada pieza propia ocupa un rectángulo de la pantalla; la pieza
 *  de relleno que quede más cerca y le tape más de un tercio no se pone. */
function sightKeeper(own: THREE.Box3[], b: DressBounds) {
  const zc = b.stand + (b.indoor ? 7.8 : 10), hw = 0.166, rect = (q: THREE.Box3) => { let u0 = 9, u1 = -9, v0 = 9, v1 = -9; for (const x of [q.min.x, q.max.x]) for (const y of [q.min.y, q.max.y]) for (const z of [q.min.z, q.max.z]) { const d = Math.max(0.5, zc - z), u = x / d, v = (y - 2) / d; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); } return { u0: Math.max(-hw, u0), u1: Math.min(hw, u1), v0: Math.max(-0.2, v0), v1: Math.min(0.16, v1) }; };
  const R = own.map((q) => ({ z: (q.min.z + q.max.z) / 2, r: rect(q) })).filter((q) => q.r.u1 - q.r.u0 > 0.02 && q.r.v1 - q.r.v0 > 0.02);
  return (n: THREE.Box3) => { const f = rect(n); return !R.some(({ z, r }) => n.max.z > z && Math.max(0, Math.min(f.u1, r.u1) - Math.max(f.u0, r.u0)) * Math.max(0, Math.min(f.v1, r.v1) - Math.max(f.v0, r.v0)) > 0.34 * (r.u1 - r.u0) * (r.v1 - r.v0)); };
}

/** Los LADOS del escenario (Luis, 20-12-2026: «cuando la cámara balancea a izquierda y derecha se ve que el escenario está más vacío que
 *  en el centro; no se pueden ver vacíos en ningún momento»). El relleno de arriba solo miraba la franja de detrás del protagonista
 *  (|x| < 3,2 m); aquí se rellenan las dos franjas laterales (de 3 m hasta la pared, o hasta 10 m en la calle), de la pared del fondo hasta
 *  la altura del protagonista, con piezas del tema y gente, también altas. Mismas pruebas: nada choca, nada se sale, nada delante. */
function sideFill(A: O, k: O, PROPS: Record<string, (A: O, k: O, x: number, z: number, ry: number, o: O) => void>, b: DressBounds,
                  seed: number, boxes: THREE.Box3[], th: Theme, clear: (n: THREE.Box3) => boolean): number {
  const inner = 2.9, outer = b.indoor ? b.hx - 0.55 : 10, zLo = b.indoor ? b.z0 + 0.6 : -13, zHi = b.stand - 0.35;
  if (outer - inner < 0.8 || zHi - zLo < 1) return 0;
  const want = b.indoor ? Math.max(3, Math.round((outer - inner) * (zHi - zLo) / 5)) : 9;
  let added = 0;
  // el público y la gente que se mueve ocupa más que su caja quieta: se reserva su zona con margen (concourse: planta atravesada por la cola)
  k.s.traverse((o: THREE.Object3D) => { if (/crowd|fans|stands|walker|paseante/i.test(`${o.name} ${o.userData.kind ?? ""}`)) { o.updateMatrixWorld(true); const bx = new THREE.Box3().setFromObject(o); if (!bx.isEmpty()) { bx.expandByScalar(0.7); bx.min.z = -60; bx.max.z = 60; boxes.push(bx); } } });   // todo su carril, hacia delante y hacia atrás
  for (const side of [-1, 1]) {
    const band = new THREE.Box3(new THREE.Vector3(side < 0 ? -outer - 0.3 : inner, 0, zLo), new THREE.Vector3(side < 0 ? -inner : outer + 0.3, 3, zHi));
    let have = boxes.filter((bx) => bx.intersectsBox(band)).length;
    const queue: [string, O][] = [];
    th.props.forEach((pr) => queue.push([pr, {}]));
    th.figs.forEach((f, i) => queue.push(["figure", { ...f, phone: f.phone && i % 2 === 1 }]));
    (b.indoor ? ["plant", "plant"] : has("clean_frame") && /goalposts|baseball\|field/.test(th.keys.source) ? ["cooler", "cone", "cone"] /* 27-12-2026: un árbol de cuatro metros en medio del estadio */ : th === GENERIC_OUT || /\b(bus|street|city|sidewalk|town|downtown|square|plaza|suburb)\b/.test(th.keys.source)
      ? ["car", "tree", "hydrant", "bush", "sign_post", "lamp", "car", "trash_can", "bush", "tree"] : ["tree", "bush", "lamp", "bush", "tree", "rock"]).forEach((pr) => queue.push([pr, {}]));
    let si = 0;
    for (let qi = 0; have < want && qi < queue.length * 2; qi++) {
      const [kind, o] = queue[qi % queue.length]; const f = PROPS[kind]; if (!f) continue;
      if (!b.indoor && /^(store_shelf|bookshelf|desk_pc|water_cooler|vending|arcade|slot_machine|school_desk|armchair|food_shelf|display_case|bed|plant)$/.test(kind)) continue;
      for (let tries = 0; tries < 5; tries++, si++) {
        const u = rnd(seed + 900 + side * 77 + si * 3), v = rnd(seed + 901 + side * 77 + si * 3);
        const x = side * (inner + 0.4 + u * (outer - inner - 0.6)), z = zLo + v * (zHi - zLo);
        const n0 = k.s.children.length, u0 = k.ups.length;
        const NAT = /^(tree|bush|pine|palm|cactus|rock|plant)$/;
        const ry = kind === "figure" ? Math.atan2(-x, 6 - z) * 0.7 : NAT.test(kind) ? si % 3 : -side * Math.PI / 2 * (b.indoor ? 1 : 0.3);   // los muebles miran hacia el centro
        try { f(A, k, x, z, ry, o); } catch { /* no encaja */ }
        const fresh = k.s.children.slice(n0) as THREE.Object3D[];
        const nb = new THREE.Box3(); fresh.forEach((c) => { c.updateMatrixWorld(true); nb.union(new THREE.Box3().setFromObject(c)); });
        const ok = !nb.isEmpty() && nb.max.z < b.stand - (kind === "figure" ? 0.4 : 0.25) && Math.abs(side < 0 ? nb.max.x : nb.min.x) > inner - 0.3
          && nb.min.x > -outer - 0.35 && nb.max.x < outer + 0.35 && (!b.indoor || nb.min.z > b.z0 + 0.15) && clear(nb)
          && !boxes.some((bx) => bx.clone().expandByScalar(0.12).intersectsBox(nb));
        if (ok) { boxes.push(nb); have++; added++; si++; break; }
        fresh.forEach((c) => c.removeFromParent()); k.ups.length = u0;
      }
    }
  }
  return added;
}

/** Paredes de los lados: cuadros y pósteres mirando hacia dentro (al balancear la cámara se veía la pared lisa). */
function sideWallDecor(A: O, k: O, b: DressBounds, seed: number, theme = ""): number {
  if (b.hx < 3.2) return 0;
  const busy: THREE.Box3[] = [];
  k.s.updateMatrixWorld(true);
  k.s.traverse((o: THREE.Object3D) => { const me = o as THREE.Mesh; if (!me.isMesh) return; const bx = new THREE.Box3().setFromObject(me); const sz = bx.getSize(new THREE.Vector3());
    if (sz.z > 5 || sz.y > 5 || (bx.max.x < b.hx - 1.2 && bx.min.x > -b.hx + 1.2)) return; busy.push(bx); });
  const ART = [["#f2a65a", "#e85a4a", "#ffe2a8"], ["#5aa8e8", "#2a5aa8", "#dff1ff"], ["#9ad08a", "#3a8a4a", "#f4f2d8"], ["#c88ae8", "#6a3aa8", "#ffd6f0"]];
  let n = 0;
  for (const side of [-1, 1]) {
    const wx = side * (b.hx - 0.17);
    for (let i = 0, m = 0; i < 6 && m < 3; i++) {
      const z = b.z0 + 1.0 + i * 1.15 + ((seed + i) % 3) * 0.15; if (z > b.stand - 0.8) break;
      const y = 1.8 + ((seed + i + side) % 3) * 0.2, w = 0.7 + ((seed + i) % 3) * 0.12, h = w * 0.75;
      const me = new THREE.Box3(new THREE.Vector3(Math.min(wx, wx - side * 0.6), y - h / 2 - 0.15, z - w / 2 - 0.15), new THREE.Vector3(Math.max(wx, wx - side * 0.6), y + h / 2 + 0.15, z + w / 2 + 0.15));
      if (busy.some((bx) => bx.intersectsBox(me))) continue;
      const pal = ART[(seed + i + (side > 0 ? 2 : 0)) % ART.length];
      const g = k.group(wx, y, z); g.userData.air = true; g.name = "cuadro"; g.rotation.y = -side * Math.PI / 2;
      if (has("cel_look") && !theme) { sidePicture(k, g, seed + n * 3 + 1, w, h); busy.push(me); n++; m++; continue; }
      k.box(w + 0.08, h + 0.08, 0.04, 0x3a2a1e, 0, 0, 0, 0.01, g);
      const pic = canvasMesh(A, w, h, (c) => {
        if (drawPoster(c, theme, nextPoster(theme, seed + n + 2), pal)) return;
        c.fillStyle = pal[2]; c.fillRect(0, 0, 256, 192);
        if ((seed + i) % 2) { c.fillStyle = pal[0]; c.beginPath(); c.arc(128, 96, 64, 0, Math.PI * 2); c.fill(); c.fillStyle = pal[1]; c.fillRect(40, 140, 176, 30); }
        else { c.fillStyle = pal[0]; c.beginPath(); c.arc(190, 50, 22, 0, Math.PI * 2); c.fill(); c.fillStyle = pal[1]; c.fillRect(0, 120, 256, 72); c.fillStyle = "rgba(255,255,255,.5)"; c.fillRect(30, 150, 80, 4); c.fillRect(140, 165, 90, 4); }   // mar
      }, 256, 192);
      (pic.material as THREE.MeshStandardMaterial).transparent = false; pic.position.z = 0.025; g.add(pic);
      busy.push(me); n++; m++;
    }
  }
  return n;
}

/** Gente que pasa andando por el fondo (19-12-2026): 1–2 figurantes que cruzan la sala o la calle en un carril libre, con las piernas
 *  moviéndose y un leve bote. Si no hay carril libre de punta a punta, no se pone (nada atraviesa nada, tampoco en movimiento). */
function walkers(A: O, k: O, PROPS: Record<string, (A: O, k: O, x: number, z: number, ry: number, o: O) => void>, b: DressBounds,
                 seed: number, boxes: THREE.Box3[], th: Theme): number {
  const L = b.indoor ? b.hx - 0.6 : 8.5;
  const lanes = b.indoor ? [b.z0 + 1.0, b.z0 + 1.6, b.z0 + 2.2] : [-6.5, -5.2, -7.8, -4.2];
  let n = 0;
  for (const z of lanes) {
    if (n >= (b.indoor ? 1 : 2) || z > b.stand - 1.6) continue;
    const lane = new THREE.Box3(new THREE.Vector3(-L - 0.5, 0, z - 0.45), new THREE.Vector3(L + 0.5, 2.0, z + 0.45));
    if (boxes.some((bx) => bx.intersectsBox(lane))) continue;
    const dir = (seed + n) % 2 ? 1 : -1, sp = 1.05 + ((seed + n) % 3) * 0.12, off = ((seed * 7 + n * 13) % 100) / 100 * 2 * L;
    const f = th.figs[(seed + n) % th.figs.length] ?? {};
    const n0 = k.s.children.length;
    PROPS.figure(A, k, 0, z, dir * Math.PI / 2, { ...f, phone: false, ketchup: false, sit: false, act: undefined, still: true });
    const g = k.s.children[n0] as THREE.Object3D | undefined;
    if (!g) continue;
    const legL = g.getObjectByName("piernaL"), legR = g.getObjectByName("piernaR"), y0 = g.position.y;
    if (g.userData.fig) g.userData.fig.walk = { off, sp, L, dir };
    k.ups.push((t: number) => {
      const d = (off + t * sp) % (2 * L), x = dir > 0 ? -L + d : L - d;
      g.position.x = x; g.position.y = y0 + 0.025 * Math.abs(Math.sin((d / 0.7) * Math.PI));
      const a = 0.42 * Math.sin((d / 0.7) * Math.PI); if (legL) legL.rotation.x = a; if (legR) legR.rotation.x = -a;
    }); g.userData.figUps = [k.ups[k.ups.length - 1]];
    boxes.push(lane); n++;
  }
  return n;
}

export type DressBounds = { indoor: boolean; hx: number; z0: number; stand: number };

/** SUELO QUE PISA (24-12-2026): lo que más se ve vacío en vertical. En una casa, alfombra; en un pabellón, marcas pintadas; con ventanas, el sol
 *  que entra; fuera, el camino, los lados y el primer término. Siempre plano. Vale también para los sitios con `"dress": false`, que son
 *  todos los que se hacen para los vídeos del día: se quedaban con el suelo pelado desde los pies hasta los subtítulos. */
const ROOM = /\b(living ?room|bedroom|den|nursery|dining ?room|hotel room|parlor)\b/i, HOME = /\b(home|house|living|apartment|lounge|cozy|grandma)\b/i;
/** Piezas que ya son la calzada o la acera del sitio: ahí no hay caminito de losas ni rodadas (27-12-2026: iban por encima de la autopista). */
const ROADWAY = /(^|_)(road|street|track|rails|runway|highway)(_|$)/;
function floorFinish(A: O, k: O, p: { name: string; desc: string; fore?: boolean; props: unknown[]; ground?: string; floor?: string; floorTex?: unknown; windows?: boolean }, b: DressBounds) {
  const hx2 = (v?: string) => (v && /^#?[0-9a-f]{6}$/i.test(v) ? parseInt(v.replace("#", ""), 16) : undefined);
  const text = plainWords(`${p.name} ${p.desc}`), law = isLaw(text), th = THEMES.find((t) => (b.indoor || !t.in) && t.keys.test(text)) ?? (b.indoor ? GENERIC_IN : GENERIC_OUT);
  // en un interior manda la habitación (pared y suelo), no el nombre del sitio: el mismo salón sale en seis sitios de una historia y la alfombra tiene que ser la misma
  const seed = b.indoor ? seedOf(`${(p as O).wall}|${p.floor}|${String(p.floorTex)}`) : seedOf(sameSpot(p.name)[0].name);   // las grietas y las hojas del suelo, las mismas en todos los planos del sitio
  if (p.fore === false) return;   // "fore": false = el sitio pinta su propio suelo (pista de pickleball reglamentaria)
  if (b.indoor && (p.props as unknown[][]).some((q) => Array.isArray(q) && q[0] === "water")) return;   // una habitación inundada: la alfombra se veía a través del agua
  if (!b.indoor) { const sk = surfaceOf(text, false, hx2(p.ground), hx2(p.floor)); k.s.userData.suelo = sk; if (!(p.props as unknown[][]).some((q) => Array.isArray(q) && ROADWAY.test(String(q[0])))) groundDetail(A, k, b.stand, seed, sk, text); sideGround(A, k, b.stand, seed, sk); foreGround(A, k, b.stand, seed, sk, 0.012, text); return; }
  const big = !law && /concourse|stadium|basketball|\bgym\b|promgym|garage|warehouse|parking|train station|terminal|hangar|\bserver|factory|bowling/i.test(text);
  const home = ROOM.test(text) || HOME.test(text) && !/kitchen|laundry|bathroom|garage|office|station|firehouse|white house|dispatch/i.test(text);
  // sin alfombra ni marcas, nada: los óvalos oscuros de «uso» que se pintaban en cualquier interior parecían sombras sin dueño
  if (big) { if (!(Array.isArray(p.floorTex) && /court|field|pitch|lane|road/i.test(String(p.floorTex[0])))) floorMarks(A, k, b.stand, seed, text); }
  else if (home || ((p as O).dress !== false && th.rug && !(Array.isArray(p.floorTex) && p.floorTex[0] === "check"))) rug(A, k, th.rug ?? null, 0, b.stand - 0.2, 4.6, 3.2, seed, hx2(p.floor));
  if ((p.windows || k.s.userData.glazed) && !big && !/\bnight|\b[1-5] ?a\.?m\b|midnight|\bdark\b|evening/i.test(text)) sunPatch(A, k, b.stand, seed);
  if (!big) foreGround(A, k, b.stand, seed, surfaceOf(text, true, hx2(p.ground), hx2(p.floor)));   // en interiores solo pinta las pistas pequeñas; las grandes, floorMarks
}

export function dress(A: O, k: O, PROPS: Record<string, (A: O, k: O, x: number, z: number, ry: number, o: O) => void>,
                      p: { name: string; desc: string; dress?: boolean; fore?: boolean; props: unknown[]; ground?: string; floor?: string; floorTex?: unknown; windows?: boolean }, b: DressBounds): number {
  if (!k.s || !k.ups) return 0;   // kits de prueba sin escena: nada que rellenar
  // la misma habitación (pared y suelo) lleva lo mismo colgado en todos los sitios de una historia
  const walls = () => (b.indoor && has("cel_look") && (p as O).walls !== false ? wallLife(k, b, roomText(p as { name: string; desc?: string; indoor?: boolean; wall?: string; floor?: string }), seedOf(`${(p as O).wall}|${p.floor}|${String(p.floorTex)}`)) : 0);
  if (p.dress === false) { floorFinish(A, k, p, b); return walls(); }   // el sitio trae puesto lo suyo; el suelo que pisa y la pared pelada se terminan igual (24 y 25-12-2026)
  const text = plainWords(`${p.name} ${p.desc}`), law = isLaw(text);
  const th = THEMES.find((t) => (b.indoor || !t.in) && t.keys.test(text)) ?? (b.indoor ? GENERIC_IN : GENERIC_OUT);
  const seed = seedOf(p.name);
  // franja visible detrás del protagonista (pantalla vertical: ±2,3 m a 1 m de él, ±3 m al fondo)
  const zMax = b.stand - 1.1, zMin = b.indoor ? b.z0 + 0.7 : -9, xLim = b.indoor ? b.hx - 0.7 : 4.2;
  // lo que de verdad cabe en el plano vertical a esa profundidad (24-12-2026: contaba ±3,2 m y las piezas que quedaban fuera del cuadro
  // hacían creer que la sala ya estaba llena): 1,6 m a cada lado junto al protagonista y algo más cuanto más al fondo
  const half = (z: number) => 1.6 * (8.45 + b.stand - z) / 8.45, inBand = (bx: THREE.Box3) => { const h = half((bx.min.z + bx.max.z) / 2) - 0.25; return bx.max.z > zMin && bx.min.z < zMax && bx.max.x > -h && bx.min.x < h; };
  let boxes = solidBoxes(k.s);
  const have = boxes.filter(inBand).length;
  const want = b.indoor ? 10 : have >= 5 ? Math.min(11, have + 3) : 11;   // sitio ya montado: como mucho tres cosas más
  const clear = sightKeeper(boxes.filter(inBand), b);
  let added = 0;
  if (have < want) {
    const slots: [number, number][] = [];
    for (let i = 0; i < 40; i++) {
      const z = zMin + rnd(seed + i * 3 + 1) * (zMax - zMin), x = (rnd(seed + i * 3) * 2 - 1) * Math.min(xLim, half(z) + (i % 3 === 2 ? 0.7 : 0));
      if (Math.abs(x) < 0.9 && z > zMax - 1.6 || Math.abs(x) < 0.7 && b.indoor) continue;   // justo detrás del protagonista no: le taparía o quedaría tapado
      slots.push([x, z]);
    }
    const queue: [string, O][] = [];
    th.figs.forEach((f, i) => queue.push(["figure", { ...f, phone: f.phone && i % 2 === 0 }]));
    th.props.forEach((pr) => queue.push([pr, {}]));
    // mezcla determinista: figurantes y piezas intercalados
    queue.sort((a, c) => rnd(seed + a[0].length * 7 + (a[1].dress ? 3 : 0)) - rnd(seed + c[0].length * 7 + (c[1].dress ? 3 : 0)));
    let si = 0;
    for (const [kind, o] of queue) {
      if (have + added >= want) break;
      const f = PROPS[kind]; if (!f || (kind === "trash_can" && seed % 3)) continue;   // la papelera salía en casi todas partes
      if (!b.indoor && /^(store_shelf|bookshelf|desk_pc|water_cooler|vending|arcade|slot_machine|school_desk|armchair|food_shelf|display_case|bed)$/.test(kind)) continue;   // muebles de interior, no en la calle
      const TALL = /^(tree|pine|palm|lamp|bookshelf|store_shelf|vending|arcade|slot_machine|porta_potty|dumpster|stall|display_case|ticket_booth|studio_light|rack)$/.test(kind);
      for (let tries = 0; tries < 6 && si < slots.length; tries++, si++) {
        const [x, z] = slots[si];
        if (TALL && Math.abs(x) < Math.min(1.8, half(z) - 0.45)) continue;   // lo alto a los lados: el centro del fondo (casa, cartel, escenario) se tiene que ver
        const n0 = k.s.children.length, u0 = k.ups.length;
        const NAT = /^(tree|bush|pine|palm|cactus|rock|plant)$/;   // la vegetación usa el 4.º dato como variante (entero), no como giro
        const ry = kind === "figure" ? Math.atan2(-x, 6 - z) * 0.7 + (rnd(seed + si) - 0.5) * 0.6 : NAT.test(kind) ? si % 3 : (rnd(seed + si * 5) - 0.5) * 0.5;
        try { f(A, k, x, z, ry, o); } catch { /* pieza que no encaja aquí */ }
        const fresh = k.s.children.slice(n0) as THREE.Object3D[];
        const nb = new THREE.Box3(); fresh.forEach((c) => { c.updateMatrixWorld(true); nb.union(new THREE.Box3().setFromObject(c)); });
        const ok = !nb.isEmpty() && nb.max.z < b.stand - 0.6 && nb.min.x > -xLim - 0.3 && nb.max.x < xLim + 0.3 && (!b.indoor || nb.min.z > b.z0 + 0.2) && clear(nb)
          && !boxes.some((bx) => bx.clone().expandByScalar(0.12).intersectsBox(nb));
        if (ok) { boxes.push(nb); added++; si++; break; }
        fresh.forEach((c) => c.removeFromParent()); k.ups.length = u0;
      }
    }
  }
  added += sideFill(A, k, PROPS, b, seed, boxes, th, clear);
  added += walkers(A, k, PROPS, b, seed, boxes, th);
  floorFinish(A, k, p, b);
  if (b.indoor) {
    added += walls() || wallDecor(A, k, b, seed, posterTheme(text));
    added += sideWallDecor(A, k, b, seed, posterTheme(text));
  }
  if ((globalThis as O).__DRESS_LOG) console.log(`dress ${p.name}: tenía ${have}, añade ${added}`);
  boxes = []; void boxes;
  return added;
}
