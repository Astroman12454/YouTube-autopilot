/**
 * ORYNAX Narrative Evidence v2 — ten production Remotion motion compositions.
 *
 * Render data is constructed only by the Python source-aware planner.
 * No remote calls, image stand-ins, invented evidence links, pseudo-map coordinates,
 * synthetic original artifacts, or per-frame random values.
 *
 * All animations start at the same three deterministic frames as
 * video_engine/evidence_motion.py: [12%, 38%, 65%] of the shot.
 * A single scene conveys one sourced narrative idea in an on-phone layout.
 */
import React from "react";
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from "remotion";
import {useGsapTimeline} from "@remotion/gsap";

export type EvidenceModule =
  | "timeline_build" | "map_route" | "distance_fact" | "document_reveal" | "call_trace"
  | "object_reveal" | "layout_explain" | "real_connection_board"
  | "contradiction_compare" | "media_escalation" | "unsolved_questions";
export type EvidenceNode = {
  id: string;
  kind: string;
  label: string;
  claim_id: string;
  meta?: {
    order?: number;
    date_label?: string;
    publication?: string;
    channel?: string;
    document_type?: string;
    address_status?: "nonexistent";
    attribution?: string;
    source_label?: string;
    object_kind?: string;
    place_label?: string;
    distance_label?: string;
    from_label?: string;
    to_label?: string;
  };
};
export type EvidenceRelation = {
  from: string;
  to: string;
  type: string;
  claim_id: string;
  label: string;
  topic?: string;
};
export type NarrativeEvidenceData = {
  version: 2;
  module: EvidenceModule;
  objective: string;
  idea: string;
  nodes: EvidenceNode[];
  relations: EvidenceRelation[];
  disclosure: string;
  draw_route?: boolean;
  typing_tracks?: Record<string,{text:string;keys:{frame:number;index:number}[]}>;
  // Frame-exact, verified Whisper cues from narration_choreography.py.
  narration_cues?: {node_id?:string;relation_id?:string;frame:number;claim_id:string;function:string}[];
};

type Props = { data: NarrativeEvidenceData; duration_s?: number };
const W = 1080;
const H = 1920;
const mono = "'DejaVu Sans Mono',monospace";
const sans = "'DejaVu Sans',Arial,sans-serif";
const paper = "#f0e6d2";
const ink = "#1a2530";
const muted = "#acc1ce";
const copper = "#e9aa67";
const cyan = "#8ed0d1";
const rust = "#d57c68";
const stage = {position: "absolute", inset: 0} as const;

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const at = (t: number, a: number, span = 12) =>
  clamp((t - a) / Math.max(span, 1));
const rise = (t: number, a: number, span = 12) => {
  const v = at(t, a, span);
  return 1 - Math.pow(1 - v, 3);
};
const nText = (s: unknown, max = 95) => {
  const value=String(s ?? "").trim();
  return value.length>max?value.slice(0,max-1).trimEnd()+"…":value;
};
function wrapLabel(value:string,maxChars=16,maxLines=3):string[] {
  const words=value.trim().split(/\s+/).filter(Boolean);
  const lines:string[]=[];
  let line="";
  for(const word of words){
    if(line && (line.length+1+word.length)>maxChars){
      lines.push(line);line="";
      if(lines.length>=maxLines)break;
    }
    line=line?line+" "+word:word;
  }
  if(line && lines.length<maxLines)lines.push(nText(line,maxChars+2));
  if(lines.length===0)lines.push(nText(value,maxChars));
  const joined=lines.join(" ");
  if(joined.length<value.length && lines.length>=maxLines){
    lines[lines.length-1]=nText(lines[lines.length-1]+"…",maxChars+2);
  }
  return lines;
}
const sorted = (nodes: EvidenceNode[]) =>
  [...nodes].sort((a,b) => (a.meta?.order ?? 999) - (b.meta?.order ?? 999));
const date = (n: EvidenceNode) => nText(n.meta?.date_label, 24);
const ref = (n: EvidenceNode) => nText(n.meta?.source_label ?? n.meta?.attribution, 60);
const topCopy: Record<EvidenceModule,string> = {
  timeline_build:"RECONSTRUCTED CHRONOLOGY",
  map_route:"DOCUMENTED PLACES",
  distance_fact:"DOCUMENTED DISTANCE",
  document_reveal:"THE DOCUMENT",
  call_trace:"DOCUMENTED COMMUNICATION",
  object_reveal:"PHYSICAL EVIDENCE",
  layout_explain:"KNOWN SPATIAL RELATION",
  real_connection_board:"DOCUMENTED CONNECTION",
  contradiction_compare:"CONFLICTING ACCOUNTS",
  media_escalation:"PUBLIC RECORD",
  unsolved_questions:"OPEN QUESTIONS"
};
export function narrativeBeatFrames(total: number): [number, number, number] {
  const count = Math.max(1, total);
  return [0.12, 0.38, 0.65].map(x => Math.max(3, Math.floor(count*x+0.5))) as [number,number,number];
}

// Documentary timelines require enough reading time per milestone.
// The first card appears at 10% of the shot. Remaining cards are spread
// through 62%, leaving the final 38% for the viewer to reread ALL dates.
// Keep this exact formula in sync with evidence_motion.timeline_reveal_frames.
export function timelineRevealFrames(total: number, count: number): number[] {
  const frames = Math.max(1, Math.floor(total));
  const n = Math.max(0, Math.min(4, Math.floor(count)));
  if (!n) return [];
  const first = Math.max(3, Math.floor(frames * 0.10 + 0.5));
  const last = Math.max(first, Math.floor(frames * 0.62 + 0.5));
  return Array.from({length:n}, (_, i) =>
    n === 1 ? first : Math.floor(first + (last - first) * i / (n - 1) + 0.5));
}

