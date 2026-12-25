/** EL MISMO SITIO, OTRO MOMENTO (25-12-2026). Desde que cada frase lleva su propio sitio («la puerta de lejos», «la puerta de noche», «la puerta nevando»), dos frases
 *  seguidas casi nunca tenían el mismo nombre de sitio y la escalera de tamaños (general, medio, general…) no se encendía: en «you're holding the door» eran diez
 *  planos seguidos con el personaje igual de grande. `kin` = los dos sitios comparten casi todas sus piezas; `seen` = lo que tiene al lado ya se ha visto en el de antes. */
import KIT from "./kit_places.json";

type Place = { name: string; indoor?: boolean; wall?: string; floor?: string; props?: unknown[][] };
const P = new Map((KIT as unknown as { places: Place[] }).places.map((p) => [`toon_${p.name}`, p])), near = (q: unknown[]) => (q[4] as { near?: number } | undefined)?.near !== undefined;
const key = (q: unknown[]) => `${q[0]}|${Math.round(Number(q[1]))}|${Math.round(Number(q[2]))}`, memo = new Map<string, boolean>();
export function kin(a: string, b: string): boolean {
  if (a === b) return true; const id = a < b ? `${a}+${b}` : `${b}+${a}`, hit = memo.get(id); if (hit !== undefined) return hit; const A = P.get(a), B = P.get(b); let ok = false;
  if (A && B && (A.indoor === false) === (B.indoor === false) && (A.indoor === false || (A.wall === B.wall && A.floor === B.floor))) { const x = new Set((A.props ?? []).map(key)), y = new Set((B.props ?? []).map(key)); let n = 0; y.forEach((k) => { if (x.has(k)) n++; }); ok = n >= 2 && n / Math.min(x.size, y.size) >= 0.5; }
  memo.set(id, ok); return ok;
}
/** Lo que `b` le pone al lado, ¿ya estaba en `a`? (Sin nada al lado, también vale.) */
export function seen(a: string, b: string): boolean { if (a === b) return true; const A = new Set((P.get(a)?.props ?? []).filter(near).map(key)); return (P.get(b)?.props ?? []).filter(near).every((q) => A.has(key(q))); }
/** ¿En la historia sale la luna como objeto (la empuja el gato, la guardan en casa) o se dice que ya no está? Entonces el cielo de noche no pone otra en todo el vídeo (25-12-2026: Rocco acababa de salvarla
 *  y en el plano siguiente había una segunda arriba). La enciende Episode.tsx con todos los sitios del vídeo. */
export const ownsMoon = (bg: string | undefined): boolean => { const p = bg ? P.get(bg) as (Place & { desc?: string }) | undefined : undefined; return !!p && (/"moon"|"big_moon"|"full_moon"/.test(JSON.stringify(p.props ?? [])) || /\bno moon\b/i.test(p.desc ?? "")); };
/** La fase es la misma en todo el vídeo (25-12-2026: en la Navidad de los mapaches, la misma noche, la luna era llena y en el plano siguiente menguante): sale del nombre del primer sitio. */
let STORY_MOON = false, PHASE = 0; export const setStoryMoon = (v: boolean, first = "") => { STORY_MOON = v; let h = 7; for (const c of first) h = (h * 31 + c.charCodeAt(0)) % 9973; PHASE = h % 10 < 3 ? 1 : 0; }, storyMoon = () => STORY_MOON, moonPhase = () => PHASE;
/** Palabras de la cabeza: la barba, el pájaro que vive en ella, las lágrimas… se enseñan de cerca. Las del segundo grupo, solo si lleva algo puesto. */
const FACE = /\b(beard|mustache|moustache|haircut|bald|face|crying|cry|tears?|smiles?|smiling|nose|ears?|teeth|tooth|mouth|tongue|wrinkles?)\b/i, TOP = /\b(hat|cap|crown|wig|nest|bird|helmet|antlers|halo)\b/i;
export const heady = (said: string | undefined, hat: boolean): boolean => !!said && (FACE.test(said) || (hat && TOP.test(said)));
