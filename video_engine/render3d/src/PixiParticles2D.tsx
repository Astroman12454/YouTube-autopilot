/** Optional PixiJS 8 renderer for deterministic foreground particle depth.
 * Only mounted when animation.pixi_fx is explicitly set; normal renders unchanged.
 * Uses the same Remotion frame as every other ORYNAX layer.
 */
import React, {useEffect, useRef, useState} from "react";
import type {Application as PixiApp, Graphics as PixiGraphics} from "pixi.js";
import {continueRender, delayRender} from "remotion";
type Preset = "rain" | "dust";
const W = 1080, H = 1920;
function draw(g: PixiGraphics, preset: Preset, t: number) {
  g.clear();
  const n = preset === "rain" ? 80 : 38;
  for (let i=0;i<n;i++) {
    const x = ((i*193.7 + (preset==="rain" ? t*135 : t*9)*(1+(i%5)*0.08)) % (W+120))-60;
    const y = ((i*137.3 + (preset==="rain" ? t*850 : -t*26)*(1+(i%3)*0.16)) % (H+160)+H+160) % (H+160)-80;
    if(preset === "rain") {
      g.moveTo(x,y).lineTo(x-12,y+48).stroke({color:0xc5d5ea,alpha:0.20+(i%4)*0.04,width:1.5+(i%3)*0.6});
    } else {
      g.circle(x,y,2+(i%4)*2).fill({color:0xffe1b3,alpha:0.10+(i%4)*0.06});
    }
  }
}
export const PixiParticles2D: React.FC<{preset: Preset;t:number}> = ({preset,t}) => {
  const mount = useRef<HTMLDivElement>(null);
  const appRef = useRef<PixiApp|null>(null);
  const gfxRef = useRef<PixiGraphics|null>(null);
  const latest = useRef({preset,t});
  latest.current={preset,t};
  const [handle] = useState(() => delayRender("Initialize PixiJS deterministic particle layer"));
  useEffect(() => {
    let app: PixiApp | null = null;
    let alive = true, finished = false;
    const finish=()=>{if(!finished){finished=true;continueRender(handle)}};
    import("pixi.js").then(async ({Application,Graphics}) => {
        const instance = new Application();
        app = instance;
        await instance.init({width:W,height:H,backgroundAlpha:0,antialias:false,preference:"webgl"});
        if(!alive){instance.destroy(true);finish();return}
        instance.ticker.stop();
        const gfx=new Graphics();
        gfxRef.current=gfx;
        instance.stage.addChild(gfx);
        appRef.current=instance;
        if(mount.current) mount.current.appendChild(instance.canvas);
        draw(gfx,latest.current.preset,latest.current.t);
        instance.renderer.render({container:instance.stage});
        finish();
      }).catch(()=>finish());
    return ()=>{alive=false;finish();if(app && appRef.current===app){app.destroy(true);appRef.current=null;gfxRef.current=null}};
  },[handle]);
  useEffect(()=>{
    const app=appRef.current, gfx=gfxRef.current;
    if(!app||!gfx)return;
    draw(gfx,preset,t);
    app.renderer.render({container:app.stage});
  },[preset,t]);
  return <div ref={mount} style={{position:"absolute",inset:0,width:W,height:H,pointerEvents:"none"}}/>;
};