function useMotion() {
  const f = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  return {f, marks: narrativeBeatFrames(durationInFrames), durationInFrames};
}
function Card({children, x, y, w=800, h=250, frame, start, bg="#223441",
               border="#416170", small=false, fontSize}: {
  children: React.ReactNode; x:number; y:number; w?:number; h?:number;
  frame:number; start:number; bg?:string; border?:string; small?:boolean;
  fontSize?:number;
}) {
  const anim = rise(frame,start,13);
  return <div style={{position:"absolute",left:x,top:y,width:w,minHeight:h,
    transform:"translateY("+Math.round((1-anim)*80)+"px) scale("+(0.94+anim*.06)+")",
    opacity:anim, boxSizing:"border-box",border:"2px solid "+border,
    borderRadius:24,background:bg,padding:small?"26px 34px":"43px 48px",
    boxShadow:"0 18px 65px #0006",color:paper,fontFamily:sans,
    fontWeight:700,fontSize:fontSize??(small?47:54),lineHeight:1.18,overflowWrap:"anywhere"}}>
    {children}
  </div>;
}
function Line({text, color=muted, size=26}: {text:string; color?:string; size?:number}) {
  return <div style={{fontFamily:mono,textTransform:"uppercase",letterSpacing:2.5,
    fontSize:size,fontWeight:700,color,marginBottom:16}}>{nText(text,70)}</div>;
}
function Caption({data,f,start,top=1435}: {data:NarrativeEvidenceData;f:number;start:number;top?:number}) {
  // The claim-backed closing idea often IS the same sourced fact shown in
  // the main card. Repeating it in a second giant caption adds no learning,
  // competes with phone subtitles and harms the evidence's focal hierarchy.
  // Only reveal an actually different verified takeaway.
  const norm = (value:string) => value.toLowerCase().replace(/\s+/g," ").trim()
    .replace(/[.!?]+$/,"");
  const takeaway = norm(data.idea);
  const alreadyVisible = data.nodes.some(n=>norm(n.label)===takeaway) ||
    data.relations.some(rel=>norm(rel.label)===takeaway);
  if (!takeaway || alreadyVisible) return null;
  const show = rise(f,start,13);
  return <div style={{position:"absolute",top,left:95,width:890,
    borderLeft:"7px solid "+copper,padding:"15px 0 15px 29px",
    opacity:show,transform:"translateY("+Math.round((1-show)*40)+"px)",
    fontFamily:sans,fontWeight:700,fontSize:45,lineHeight:1.15,color:"#f4e8d6",
    overflowWrap:"anywhere",background:"linear-gradient(90deg,#223b48dd,transparent)"}}>
    {nText(data.idea,110)}
  </div>;
}
function Shell({data,children,f}: {data:NarrativeEvidenceData;children:React.ReactNode;f:number}) {
  const camera=1+0.015*clamp(f/170);
  return <AbsoluteFill style={{background:"radial-gradient(ellipse at 52% 36%,#264653,#0b1824 70%,#07121b)",
    overflow:"hidden",color:paper}}>
    <AbsoluteFill style={{opacity:.14,backgroundImage:
      "repeating-linear-gradient(0deg,transparent,transparent 41px,#d2c2a9 42px,#d2c2a9 43px)"}}/>
    <div style={{position:"absolute",left:180,right:80,top:125,fontFamily:mono,
      fontSize:23,fontWeight:800,letterSpacing:4,color:cyan}}>ORYNAX / CASE EVIDENCE</div>
    {/* Keep the divider in normal flow below the entire wrapped heading.
        A fixed top:294 crossed the second line of long module titles. */}
    <div style={{position:"absolute",left:80,right:80,top:196,display:"flex",
      flexDirection:"column",gap:20}}>
      <div style={{fontFamily:sans,fontSize:57,fontWeight:900,
        letterSpacing:-1.3,lineHeight:1.04,color:"#f1dcc0",overflowWrap:"break-word"}}>
        {topCopy[data.module]}
      </div>
      <div style={{height:3,flexShrink:0,background:copper,opacity:.68}}/>
    </div>
    <div style={{...stage,transform:"scale("+camera+")",transformOrigin:"50% 48%",pointerEvents:"none"}}>{children}</div>
    <div style={{position:"absolute",left:80,top:1710,right:75,fontFamily:mono,
      fontSize:20,color:"#b5bdbe",letterSpacing:1.5,opacity:.9}}>
      {nText(data.disclosure || "ILLUSTRATIVE · NOT ORIGINAL EVIDENCE",90)}
    </div>
    <div style={{position:"absolute",left:80,top:1760,width:900,height:2,background:"#4b6671"}}/>
  </AbsoluteFill>;
}
// The provider compiles these exact characters and frames in Python. The
// audio mixer consumes the same tracks. Static fallback is only for direct
// component previews outside the normal provider.
function TypedFact({data,id,fallback}:{data:NarrativeEvidenceData;id:string;fallback:string}){
  const frame=useCurrentFrame();
  const track=data.typing_tracks?.[id];
  if(!track)return <>{fallback}</>;
  const chars=Array.from(track.text);
  let shown=0;
  for(const key of track.keys){if(key.frame>frame)break;shown=key.index+1;}
  if(track.keys.length&&frame>=track.keys[track.keys.length-1].frame)shown=chars.length;
  return <><span>{chars.slice(0,shown).join("")}</span><span style={{visibility:"hidden"}}>{chars.slice(shown).join("")}</span></>;
}
const itemLabel=(n:EvidenceNode)=>nText(n.label,90);
const mainNodes=(d:NarrativeEvidenceData)=>d.nodes.slice(0,4);
// A cue can only address an existing sourced node; old storyboards retain
// their legacy easing and positions until upgraded explicitly.
export const nodeRevealFrame=(data:NarrativeEvidenceData,node:EvidenceNode,fallback:number):number => {
  const hit=data.narration_cues?.find(c=>c.node_id===node.id && c.claim_id===node.claim_id);
  return hit && Number.isFinite(hit.frame) ? Math.max(0,Math.floor(hit.frame)) : fallback;
};
const relationRevealFrame=(data:NarrativeEvidenceData,fallback:number) => {
  // Relationship captions and lines do not reveal before their own spoken
  // connecting phrase. A verified cue takes precedence over any fixed ratio.
  const cue=data.narration_cues?.find(c=>c.relation_id);
  return cue && Number.isFinite(cue.frame) ? Math.max(0,Math.floor(cue.frame)) : fallback;
};
const captionRevealFrame=(data:NarrativeEvidenceData,fallback:number) =>
  data.narration_cues?.length ? Math.max(
    fallback,...data.narration_cues.map(c=>c.frame+12)) : fallback;

