import data from "./kit_places.json";

// El rótulo de la pared ocupa la franja justo debajo del titular.
const plaques = new Set(data.places.filter(p=>p.indoor && p.sign).map(p=>"toon_"+p.name));
export const hasPlaque = (bg:string) => plaques.has(bg);

/** Lugares donde las letras del propio decorado pasan detrás de un titular.
 * El paño sigue el texto en pantalla, sin alterar los carteles del escenario. */
const signs = new Set(["toon_trainstation"]);   // el aeropuerto ya no lleva rótulos detrás (25-12-2026)

export function protectTitle(bg: string, studio: boolean, move?: string, insert?: string) {
  return studio && signs.has(bg) && move !== "face" && !insert;
}

export function headlineBand(rows: number, tag: boolean, cover: boolean) {
  if (!rows) return undefined;
  const start = tag ? 260 : cover ? 300 : 342;
  // Con tres líneas o más el bloque completo se limita a 290 px en Headline.
  const text = Math.min(290, rows * (cover ? 140 : 120));
  const end = Math.min(680, (cover && !tag ? 303 : 350) + Math.ceil(text * 1.04) + 22);
  return {
    top: start - 110, height: end - start + 210,
    background: "rgba(10,14,24,.54)", backdropFilter: "blur(13px)",
    maskImage: "linear-gradient(transparent, black 110px, black calc(100% - 100px), transparent)",
  };
}
