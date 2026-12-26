/** EL MISMO SITIO EN VARIOS PLANOS (26-12-2026). Cada plano de una historia trae su propio sitio («grlask», «grlmgr», «grlown»…), pero es la misma tienda: en el mostrador de las devoluciones la luz
 *  de la pared cambiaba en cada corte (focos, franjas, persiana, ventana), y en la calle, las nubes, las lomas del fondo y lo que cruza el cielo. Son el mismo sitio los de la misma historia (las
 *  dos primeras letras del nombre, y cerca en la lista) con la misma pared y el mismo suelo; fuera, con el mismo suelo y el mismo cielo. Lo que es del SITIO y no del plano sale de aquí. */
import placesData from "./kit_places.json";

export type Spot = { name: string; desc?: string; indoor?: boolean; wall?: string; floor?: string; ground?: string; sky?: unknown; windows?: boolean; props?: unknown[][] };
const SPOTS = (placesData as unknown as { places: Spot[] }).places, GROUP = new Map<string, Spot[]>(), APART = 40;
const plain = (name: string) => name.replace(/^toon_/, "");   // en pantalla los sitios se llaman «toon_grlask»; en la lista, «grlask»
export const saysOf = (p: Spot) => `${p.name} ${p.desc ?? ""}`;
/** Todos los planos de ese sitio, por orden (él solo, si no tiene más). */
export function sameSpot(name: string, desc?: string): Spot[] {
  if (!GROUP.size) { const last = new Map<string, [number, Spot[]]>(); SPOTS.forEach((p, i) => { const k = [p.name.slice(0, 2), p.indoor ? `${p.wall}|${p.floor}` : `${p.ground}|${String(p.sky)}`].join("|"), q = last.get(k), L = q && i - q[0] <= APART ? q[1] : []; L.push(p); last.set(k, [i, L]); GROUP.set(p.name, L); }); }
  return GROUP.get(plain(name)) ?? [{ name: plain(name), desc }];
}
/** El número del sitio: el mismo en todos sus planos. */
export const spotSeed = (name: string) => [...sameSpot(name)[0].name].reduce((q, ch) => (q * 31 + ch.charCodeAt(0)) >>> 0, 7);
/** Lo que más se repite (si empatan, lo primero). */
export function common<T>(L: T[]): T { const n = new Map<T, number>(); L.forEach((x) => n.set(x, (n.get(x) ?? 0) + 1)); return L.reduce((a, b) => ((n.get(b) ?? 0) > (n.get(a) ?? 0) ? b : a)); }
/** Lo que pasa por el cielo una vez (avioneta, patos): en qué plano del sitio toca, y no en todos. */
export const passesHere = (name: string, seed: number) => { const L = sameSpot(name), n = Math.min(4, L.length); return Math.max(0, L.findIndex((p) => p.name === plain(name))) % n === seed % n; };
/** Un sitio debajo del agua (mar, lago, estanque, piscina). */
export const SEABED = /\bunder ?water|\bunder the (water|sea|lake|pond|pool|ocean)\b|\bbottom of the (sea|ocean|lake|pond|pool|river)\b|\b(sea|ocean|lake) ?(bed|floor|bottom)\b/i;