export const TimelineBuild:React.FC<Props>=({data})=>{
  const {f,durationInFrames} = useMotion();
  const events=sorted(data.nodes).slice(0,4);
  const defaults = timelineRevealFrames(durationInFrames, events.length);
  const revealFrames = events.map((n,i)=>nodeRevealFrame(data,n,defaults[i]));
  const overviewStart = (revealFrames[revealFrames.length-1] ?? 0) + 18;
  // Dynamic spacing is critical: a real 2–4-event chronology must not
  // overlap longer sourced statements (the old 215px fixed gap did).
  const step=events.length>=4?285:events.length===3?315:390;
  const firstY=events.length>=4?365:events.length===3?415:470;
  const stemStart=firstY+83;
  const stemEnd=stemStart+step*Math.max(0,events.length-1);
  // Time-spaced choreography; never cascade three facts in 0.9 seconds.
  // A source-backed date stays fully readable after the next one appears.
  // Matching pin sounds use exactly these frames in evidence_motion.py.
  const {fps} = useVideoConfig();
  const sec = (frame:number) => frame/fps;
  const stemLen = Math.max(1, stemEnd-stemStart);
  const scope = useGsapTimeline<HTMLDivElement>(({timeline, selector}) => {
    timeline.set(selector("[data-stem]"), {strokeDashoffset: stemLen}, 0);
    events.forEach((_,i)=>{
      const t = sec(revealFrames[i]);
      if (i>0) {
        timeline.to(selector("[data-stem]"), {strokeDashoffset: stemLen-step*i,
          duration: sec(12), ease: "power2.inOut"}, t-sec(12));
        // Previous events retain full opacity: viewers need to reread them.
      }
      timeline.from(selector(`[data-dot="${i}"]`), {scale: 0, opacity: 0,
        transformOrigin: "50% 50%", duration: sec(12), ease: "back.out(2.4)"}, t);
      timeline.fromTo(selector(`[data-ring="${i}"]`), {scale: .6, opacity: .7},
        {scale: 2.6, opacity: 0, transformOrigin: "50% 50%",
         duration: sec(22), ease: "power2.out", immediateRender: false}, t);
      timeline.from(selector(`[data-card="${i}"]`), {x: -90, opacity: 0,
        clipPath: "inset(0% 100% 0% 0% round 24px)", duration: sec(16),
        ease: "expo.out"}, t);
      timeline.to(selector(`[data-card="${i}"]`), {borderColor: copper,
        boxShadow: "0 0 0 2px #e9aa6744, 0 22px 70px #000a",
        duration: sec(8), ease: "power1.out"}, t+sec(4));
      // Text has its own frame-exact typing track; avoid a competing fade.
    });
    // At the end, gently clear the accent borders while every date stays up.
    timeline.to(selector("[data-card]"), {borderColor: "#416170",
      boxShadow: "0 18px 65px #0006", duration: sec(12), ease: "power1.inOut"},
      sec(overviewStart));
  }, {dependencies: [events.length, step, stemLen, fps, revealFrames.join(","), overviewStart]});
  return <Shell data={data} f={f}>
    <div ref={scope} style={stage}>
    <svg width={W} height={H} style={{position:"absolute",inset:0}}>
      <line x1={182} y1={stemStart} x2={182} y2={stemEnd} stroke="#344f5a" strokeWidth={10}/>
      <line data-stem x1={182} y1={stemStart} x2={182} y2={stemEnd}
        strokeDasharray={stemLen} strokeDashoffset={stemLen}
        stroke={copper} strokeWidth={10} strokeLinecap="round"/>
      {events.map((e,i)=><g key={e.id}>
        <circle data-ring={i} cx={182} cy={stemStart+i*step} r={24}
          fill="none" stroke={copper} strokeWidth={4} opacity={0}/>
        <circle data-dot={i} cx={182} cy={stemStart+i*step} r={24} fill={copper}/>
      </g>)}
    </svg>
    {events.map((n,i)=><div key={n.id} data-card={i} style={{position:"absolute",
        left:253,top:firstY+i*step,width:710,minHeight:177,boxSizing:"border-box",
        border:"3px solid #c8a174",borderRadius:24,background:"#eee4d1",
        padding:"26px 34px",boxShadow:"0 18px 65px #0006",color:ink,
        fontFamily:sans,fontWeight:700,fontSize:39,lineHeight:1.18,
        overflowWrap:"anywhere"}}>
        {date(n)?<div data-date={i} style={{fontFamily:mono,textTransform:"uppercase",
          letterSpacing:"2.5px",fontSize:30,fontWeight:800,color:"#995c36",
          marginBottom:16}}><TypedFact data={data} id={n.id+":date"} fallback={date(n)}/></div>:null}
        <div data-text={i}><TypedFact data={data} id={n.id} fallback={nText(n.label,105)}/></div>
      </div>)}
    </div>
    {/* No redundant paragraph at the bottom: keep all dated findings readable. */}
  </Shell>;
};

