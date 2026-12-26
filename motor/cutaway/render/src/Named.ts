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

/** LO QUE EL SITIO LE PONE AL LADO (`near`: la gata con el vaso, la bici, el enchufe). Su caja se mide una vez, recién montado el sitio, respecto a su propio punto: en el
 *  plano se mueve con ella (`at`), sin perseguir cada coletazo. `userData.star` = [x0, x1, y0, y1] cuando la pieza sabe qué trozo importa. */
export type Star = { obj: THREE.Object3D; box: THREE.Box3; words: string[]; /** lo que lleva escrito («for sale $9,000,000»): en un plano más cerrado no puede salir cortado por la mitad */ text?: string };
const PLAIN = new Set(["this", "that", "with", "your", "have", "from", "they", "what", "when", "were", "will", "just", "only", "into", "over", "them", "then", "than", "here", "there"]);
/** Las palabras y las cifras de un rótulo que también están en la frase («WORTH $9,000,000» y el cartel de «se vende»). */
const signTokens = (t: string) => (t.toLowerCase().match(/[a-z]{4,}|\d[\d,.]*\d|\d/g) ?? []).filter((w) => !PLAIN.has(w));
const sameSign = (s: Star, text: string) => { if (!s.text) return false; const mine = new Set(signTokens(s.text)); return signTokens(text).some((w) => mine.has(w)); };
const ALSO: Record<string, string> = { checkin_scale: "suitcase pound bag", mailbox: "mail", heli: "helicopter", order_can: "trash", news_tv: "news", straw_tank: "fish", bike_box: "box", home_window: "kitchen", cafe: "door shop", mega_plug: "cord cable" };
export function starsOf(set: THREE.Object3D): Star[] {
  const out: Star[] = []; set.updateMatrixWorld(true);
  for (const o of set.children) { const nx = o.userData.nearX as number | undefined, gr = o.userData.grip as number | undefined, held = typeof nx === "number" && typeof gr === "number" && Math.abs(gr) < 3;   // lo que empuja o de lo que tira (la puerta de la cafetería, el enchufe): el trozo donde pone las manos
    const st = (o.userData.star as [number, number, number, number] | undefined) ?? (held ? (gr! > 0 ? [gr! - nx! - 0.1, gr! - nx! + 1.25, 0.15, 2] : [gr! - nx! - 1.25, gr! - nx! + 0.1, 0.15, 2]) as [number, number, number, number] : undefined), mid = typeof nx === "number" ? Math.abs(nx + (st ? (st[0] + st[1]) / 2 : 0)) : 0; if (typeof nx !== "number" || mid < 0.45 || mid > 1.4 || (!st && /building|vehicle|boat|rug/.test(String(o.userData.kind ?? ""))) || (o.userData.kind === "table" && !st && !o.userData.of)) continue;
    const b = new THREE.Box3(), part = new THREE.Box3(); o.traverse((m) => { const me = m as THREE.Mesh; if (!me.isMesh || !me.geometry) return; for (let q: THREE.Object3D | null = me; q && q !== set; q = q.parent) if (!q.visible) return; b.union(part.setFromObject(me)); });
    if (b.isEmpty()) continue; b.translate(o.position.clone().negate()); if (st) { b.min.x = st[0]; b.max.x = st[1]; b.min.y = st[2]; b.max.y = st[3]; } else { const cx = (b.min.x + b.max.x) / 2, h = Math.min(0.98, (b.max.x - b.min.x) / 2); b.min.x = cx - h; b.max.x = cx + h; b.min.y = Math.max(b.min.y, b.max.y - 1.5); }
    if (b.max.y - b.min.y < 0.4) continue; const cz = (b.min.z + b.max.z) / 2; b.min.z = b.max.z = cz; const written: string[] = []; o.traverse((q) => { if (typeof q.userData.texto === "string" && q.userData.texto.trim().length > 1) written.push(q.userData.texto.trim()); });
    const kind = `${o.userData.pieza ?? ""}_${o.userData.kind ?? ""}_${o.userData.who ?? ""}_${o.userData.of ?? ""}_${ALSO[String(o.userData.pieza)] ?? ""}_${ALSO[String(o.userData.of)] ?? ""}`.toLowerCase();
    out.push({ obj: o, box: b, words: [...new Set(kind.split(/[^a-z]+/).filter((w) => w.length > 1 && !/^(prop|mascot|person|animal|table|kid|guy|push|order|thing|stuff|row|counter|actor|appliance|of|the|building)$/.test(w)).map(one))], ...(written.length ? { text: written.join(" ") } : {}) }); }
  // lo que va junto (la hermana dentro de la caja de la bici) es una sola cosa
  for (const a of out) for (const q of out) if (a !== q && Math.abs((a.obj.userData.nearX as number) - (q.obj.userData.nearX as number)) < 0.3) { const d = q.box.clone().translate(q.obj.position).translate(a.obj.position.clone().negate()); a.box.union(d); a.words = [...new Set([...a.words, ...q.words])]; if (q.text && !(a.text ?? "").includes(q.text)) a.text = `${a.text ?? ""} ${q.text}`.trim(); }
  return out;
}
/** ¿A quién va el corte? A la pieza si la frase la nombra, si el sujeto es ella («she pushes the TV», «now it's a chair») o si él le hace algo («so you light it»); a él
 *  en todo lo demás («you say no», «where is it from?») y cuando lo que se nombra es lo que lleva en la mano. */
