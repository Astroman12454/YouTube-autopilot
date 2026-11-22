import React from "react";
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from "remotion";
import type {Board2DProps} from "./Board2D";

const mono = "'DejaVu Sans Mono',monospace";
const sans = "'DejaVu Sans',sans-serif";
const INK = "#26211d";
const paper = "#e7dcc2";
const clamp = (n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
const font = (s:string,max=52)=>clamp(Math.floor(930/Math.max(12,s.length*.72)),27,max);

/** Abstract route diagram, explicitly NOT a survey-grade geographic map. */
export const EvidenceMap:React.FC<Board2DProps> = p=>{
  const f=useCurrentFrame(), {fps,durationInFrames}=useVideoConfig();
  const v=(p.layout_variant??0)%3;
  const pts=(p.points??[]).filter(x=>Number.isFinite(x.x)&&Number.isFinite(x.y)&&x.label).slice(0,6);
  const route=(p.route??[]).filter(i=>Number.isInteger(i)&&i>=0&&i<pts.length); // draw lines only for a documented route
  const hasRoute=route.length>1;
  const cx=(x:number)=>120+clamp(x,0,1)*840, cy=(y:number)=>475+clamp(y,0,1)*1020;
  const drawn=interpolate(f,[fps*.2,durationInFrames*.75],[0,1],{extrapolateLeft:"clamp",extrapolateRight:"clamp"});
  const bg=v===1?"#1c2930":v===2?"#393a2d":"#383025";
  const coordinates=route.map(i=>[cx(pts[i].x),cy(pts[i].y)] as const);
  const lengths=coordinates.slice(1).map((pt,i)=>Math.hypot(pt[0]-coordinates[i][0],pt[1]-coordinates[i][1]));
  const total=lengths.reduce((a,b)=>a+b,0)||1;
  let remaining=total*drawn;
  const lengthToDraw=total*drawn;
  let cursorDistance=lengthToDraw;
  let cursor:readonly [number,number]=coordinates[0]??[540,960];
  for(let i=0;i<lengths.length;i++){
    const segment=lengths[i];
    if(cursorDistance<=segment){
      const q=clamp(cursorDistance/Math.max(segment,1),0,1);
      cursor=[coordinates[i][0]+(coordinates[i+1][0]-coordinates[i][0])*q,
              coordinates[i][1]+(coordinates[i+1][1]-coordinates[i][1])*q];
      break;
    }
    cursorDistance-=segment;
    cursor=coordinates[i+1];
  }
  return <AbsoluteFill style={{background:bg,color:paper,overflow:"hidden"}}>
    <div style={{position:"absolute",top:175,left:92,fontFamily:mono,fontWeight:800,fontSize:font(p.title??(hasRoute?"ROUTE OF EVENTS":"CASE LOCATIONS"),54),
      maxWidth:900}}>{p.title??(hasRoute?"ROUTE OF EVENTS":"CASE LOCATIONS")}</div>
    <div style={{position:"absolute",top:290,left:100,fontFamily:mono,fontSize:22,letterSpacing:4,opacity:.8}}>{hasRoute?"ILLUSTRATIVE ROUTE":"ILLUSTRATIVE LOCATIONS"}  ·  NOT TO SCALE</div>
    <svg width={1080} height={1920}>
      {Array.from({length:11},(_,i)=><line key={i} x1={95+i*90} x2={95+i*90} y1={355} y2={1595} stroke="#cbbd9e" opacity=".12" strokeWidth={2}/>)}
      {Array.from({length:14},(_,i)=><line key={i} y1={360+i*90} y2={360+i*90} x1={60} x2={1030} stroke="#cbbd9e" opacity=".12" strokeWidth={2}/>)}
      {lengths.map((length,i)=>{
        const q=clamp(remaining/Math.max(length,1),0,1); remaining-=length;
        const [a,b]=[coordinates[i],coordinates[i+1]];
        return <line key={i} x1={a[0]} y1={a[1]} x2={a[0]+(b[0]-a[0])*q} y2={a[1]+(b[1]-a[1])*q}
          stroke="#c94b35" strokeWidth={9} strokeDasharray="22 13" strokeLinecap="round"/>;
      })}
      {coordinates.length>1 && <g opacity={drawn>0&&drawn<1?1:0}>
        <circle cx={cursor[0]} cy={cursor[1]} r={34} fill="#d8af70" opacity=".22"/>
        <circle cx={cursor[0]} cy={cursor[1]} r={12} fill={paper} stroke="#ae3e2d" strokeWidth={5}/>
      </g>}
      {pts.map((pt,i)=>{
        const enter=clamp(spring({frame:f-(i+1)*5,fps,config:{damping:15}}),0,1);
        const x=cx(pt.x),y=cy(pt.y);
        // Label rails are deliberately spaced independently of pin geography.
        // This avoids overlapping evidence labels when sourced map points cluster.
        // The leader line still connects to the real normalized pin position.
        const right=i%2===0;
        const labelX=right?680:75;
        const labelY=490+i*167;
        const labelWidth=325;
        const edgeX=right?labelX:labelX+labelWidth;
        const edgeY=labelY+38;
        const title=pt.label.trim();
        const labelSize=clamp(Math.floor(560/Math.max(12,title.length*.75)),18,27);
        return <g key={i} opacity={enter}>
          <path d={`M ${x} ${y} L ${right?edgeX-24:edgeX+24} ${edgeY} L ${edgeX} ${edgeY}`}
            stroke={paper} strokeWidth={3} fill="none" opacity=".76"/>
          <circle cx={x} cy={y} r={21*enter} fill="#cb4933" stroke={paper} strokeWidth={6}/>
          <rect x={labelX} y={labelY} width={labelWidth} height={76} rx={7} fill={paper}/>
          <text x={labelX+14} y={labelY+47} fontFamily={mono} fontSize={labelSize} fill={INK}>{title}</text>
        </g>;
      })}
    </svg>
    <div style={{position:"absolute",bottom:185,left:105,fontFamily:mono,fontSize:24,letterSpacing:3,opacity:.8}}>ORYNAX / CASE {hasRoute?"ROUTE":"LOCATIONS"}</div>
  </AbsoluteFill>;
};

/** Archival-style editorial summary; never imitates a verified historic front page. */
export const EvidenceNewspaper:React.FC<Board2DProps> = p=>{
  const f=useCurrentFrame(),{fps}=useVideoConfig(),v=(p.layout_variant??0)%3;
  const lines=(p.lines??(p.items??[]).map(x=>x.text)).filter(Boolean).slice(0,6);
  const enter=clamp(spring({frame:f,fps,config:{damping:16}}),0,1);
  const title=(p.title??lines[0]??"CASE ARCHIVE").slice(0,85);
  const headlineProgress=interpolate(f,[3,Math.max(4,fps*.6)],[0,1],
    {extrapolateLeft:"clamp",extrapolateRight:"clamp"});
  const cameraDrift=Math.sin(f/Math.max(1,fps)*.7)*6;
  return <AbsoluteFill style={{background:v===1?"#292b2b":"#302820",overflow:"hidden"}}>
    <div style={{position:"absolute",left:v===1?105:80,top:235,width:900,minHeight:1350,background:paper,color:INK,
      padding:"70px 68px",boxSizing:"border-box",border:"4px solid #1e1b18",boxShadow:"0 35px 80px #0009",
      transform:`translateY(${(1-enter)*150+cameraDrift}px) rotate(${v===0?-2:v===1?2:0}deg)`}}>
      <div style={{fontFamily:mono,fontSize:23,letterSpacing:5,borderBottom:"4px solid #2a2520",paddingBottom:25}}>
        ORYNAX  ·  HISTORICAL CASE SUMMARY</div>
      <div style={{fontFamily:"Georgia,serif",fontWeight:900,fontSize:clamp(870/Math.max(title.length*.47,12),44,84),
        lineHeight:1.05,marginTop:35,marginBottom:35,overflowWrap:"anywhere"}}>{title}</div>
      <div style={{height:9,background:"#953a2b",width:230*headlineProgress,marginBottom:45}}/>
      <div style={{marginTop:25}}>
        {lines.map((line,i)=>{
          const a=clamp(spring({frame:f-6-i*9,fps,config:{damping:16}}),0,1);
          return <div key={i} style={{
            borderTop:i===0?"6px solid #302720":"3px solid #8f8471",
            paddingTop:i===0?35:25,marginBottom:i===0?60:37,
            opacity:a,transform:`translateX(${(1-a)*45}px)`,
            display:"flex",gap:23,alignItems:"flex-start"}}>
            <div style={{width:10,alignSelf:"stretch",background:i===0?"#a43c2d":"#8b7f6d",flexShrink:0}}/>
            <div style={{fontFamily:i===0?"Georgia,serif":mono,fontWeight:i===0?800:600,
              fontSize:i===0?clamp(1100/Math.max(line.length*.42,12),43,66):clamp(1050/Math.max(line.length*.46,12),34,49),
              lineHeight:1.22,overflowWrap:"anywhere"}}>{line}</div>
          </div>;
        })}
      </div>
      <div style={{position:"absolute",bottom:65,left:70,right:70,borderTop:"2px solid #6c655a",paddingTop:18,
        fontSize:20,letterSpacing:3,fontFamily:mono}}>RECONSTRUCTED EDITORIAL GRAPHIC  ·  NOT ORIGINAL PRESS</div>
    </div>
  </AbsoluteFill>;
};

/** Person card only with explicitly attributed identity/role; no fabricated photograph. */
export const EvidencePerson:React.FC<Board2DProps> = p=>{
  const f=useCurrentFrame(),{fps}=useVideoConfig(),v=(p.layout_variant??0)%3;
  const person=p.person;
  if (!person?.name) return <AbsoluteFill style={{background:"#292523"}}/>;
  const enter=clamp(spring({frame:f,fps,config:{damping:15}}),0,1);
  const sweep=interpolate(f,[fps*.35,fps*.9],[0,1],
    {extrapolateLeft:"clamp",extrapolateRight:"clamp"});
  const entries=[...(person.role?[["ROLE",person.role]]:[]),...(person.date?[["DATE",person.date]]:[]),
    ...(person.place?[["LOCATION",person.place]]:[]),...(p.lines??[]).slice(0,3).map((x,i)=>["CASE DETAIL "+(i+1),x])];
  return <AbsoluteFill style={{background:v===0?"#303139":v===1?"#392c26":"#2b3a33",overflow:"hidden"}}>
    <div style={{position:"absolute",left:86,top:220,width:908,minHeight:1430,background:paper,color:INK,
      padding:"75px 62px",boxSizing:"border-box",border:"5px solid #2d2522",
      transform:`translateY(${(1-enter)*120}px) rotate(${v===1?-2:v===2?2:0}deg)`,
      boxShadow:"0 36px 70px #0009"}}>
      <div style={{fontFamily:mono,fontWeight:800,letterSpacing:5,fontSize:25}}>CASE PERSON  /  DOCUMENTED IDENTITY</div>
      <div style={{width:`${Math.round(sweep*100)}%`,height:7,background:"#a83d2e",margin:"30px 0 60px"}}/>
      <div style={{fontFamily:sans,fontSize:clamp(1040/Math.max(person.name.length*.5,8),58,110),
        lineHeight:1.06,fontWeight:900,overflowWrap:"anywhere",marginBottom:64}}>{person.name}</div>
      {entries.map(([label,value],i)=>{
        const a=clamp(spring({frame:f-10-i*6,fps,config:{damping:15}}),0,1);
        const primary = i === 0;
        const dense = entries.length > 4;
        return <div key={i} style={{opacity:a,
          background:primary?"#d4c2a2":"transparent",
          borderLeft:primary?"10px solid #a33a2b":"10px solid transparent",
          borderTop:primary?"none":"2px solid #8b8270",
          padding:primary?"28px 22px": "18px 12px",
          marginBottom:primary?34:dense?13:24}}>
          <div style={{fontSize:primary?26:22,fontFamily:mono,letterSpacing:3,
            fontWeight:800,color:"#9d3e31",marginBottom:primary?14:10}}>{label}</div>
          <div style={{fontFamily:primary?sans:mono,fontWeight:primary?900:600,
            fontSize:clamp((primary?1150:1000)/Math.max(value.length*.58,10),
              primary?48:30,primary?70:dense?42:49),
            lineHeight:1.17,overflowWrap:"anywhere"}}>{value}</div>
        </div>;
      })}
      <div style={{fontFamily:mono,fontSize:18,position:"absolute",bottom:63,left:65,right:65}}>
        ILLUSTRATED CASE DATA  ·  NO SYNTHETIC MUGSHOT</div>
    </div>
  </AbsoluteFill>;
};