export const MapRoute:React.FC<Props>=({data})=>{
  const {f,marks} = useMotion();
  const places=mainNodes(data).slice(0,3);
  const edges=data.draw_route?data.relations.filter(r=>r.type==="route_to"):[];
  // A documented two-level Finland / Lake Bodom orientation may use a bold,
  // expressly schematic country silhouette. Never present it as a survey map,
  // and never infer an offender route or exact crime-scene coordinates.
  const lakeBodomContext=places.some(p=>/finland/i.test(String(p.meta?.place_label||"")))
    && places.some(p=>/lake bodom/i.test(String(p.meta?.place_label||"")));
  const coords:Record<string,{x:number;y:number}>={};
  places.forEach((p,i)=>{coords[p.id]=lakeBodomContext
    ? {x:i===0?370:455,y:i===0?730:1280}
    : {x:260+(i%2)*480,y:600+i*265};});
  return <Shell data={data} f={f}>
    <div style={{position:"absolute",left:90,top:360,fontFamily:mono,fontSize:25,
      color:muted}}>SCHEMATIC LOCATIONS · NOT TO SCALE</div>
    <svg width={W} height={H} style={{position:"absolute",inset:0}}>
      {lakeBodomContext?<g>
        {/* Region silhouette is an explicitly illustrative cue, NOT a map with
            a verified shoreline shape or an exact Lake Bodom location. */}
        <path d="M 332 480 L 388 449 L 412 501 L 452 511 L 466 574 L 518 606 L 494 687 L 530 744 L 495 827 L 521 900 L 483 960 L 493 1038 L 468 1097 L 513 1159 L 483 1216 L 493 1302 L 452 1378 L 409 1361 L 358 1402 L 334 1342 L 282 1320 L 306 1251 L 272 1211 L 286 1137 L 250 1074 L 274 994 L 247 920 L 272 831 L 251 755 L 281 668 L 266 595 L 311 552 Z"
          fill="#416e67" stroke="#bfdad1" strokeWidth={10} strokeLinejoin="round"/>
        <path d="M 312 705 Q 380 669 463 734 M 286 970 Q 372 929 482 1000 M 306 1200 Q 396 1174 485 1245"
          fill="none" stroke="#8cc2b7" strokeWidth={7} opacity={.5}/>
        <path d="M 250 1418 Q 343 1389 455 1457 L 525 1504" fill="none"
          stroke="#5e9cb0" strokeWidth={15} opacity={.7}/>
        <circle cx={455} cy={1280} r={89} fill="#e9aa67" opacity={.18}/>
        <circle cx={455} cy={1280} r={46} fill="none" stroke="#e9aa67" strokeWidth={7}/>
        <text x={200} y={1585} fontFamily={mono} fontSize={25} fill={cyan} letterSpacing={2}>
          SOUTHERN FINLAND · SCHEMATIC
        </text>
      </g>:Array.from({length:9}).map((_,i)=><path key={i}
        d={"M "+(-65+i*150)+" 430 L "+(30+i*147)+" 1360"}
        stroke="#60828b" strokeWidth={2} opacity={.24}/>)}
      {edges.map((e,i)=>{
        const a=coords[e.from],b=coords[e.to];
        if(!a||!b)return null;
        const t=rise(f,relationRevealFrame(data,marks[2]+i*3),16);
        return <g key={i}><line x1={a.x} y1={a.y} x2={a.x+(b.x-a.x)*t} y2={a.y+(b.y-a.y)*t}
          stroke={copper} strokeWidth={8} strokeDasharray="13 15" strokeLinecap="round"/>
          {/* Source-backed route explanation lives in the unclipped narration
              caption, never behind a location card at the map midpoint. */}
        </g>;
      })}
      {places.map((p,i)=>{
        const v=rise(f,nodeRevealFrame(data,p,marks[0]+i*13));
        const xy=coords[p.id];
        return <g key={p.id} opacity={v}>
          <circle cx={xy.x} cy={xy.y} r={38} fill={copper} opacity={.24}/>
          <circle cx={xy.x} cy={xy.y} r={18} fill={copper} stroke="#fff" strokeWidth={4}/>
        </g>;
      })}
    </svg>
    {places.map((p,i)=>{const pos=coords[p.id];return <Card key={p.id}
      x={lakeBodomContext?588:(pos.x>500?520:125)}
      y={lakeBodomContext?(i===0?635:1155):(pos.y+35)} w={lakeBodomContext?410:440} h={154} small
      frame={f} start={nodeRevealFrame(data,p,marks[0]+i*13)}>
      <Line text={"PLACE "+(i+1)} color={cyan} size={20}/>
      <TypedFact data={data} id={p.id} fallback={nText(p.meta?.place_label||p.label,54)}/>
    </Card>;})}
    <Caption data={data} f={f} start={captionRevealFrame(data,marks[2])}/>
  </Shell>;
};

/**
 * A historical distance is a measured FACT, not a mapped journey.
 * The two endpoints are neutral graphic panels, with no geographic
 * coordinates or assumed street geometry. All three labels are compiled
 * from the verified claim by evidence_narrative_design.py.
 */
