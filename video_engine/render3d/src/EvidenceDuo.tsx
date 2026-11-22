import React from "react";
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from "remotion";
import type {Board2DProps} from "./Board2D";

/**
 * Two actual case facts, not a pseudo-full evidence board.
 * All visible case-specific text comes directly from props.board items/title.
 * A line indicates an authored link only; no invented cause, date, or verdict.
 * Layout variants deliberately change composition, not just card coordinates.
 */
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const mono = "'DejaVu Sans Mono',monospace";
const sans = "'DejaVu Sans',sans-serif";
const font = (s: string, cap = 68) =>
  clamp(Math.floor(1350 / Math.max(14, s.length * .68)), 32, cap);

export const EvidenceDuo: React.FC<Board2DProps> = props => {
  const f = useCurrentFrame(), {fps, durationInFrames} = useVideoConfig();
  const v = ((props.layout_variant ?? 0) % 3 + 3) % 3;
  const items = (props.items ?? []).slice(0, 2);
  if (items.length !== 2) return null;
  const hero = clamp(props.hero_index ?? 0, 0, 1);
  const linked = (props.links ?? []).some(([a, b]) =>
    (a === 0 && b === 1) || (a === 1 && b === 0));
  const palette = v === 0
    ? {bg:"#18242a", paper:"#e6deca", accent:"#b84032", ink:"#222426", muted:"#a5b8be"}
    : v === 1
    ? {bg:"#302620", paper:"#e9dbc1", accent:"#bd4b35", ink:"#25211d", muted:"#c9ae93"}
    : {bg:"#202923", paper:"#e0e3d4", accent:"#be513f", ink:"#1f2824", muted:"#9cb1a0"};
  const title = (props.title ?? "").trim();
  const enter = spring({frame:f, fps, config:{damping:16}});
  const progress = interpolate(f,[fps * .9, Math.max(fps * 1.2, durationInFrames * .82)],
    [0,1], {extrapolateLeft:"clamp", extrapolateRight:"clamp"});
  const reveal = (i:number) => clamp(spring({
    frame:f - Math.round(fps * (.30 + i * .60)),
    fps, config:{damping:17, mass:.8}
  }),0,1);
  const positions = v === 0 ? [[85,530],[250,1080]]
    : v === 1 ? [[230,515],[85,1080]]
    : [[105,560],[240,1115]];
  const ordered = [items[hero], items[1-hero]];
  const slots = positions.map(([x,y],i) => ({x,y,w: i===0?780:750,h:315}));
  const connection = linked && progress > 0 && reveal(1) > .05;
  return <AbsoluteFill style={{background:palette.bg,color:palette.paper,overflow:"hidden"}}>
    <div style={{position:"absolute",inset:0,opacity:.12,
      backgroundImage:"repeating-linear-gradient(90deg, transparent 0 82px, #cfc4aa 83px 84px)"}}/>
    <div style={{position:"absolute",left:76,right:76,top:176,
      transform:`translateY(${(1-enter)*45}px)`,opacity:clamp(enter,0,1)}}>
      <div style={{fontFamily:mono,fontSize:24,letterSpacing:7,color:palette.muted}}>
        ORYNAX / CASE MATERIAL
      </div>
      {title && <div style={{fontFamily:sans,fontWeight:900,fontSize:font(title,60),
        lineHeight:1.13,overflowWrap:"anywhere",marginTop:36}}>{title}</div>}
    </div>
    {connection && <svg width={1080} height={1920} style={{position:"absolute",inset:0}}>
      <path d={v===1?"M 535 810 C 870 865 175 1035 450 1090"
        : "M 495 845 C 520 940 645 1010 630 1090"}
        fill="none" stroke={palette.accent} strokeWidth={7} strokeLinecap="round"
        strokeDasharray="15 17" opacity={.82 * progress}/>
      <circle cx={v===1?535:495} cy={v===1?810:845} r={13} fill={palette.accent}/>
    </svg>}
    {ordered.map((it,i) => {
      const slot=slots[i], a=reveal(i), isHero=i===0;
      const txt=String(it.text ?? "");
      return <div key={i} style={{position:"absolute",left:slot.x,top:slot.y,
        width:slot.w,minHeight:slot.h,boxSizing:"border-box",padding:"38px 48px",
        background:palette.paper,color:palette.ink,
        borderTop:`12px solid ${isHero?palette.accent:palette.muted}`,
        boxShadow:"0 25px 65px #0009",transform:`translateY(${(1-a)*125}px) rotate(${(i===0? -1.6:1.3)*(v===1?-1:1)}deg)`,
        opacity:a,display:"flex",flexDirection:"column",justifyContent:"center"}}>
        <div style={{fontFamily:mono,fontSize:21,letterSpacing:4,opacity:.68,marginBottom:25}}>
          CASE RECORD {String(i+1).padStart(2,"0")}
        </div>
        <div style={{fontFamily:sans,fontSize:font(txt,isHero?72:64),fontWeight:900,
          lineHeight:1.15,overflowWrap:"anywhere",maxHeight:290,overflow:"hidden"}}>{txt}</div>
      </div>;
    })}
    <div style={{position:"absolute",top:1500,left:90,right:90,
      borderTop:`3px solid ${palette.muted}66`,paddingTop:24,
      fontFamily:mono,fontSize:20,letterSpacing:3,color:palette.muted}}>
      ILLUSTRATED RECONSTRUCTION
    </div>
    {props.lower_third && <div style={{position:"absolute",left:90,top:1595,right:90,
      fontFamily:sans,fontSize:33,fontWeight:700,color:palette.paper,
      overflowWrap:"anywhere"}}>{props.lower_third}</div>}
  </AbsoluteFill>;
};
