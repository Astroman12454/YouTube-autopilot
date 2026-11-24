/** Lottie SVG bridge for authored 2D sequences in Remotion.
 * The JSON must be an owned/licensed asset already placed in the local repository.
 * A Remotion frame controls the Lottie frame explicitly; autoplay is disabled.
 */
import React, {useEffect, useRef, useState} from "react";
import {AbsoluteFill, cancelRender, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from "remotion";
import type {AnimationItem} from "lottie-web";
import {GradeOverlay} from "./Grade";
import {HookTitle} from "./HookTitle";
import {editorialScale} from "./EditorialCuts";

export type Lottie2DProps = {
  duration_s: number;
  editorial_cuts?:number[];
  asset: string;
  mood?: string;
  hook?: boolean;
  hook_text?: string | null;
};
export const Lottie2D: React.FC<Lottie2DProps> = ({asset,mood,hook,hook_text,editorial_cuts}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const ref = useRef<HTMLDivElement>(null);
  const animation = useRef<AnimationItem | null>(null);
  const [handle] = useState(() => delayRender("Load licensed Lottie scene"));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    let cancelled = false;
    let inst: AnimationItem | null = null;
    let done = false;
    const finish = () => {if(!done){done=true;continueRender(handle)}};
    import("lottie-web").then(({default: lottie}) => {
      if(cancelled){finish();return}
      inst = lottie.loadAnimation({
        container: ref.current!, renderer: "svg", loop: false, autoplay: false,
        path: staticFile(asset), rendererSettings: {preserveAspectRatio:"xMidYMid meet"}
      });
      animation.current = inst;
      inst.addEventListener("DOMLoaded",() => {
        if(cancelled || !inst) return;
        const sourceFps=inst.frameRate || fps;
        inst.goToAndStop(Math.min(frame*sourceFps/fps,Math.max(0,inst.totalFrames-0.01)),true);
        setReady(true);
        finish();
      });
      inst.addEventListener("data_failed",() => cancelRender(new Error("Unable to load Lottie asset: "+asset)));
    }).catch((err: unknown)=> cancelRender(err instanceof Error ? err : new Error(String(err))));
    return () => {cancelled=true;finish();inst?.destroy();animation.current=null};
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
    <div ref={ref} style={{position:"absolute",inset:0,width:"100%",height:"100%",transform:`scale(${editorialScale(frame,editorial_cuts,.45)})`}}/>
    <GradeOverlay mood={mood}/>
    <HookTitle text={hook ? hook_text : null}/>
  </AbsoluteFill>;
};
