/** ¿Se está ensayando el vídeo sin dibujarlo? (Ensayo.ts, tools/ensayo.mjs). Aparte para que lo pueda mirar cualquier módulo. */
const modo = (() => { try { return process.env.REMOTION_ENSAYO ?? ""; } catch { return ""; } })();
export const ENSAYO = modo === "1" || modo === "mano";
/** `ENSAYO_MODO=mano`: mira también los muebles de los planos puestos a mano. Aparte del de siempre: quien asoma por detrás de una mesa o de la fila de delante del coche está metido en ella a propósito, y no se ve. */
export const ENSAYO_MANO = modo === "mano";
