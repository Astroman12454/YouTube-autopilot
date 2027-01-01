/** CADA LETRERO CON SU LETRA (31-12-2026, Luis: «hay que seguir mejorando los gráficos escenarios y personajes»). Todo lo escrito dentro del dibujo —la panadería, el juzgado, la lápida, la nota de la nevera, el
 *  cartón del que protesta— iba con la misma letra gorda, que además es la de los subtítulos: se notaba que lo había puesto un ordenador. Ahora cada cosa lleva la suya: la panadería, cursiva; el juzgado, de piedra;
 *  la nota, a rotulador; la caja, de plantilla. La elige la pieza y lo que pone, no el azar, así que el mismo letrero sale igual en todos los planos.
 *  No cambia ninguna medida: quien pinta sigue haciendo sus cuentas con la letra de siempre (`measureText` no se toca) y la nueva entra en el mismo hueco, igual de ancha como mucho y centrada a la misma altura.
 *  Lo que va en una pantalla (móvil, tele, marcador) se queda como estaba: ahí la letra lisa es la de verdad.
 *  Tipos de letra libres (OFL y Apache), con su licencia en `public/fonts`. */
import { has } from "./upgrades";

type C2 = CanvasRenderingContext2D;
export type Voice = "neon" | "rotulador" | "boli" | "piedra" | "taco" | "oeste" | "cursiva" | "redonda" | "plantilla" | "via" | "feria" | "comic" | "imprenta" | "pixel";
/** `f` tipo de letra, `w` grosor, `bold` repaso del trazo (partes del tamaño) para las finas, `up` cuánto puede crecer de alto si le sobra ancho, `low` = «Bakery» y no «BAKERY»: la cursiva no se escribe en mayúsculas. */
export type Face = { f: string; w?: number; bold?: number; up?: number; low?: boolean };
export const FACES: Record<Voice, Face[]> = {
  rotulador: [{ f: "Permanent Marker" }], boli: [{ f: "Gochi Hand", bold: 0.045, up: 1.3 }], piedra: [{ f: "Cinzel", w: 900, bold: 0.012 }], taco: [{ f: "Alfa Slab One" }], oeste: [{ f: "Rye", bold: 0.012 }],
  cursiva: [{ f: "Lobster", up: 1.3, low: true }, { f: "Shrikhand", up: 1.22, low: true }], neon: [{ f: "Pacifico", up: 1.2, low: true, bold: 0.02 }, { f: "Lobster", up: 1.3, low: true }], redonda: [{ f: "Fredoka", w: 700, bold: 0.02 }, { f: "Titan One" }], plantilla: [{ f: "Saira Stencil One", up: 1.2 }], via: [{ f: "Oswald", w: 700, up: 1.2 }],
  feria: [{ f: "Luckiest Guy", up: 1.16 }], comic: [{ f: "Bangers", up: 1.2 }], imprenta: [{ f: "Abril Fatface" }], pixel: [{ f: "Press Start 2P", up: 1 }],
};
/** Archivo de cada una (`public/fonts`), para cargarlas antes del primer fotograma (Episode.tsx). */
export const FILES: [string, string, string][] = [["Permanent Marker", "permanent-marker", "400"], ["Gochi Hand", "gochi-hand", "400"], ["Cinzel", "cinzel-900", "900"], ["Alfa Slab One", "alfa-slab-one", "400"], ["Rye", "rye", "400"], ["Lobster", "lobster", "400"], ["Shrikhand", "shrikhand", "400"], ["Pacifico", "pacifico", "400"],
  ["Fredoka", "fredoka-700", "700"], ["Titan One", "titan-one", "400"], ["Saira Stencil One", "saira-stencil-one", "400"], ["Oswald", "oswald-700", "700"], ["Luckiest Guy", "luckiest-guy", "400"], ["Bangers", "bangers", "400"], ["Abril Fatface", "abril-fatface", "400"], ["Press Start 2P", "press-start-2p", "400"]];

