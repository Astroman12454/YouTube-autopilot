import { Lottie, LottieAnimationData } from "@remotion/lottie";
import React, { useEffect, useState } from "react";
import { cancelRender, continueRender, delayRender, staticFile } from "remotion";

/** Animación Lottie (JSON de After Effects/LottieFiles) dentro del mundo SVG. Los archivos van en
 *  cutaway/render/public/lottie/<src>.json y solo con licencia que permita uso comercial (anótala en LICENSES.md). */
const cache: Record<string, LottieAnimationData> = {};

export const LottieProp: React.FC<{ src: string; size?: number; loop?: boolean; speed?: number }> = ({ src, size = 220, loop = true, speed = 1 }) => {
  const [data, setData] = useState<LottieAnimationData | null>(cache[src] ?? null);
  const [handle] = useState(() => (cache[src] ? null : delayRender(`lottie ${src}`)));
  useEffect(() => {
    if (data || handle === null) return;
    fetch(staticFile(`lottie/${src}`)).then((r) => r.json()).then((j) => { cache[src] = j; setData(j); continueRender(handle); })
      .catch((e) => cancelRender(e));
  }, [data, handle, src]);
  if (!data) return null;
  return (
    <foreignObject x={-size / 2} y={-size} width={size} height={size} overflow="visible">
      <Lottie animationData={data} loop={loop} playbackRate={speed} style={{ width: size, height: size }} />
    </foreignObject>
  );
};