export const DistanceFact:React.FC<Props>=({data})=>{
  const {f,marks}=useMotion();
  const n=data.nodes[0];
  const t=nodeRevealFrame(data,n,marks[1]);
  const appear=rise(f,t,15);
  const line=rise(f,t+5,18);
  const distance=nText(n.meta?.distance_label || "",32);
  const from=nText(n.meta?.from_label || "",32);
  const to=nText(n.meta?.to_label || "",32);
  return <Shell data={data} f={f}>
    <div style={{position:"absolute",top:392,left:94,width:900,
      fontFamily:mono,fontSize:25,color:muted,letterSpacing:2}}>
      SOURCE-VERIFIED MEASUREMENT · NOT A STREET MAP
    </div>
    <Card frame={f} start={t} x={110} y={550} w={370} h={235} small fontSize={35}>
      <Line text="REFERENCE A" color={cyan} size={19}/>
      <TypedFact data={data} id={n.id+":from_label"} fallback={from}/>
    </Card>
    <Card frame={f} start={t} x={598} y={550} w={370} h={235} small fontSize={35}>
      <Line text="REFERENCE B" color={cyan} size={19}/>
      <TypedFact data={data} id={n.id+":to_label"} fallback={to}/>
    </Card>
    <svg width={W} height={H} style={{position:"absolute",inset:0}}>
      <circle cx={265} cy={910} r={24} fill={cyan} opacity={appear}/>
      <circle cx={815} cy={910} r={24} fill={copper} opacity={appear}/>
      <line x1={265} y1={910} x2={265+550*line} y2={910}
        stroke={copper} strokeWidth={10} strokeDasharray="18 15"
        strokeLinecap="round" opacity={appear}/>
      <path d="M 265 864 L 265 955 M 815 864 L 815 955"
        fill="none" stroke={muted} strokeWidth={5} opacity={appear}/>
    </svg>
    <div style={{position:"absolute",left:120,top:1050,width:840,
      fontFamily:sans,fontWeight:900,fontSize:76,lineHeight:1.08,textAlign:"center",
      color:paper,opacity:appear,letterSpacing:-2}}>
      <TypedFact data={data} id={n.id+":distance_label"} fallback={distance}/>
    </div>
    <div style={{position:"absolute",left:140,top:1255,width:800,
      textAlign:"center",fontFamily:mono,fontSize:29,color:muted,
      opacity:appear,lineHeight:1.5}}>
      <div>SCHEMATIC COMPARISON · NOT TO SCALE</div>
      <div>NOT A VERIFIED ROUTE</div>
    </div>
    <div style={{position:"absolute",left:130,top:1490,width:820,
      fontFamily:sans,fontSize:30,lineHeight:1.35,color:paper,
      textAlign:"center",opacity:appear}}>
      <TypedFact data={data} id={n.id} fallback={nText(n.label,130)}/>
    </div>
  </Shell>;
};

// Frame-for-frame twin of evidence_motion.document_key_frames.
export function documentKeyFrames(label:string,total:number,fact:number,fps:number):{frame:number;index:number}[]{
 const chars=Array.from(label),indices=chars.map((ch,i)=>/\s/u.test(ch)?-1:i).filter(i=>i>=0);
 if(!indices.length)return [];
 const start=Math.min(total-1,Math.max(0,fact));
 const end=Math.max(start,total-1-Math.floor(.85*fps+.5));
 const span=Math.min(end-start,Math.floor((indices.length-1)*fps/15+.5));
 return indices.map((index,i)=>({index,frame:start+Math.floor(i*span/Math.max(1,indices.length-1)+.5)}));
}
export const DocumentReveal:React.FC<Props>=({data})=>{
  const {f,marks,durationInFrames}=useMotion();
  const {fps}=useVideoConfig();
  const n=data.nodes[0];
  const factAt=nodeRevealFrame(data,n,marks[1]);
  const open=rise(f,data.narration_cues?.length?Math.max(0,factAt-10):marks[0]);
  const reveal=rise(f,factAt,14);
  const nonexistentAddress=n.meta?.address_status==="nonexistent";
  const label=Array.from(String(n.label??"").trim()).slice(0,95).join("");
  const chars=Array.from(label);
  const keys=documentKeyFrames(label,durationInFrames,factAt,fps);
  let shown=0;
  for(const key of keys){if(key.frame>f)break;shown=key.index+1;}
  if(keys.length&&f>=keys[keys.length-1].frame)shown=chars.length;
  // The invisible suffix reserves the final line breaks. Text must not jump
  // as a word grows, and the first audible key is the first visible glyph.
  return <Shell data={data} f={f}>
    <div style={{position:"absolute",left:125,top:410,width:830,height:850,background:"#f0e5ca",
      borderRadius:11,boxShadow:"25px 35px 90px #0009",
      transform:"translateY("+Math.round((1-open)*100)+"px) rotate("+(4*(1-open)-2)+"deg)",
      opacity:open,border:"2px solid #d6b990",padding:"90px 80px",boxSizing:"border-box"}}>
      <Line text={nText(n.meta?.document_type || "RECORDED DOCUMENT")} color="#816542" size={24}/>
      <div style={{height:4,background:"#b59b7a",margin:"32px 0 78px"}}/>
      {nonexistentAddress?<div style={{fontFamily:mono,fontSize:29,color:"#a3402a",
        fontWeight:900,letterSpacing:3,marginBottom:22,borderLeft:"7px solid #a3402a",
        paddingLeft:17,
        // The verdict on this address may not appear BEFORE the spoken cue.
        opacity:data.narration_cues?.length?reveal:1}}>
        STREET DID NOT EXIST · VERIFIED</div>:null}
      <div style={{fontFamily:mono,fontSize:label.length>82?49:56,color:ink,fontWeight:700,lineHeight:1.24,
        overflowWrap:"anywhere",whiteSpace:"pre-wrap"}}>
        {data.typing_tracks?.[n.id]?<TypedFact data={data} id={n.id} fallback={label}/>:<><span>{chars.slice(0,shown).join("")}</span><span style={{visibility:"hidden"}}>{chars.slice(shown).join("")}</span></>}
      </div>
      {ref(n)?<div style={{marginTop:55,fontFamily:mono,fontSize:26,color:"#765a48"}}>{ref(n)}</div>:null}
      <div style={{position:"absolute",bottom:45,left:80,fontFamily:mono,fontSize:19,color:"#826d58"}}>
        RECREATED TYPOGRAPHY · NOT AN ORIGINAL
      </div>
    </div>
    <Caption data={data} f={f} start={captionRevealFrame(data,marks[2])}/>
  </Shell>;
};

