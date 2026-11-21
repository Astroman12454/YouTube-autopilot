import React from "react";
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from "remotion";
import type {Board2DProps} from "./Board2D";

/** Expedientes construidos exclusivamente con textos del storyboard, sin fotos falsas. */
export const EvidenceCaseFile: React.FC<Board2DProps> = (props) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const variant = (props.layout_variant ?? 0) % 3;
  const lines = (props.shot_type === "document"
    ? (props.lines ?? [])
    : (props.items ?? []).map(x => x.text)).filter(Boolean).slice(0, 7);
  const fullText = lines.join("\n");
  const chars = fullText.length;
  const startFrame = Math.round(fps * .2);
  const window = Math.floor(durationInFrames * .72) - startFrame;
  // Exactly the same characters/frames as the existing typewriter sound planner.
  const canType = props.shot_type === "document" && Boolean(props.type_reveal) && chars > 0 && chars <= window;
  const framesPerChar = Math.max(1, Math.floor(window / Math.max(1, chars)));
  let remaining = canType ? Math.min(chars, Math.max(0, Math.floor((frame - startFrame) / framesPerChar) + 1)) : chars;
  const palette = variant === 0
    ? {bg:"#302922",paper:"#e8dfc6",ink:"#29251f",accent:"#9d3127"}
    : variant === 1
    ? {bg:"#1d2931",paper:"#e5e8df",ink:"#232b2e",accent:"#b83f32"}
    : {bg:"#453a30",paper:"#e9d8b6",ink:"#392c23",accent:"#8b3025"};
  const enter = spring({frame, fps, config:{damping:16}});
  const stampStart = Math.floor(Math.min(durationInFrames * .45, 48));
  const stampIn = spring({frame:frame-stampStart,fps,config:{damping:10}});
  const visibleLines = lines.map(line => {
    const visible = line.slice(0,Math.max(0,remaining));
    remaining -= line.length + 1;
    return visible;
  });
  const title = (props.title || "CASE FILE").slice(0, 80);
  const focus = Math.min(lines.length - 1, Math.max(0, Math.floor((frame - 8) / 16)));
  const focusIn = Math.max(0, Math.min(1, (frame - 15) / Math.max(1, fps * .5)));
  return <AbsoluteFill style={{background:palette.bg,overflow:"hidden"}}>
    <div style={{position:"absolute",inset:0,opacity:.23,
      backgroundImage:"repeating-linear-gradient(90deg, transparent 0 72px, rgba(255,255,255,.10) 73px 74px)"}}/>
    {variant === 2 && <div style={{position:"absolute",left:68,top:340,width:900,height:1200,background:"#c5a77b",
      transform:"rotate(5deg)",boxShadow:"0 20px 55px #0009"}}/>}
    <div style={{position:"absolute",left:variant===1?130:95,top:variant===1?365:330,width:variant===1?825:880,
      minHeight:1130,background:palette.paper,color:palette.ink,borderRadius:variant===1?4:12,
      border:"3px solid #29231e",boxShadow:"0 38px 95px #000a",padding:"105px 74px",
      boxSizing:"border-box",transform:`translateY(${(1-enter)*130}px) rotate(${variant===0?-3:variant===1?2:-1}deg)`}}>
      <div style={{height:15,background:palette.accent,width:variant===1?370:230,marginBottom:28}}/>
      <div style={{fontFamily:"'DejaVu Sans Mono',monospace",fontWeight:800,fontSize:Math.max(29,Math.min(48,780/Math.max(title.length*.55,1))),
        lineHeight:1.18,overflowWrap:"anywhere",letterSpacing:2,textTransform:"uppercase",marginBottom:64}}>{title}</div>
      {visibleLines.map((text,i)=>{
        const fly=spring({frame:frame-10-i*8,fps,config:{damping:15}});
        return <div key={i} style={{position:"relative",display:"flex",gap:22,alignItems:"start",marginBottom:24,
          opacity:canType?1:Math.max(0,fly),background:!canType&&i===focus?`rgba(185,60,45,${0.12*focusIn})`:"transparent",
          borderRadius:5,transform:canType?"none":`translateX(${(1-Math.max(0,fly))*35}px)`}}>
          <div style={{width:25,height:25,marginTop:12,flexShrink:0,borderRadius:"50%",border:`5px solid ${palette.accent}`}}/>
          <div style={{fontFamily:"'DejaVu Sans Mono',monospace",fontSize:Math.max(27,Math.min(43,840/Math.max(text.length*.7,10))),
            lineHeight:1.25,overflowWrap:"anywhere",maxWidth:620}}>{text}</div>
        </div>;
      })}
      <div style={{position:"absolute",left:75,right:75,bottom:155,borderTop:`4px solid ${palette.ink}55`,paddingTop:22,
        fontFamily:"monospace",letterSpacing:5,fontSize:22}}>ORYNAX  /  CASE MATERIAL</div>
      {props.stamp && <div style={{position:"absolute",right:55,bottom:245,border:`8px solid ${palette.accent}`,
        color:palette.accent,fontFamily:"monospace",fontWeight:900,fontSize:Math.max(26,Math.min(52,500/Math.max(props.stamp.length*.7,1))),
        padding:"10px 20px",transform:`rotate(-13deg) scale(${1.4-.4*Math.max(0,stampIn)})`,opacity:Math.max(0,stampIn)}}>{props.stamp}</div>}
    </div>
    <AbsoluteFill style={{pointerEvents:"none",
      background:"radial-gradient(ellipse at center, transparent 50%, rgba(0,0,0,.6) 100%)"}}/>
  </AbsoluteFill>;
};
