import React from "react";
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from "remotion";
import type {Board2DProps} from "./Board2D";

/**
 * Three sourced observations, deliberately NOT an evidence conspiracy board.
 * Staggered visual hierarchy, spacious portrait typography and a different
 * camera direction per variant. No invented photos, dates or red connections.
 */
const clamp = (n:number, lo:number, hi:number) => Math.max(lo,Math.min(hi,n));
const mono = "'DejaVu Sans Mono',monospace";
const sans = "'DejaVu Sans',sans-serif";
const scaleFont = (text:string, hero:boolean) =>
  clamp(Math.floor(1700 / Math.max(16, text.length * .68)), hero?38:32, hero?78:59);

export const EvidenceTriptych: React.FC<Board2DProps> = props => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const items = (props.items ?? []).slice(0,3);
  if (items.length !== 3) return null;
  const variant = ((props.layout_variant ?? 0) % 3 + 3) % 3;
  const palette = variant === 0
    ? {bg:"#15262c",paper:"#f0e8d6",ink:"#1e292c",accent:"#d15c45"}
    : variant === 1
    ? {bg:"#33281f",paper:"#eee0c8",ink:"#30271f",accent:"#a33c30"}
    : {bg:"#26312b",paper:"#e8e9d7",ink:"#242b28",accent:"#b85a40"};
  // The selected hero gets the large middle slot without rewriting evidence.
  const hero = clamp(props.hero_index ?? 0,0,2);
  const order = [items[(hero+1)%3], items[hero], items[(hero+2)%3]];
  const slots = variant === 0
    ? [{x:125,y:400,w:735,h:240},{x:75,y:735,w:920,h:400},{x:175,y:1260,w:750,h:240}]
    : variant === 1
    ? [{x:210,y:390,w:760,h:245},{x:85,y:740,w:920,h:410},{x:100,y:1260,w:750,h:240}]
    : [{x:95,y:400,w:740,h:240},{x:85,y:745,w:905,h:390},{x:240,y:1250,w:745,h:240}];
  const title = String(props.title ?? "").trim();
  const endFrame = Math.max(fps, durationInFrames-1);
  const camera = interpolate(frame,[0,endFrame],[0,variant===1?-13:13],{extrapolateRight:"clamp"});
  return <AbsoluteFill style={{background:palette.bg,overflow:"hidden",color:palette.paper}}>
    <div style={{position:"absolute",inset:0,opacity:.13,
      backgroundImage:"repeating-linear-gradient(0deg, transparent 0 74px, #fff 75px 76px)"}}/>
    <div style={{position:"absolute",left:95,top:138,right:90,
      fontFamily:mono,letterSpacing:5,fontSize:21,opacity:.75}}>
      ORYNAX / CASE EVIDENCE
    </div>
    {title && <div style={{position:"absolute",left:92,top:193,width:890,fontFamily:sans,
      fontWeight:900,fontSize:clamp(980/Math.max(title.length*.58,12),32,61),
      lineHeight:1.14,overflowWrap:"anywhere"}}>{title}</div>}
    {order.map((it,i)=>{
      const slot=slots[i],isHero=i===1;
      const appear=clamp(spring({frame:frame-Math.round(fps*(.16+i*.55)),
        fps,config:{damping:17,mass:.8}}),0,1);
      const text=String(it.text ?? "");
      return <div key={i} style={{position:"absolute",left:slot.x,top:slot.y,
        width:slot.w,minHeight:slot.h,boxSizing:"border-box",
        background:palette.paper,color:palette.ink,
        borderLeft:`${isHero?14:7}px solid ${palette.accent}`,
        padding:isHero?"42px 55px":"30px 42px",
        display:"flex",flexDirection:"column",justifyContent:"center",
        boxShadow:"0 28px 72px #0009",
        transform:`translateY(${(1-appear)*95}px) translateX(${camera*(i===1?-1:1)}px) rotate(${variant===1?-1.2:1.2}deg)`,
        opacity:appear}}>
        <div style={{fontFamily:mono,fontSize:21,letterSpacing:4,opacity:.67,marginBottom:18}}>
          VERIFIED DETAIL 0{i+1}
        </div>
        <div style={{fontFamily:sans,fontSize:scaleFont(text,isHero),fontWeight:900,
          lineHeight:1.12,overflowWrap:"anywhere"}}>{text}</div>
      </div>;
    })}
    <div style={{position:"absolute",left:100,top:1615,right:100,
      borderTop:`2px solid ${palette.paper}66`,paddingTop:22,
      fontFamily:mono,fontSize:22,letterSpacing:3,opacity:.78}}>
      EDITORIAL RECONSTRUCTION · NO INFERRED LINKS
    </div>
    {props.lower_third && <div style={{position:"absolute",left:95,right:95,top:1710,
      fontFamily:sans,fontSize:30,fontWeight:700,overflowWrap:"anywhere"}}>{props.lower_third}</div>}
  </AbsoluteFill>;
};