/** Por la pieza. `null` = se queda como estaba (pantallas, marcadores, lo que ya tiene su letra). */
const BY_PIECE: [RegExp, Voice | null][] = [
  [/^actor$|phone|chat|^dm_|screen|laptop|monitor|tablet|gps|_tv|tv_|\btv|jumbotron|score|digits|clock|timer|meter|news_|thermo|scale|usa_map|year_line|vote|remote|keyboard|car_dash|pass_|_app$|photo_post|tele\d/, null],
  [/neon/, "neon"], [/wave_words|cam_word|^bam|onoma/, "comic"], [/arcade|video_?game/, "pixel"], [/grave|tomb|statue|pedestal|plaque|monument/, "piedra"], [/cake/, "cursiva"], [/^car_|street_sign|road_(?!case)|plate$/, "via"], [/dumpster|crate/, "plantilla"],
  [/fans|pro_stands|protest|picket|cardboard|napkin|name_cup|name_tag|sticky|homemade|lemonade_stand|under_bed|attic|white_?board|chalk|polaroid|photo_frame|^banner/, "rotulador"], [/list_paper|^list|^to_?do|notebook|letter_|diary|recipe/, "boli"],
];
/** Por lo que pone. Manda la primera que encaja. */
const BY_WORD: [RegExp, Voice][] = [
  [/\br\.? ?i\.? ?p\b|here lies|founder|loving memory|\bcourt\b|judge|justice|\bbank\b|museum|library|(city|town) hall|universit|college|academy|chapel|church|cathedral|capitol|embassy|\bteller\b|\bthe law\b/i, "piedra"],
  [/saloon|\bwanted\b|rodeo|western|cowboy|corral|gold rush|bull ?rid/i, "oeste"],
  [/^(to|from): |free hugs|honk if|\blost\b|missing|yard sale|garage sale|sorry we|back in \d|for sale|we want|go mom|you got this|still here|no more mondays/i, "rotulador"],
  [/fragile|\barmy\b|military|restricted|area 51|top secret|classified|prison|\bjail\b|warehouse|explosive|\btnt\b|hazard|property of|this side up|do not (open|touch|press)|\bstage a\b|keep out|unit \d|storage/i, "plantilla"],
  [/game over|player \d|insert coin|high score|press start|final boss|level (\d|up)|arcade|joystick|\bpixel|1[ -]?up\b|video ?games?/i, "pixel"],
  [/\bnews\b|\btimes\b|\bdaily\b|gazette|certificate|diploma|a novel|\bnovel\b|volume|chapter|\baward|employee|of the (year|month)|\bgala\b|\bterms\b|contract|mortgage|\bwill\b.*testament|vase|\bopera\b|\bwine\b/i, "imprenta"],
  [/diner|bakery|caf[eé]\b|coffee|pizz|pasta|trattoria|salon|\bspa\b|wedding|just married|motel|hotel|bistro|boutique|flower|florist|ice cream|sweet home|\bhome\b.*\bsweet\b|bless|grandma|grandpa|sweet dreams|big day|\blove\b|welcome|happy birthday|cupcake|donut|dessert|\bbar\b|cocktail|tavern|\bpub\b|karaoke|sunset|beach|resort|breakfast|dinner|brunch|restaurant|kitchen/i, "cursiva"],
  [/post office|\bus mail\b|sheriff|general store|bbq|barbecue|smoke ?house|steak|brisket|ranch|hardware|\bfeed\b|brew|barber|est\.? ?\d|tattoo|\bgym\b|iron|lumber|\bfarm|ranger|fire dept|station|motor|garage|saddle|\bbooks?\b/i, "taco"],
  [/\btoys?\b|\bkids?\b|\bbab(y|ies)\b|\bpets?\b|pupp|candy|burger|shake|nursery|daycare|\bplay\b|\bzoo\b|laund|wash|cereal|\bmilk\b|shoes?|bubble|\bducks?\b|nugget|snack|lemonade|cookie|gift|\brex\b|bella/i, "redonda"],
  [/\bsale\b|winner|jackpot|grand opening|\bgame\b|\bparty\b|carnival|circus|\bshow\b|smash|boom|champion|\bslam\b|\bfree\b|prize|\bfest\b|festival|\btour\b|noise|touchdown|\bhappy\b|lucky|fun\b|rides?\b|\bnew year\b|hot dog|corn dog|nacho|taco|churro|movies?\b|cinema|theat(er|re)|toys?\b/i, "feria"],
  [/\bstop\b|\bexit\b|^no\b|\bno (parking|smoking|entry|dogs|shoes)|\bgate\b|aisle|speed|limit|parking|\bmi\b|\bnext\b|\broad\b|\bstreet\b|\bave\b|miles|\btaxi\b|police|rest ?rooms?|warning|danger|caution|detour|security|returns|departures|arrivals|sold out|closed|\bopen\b|tickets?|\bsec\b|\bclass\b|\bvip\b|\bboss\b|department|office|downtown|\bbus\b|\bgas\b|\bmart\b|market|hospital|clinic|pharmacy|dentist|doctor|\bair\b|\bst\b|for lease|building|laser|\b\d+(st|nd|rd|th)\b/i, "via"],
];
/** Una tienda o un cartel de calle sin palabra conocida: una de estas, siempre la misma para el mismo nombre. */
const SHOP: Voice[] = ["cursiva", "taco", "redonda", "feria", "via"], STREET = /storefront|store|shop|neon|billboard|sign|facade|front|food_truck|booth|stand|marquee|awning|cartel|_street|_town|_world|card_home|doors/;
/** Lo que cuelga en una pared de casa o de un local: bordado, imprenta… Y las cosas del supermercado, letra de paquete. */
const WALL: Voice[] = ["cursiva", "imprenta", "redonda", "taco"], PACK = /aisle|freezer|cabinet|fridge|can_|cereal|bag_|blister|pantry/;

