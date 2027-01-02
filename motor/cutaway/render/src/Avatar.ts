/** RETRATOS PARA EL MÓVIL (25-12-2026): la llamada de MOM y los mensajes del jefe enseñaban una «M» y una «B» en un círculo, y el móvil de cerca, un muñeco sin cara. Aquí cada contacto
 *  tiene su foto dibujada: la familia y el reparto, con su pelo, sus gafas y su ropa; quien no es del reparto, alguien distinto según su nombre; los bancos, la policía o el
 *  número oculto, su símbolo. En el canal de Rocco son mapaches.
 *  Son trazos (`d` de SVG) en un círculo de radio 100 con centro en el origen: valen igual para los rótulos planos (React, `Portrait` en InfoScene) y para la pantalla del móvil 3D (canvas). */
export interface Shape { d: string; fill?: string; stroke?: string; w?: number }
type Hair = "bald" | "short" | "crop" | "spiky" | "bun" | "ponytail" | "long" | "bob" | "curly" | "swoop" | "afro" | "curls" | "braids";
interface Look { skin: string; hair: Hair; hairC: string; shirt: string; shirt2?: string; glasses?: boolean; stache?: string; beard?: string; lashes?: boolean; lips?: string; pearls?: boolean; tie?: string; coat?: string; hat?: "police" | "santa" | "chef" | "cap"; bg?: string; cross?: boolean }
const INK = "#1b1d2e";
const el = (x: number, y: number, rx: number, ry = rx) => `M ${x - rx} ${y} a ${rx} ${ry} 0 1 0 ${2 * rx} 0 a ${rx} ${ry} 0 1 0 ${-2 * rx} 0 Z`;
const L: Record<string, Look> = {
  mom: { skin: "#f4c4a4", hair: "bun", hairC: "#8a6a4a", shirt: "#d86a8a", glasses: true, lashes: true, lips: "#c8406a", pearls: true, bg: "#ffd9a0" }, dad: { skin: "#f0b48c", hair: "bald", hairC: "#b8b8b8", shirt: "#4a7a4a", glasses: true, stache: "#b0b0b0", bg: "#bfe3f5" },
  brother: { skin: "#f2b88f", hair: "spiky", hairC: "#6a4a22", shirt: "#3a6ad0", bg: "#ffe07a" }, sister: { skin: "#f2b88f", hair: "ponytail", hairC: "#7a4a22", shirt: "#b06ad8", lashes: true, lips: "#d0506a", bg: "#c9f0d0" }, girlfriend: { skin: "#e8b896", hair: "long", hairC: "#3a2214", shirt: "#e03a4a", lashes: true, lips: "#c0283a", bg: "#ffc9d6" },
  grandma: { skin: "#f0c8b0", hair: "bun", hairC: "#e8e8e8", shirt: "#a98ad0", glasses: true, pearls: true, lips: "#c8607a", bg: "#ffe3b3" }, grandpa: { skin: "#eec2a2", hair: "bald", hairC: "#f0f0ee", shirt: "#8a6a4a", glasses: true, stache: "#f0f0ee", bg: "#cfe6c4" }, boss: { skin: "#f2c8a8", hair: "bald", hairC: "#9a9a9a", shirt: "#f4f4f2", coat: "#3a3e46", tie: "#c8202a", glasses: true, bg: "#c6d2e8" },
  cop: { skin: "#e8a880", hair: "short", hairC: "#3a2a1a", shirt: "#23305a", stache: "#3a2a1a", hat: "police", bg: "#b9d3ff" }, doctor: { skin: "#c8946a", hair: "bun", hairC: "#1d1414", shirt: "#6ac0d8", coat: "#f6f6f4", glasses: true, lashes: true, bg: "#d4f3ee" }, cashier: { skin: "#8a5a3a", hair: "ponytail", hairC: "#1d1414", shirt: "#d6262e", lashes: true, bg: "#ffe07a" },
  herdad: { skin: "#e8b08c", hair: "crop", hairC: "#aab0bc", shirt: "#e2a11c", stache: "#aab0bc", bg: "#c9e6d8" },
  gary: { skin: "#f4c9a6", hair: "swoop", hairC: "#e6b94a", shirt: "#7ab8e8", bg: "#d8f2b8" }, mocker: { skin: "#f2c09a", hair: "spiky", hairC: "#e8c860", shirt: "#2ecc71", glasses: true, bg: "#ffd0e6" }, santa: { skin: "#f4c2a8", hair: "short", hairC: "#f4f4f2", shirt: "#d6262e", beard: "#f7f5ee", hat: "santa", bg: "#bfe3f5" },
  earl: { skin: "#f9c79e", hair: "short", hairC: "#7a4a22", shirt: "#d6262e", beard: "#7a4a22", hat: "cap", bg: "#8ad0f0" },
  // los vecinos de la barbacoa (26-12-2026): los mismos colores que sus fichas de Toon3D
  loretta: { skin: "#a86e4a", hair: "curls", hairC: "#dfe0ea", shirt: "#a678e0", glasses: true, lashes: true, lips: "#a83a5a", pearls: true, bg: "#ffe3b3" }, bernice: { skin: "#8a5638", hair: "bob", hairC: "#9a9aa6", shirt: "#18b4aa", lashes: true, lips: "#d0406a", bg: "#ffd0e6" }, odessa: { skin: "#9a6040", hair: "afro", hairC: "#f0f0f4", shirt: "#ffa62e", lashes: true, lips: "#b8324a", bg: "#bfe3f5" },
  otis: { skin: "#8f5a3c", hair: "bald", hairC: "#e4e4ea", shirt: "#2f86e0", stache: "#e4e4ea", bg: "#ffe07a" }, marcus: { skin: "#7e4e34", hair: "crop", hairC: "#221814", shirt: "#34a860", stache: "#221814", bg: "#ffd9a0" }, tanya: { skin: "#b07a54", hair: "braids", hairC: "#2a1c18", shirt: "#f0506a", lashes: true, lips: "#c8304a", bg: "#c9f0d0" }, denise: { skin: "#9a6040", hair: "afro", hairC: "#2a1c18", shirt: "#ffe04a", lashes: true, lips: "#c8304a", bg: "#d9cff2" },
  landlord: { skin: "#e9b08a", hair: "short", hairC: "#5a4030", shirt: "#a0763c", stache: "#5a4030", bg: "#e6dcc4" }, chef: { skin: "#f0b48c", hair: "short", hairC: "#2a1a12", shirt: "#ffffff", stache: "#2a1a12", hat: "chef", bg: "#ffd9a0" },
};
const WHO: [RegExp, string][] = [[/^(MOM|MOMMY|MAMA|MA|MOTHER|WIFE'S MOM|MOM-?IN-?LAW)$/, "mom"], [/^(DAD|DADDY|PA|POP|FATHER|DAD-?IN-?LAW)$/, "dad"], [/^(BRO|BROTHER|LIL BRO|BIG BRO|SON)$/, "brother"], [/^(SIS|SISTER|DAUGHTER|COUSIN)$/, "sister"], [/^(BABE|BAE|WIFE|GIRLFRIEND|HONEY|MY WIFE|EX|MY EX|CRUSH|DATE)$/, "girlfriend"],
  [/^(GRANDMA|NANA|GRANNY|GRAN|NONNA|MEEMAW|JUNE|AUNT.*)$/, "grandma"], [/^(GRANDPA|PAPA|GRAMPS|UNCLE.*)$/, "grandpa"], [/^(BOSS|MY BOSS|MANAGER|HR|CEO|WORK|THE OFFICE|OFFICE|HARGROVE)$/, "boss"], [/^(COPS?|POLICE|SHERIFF|OFFICER.*|DOUG)$/, "cop"], [/^(DOCTOR|DR\.?.*|DENTIST|VET|NURSE|CLINIC|HOSPITAL)$/, "doctor"], [/^(CASHIER|TASHA|STORE)$/, "cashier"], [/^EARL$/, "earl"], [/^HERDAD$/, "herdad"], [/^(MISS LORETTA|LORETTA)$/, "loretta"], [/^BERNICE$/, "bernice"], [/^ODESSA$/, "odessa"], [/^(UNCLE OTIS|OTIS)$/, "otis"], [/^MARCUS$/, "marcus"], [/^TANYA$/, "tanya"], [/^DENISE$/, "denise"], [/^(GARY|NEIGHBOU?R)$/, "gary"], [/^(BRAYDEN|DEX)$/, "mocker"], [/^(SANTA|SANTA CLAUS|ST\.? NICK)$/, "santa"], [/^(LANDLORD|HOA|SUPER)$/, "landlord"], [/^(CHEF|PIZZA|PIZZERIA)$/, "chef"]];
const SIGN: [RegExp, string, string][] = [[/^(BANK|MY BANK|VENMO|LOAN.*|CREDIT.*|IRS|TAXES)$/, "$", "#2f9e5a"], [/^(911|EMERGENCY)$/, "!", "#e23b30"], [/^(UNKNOWN|NO CALLER.*|PRIVATE|SPAM.*|SCAM.*|\?+)$/, "?", "#7c8598"]];
const hash = (s: string, k: number) => { let h = 2166136261 ^ k; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 1000) / 1000; };
const from = <T,>(a: readonly T[], u: number) => a[Math.min(a.length - 1, Math.floor(u * a.length))];
function anyone(n: string): Look {   // alguien de fuera del reparto: siempre el mismo para el mismo nombre
  const she = /(A|E|Y|I)$/.test(n) && hash(n, 5) < 0.8; return { skin: from(["#f2b88f", "#e8a880", "#c8946a", "#8a5a3a", "#f4c9a6"], hash(n, 1)), hairC: from(["#3a2214", "#1d1414", "#8a4a22", "#d8a24a", "#5a3a2a", "#b0502a"], hash(n, 2)), hair: she ? from(["bob", "long", "ponytail", "curly"] as const, hash(n, 3)) : from(["short", "crop", "swoop", "curly", "spiky"] as const, hash(n, 3)),
    shirt: from(["#e2533c", "#3a8ad6", "#2ea86a", "#e8a22a", "#8a5ab0", "#24b3a8"], hash(n, 4)), glasses: hash(n, 6) < 0.3, lashes: she, lips: she ? "#c8406a" : undefined, stache: !she && hash(n, 7) < 0.25 ? "#3a2a1a" : undefined, bg: from(["#ffe07a", "#bfe3f5", "#ffc9d6", "#c9f0d0", "#ffd9a0", "#d9cff2"], hash(n, 8)) };
}
/** Los trazos del retrato de un contacto. `coon`: en el canal de Rocco, un mapache con esa ropa. */
export function portrait(who: string, coon = false): Shape[] {
  const n = who.trim().toUpperCase(), sg = SIGN.find(([re]) => re.test(n)), key = WHO.find(([re]) => re.test(n))?.[1], q = key ? L[key] : anyone(n), out: Shape[] = [], put = (d: string, fill?: string, w = 5, stroke = INK) => out.push({ d, fill, ...(w ? { stroke, w } : {}) });
  if (sg) { put(el(0, 0, 100), sg[2], 0); if (sg[1] === "$") { put("M 34 -30 C 26 -50 -34 -52 -34 -22 C -34 6 36 -8 36 24 C 36 54 -30 52 -38 28", undefined, 20, "#fff"); put("M 0 -66 V 66", undefined, 16, "#fff"); } else if (sg[1] === "!") { put("M 0 -58 V 16", undefined, 28, "#fff"); put(el(0, 52, 15), "#fff", 0); } else { put("M -32 -26 C -30 -66 34 -64 34 -26 C 34 0 0 0 0 28", undefined, 21, "#fff"); put(el(0, 62, 13), "#fff", 0); } return out; }
  put(el(0, 0, 100), q.bg ?? "#ffe07a", 0); const S = coon ? "#8e939c" : q.skin;
  // lo de detrás de la cabeza
  if (!coon) { if (q.hair === "long") put("M -52 -14 C -66 30 -62 70 -48 84 H 48 C 62 70 66 30 52 -14 Z", q.hairC); if (q.hair === "bob") put("M -54 -10 C -62 24 -58 44 -46 52 H 46 C 58 44 62 24 54 -10 Z", q.hairC); if (q.hair === "ponytail") put("M 40 -40 C 84 -48 88 6 66 34 C 62 10 54 -8 36 -16 Z", q.hairC); if (q.hair === "bun") put(el(0, -72, 22, 19), q.hairC); if (q.hair === "afro") put("M -56 4 C -78 -6 -80 -34 -62 -44 C -64 -66 -40 -80 -24 -74 C -14 -90 16 -90 26 -74 C 42 -80 64 -66 62 -44 C 80 -34 78 -6 56 4 Z", q.hairC); if (q.hair === "braids") { [-1, 1].forEach((s) => [44, 57].forEach((x, i) => { put(`M ${s * x} -20 C ${s * (x + 9)} 10 ${s * (x + 7)} 40 ${s * (x + 1)} ${76 - 8 * i}`, undefined, 17, INK); put(`M ${s * x} -20 C ${s * (x + 9)} 10 ${s * (x + 7)} 40 ${s * (x + 1)} ${76 - 8 * i}`, undefined, 9, q.hairC); })); } }
  else [-1, 1].forEach((s) => { put(el(s * 44, -48, 21, 22), S); put(el(s * 44, -46, 10, 11), "#5a5e68", 0); });
  // hombros
  put("M -84 112 C -80 70 -42 60 -20 56 H 20 C 42 60 80 70 84 112 Z", q.coat ?? q.shirt); if (q.coat) put("M -22 56 L 0 100 L 22 56 Z", q.shirt); if (q.tie) put("M -7 62 H 7 L 10 98 L 0 108 L -10 98 Z", q.tie, 4);
  if (!coon) { put("M -15 34 V 60 C -8 70 8 70 15 60 V 34 Z", S); [-1, 1].forEach((s) => put(el(s * 48, 0, 10, 13), S)); put("M -47 -8 C -47 -52 47 -52 47 -8 C 47 34 26 50 0 50 C -26 50 -47 34 -47 -8 Z", S); }
  else { put("M -62 4 C -62 -44 62 -44 62 4 C 62 34 30 52 0 52 C -30 52 -62 34 -62 4 Z", S); put("M -60 -6 C -40 -26 -14 -14 0 -8 C 14 -14 40 -26 60 -6 C 54 22 20 22 0 12 C -20 22 -54 22 -60 -6 Z", "#3a3d44", 0); put(el(0, 30, 24, 17), "#eef0f2", 0); }
  if (q.pearls) [-24, -12, 0, 12, 24].forEach((x) => put(el(x, 68 - Math.abs(x) * 0.28, 6), "#fdfaf0", 3));
  // ojos, nariz y boca
  const ey = coon ? 0 : -4; [-18, 18].forEach((x) => { put(el(x, ey, 12, 14), "#ffffff", 4); put(el(x + (x < 0 ? 2 : -2), ey + 2, 6, 7), INK, 0); put(el(x + 1, ey - 2, 2.4), "#ffffff", 0); if (q.lashes) put(`M ${x - 12} ${ey - 11} L ${x - 17} ${ey - 17} M ${x + 12} ${ey - 11} L ${x + 17} ${ey - 17}`, undefined, 4); });
  if (!coon) { put(el(0, 13, 9, 8), "#ff8a6a", 4); [-32, 32].forEach((x) => put(el(x, 16, 7, 4.5), "#ff9a8a", 0)); } else put(el(0, 21, 9, 7), "#1b1d2e", 0);
  if (q.beard) put(q.hat === "cap" ? "M -47 6 C -46 46 -26 68 0 68 C 26 68 46 46 47 6 C 44 24 34 33 21 30 C 13 28 8 24 0 24 C -8 24 -13 28 -21 30 C -34 33 -44 24 -47 6 Z" : "M -47 4 C -46 44 -26 66 0 66 C 26 66 46 44 47 4 C 34 22 18 20 0 20 C -18 20 -34 22 -47 4 Z", q.beard);
  if (q.stache) put("M 0 21 C -10 16 -26 22 -28 33 C -16 32 -6 31 0 28 C 6 31 16 32 28 33 C 26 22 10 16 0 21 Z", q.stache, 4);
  put(coon ? "M -11 35 C -6 43 6 43 11 35" : q.stache ? "M -9 37 C -4 41 4 41 9 37" : "M -15 28 C -8 40 8 40 15 28", undefined, q.lips ? 6 : 4.5, q.lips ?? INK);
  // pelo de delante
  if (!coon) { const h = q.hairC;
    if (q.hair === "bald") [-1, 1].forEach((s) => put(`M ${s * 47} -14 C ${s * 56} -6 ${s * 55} 10 ${s * 46} 12 C ${s * 42} 2 ${s * 42} -8 ${s * 47} -14 Z`, h, 4));
    else if (q.hair === "spiky") put("M -49 -10 L -54 -36 L -38 -34 L -34 -60 L -16 -46 L -2 -68 L 10 -46 L 30 -60 L 34 -36 L 53 -36 L 48 -10 C 34 -26 -34 -26 -49 -10 Z", h);
    else if (q.hair === "curly") ["-40,-30", "-22,-46", "0,-52", "22,-46", "40,-30"].forEach((p) => { const [x, y] = p.split(",").map(Number); put(el(x, y, 17), h, 4); });
    else if (q.hair === "curls") [[-47, -14, 12], [-44, -32, 14], [-29, -47, 15], [-10, -55, 15], [11, -55, 15], [30, -47, 15], [44, -32, 14], [47, -14, 12], [-18, -38, 13], [3, -41, 13], [22, -36, 12]].forEach(([x, y, r]) => put(el(x, y, r), h, 4));
    else if (q.hair === "afro") put("M -51 -6 C -50 -18 -42 -28 -31 -27 C -22 -37 -8 -36 0 -31 C 9 -37 24 -36 31 -27 C 43 -28 50 -18 51 -6 C 58 -40 34 -62 0 -62 C -34 -62 -58 -40 -51 -6 Z", h, 0);
    else if (q.hair === "braids") { put("M -50 -6 C -56 -60 56 -60 50 -6 C 42 -26 20 -34 0 -34 C -20 -34 -42 -26 -50 -6 Z", h); [-26, 0, 26].forEach((x) => put(`M ${x} ${-34 + Math.abs(x) * 0.16} Q ${x * 0.8} -46 ${x * 0.5} -55`, undefined, 3)); }
    else if (q.hair === "crop") put("M -47 -14 C -46 -56 46 -56 47 -14 C 30 -34 -30 -34 -47 -14 Z", h);
    else if (q.hair === "swoop") put("M -49 -8 C -54 -58 30 -76 52 -34 C 54 -22 50 -14 48 -8 C 40 -30 0 -22 -20 -36 C -28 -26 -44 -24 -49 -8 Z", h);
    else put("M -50 -4 C -56 -60 56 -60 50 -4 C 44 -22 26 -34 6 -34 C -14 -34 -42 -26 -50 -4 Z", h); }
  if (q.glasses) { [-18, 18].forEach((x) => put(el(x, ey, 17), undefined, 5)); put(`M -2 ${ey - 2} H 2`, undefined, 5); }
  if (q.hat === "police") { put("M -56 -30 C -62 -66 62 -66 56 -30 C 30 -42 -30 -42 -56 -30 Z", "#1a2444"); put("M -46 -28 C -30 -40 30 -40 46 -28 C 34 -16 -34 -16 -46 -28 Z", "#0f1730"); put(el(0, -46, 9), "#ffd23a", 4); }
  if (q.hat === "cap") { put("M -51 -25 C -54 -84 54 -84 51 -25 C 30 -35 -30 -35 -51 -25 Z", "#e02a32"); put("M -59 -22 C -45 -42 45 -42 59 -22 C 36 -17 -36 -17 -59 -22 Z", "#b81c26"); put("M -18 -63 H 18 V -43 H -18 Z", "#ffffff", 3); put("M -12 -58 V -50 Q -8.5 -47 -5 -50 V -58 M 3.5 -57 Q -1 -57 0 -53.5 Q 4.5 -52 3.5 -48.5 H -1 M 7 -48 L 10.5 -58 L 14 -48", undefined, 2.6, "#c8202a"); put(el(0, -72, 5), "#e02a32", 4); }
  if (q.hat === "santa") { put("M -50 -24 C -44 -78 30 -92 66 -50 C 50 -52 48 -40 50 -24 Z", "#e02a2a"); put("M -56 -32 H 56 C 66 -32 66 -14 56 -14 H -56 C -66 -14 -66 -32 -56 -32 Z", "#fbf8f0"); put(el(68, -46, 13), "#fbf8f0"); }
  if (q.hat === "chef") { put("M -38 -52 C -70 -58 -56 -96 -30 -84 C -22 -104 22 -104 30 -84 C 56 -96 70 -58 38 -52 Z", "#ffffff"); put("M -40 -54 H 40 V -30 H -40 Z", "#ffffff"); }
  return out;
}
/** Lo mismo en un canvas (la pantalla del móvil): centro y radio. */
export function drawPortrait(c: CanvasRenderingContext2D, who: string, x: number, y: number, r: number, coon = false, rim = 0) {
  if (typeof Path2D === "undefined") return; c.save(); c.translate(x, y); c.scale(r / 100, r / 100); const disc = new Path2D(el(0, 0, 100)); c.save(); c.clip(disc); c.lineJoin = c.lineCap = "round";
  portrait(who, coon).forEach((s) => { const p = new Path2D(s.d); if (s.fill) { c.fillStyle = s.fill; c.fill(p); } if (s.stroke) { c.strokeStyle = s.stroke; c.lineWidth = s.w ?? 5; c.stroke(p); } }); c.restore();
  if (rim) { c.lineWidth = rim * (100 / r); c.strokeStyle = INK; c.stroke(disc); } c.restore();
}