export const CallTrace:React.FC<Props>=({data})=>{
  const {f,marks}=useMotion(), n=data.nodes[0];
  const said=nodeRevealFrame(data,n,marks[0]);
  const pulse=at(f,data.narration_cues?.length?said+5:marks[1],18);
  const chan=nText(n.meta?.channel||"COMMUNICATION",35).toUpperCase();
  return <Shell data={data} f={f}>
    <Card x={128} y={465} w={824} h={715} frame={f} start={said}>
      <Line text={chan==="TELEPHONE"?"DOCUMENTED TELEPHONE CALL":"DOCUMENTED "+chan} color={cyan} size={25}/>
      <svg width={700} height={340} viewBox="0 0 700 340">
        {chan==="TELEPHONE"?<g>
          <g transform="translate(206 35)">
            <path d="M 35 142 Q 140 12 245 142 L 235 182 Q 140 92 45 182 Z"
              stroke="#eac899" fill="#c99861" strokeWidth={10} strokeLinejoin="round"/>
            <rect x={65} y={160} width={153} height={110} rx={22}
              fill="#3b5261" stroke="#abbdc3" strokeWidth={8}/>
            <circle cx={141} cy={210} r={39} fill="#152937" stroke="#e0bd82" strokeWidth={8}/>
            <circle cx={141} cy={210} r={11} fill="#e0bd82"/>
          </g>
          {[0,1,2].map(i=><path key={i} d={"M "+(455+i*34)+" "+(108-i*18)+
            " Q "+(575+i*18)+" 140 "+(455+i*34)+" "+(230+i*18)}
            fill="none" stroke={cyan} strokeWidth={7} opacity={pulse*(1-i*.24)}/>)}
        </g>:chan==="MESSAGE"?<g>
          <rect x={145} y={30} width={410} height={280} rx={35} fill="#34576a"
            stroke="#aacad0" strokeWidth={9}/>
          <rect x={175} y={78} width={260} height={36} rx={18} fill={cyan} opacity={pulse}/>
          <rect x={175} y={144} width={335} height={28} rx={12} fill="#d6dce0" opacity={pulse}/>
          <path d="M 220 310 L 185 335 L 188 291" fill="#34576a" stroke="#aacad0" strokeWidth={6}/>
        </g>:<g>
          <rect x={105} y={30} width={490} height={285} rx={8} fill="#e9dfc9"
            stroke="#b9a381" strokeWidth={8}/>
          {chan==="LETTER"?<path d="M 105 30 L 350 186 L 595 30"
            fill="none" stroke="#90785a" strokeWidth={9}/>:
            <g><rect x={150} y={76} width={250} height={25} fill="#897b65"/>
              {[0,1,2].map(i=><rect key={i} x={150} y={139+i*47}
                width={330-i*55} height={13} fill="#a2a19a" opacity={pulse}/>)}</g>}
        </g>}
      </svg>
      <div style={{fontSize:56,fontWeight:800,marginTop:25,lineHeight:1.18}}><TypedFact data={data} id={n.id} fallback={itemLabel(n)}/></div>
      {chan==="TELEPHONE"?<div style={{fontFamily:mono,fontSize:21,letterSpacing:2.5,
        color:"#b5c8ce",marginTop:35}}>HISTORICAL ACCOUNT · NO AUDIO RECREATION</div>:null}
    </Card>
    <Caption data={data} f={f} start={captionRevealFrame(data,marks[2])}/>
  </Shell>;
};

export const ObjectReveal:React.FC<Props>=({data})=>{
  const {f,marks}=useMotion(),n=data.nodes[0];
  const said=nodeRevealFrame(data,n,marks[0]);
  const up=rise(f,said),focus=rise(f,data.narration_cues?.length?said+8:marks[1],20);
  return <Shell data={data} f={f}>
    <div style={{position:"absolute",left:170,top:425,width:740,height:735,
      border:"2px solid #416878",borderRadius:38,background:"#172c38",
      boxShadow:"inset 0 0 120px #081822"}}>
      <svg width={740} height={655} viewBox="0 0 740 655">
        <circle cx={370} cy={302} r={240} stroke="#527989" strokeWidth={2} fill="#213d49"/>
        <g opacity={up} transform={"translate(370 285) scale("+(0.68+up*.3)+")"}>
          {n.meta?.object_kind==="key"?<g stroke="#d3a977" strokeWidth={15} fill="#d9be86">
            <circle cx={-80} cy={-85} r={71}/><circle cx={-80} cy={-85} r={31} fill="#213d49"/>
            <path d="M -29 -34 L 139 134 L 167 106 L 141 80 L 164 57 L 138 31 L 114 54 L 2 -58Z"/>
          </g>:n.meta?.object_kind==="watch"?<g stroke="#d4ad71" strokeWidth={12}>
            <circle cx={0} cy={0} r={152} fill="#e6d8b9"/>
            <circle cx={0} cy={0} r={124} fill="none" stroke="#7c654e"/>
            <path d="M 0 -85 V 0 L 61 35" fill="none" stroke="#453a30" strokeWidth={16}/>
          </g>:n.meta?.object_kind==="envelope"?<g stroke="#d4ad71" strokeWidth={12}>
            <rect x={-160} y={-95} width={320} height={190} fill="#efe1c2" rx={10}/>
            <path d="M -154 -86 L 0 30 L 154 -86" fill="none" stroke="#8a775f"/>
          </g>:n.meta?.object_kind==="bottle"?<g stroke="#e6c89a" strokeWidth={10}>
            <rect x={-38} y={-163} width={76} height={64} fill="#c5cdd0"/>
            <rect x={-92} y={-100} width={184} height={260} rx={34} fill="#486e73"/>
            <rect x={-72} y={0} width={144} height={80} fill="#e6d8bf"/>
          </g>:<g>
            <path d="M -134 -164 H 101 L 137 -127 V 166 H -134 Z" fill="#e0d2b4"
              stroke="#d3a977" strokeWidth={12}/>
            <path d="M 101 -164 V -127 H 137" fill="none" stroke="#9a7350" strokeWidth={8}/>
            <path d="M -93 -77 H 83 M -93 -26 H 93 M -93 24 H 60"
              stroke="#7c7d7e" strokeWidth={10}/>
          </g>}
        </g>
        <circle cx={540} cy={455} r={90*focus} fill="none" stroke={copper} strokeWidth={9}/>
        <path d={"M "+(540-112*focus)+" 455 H "+(540+112*focus)} stroke={copper} strokeWidth={5}/>
      </svg>
      <div style={{padding:"0 46px",marginTop:-30,fontFamily:sans,fontSize:51,fontWeight:800,color:paper,
        lineHeight:1.15,overflowWrap:"anywhere",opacity:up}}><TypedFact data={data} id={n.id} fallback={itemLabel(n)}/></div>
      <div style={{fontFamily:mono,fontSize:19,color:muted,padding:"24px 46px"}}>
        SYMBOLIC OBJECT · NOT A REPLICA
      </div>
    </div>
    <Caption data={data} f={f} start={captionRevealFrame(data,marks[2])}/>
  </Shell>;
};