const hash = (s: string) => { let h = 7; for (const ch of s.toUpperCase().replace(/[^A-Z0-9]/g, "")) h = (h * 31 + ch.charCodeAt(0)) % 100003; return h; };
const WORDY = /[A-Za-zÁÉÍÓÚÑáéíóúñ]{2}/;
/** La letra que le toca a un texto dentro de una pieza; `null`: la de siempre. `all`: todo lo que pone la pieza, si ese texto es una parte («JOE'S» de «JOE'S ¦ DINER»): así los dos renglones llevan la misma. */
export function faceFor(kind: string, words: string, all = ""): Face | null {
  const w = all || words; if (!WORDY.test(w)) return null; const v = voiceFor(kind, words, all); if (!v) return null; const F = FACES[v]; return F[hash(w) % F.length];
}
const plainText = (s: string) => s.replace(/[|/\n¦]+/g, " ").replace(/\s+/g, " ").trim(), byWord = (t: string): Voice | null => BY_WORD.find(([r]) => r.test(t))?.[1] ?? null;
export function voiceFor(kind: string, words: string, all = ""): Voice | null {
  for (const [r, v] of BY_PIECE) if (r.test(kind)) return v; const t = plainText(all || words), v = byWord(plainText(words)) ?? (all ? byWord(t) : null); if (v) return v;
  return STREET.test(kind) ? SHOP[hash(t) % SHOP.length] : /^wall_/.test(kind) ? WALL[hash(t) % WALL.length] : PACK.test(kind) ? "redonda" : /^(board|podium|lectern|panel|hand_dryer)$/.test(kind) ? "via" : null;
}

