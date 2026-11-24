// Port of the authored expression parameters in characters/rick.js (MIT).
// Scale and blend for ORYNAX's original card rig; not a copy of the channel's identity.
import {clamp,lerp,M} from "./motion";
type Eye="dot"|"half"|"ring"|"dash"|"happy";
type Mouth="small"|"flat"|"smile"|"frown"|"tinyfrown"|"o"|"squiggle";
type Brow=[number,number,number];
type Face={eyes:Eye;brows:[Brow,Brow];mouth:Mouth};
export type Expression="neutral"|"smile"|"bored"|"sleepy"|"stern"|"angry"|"shock"|"nervous"|"think";
const faces:Record<Expression,Face>={
 neutral:{eyes:"dot",brows:[[0,0,6],[0,0,6]],mouth:"small"},
 smile:{eyes:"dot",brows:[[-3,-1,7],[-3,-1,7]],mouth:"smile"},
 bored:{eyes:"dash",brows:[[-2,0,7],[-2,0,7]],mouth:"flat"},
 sleepy:{eyes:"dash",brows:[[2,4,3],[2,4,3]],mouth:"small"},
 stern:{eyes:"half",brows:[[8,-3,2],[8,-3,2]],mouth:"frown"},
 angry:{eyes:"half",brows:[[12,-6,0],[12,-6,0]],mouth:"tinyfrown"},
 shock:{eyes:"ring",brows:[[-10,-8,8],[-10,-8,8]],mouth:"o"},
 nervous:{eyes:"ring",brows:[[-12,2,4],[-12,2,4]],mouth:"squiggle"},
 think:{eyes:"dot",brows:[[-8,0,6],[4,-6,6]],mouth:"tinyfrown"}
};
export type ExpressionCue={at:number;duration?:number;expression:Expression};
export function faceState(cues:ExpressionCue[],t:number,base:Expression="neutral"){
 const valid=cues.filter(c=>c.at<=t).sort((a,b)=>a.at-b.at),last=valid[valid.length-1];
 if(!last)return {from:base,to:base,mix:1};
 const from=valid.length>1?valid[valid.length-2].expression:base;
 return {from,to:last.expression,mix:M.smooth(clamp((t-last.at)/Math.max(.05,last.duration??.3)))};
}
export function drawExpression(g:CanvasRenderingContext2D,state:ReturnType<typeof faceState>,gaze:[number,number],blink:number,speech:number){
 const a=faces[state.from],b=faces[state.to],k=state.mix,col="#2b1f1c";
 const lx=clamp(gaze[0],-1,1)*11,ly=clamp(gaze[1],-1,1)*5;
 const path=(x:number,y:number,cx:number,cy:number,x2:number,y2:number,w=4)=>{g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(cx,cy,x2,y2);g.strokeStyle=col;g.lineWidth=w;g.stroke();};
 const ellipse=(x:number,y:number,rx:number,ry:number,fill:string,outline=false)=>{g.beginPath();g.ellipse(x,y,Math.max(.5,rx),Math.max(.5,ry),0,0,Math.PI*2);g.fillStyle=fill;g.fill();if(outline){g.strokeStyle=col;g.lineWidth=2.5;g.stroke();}};
 const shape=(e:Eye)=>e==="ring"?[11,11]:e==="dash"?[9,1]:e==="half"?[7,4.5]:[6,9];
 const aa=shape(a.eyes),bb=shape(b.eyes),rx=lerp(aa[0],bb[0],k),ry=lerp(aa[1],bb[1],k)*(1-clamp(blink));
 for(const [i,s] of [-1,1].entries()){
  const x=s*24+lx,y=-4+ly;
  const ring=lerp(a.eyes==="ring"?1:0,b.eyes==="ring"?1:0,k);
  if(ring>.03&&blink<.8){g.save();g.globalAlpha=ring;ellipse(x,y,rx,ry,"#fffaf2",true);g.restore();}
  ellipse(x,y,lerp(rx,4,ring),Math.max(1,lerp(ry,4*(1-blink),ring)),col);
  const [di,dout,arch]=a.brows[i].map((v,j)=>lerp(v,b.brows[i][j],k));
  path(s*12+lx,-25+di*.65,s*24+lx,-25+(di+dout)*.325-arch*.7,s*37+lx,-25+dout*.65,4.2);
 }
 const mouth=(m:Mouth)=>({small:[9,0,0],flat:[14,0,0],smile:[15,9,0],frown:[14,-7,0],tinyfrown:[7,-4,0],o:[7,0,9],squiggle:[8,-1,2]}[m]);
 const ma=mouth(a.mouth),mb=mouth(b.mouth),w=lerp(ma[0],mb[0],k),curve=lerp(ma[1],mb[1],k),open=Math.max(lerp(ma[2],mb[2],k),speech*10);
 if(open>1.5)ellipse(lx*.6,24,w,open,col);else path(lx*.6-w,24,lx*.6,24+curve*2,lx*.6+w,24,4);
}