export const LayoutExplain:React.FC<Props>=({data})=>{
  const {f,marks}=useMotion(), rooms=mainNodes(data).slice(0,3);
  const relation=data.relations.find(r=>r.type==="spatial_relation");
  return <Shell data={data} f={f}>
    <LineBanner y={365} text="SCHEMATIC RELATION · NOT A MEASURED FLOOR PLAN"/>
    <svg width={W} height={H} style={{position:"absolute",inset:0}}>
      {rooms.map((n,i)=>{
        const x=105+(i%2)*455,y=545+Math.floor(i/2)*400;
        const v=rise(f,nodeRevealFrame(data,n,marks[0]+i*12));
        return <g key={n.id} opacity={v}>
          <rect x={x} y={y} width={390} height={280} rx={13} fill="#233e4a" stroke={copper} strokeWidth={8}/>
          <path d={"M "+(x+18)+" "+(y+18)+" H "+(x+372)+" V "+(y+262)} stroke="#5b8192" strokeWidth={3} fill="none"/>
          <foreignObject x={x+25} y={y+54} width={340} height={205}>
            <div style={{display:"flex",alignItems:"center",justifyContent:"center",height:"100%",fontFamily:sans,fontWeight:800,fontSize:32,color:paper,textAlign:"center",lineHeight:1.22,overflowWrap:"anywhere"}}>
              <div><TypedFact data={data} id={n.id} fallback={nText(n.label,50)}/></div>
            </div>
          </foreignObject>
        </g>;
      })}
    </svg>
    {relation?<Card x={154} y={1170} w={775} h={137} frame={f} start={relationRevealFrame(data,marks[2])} small
      border={copper} bg="#2c3940">
      <Line text="DOCUMENTED SPATIAL LINK" color={copper} size={21}/>
      <TypedFact data={data} id="relation" fallback={nText(relation.label,75)}/>
    </Card>:null}
    <Caption data={data} f={f} start={captionRevealFrame(data,marks[2])}/>
  </Shell>;
};

function LineBanner({y,text}:{y:number;text:string}) {
  return <div style={{position:"absolute",left:100,top:y,fontFamily:mono,
    fontSize:22,color:muted,letterSpacing:1.5}}>{text}</div>;
}

export const RealConnectionBoard:React.FC<Props>=({data})=>{
  const {f,marks}=useMotion();
  const nodes=mainNodes(data).slice(0,2);
  const r=data.relations.find(edge=>[
    "calls","message_about","same_address","same_document",
    "located_in","reported_by","mentioned_in","present_at"
  ].includes(edge.type));
  const linkedAt=relationRevealFrame(data,marks[2]);
  const t=rise(f,linkedAt,19);
  return <Shell data={data} f={f}>
    <Card x={95} y={450} w={890} h={265} frame={f} start={nodeRevealFrame(data,nodes[0],marks[0])}>
      <Line text="DOCUMENTED FACT 01" color={cyan} size={25}/>
      <TypedFact data={data} id={nodes[0].id} fallback={itemLabel(nodes[0])}/>
    </Card>
    <Card x={95} y={1010} w={890} h={265} frame={f} start={nodeRevealFrame(data,nodes[1],marks[1])}>
      <Line text="DOCUMENTED FACT 02" color={cyan} size={25}/>
      <TypedFact data={data} id={nodes[1].id} fallback={itemLabel(nodes[1])}/>
    </Card>
    <svg width={W} height={H} style={{position:"absolute",inset:0}}>
      <path d={"M 540 738 L 540 "+(738+252*t)} stroke={copper}
        strokeWidth={9} strokeLinecap="round" fill="none"/>
    </svg>
    <div style={{position:"absolute",top:817,left:218,width:645,textAlign:"center",
      background:"#142b38",border:"2px solid "+copper,borderRadius:11,padding:"22px 28px",
      opacity:t,fontSize:40,fontFamily:sans,fontWeight:800,color:"#ffe7bf"}}>
      <TypedFact data={data} id="relation" fallback={nText(r?.label,75)}/>
    </div>
    <Caption data={data} f={f} start={captionRevealFrame(data,marks[2])}/>
  </Shell>;
};