const GO = /^\W*(?:(?:and|so|but|then|now|because|when|plus)\b\W*)+/i, SHE = /^\W*(she|he|it|they|this|that|she's|he's|it's|they're|that's|there's)\b/i, DOES = /^\W*you \w+ (it|her|him|them|his|the)\b/i;
/** ¿La frase nombra algo de lo que tiene a los lados? («three grandmas», con una a cada lado): el plano se queda abierto, no se cierra sobre él. */
/** Las cosas de al lado que nombra la frase («three grandmas»: todas las abuelas). */
export const starsNamed = (stars: Star[], text: string) => stars.filter((s) => starsTold([s], text));
export const starsTold = (stars: Star[], text: string) => { const ws = wordsIn(text); return stars.some((s) => ws.some((w) => s.words.includes(w) || (SAME[w] ?? []).some((q) => s.words.includes(q))) || sameSign(s, text)); };
/** ¿Hay al lado algo con letras? */
export const starsRead = (stars: Star[]) => stars.some((s) => !!s.text);
/** ¿La frase la protagoniza él? («you tape everything», «and you push it»): hay que verle haciéndolo. «The moon», «she thinks about it» y «your car» son de lo otro. */
export const hisDoing = (text: string) => /^\W*(?:you|i|we)(?:'(?:re|ve|ll|d|m))?\b/i.test(text.replace(/[’]/g, "'").replace(GO, ""));
export function starFor(stars: Star[], text: string, o: { held?: string; lone?: boolean; whole?: boolean } = {}): Star | null {
  if (!stars.length || !text.trim() || (stars.some((s) => s.obj.userData.nearX < 0) && stars.some((s) => s.obj.userData.nearX > 0))) return null;   // con cosas a los dos lados, el plano general
  const ws = wordsIn(text), inHand = (o.held ?? "").toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2).map(one); if (inHand.some((w) => ws.includes(w))) return null;
  const hit = stars.find((s) => ws.some((w) => s.words.includes(w) || (SAME[w] ?? []).some((q) => s.words.includes(q))) || sameSign(s, text)), say = text.replace(/[’]/g, "'").replace(GO, "");
  const s = hit ?? (!o.lone && !o.whole && !/\?/.test(text) && (SHE.test(say) || DOES.test(say)) ? [...stars].sort((a, b) => Math.abs(a.obj.userData.nearX) - Math.abs(b.obj.userData.nearX))[0] : null); if (!s) return null;
  return s;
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
