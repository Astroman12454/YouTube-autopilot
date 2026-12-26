/** ¿Se está ensayando el vídeo sin dibujarlo? (Ensayo.ts, tools/ensayo.mjs). Aparte para que lo pueda mirar cualquier módulo. */
export const ENSAYO = (() => { try { return process.env.REMOTION_ENSAYO === "1"; } catch { return false; } })();