export const ContradictionCompare:React.FC<Props>=({data})=>{
  const {f,marks}=useMotion(),nodes=mainNodes(data).slice(0,2);
  const r=data.relations.find(x=>x.type==="contradicts");
  return <Shell data={data} f={f}>
    <Card x={78} y={485} w={449} h={625} frame={f} start={nodeRevealFrame(data,nodes[0],marks[0])} bg="#243b43" border={cyan}>
      <Line text={ref(nodes[0])||"ACCOUNT A"} color={cyan} size={22}/>
      <div style={{marginTop:50,fontSize:48,lineHeight:1.2}}><TypedFact data={data} id={nodes[0].id} fallback={itemLabel(nodes[0])}/></div>
    </Card>
    <Card x={548} y={485} w={449} h={625} frame={f} start={nodeRevealFrame(data,nodes[1],marks[1])} bg="#443336" border={rust}>
      <Line text={ref(nodes[1])||"ACCOUNT B"} color="#e9a6a0" size={22}/>
      <div style={{marginTop:50,fontSize:48,lineHeight:1.2}}><TypedFact data={data} id={nodes[1].id} fallback={itemLabel(nodes[1])}/></div>
    </Card>
    <Card x={135} y={1170} w={810} h={152} frame={f} start={relationRevealFrame(data,marks[2])}
      small bg="#322e38" border={rust}>
      <Line text="SPECIFIC DOCUMENTED DISCREPANCY" color={rust} size={20}/>
      <TypedFact data={data} id="relation" fallback={nText(r?.topic || r?.label,65)}/>
    </Card>
    <Caption data={data} f={f} start={captionRevealFrame(data,marks[2])}/>
  </Shell>;
};

export const MediaEscalation:React.FC<Props>=({data})=>{
  const {f,marks}=useMotion(), reports=sorted(data.nodes).slice(0,3);
  return <Shell data={data} f={f}>
    {reports.map((n,i)=>{
      const shift=rise(f,nodeRevealFrame(data,n,marks[0]+i*13));
      return <div key={n.id} style={{position:"absolute",left:125+i*50,
        top:445+i*277,width:810-i*70,minHeight:234,
        padding:"25px 35px",boxSizing:"border-box",border:"2px solid #bcaa8b",
        borderRadius:9,background:"#e9dcc4",boxShadow:"0 20px 40px #0007",
        transform:"translateX("+Math.round((1-shift)*170)+"px) rotate("+(i*2-2)+"deg)",
        opacity:shift}}>
        <div style={{fontFamily:mono,color:"#865a38",fontSize:25,fontWeight:800}}>
          {nText(n.meta?.publication || "DOCUMENTED PRESS",38)}
        </div>
        <div style={{height:5,background:"#7e6e58",margin:"18px 0 23px"}}/>
        <div style={{fontFamily:sans,fontWeight:900,fontSize:39,color:ink,lineHeight:1.13}}> 
          <TypedFact data={data} id={n.id} fallback={nText(n.label,64)}/>
        </div>
        <div style={{marginTop:15,color:"#6a625a",fontFamily:mono,fontSize:20}}> 
          {date(n) || "DATED SOURCE REQUIRED"}
        </div>
      </div>;
    })}
    <Caption data={data} f={f} start={captionRevealFrame(data,marks[2])}/>
  </Shell>;
};

export const UnsolvedQuestions:React.FC<Props>=({data})=>{
  const {f,marks}=useMotion();
  // Do not repeat a fact merely to fill a third card. Preserve source order.
  const seen = new Set<string>();
  const qs = mainNodes(data).filter(n => {
    const key = itemLabel(n).trim().toLowerCase().replace(/\s+/g," ");
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0,3);
  const halo=rise(f,data.narration_cues?.length?
    Math.max(0,nodeRevealFrame(data,qs[0],marks[0])-7):marks[0],16);
  return <Shell data={data} f={f}>
    <div style={{position:"absolute",top:385,left:405,width:270,height:270,
      borderRadius:"50%",border:"9px solid "+copper,display:"flex",
      alignItems:"center",justifyContent:"center",fontSize:165,fontFamily:sans,
      fontWeight:900,color:paper,opacity:halo,
      transform:"scale("+(0.7+halo*.3)+")"}}>?</div>
    {qs.map((n,i)=><Card key={n.id} x={105} y={715+i*225} w={870} h={185}
      frame={f} start={nodeRevealFrame(data,n,
        i===0 ? Math.max(1,marks[0]-4) : marks[1]+(i-1)*10)} small fontSize={38}
      border="#4d727c" bg="#1c3441">
      <Line text={"UNANSWERED "+(i+1)} color={copper} size={18}/>
      <TypedFact data={data} id={n.id} fallback={itemLabel(n)}/>
    </Card>)}
    <Caption data={data} f={f} start={captionRevealFrame(data,marks[2])}/>
  </Shell>;
};

const IMPLEMENTATIONS:Record<EvidenceModule,React.FC<Props>> = {
  timeline_build: TimelineBuild,
  map_route: MapRoute,
  distance_fact: DistanceFact,
  document_reveal: DocumentReveal,
  call_trace: CallTrace,
  object_reveal: ObjectReveal,
  layout_explain: LayoutExplain,
  real_connection_board: RealConnectionBoard,
  contradiction_compare: ContradictionCompare,
  media_escalation: MediaEscalation,
  unsolved_questions: UnsolvedQuestions,
};

/** Entry point inside the established Board2D composition, not a still image. */
export const NarrativeEvidence:React.FC<Props>=({data,duration_s})=>{
  const Component=IMPLEMENTATIONS[data.module];
  return Component ? <Component data={data} duration_s={duration_s}/> :
    <AbsoluteFill style={{background:"#0b1824",color:paper,fontFamily:mono,
      justifyContent:"center",alignItems:"center",fontSize:32}}>
      SOURCE-VERIFIED EVIDENCE MODULE REQUIRED
    </AbsoluteFill>;
};
