/** Lottie SVG bridge for authored 2D sequences in Remotion.
 * The JSON must be an owned/licensed asset already placed in the local repository.
 * A Remotion frame controls the Lottie frame explicitly; autoplay is disabled.
 */
import React, {useEffect, useRef, useState} from "react";
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from "remotion";
import lottie from "lottie-web";
import {GradeOverlay} from "./Grade";
import {HookTitle} from "./HookTitle";

export type Lottie2DProps = {
  duration_s: number;
  asset: string;
  mood?: string;
  hook?: boolean;
  hook_text?: string | null;
};
export const Lottie2D: React.FC<Lottie2DProps> = ({asset,mood,hook,hook_text}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const ref = useRef<HTMLDivElement>(null);
  const animation = useRef<ReturnType<typeof lottie.loadAnimation> | null>(null);
  const [handle] = useState(() => delayRender("Load licensed Lottie scene"));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if(!ref.current) return;
    let done = false;
    const finish = () => {if(!done){done=true;continueRender(handle)}};
    const inst = lottie.loadAnimation({
      container: ref.current, renderer: "svg", loop: false, autoplay: false,
      path: staticFile(asset), rendererSettings: {preserveAspectRatio: "xMidYMid meet"}
    });
    animation.current = inst;
    const loaded = () => {setReady(true);finish()};
    const failed = () => finish();
    inst.addEventListener("DOMLoaded",loaded);
    inst.addEventListener("data_failed",failed);
    return () => {finish();inst.destroy();animation.current=null};
  },[asset,handle]);
  useEffect(() => {
    const inst=animation.current;
    if(ready && inst && inst.isLoaded){
      const sourceFps=inst.frameRate || fps;
      const target=frame*sourceFps/fps;
      inst.goToAndStop(Math.min(target,Math.max(0,inst.totalFrames-0.01)),true);
    }
  },[frame,fps,ready]);
  return <AbsoluteFill style={{background:"#15171b",overflow:"hidden"}}>
    <div ref={ref} style={{position:"absolute",inset:0,width:"100%",height:"100%"}}/>
    <GradeOverlay mood={mood}/>
    <HookTitle text={hook ? hook_text : null}/>
  </AbsoluteFill>;
};