// ------------------------------------------------------------------ quién se está montando
type Now = { kind: string; words: string };
let NOW: Now | null = null; const OWN = new WeakMap<object, Face | null>();
/** Los textos que lleva una pieza en sus opciones (`text`, `lines`, `sign`…), en orden. */
export function wordsOf(o: unknown, deep = 0): string {
  if (typeof o === "string") return WORDY.test(o) && !o.startsWith("#") && (o.toUpperCase() === o || /\s/.test(o)) ? o : ""; if (!o || typeof o !== "object" || deep > 4) return "";
  return (Array.isArray(o) ? o : Object.entries(o as Record<string, unknown>).filter(([k]) => !/^(who|pose|mood|near|desc|look|name|kind|of)$/.test(k) || (k === "name" && !deep)).map((e) => e[1])).map((q) => wordsOf(q, deep + 1)).filter(Boolean).join(" ¦ ");
}
/** Monta algo sabiendo qué pieza es y qué pone: lo que escriba, con su letra. */
export function lettered<T>(kind: string, o: unknown, build: () => T): T { const was = NOW; NOW = { kind, words: wordsOf(o) }; try { return build(); } finally { NOW = was; } }
/** Fija a mano la letra de un lienzo (`null`: la de siempre). */
export const letterOf = (cv: object | undefined, f: Face | null) => { if (cv) OWN.set(cv, f); };
/** Los pósteres de cada sitio (Art.ts): si lo que ponen no manda, el sitio. */
const THEME: Record<string, Voice> = { gym: "plantilla", food: "feria", office: "imprenta", school: "redonda", wedding: "cursiva", police: "via", law: "piedra", club: "comic", clinic: "redonda", store: "feria" };
export const posterLetter = (cv: object | undefined, theme: string, words: string) => { const t = BY_WORD.find(([r]) => r.test(words)), v = t ? t[1] : THEME[theme]; letterOf(cv, v ? FACES[v][hash(words) % FACES[v].length] : null); };
/** Un rótulo suelto: si no lo está montando ya una pieza (que manda), su letra sale de lo que pone. */
export const claim = (cv: object, text: string, kind = "sign") => { if (!NOW) OWN.set(cv, faceFor(kind, text)); };
/** «JOE'S DINER» → «Joe's Diner»; las siglas y las cifras, como estaban. */
export const lowered = (s: string) => s.replace(/[A-ZÁÉÍÓÚÑ][A-ZÁÉÍÓÚÑ'’]+/g, (w) => (/^(VIP|DJ|TV|USA|BBQ|NYC|LA|II|III|AM|PM|ATM|FBI|DMV|CEO|RV|HQ|UFO|IRS|HOA|ER|PC|DVD|HR|WOD)$/.test(w) || w === "US" && /\bUS (MAIL|POST|ARMY|NAVY|GOV|OPEN)/.test(s) ? w : w[0] + w.slice(1).toLowerCase()));

// ------------------------------------------------------------------ escribir
const PLAIN = /^\s*(?:"?Montserrat|"?Arial)/i, HANDY = /Comic Neue|Marker Felt/ /* piezas que ya la pedían a mano, con un tipo que no estaba */, SIZE = /([\d.]+)px\s*(.*)$/; let on = false;
function own(c: C2, s: string): Face | null {
  const cv = c.canvas as object, f = OWN.get(cv); if (f !== undefined) return f; if (!NOW) return null;
  const t = s.trim(), all = t && NOW.words.includes(t) ? NOW.words : ""; if (!WORDY.test(t)) return all ? faceFor(NOW.kind, t, all) : null;   // el precio de la carta, con la letra de la carta; el «$9» de un sello, no
  const g = faceFor(NOW.kind, t, all); OWN.set(cv, g); return g;
}
const H = (c: C2) => { const m = c.measureText("H"), a = m.actualBoundingBoxAscent ?? 0, d = m.actualBoundingBoxDescent ?? 0; return { h: a + d, c: (a - d) / 2 }; };
/** Hasta qué tamaño puede llegar sin salirse del lienzo por arriba ni por abajo (el nombre de la tarta perdía los pies de las letras): `mid` es el centro de las mayúsculas y `b` las medidas de la nueva a su tamaño. Girado, sin tope. */
function fits(c: C2, s: string, mid: number, b: { c: number }): number {
  const T = c.getTransform?.(), hd = c.canvas?.height; if (!T || !hd || Math.abs(T.b) > 0.02 || !(T.d > 0)) return Infinity;
  const m = c.measureText(s), up = (m.actualBoundingBoxAscent ?? 0) - b.c, low = (m.actualBoundingBoxDescent ?? 0) + b.c, top = mid + T.f / T.d, end = (hd - T.f) / T.d - mid; return 0.98 * Math.min(up > 0 ? top / up : Infinity, low > 0 ? end / low : Infinity);
}
/** Una sola vez, al cargar: lo que se escriba en un lienzo mientras se monta una pieza sale con su letra. */
export function wearLetters(P: { fillText: C2["fillText"]; strokeText: C2["strokeText"] } | undefined = typeof CanvasRenderingContext2D === "undefined" ? undefined : CanvasRenderingContext2D.prototype) {
  if (on || !P) return; on = true;
  for (const key of ["fillText", "strokeText"] as const) {
    const plain = P[key];
    P[key] = function (this: C2, s0: string, x: number, y: number, max?: number) {
      let s = String(s0); const go = () => (max === undefined ? plain.call(this, s, x, y) : plain.call(this, s, x, y, max)); if (!has("clean_frame")) return go();
      const q = SIZE.exec(this.font), hand = q && HANDY.test(q[2]); if (!q || !(hand || PLAIN.test(q[2]))) return go(); const f = hand ? FACES.rotulador[0] : own(this, s); if (!f) return go();
      const px = Number(q[1]), w0 = Math.min(this.measureText(s).width, max ?? Infinity), a = H(this); if (!(w0 > 0) || !(a.h > 0)) return go(); this.save();
      if (f.low) s = lowered(s); const set = (z: number) => { this.font = `${f.w ?? 400} ${z}px "${f.f}", Montserrat, Arial`; }; set(px); const w1 = this.measureText(s).width, b = H(this); if (!(w1 > 0) || !(b.h > 0)) { this.restore(); return go(); }
      const same = a.h / b.h, k = Math.min(w0 / w1, same * (f.up ?? 1.1), Math.max(0.72 * same, fits(this, s, y - a.c, b))); set(px * k); const yy = y - a.c + b.c * k; plain.call(this, s, x, yy);
      if (f.bold && key === "fillText") { this.lineWidth = px * k * f.bold; this.lineJoin = "round"; this.strokeStyle = this.fillStyle; STROKE!.call(this, s, x, yy); } this.restore();
    };
    if (key === "strokeText") STROKE = plain;
  }
}
let STROKE: C2["strokeText"] | null = null;
