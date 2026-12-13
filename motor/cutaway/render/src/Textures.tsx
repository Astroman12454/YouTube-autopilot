// Texturas compartidas: un único <defs> montado durante todo el vídeo y una espera (delayRender) hasta que
// todas las imágenes han cargado, para que ningún fotograma salga sin textura al empezar una escena.
import React, { useRef, useState } from "react";
import { continueRender, delayRender, staticFile } from "remotion";

export const TEX = ["rock", "rock_tan", "earth", "sand", "snow", "ice", "concrete", "metal", "wood", "grass", "seabed",
  "mud", "coal", "asphalt", "brick", "gravel", "ash", "jungle", "clay"];
export const texUrl = (m: string) => `url(#tex-${m})`;
const EXTRA = ["terrain"];   // sombreado de relieve de los mapas (multiplicar): mucho más barato que un filtro SVG por fotograma
const ALL = [...TEX, ...EXTRA];

export const TexDefs: React.FC = () => {
  const [h] = useState(() => delayRender("textures", { timeoutInMilliseconds: 60000 }));
  const done = useRef(0);
  const one = () => { done.current += 1; if (done.current === ALL.length) continueRender(h); };
  return (
    <svg width={0} height={0} style={{ position: "absolute" }} aria-hidden>
      <defs>{ALL.map((m) => <pattern key={m} id={`tex-${m}`} patternUnits="userSpaceOnUse" width={512} height={512}>
        <image href={staticFile(`textures/${m}.png`)} width={512} height={512} onLoad={one} onError={one} /></pattern>)}</defs>
    </svg>
  );
};
