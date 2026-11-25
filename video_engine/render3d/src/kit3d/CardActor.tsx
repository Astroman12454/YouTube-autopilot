// ORYNAX 2.5D card rig. Adapted pose interpolation, gaze, blink and idle
// concepts from the supplied MIT character/motion kit; original ORYNAX art.
// A common foot origin and world-space targets serve any authored 3D set.
import React,{useMemo,useEffect} from "react";
import {useThree} from "@react-three/fiber";
import * as THREE from "three";
import {M,clamp,lerp,idle,blinkAt,Vec3} from "./motion";
import {CardAct,PropKind,actionPhase,actionProgress,walkPosition,walkDistance,resolveTrack,typingKey} from "./actions";
export type {CardAct} from "./actions";
import {Expression,ExpressionCue,drawExpression,faceState} from "./expressions";
import {solveLimb,carryGoal,transferGoal} from "./pose";

type Pt=[number,number];
type Arm=[Pt,Pt,Pt];
export type CardLook={coat:string;hair:string;hat?:"flatcap"|"bowler"|"fedora"|"police"|"none";trousers?:string;size?:number;outfit?:"coat"|"suit"|"uniform"|"dress"|"apron";trim?:string;hairStyle?:"short"|"bob"|"bun"|"bald"|"long";glasses?:boolean;presentation?:"feminine"|"masculine"|"unspecified";silhouette?:boolean};
export type CardSpec={id:string;seed:number;start:Vec3;look:CardLook;action:CardAct;track?:CardAct[];expression?:Expression;expressions?:ExpressionCue[];shadow?:boolean;tint?:string;seated?:number;crouched?:number;seatHeight?:number;priorAction?:CardAct;priorAt?:number;poseBlend?:number;heldItem?:PropKind;heldId?:string;heldSide?:-1|1;cinematicFear?:boolean;attentionTarget?:Vec3;};
const W=384,H=768,BASE=748,PIX=240,LINE="#2c2722";
const mix=(a:Pt,b:Pt,k:number):Pt=>[lerp(a[0],b[0],k),lerp(a[1],b[1],k)];
const armMix=(a:Arm,b:Arm,k:number):Arm=>[mix(a[0],b[0],k),mix(a[1],b[1],k),mix(a[2],b[2],k)];
const limb=(g:CanvasRenderingContext2D,p:Arm,color:string,width:number)=>{
 g.beginPath();g.moveTo(...p[0]);g.lineTo(...p[1]);g.lineTo(...p[2]);g.lineWidth=width;g.strokeStyle=color;g.stroke();
};
const ellipse=(g:CanvasRenderingContext2D,x:number,y:number,rx:number,ry:number,c:string,outline=0)=>{
 g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=c;g.fill();if(outline){g.lineWidth=outline;g.strokeStyle=LINE;g.stroke();}
};
// Props are drawn in the actor's local coordinates, with the grip at the origin.
function heldProp(g:CanvasRenderingContext2D,kind:PropKind,at:Pt){
 g.save();g.translate(...at);g.lineWidth=3;g.strokeStyle=LINE;
 if(kind==="receiver"){
  g.rotate(-.35);g.fillStyle="#34312e";g.fillRect(-6,-27,12,54);g.fillRect(-16,-30,32,12);g.fillRect(-16,18,32,12);
 }else if(kind==="pen"){
  g.rotate(-.35);g.fillStyle="#302d29";g.fillRect(-3,-25,6,43);g.beginPath();g.moveTo(-3,18);g.lineTo(0,27);g.lineTo(3,18);g.fill();
 }else if(kind==="cup"){
  g.fillStyle="#e2d6bf";g.fillRect(-13,-14,26,30);g.strokeRect(-13,-14,26,30);g.beginPath();g.arc(15,0,7,-Math.PI/2,Math.PI/2);g.stroke();
 }else if(kind==="briefcase"){
  g.fillStyle="#6b4932";g.fillRect(-32,7,64,43);g.strokeRect(-32,7,64,43);g.beginPath();g.rect(-11,-5,22,12);g.stroke();
 }else{
  const book=kind==="book";g.fillStyle=book?"#7b5840":"#e7ddc5";g.fillRect(-30,-20,60,40);g.strokeRect(-30,-20,60,40);g.beginPath();
  if(kind==="envelope"){g.moveTo(-30,-20);g.lineTo(0,2);g.lineTo(30,-20);}
  else if(book){g.moveTo(0,-20);g.lineTo(0,20);}
  else{for(let j=0;j<3;j++){g.moveTo(-23,-10+j*9);g.lineTo(23,-10+j*9);}}
  g.stroke();
 }g.restore();
}
function draw(g:CanvasRenderingContext2D,s:CardSpec,frame:number,fps:number,distance:number,walkWeight:number,gaze:Pt,targetLocal:Pt,travelFacing:number,priorLocal:Pt,priorGaze:Pt){
 const size=s.look.size??1,life=idle(frame,s.seed),bl=blinkAt(frame,s.seed),a=s.action;
 const phase=actionPhase(a,frame/fps),gesture=phase.gesture;
 if(s.seated!==undefined)phase.seated=clamp(s.seated);
 if(a.type==="type"&&s.seated===undefined)phase.seated=1;
 const crouch=clamp(s.crouched??(a.type==="crouch"?phase.seated/.66:0));
 if(a.type==="crouch"&&s.seated===undefined)phase.seated=0;
 // Lower the torso modestly when reaching toward a low supported object.
 const reviewing=a.type==="inspect"&&a.paperReview===true;
 const paperLift=reviewing?M.smooth(clamp((phase.u-.28)/.22))*(1-M.smooth(clamp((phase.u-.64)/.18))):0;
 const reachDown=reviewing?clamp((targetLocal[1]+245)/85,0,1)*48*gesture*(1-paperLift):["take","write","phone","open_fixture","place"].includes(a.type)?clamp((targetLocal[1]+215)/85,0,1)*36*gesture*(a.type==="take"||a.type==="phone"?1-phase.lift:1):0;
 const drop=phase.seated*Math.max(0,190-(a.seatHeight??s.seatHeight??.49)*PIX/size)+crouch*(a.fixtureLow?135:96)+reachDown;
 g.clearRect(0,0,W,H);g.save();g.translate(W/2,BASE);g.scale(size,size);g.lineCap="round";g.lineJoin="round";
 // The step cycle follows ACTUAL world travel. Each stance foot moves
 // backwards in card space while the body advances; no gait while stationary.
 const step=a.type==="run"?.64:.42,cycle=distance/(2*step);
 let bob=life.bob*PIX+walkWeight*(a.type==="run"?9:4)*Math.sin(cycle*4*Math.PI)**2-drop;
 // Keep front-facing idle stance separate from the side-on walking stride.
 const strideFacing=Math.abs(travelFacing);
 const feet=([-1,1] as const).map(side=>{
  const ph=((cycle+(side===1?.5:0))%1+1)%1;
  const swing=ph>=.5,stepPhase=swing?(ph-.5)*2:ph*2;
  const local=swing?lerp(-step/2,step/2,M.smooth(stepPhase)):lerp(step/2,-step/2,stepPhase);
  const foot:Pt=[side*(20-8*walkWeight*strideFacing)+walkWeight*local*PIX/size*travelFacing,-8-walkWeight*(swing?Math.sin(stepPhase*Math.PI)*28:0)];
  // Adjust pelvis BEFORE solving so both foot targets remain reachable.
  const dx=foot[0]-side*18,maxHeight=Math.sqrt(Math.max(0,191.8**2-dx*dx));
  bob=Math.min(bob,-190-foot[1]+maxHeight);
  return {side,foot};
 });
 for(const {side,foot} of feet){
  const hip:Pt=[side*18,-190-bob];
  const leg=solveLimb(hip,foot,94,98,phase.seated+crouch>.15?-(a.facing??(travelFacing<0?-1:1)):-side);
  limb(g,leg,s.look.trousers??"#39372f",20);
  ellipse(g,leg[2][0]+8*travelFacing,leg[2][1],21,9,"#292621");
 }
 // Upper-body weight shift around the pelvis; feet remain grounded.
 // Meaningful observation posture: a slight lean toward the actual
 // visible subject, only while stationary and free of a held object.
 const attentive=s.cinematicFear&&!s.heldItem&&walkWeight<.01&&phase.seated<.01&&crouch<.01&&
  (a.type==="idle"&&s.attentionTarget!==undefined||a.type==="listen"||a.type==="look");
 const attentionLean=attentive?clamp(gaze[0],-1,1)*.038*(a.type==="idle"?1:gesture):0;
 const lean=walkWeight*travelFacing*(a.type==="run"?.11:.055)+crouch*(a.facing??travelFacing)*.065+attentionLean;
 const pivot=-190-bob,cos=Math.cos(lean),sin=Math.sin(lean);
 const unlean=(p:Pt):Pt=>[p[0]*cos+(p[1]-pivot)*sin,-p[0]*sin+(p[1]-pivot)*cos+pivot];
 targetLocal=unlean(targetLocal);priorLocal=unlean(priorLocal);
 g.save();g.translate(0,pivot);g.rotate(lean);g.translate(0,-pivot);
 let held:Pt|null=null;const hands:{point:Pt;finger?:Pt}[]=[];
 const handSide=(s.heldItem?s.heldSide:undefined)??a.facing??(gaze[0]<0?-1:1);
 const coat=g.createLinearGradient(-46,-330,46,-184);coat.addColorStop(0,s.look.coat);coat.addColorStop(1,"#3b3b32");
 // Separate shoulders, elbow and hand anchors. Pose blends preserve joint
 // continuity rather than changing the entire drawing at a cue.
 for(const side of [-1,1]){
  const shoulder:Pt=[side*37,-319-bob];
  const wave=Math.sin((cycle+(side===1?0:.5))*2*Math.PI)*32*walkWeight*travelFacing;
  const rest:Arm=[shoulder,[side*50+wave*.55,-270-bob],[side*49+wave,-220-bob]];
  function armGoal(a:CardAct,sample:number,gaze:Pt,targetLocal:Pt){
   const phase=actionPhase(a,sample),gesture=phase.gesture,handSide=(s.heldItem?s.heldSide:undefined)??a.facing??(gaze[0]<0?-1:1);
  let target:Arm=rest,k=0;
  if(a.type==="point"&&side===(gaze[0]<0?-1:1)){
   const ang=Math.atan2(gaze[1],Math.abs(gaze[0])||.1),ux=side*Math.cos(ang),uy=Math.sin(ang);
   target=[shoulder,[shoulder[0]+ux*55,shoulder[1]+uy*55],[shoulder[0]+ux*108,shoulder[1]+uy*108]];k=gesture;
  }else if(a.type==="enter_vehicle"||a.type==="exit_vehicle"){
   const u=phase.u,reach=a.type==="enter_vehicle"?M.smooth(clamp(u/.10))*(1-M.smooth(clamp((u-.24)/.10))):M.smooth(clamp((u-.62)/.12))*(1-M.smooth(clamp((u-.91)/.09)));
   if(side===handSide){target=[shoulder,rest[1],targetLocal];k=reach;}
  }else if(a.type==="raise_hands"){
   target=[shoulder,[side*83,-337-bob],[side*84,-410-bob]];k=gesture;
  }else if(a.type==="inspect"){
   if(a.paperReview){
    const lift=M.smooth(clamp((phase.u-.28)/.22))*(1-M.smooth(clamp((phase.u-.64)/.18)));
    const contact:Pt=[targetLocal[0]+side*18,targetLocal[1]];
    const scan:Pt=[side*30,-269-bob+Math.sin(phase.u*10)*4];
    target=[shoulder,[side*50,-270-bob],mix(contact,scan,lift)];k=gesture;
   }else if(side===handSide){target=[shoulder,[side*53,-264-bob],targetLocal];k=.85*gesture;}
  }else if(a.type==="read"){
   target=[shoulder,[side*59,-254-bob],[side*29,-276-bob]];k=gesture;
  }else if(a.type==="talk"&&side===(s.heldItem?-handSide:handSide)){
   const wave=phase.speaking*14;target=[shoulder,[side*69,-278-bob],[side*(90+wave),-300-bob-wave]];k=gesture;
  }else if(a.type==="type"){
   const key=typingKey(sample,a),hit=key&&key.index%2===(side===1?1:0)?key.press:0;
   const end:Pt=[targetLocal[0]+side*(hit?0:20),targetLocal[1]-8*(1-hit)];
   const dx=end[0]-shoulder[0],dy=end[1]-shoulder[1],d=Math.hypot(dx,dy)||1,reach=Math.min(1,108/d);
   const hand:Pt=[shoulder[0]+dx*reach,shoulder[1]+dy*reach];
   target=[shoulder,[lerp(shoulder[0],hand[0],.55)+side*8,lerp(shoulder[1],hand[1],.55)+12],hand];k=gesture;
  }else if(a.type==="open_fixture"||a.type==="operate"){
   const free=s.heldItem?-handSide:handSide;
   if(side===free){target=[shoulder,rest[1],targetLocal];k=gesture;}
  }else if(side===handSide&&["take","phone","write","open_door","handshake","give","receive","carry","place"].includes(a.type)){
   let grip:Pt=targetLocal;
   if(a.type==="take")grip=mix(targetLocal,[side*50,-230-bob],phase.lift);
   if(a.type==="phone")grip=mix(targetLocal,[side*61,-400-bob],M.smooth(clamp((phase.u-.40)/.20))*(1-M.smooth(clamp((phase.u-.69)/.19))));
   if(a.type==="place")grip=phase.u<.62?mix(carryGoal(side,bob),targetLocal,M.smooth(clamp(phase.u/.62))):mix(targetLocal,rest[2],M.smooth(clamp((phase.u-.62)/.38)));
   if(a.type==="write")grip=[targetLocal[0]+Math.sin(phase.u*36)*6*gesture,targetLocal[1]];
   if(a.type==="carry")grip=carryGoal(side,bob);
   if(a.type==="give"||a.type==="receive")grip=transferGoal(side,bob,targetLocal,phase.u,a.type==="receive");
   const dx=grip[0]-shoulder[0],dy=grip[1]-shoulder[1],d=Math.hypot(dx,dy)||1,reach=Math.min(1,108/d);
   const end:Pt=[shoulder[0]+dx*reach,shoulder[1]+dy*reach];
   const elbow:Pt=[lerp(shoulder[0],end[0],.52)-side*9,lerp(shoulder[1],end[1],.52)+15];
   target=[shoulder,elbow,end];k=["carry","give","receive","place"].includes(a.type)?1:gesture;
  }
  if(s.heldItem&&side===handSide&&!["take","give","receive","place","read"].includes(a.type)){target=[shoulder,[side*46,-270-bob],carryGoal(side,bob)];k=1;}
  return {goal:armMix(rest,target,k)[2],k};

  }
  const current=armGoal(a,frame/fps,gaze,targetLocal);
  const k=current.k,prior=s.priorAction;
  const blend=s.poseBlend??1;
  const goal=prior&&blend<1?mix(armGoal(prior,s.priorAt??a.at,priorGaze,priorLocal).goal,current.goal,blend):current.goal;
  const arm=solveLimb(shoulder,goal,55,55,side);
  limb(g,arm,LINE,21);limb(g,arm,s.look.coat,14);
  hands.push({point:arm[2]});
  if(side===handSide)held=arm[2];
  if(s.action.type==="point"&&k>.4){const dx=arm[2][0]-arm[1][0],dy=arm[2][1]-arm[1][1],n=Math.hypot(dx,dy)||1;hands[hands.length-1].finger=[arm[2][0]+dx/n*14,arm[2][1]+dy/n*14];}
 }
 g.beginPath();g.moveTo(-39,-329-bob);g.quadraticCurveTo(-57,-276-bob,-40,-190-bob);g.quadraticCurveTo(0,-176-bob,40,-190-bob);g.quadraticCurveTo(57,-276-bob,39,-329-bob);g.closePath();g.fillStyle=coat;g.fill();g.lineWidth=5;g.strokeStyle=LINE;g.stroke();
 // Period costume details, adapted from the kit's outfit/hat extensions.
 const outfit=s.look.outfit??"coat",trim=s.look.trim??"#c7b58d";
 if(outfit==="dress"){g.beginPath();g.moveTo(-37,-244-bob);g.lineTo(-68,-155-bob);g.quadraticCurveTo(0,-139-bob,68,-155-bob);g.lineTo(37,-244-bob);g.closePath();g.fillStyle=s.look.coat;g.fill();g.strokeStyle=LINE;g.lineWidth=4;g.stroke();g.fillStyle=trim;g.fillRect(-39,-245-bob,78,8);}
 if(outfit==="apron"){g.fillStyle="#e7dfcd";g.fillRect(-26,-285-bob,52,84);g.strokeStyle=LINE;g.lineWidth=3;g.strokeRect(-26,-285-bob,52,84);}
 if(outfit==="suit"||outfit==="uniform"){g.beginPath();g.moveTo(-26,-326-bob);g.lineTo(0,-284-bob);g.lineTo(26,-326-bob);g.closePath();g.fillStyle="#ded5c3";g.fill();g.fillStyle=outfit==="uniform"?"#222a35":"#67443d";g.beginPath();g.moveTo(-5,-320-bob);g.lineTo(5,-320-bob);g.lineTo(9,-281-bob);g.lineTo(0,-273-bob);g.lineTo(-9,-281-bob);g.closePath();g.fill();}
 if(outfit==="uniform"){g.fillStyle=trim;g.fillRect(19,-299-bob,12,13);g.fillRect(-39,-322-bob,18,5);g.fillRect(21,-322-bob,18,5);}
 // Collar, coat seam and buttons distinguish the period outfits.
 g.beginPath();g.moveTo(-28,-326-bob);g.lineTo(0,-298-bob);g.lineTo(28,-326-bob);g.strokeStyle="#e1d5b9";g.lineWidth=5;g.stroke();
 for(let j=0;j<3;j++)ellipse(g,1,-275+j*24-bob,3,3,"#b5a17d");
 for(const h of hands){ellipse(g,...h.point,10,10,"#e9d4b9",2);if(h.finger){g.beginPath();g.moveTo(...h.point);g.lineTo(...h.finger);g.strokeStyle=LINE;g.lineWidth=5;g.stroke();}}
 if(s.action.type==="read"&&gesture>.04){
  g.save();g.translate(0,-276-bob);g.scale(.7+.3*gesture,.7+.3*gesture);g.fillStyle="#e7ddc5";g.strokeStyle=LINE;g.lineWidth=3;g.fillRect(-46,-26,92,56);g.strokeRect(-46,-26,92,56);for(let i=0;i<4;i++){g.fillStyle="#928a79";g.fillRect(-37,-17+i*10,72,2);}g.restore();
 }
 if(reviewing&&phase.held&&hands.length===2){
  const center=mix(hands[0].point,hands[1].point,.5);
  heldProp(g,a.prop??"paper",center);
  for(const h of hands)ellipse(g,...h.point,7,8,"#e9d4b9",1.5);
 }
 if(held&&a.type!=="read"&&!reviewing){
  const direct=phase.held&&["take","carry","phone","write","give","receive","place"].includes(a.type)?a.prop??(a.type==="phone"?"receiver":a.type==="write"?"pen":a.type==="carry"?"briefcase":undefined):undefined;
  const kind=(a.type==="place"&&!phase.held)?undefined:direct??s.heldItem;if(kind){heldProp(g,kind,held);ellipse(g,held[0],held[1],6,8,"#e9d4b9",1.5);}
 }
 const gazeBlend=s.poseBlend??1,oldGesture=s.priorAction?actionPhase(s.priorAction,s.priorAt??a.at).gesture:0;
 const eyes=mix([priorGaze[0]*oldGesture,priorGaze[1]*oldGesture],[gaze[0]*gesture,gaze[1]*gesture],s.priorAction?gazeBlend:1);
 // During travel the head and gaze turn in the direction of movement,
 // independently of the progress of a hand gesture.
 if(walkWeight>.001){eyes[0]=lerp(eyes[0],travelFacing,walkWeight);eyes[1]=lerp(eyes[1],0,walkWeight);}
 if(s.cinematicFear&&s.attentionTarget&&a.type==="idle"){eyes[0]=gaze[0]*.7;eyes[1]=gaze[1]*.55;}
 g.save();g.translate(0,-400-bob);g.rotate(life.headTilt*Math.PI/180+eyes[1]*.12+phase.nod+(reviewing?gesture*(.10+.04*Math.sin(phase.u*9)):0));
 const shade=g.createRadialGradient(-22,-25,8,0,0,75);shade.addColorStop(0,s.cinematicFear?"#ffffff":"#fffaf0");shade.addColorStop(1,s.cinematicFear?"#ece8e2":"#d6cabc");
 const hs=s.look.hairStyle??"short",longHair=hs==="long",bobHair=hs==="bob";
 // Hair silhouette must be visible beyond the face, not a tiny cap.
 // Long hair reaches the shoulders; the bob has a separate curved hem.
 if(longHair||bobHair){
  g.beginPath();g.moveTo(-67,-20);g.bezierCurveTo(-77,-72,72,-86,70,-17);
  g.lineTo(longHair?78:68,longHair?105:58);g.quadraticCurveTo(0,longHair?121:80,longHair?-78:-68,longHair?105:58);
  g.closePath();g.fillStyle=s.look.hair;g.fill();g.lineWidth=5;g.strokeStyle=LINE;g.stroke();
 }else if(hs==="bun"){ellipse(g,-48,-40,25,24,s.look.hair,4);ellipse(g,0,-9,69,65,s.look.hair,5);}
 g.beginPath();g.ellipse(0,0,65,61,0,0,Math.PI*2);g.fillStyle=s.look.silhouette?"#34312e":shade;g.fill();g.strokeStyle=LINE;g.lineWidth=6;g.stroke();
 if(longHair||bobHair){
  g.beginPath();g.moveTo(-64,2);g.bezierCurveTo(-84,-64,-21,-80,15,-61);
  g.quadraticCurveTo(66,-64,67,-3);g.quadraticCurveTo(35,-24,15,-50);
  g.quadraticCurveTo(-4,-17,-47,-21);g.lineTo(-61,longHair?77:40);
  g.quadraticCurveTo(-72,32,-64,2);g.fillStyle=s.look.hair;g.fill();
  g.beginPath();g.moveTo(58,-26);g.quadraticCurveTo(72,5,63,longHair?79:44);g.lineTo(50,longHair?68:34);g.quadraticCurveTo(61,5,58,-26);g.fill();
 }else if(hs!=="bald"){g.fillStyle=s.look.hair;g.beginPath();g.ellipse(-8,-47,49,17,-.12,Math.PI,Math.PI*2);g.fill();}
 if(s.look.hat==="flatcap"){g.beginPath();g.ellipse(0,-54,65,18,-.08,0,Math.PI*2);g.fillStyle="#6d6049";g.fill();g.lineWidth=4;g.stroke();ellipse(g,29,-42,42,7,"#504637",3);}
 if(s.look.hat==="bowler"||s.look.hat==="fedora"||s.look.hat==="police"){
  const hc=s.look.hat==="police"?"#293443":"#403932";
  g.beginPath();g.ellipse(0,-63,49,32,0,Math.PI,Math.PI*2);g.lineTo(49,-48);g.lineTo(-49,-48);g.closePath();g.fillStyle=hc;g.fill();g.strokeStyle=LINE;g.lineWidth=4;g.stroke();
  ellipse(g,0,-49,70,10,hc,4);if(s.look.hat==="police")ellipse(g,0,-72,8,9,trim,2);
 }
 const fallback:Expression=a.type==="point"?"shock":a.type==="read"||a.type==="write"||a.type==="inspect"?"think":a.type==="look"?"think":"neutral";
 const cues=s.expressions??(fallback!=="neutral"?[{at:a.at+.12,duration:.3,expression:fallback}]:[]);
 if(!s.look.silhouette){g.save();g.translate(12*walkWeight*travelFacing,0);g.scale(1-.13*walkWeight*strideFacing,1);drawExpression(g,faceState(cues,frame/fps,s.expression??"neutral"),eyes,bl,phase.speaking);g.restore();}
 if(s.look.glasses){g.strokeStyle=LINE;g.lineWidth=3;for(const side of [-1,1]){g.beginPath();g.roundRect(side*24-18,-20,36,29,8);g.stroke();}g.beginPath();g.moveTo(-6,-8);g.lineTo(6,-8);g.stroke();}
 g.restore();g.restore();g.restore();
}
export function activeSpec(s:CardSpec,t:number):CardSpec{return {...s,...resolveTrack(s.start,s.action,s.track,t),track:undefined};}
export function cardState(s:CardSpec,frame:number,fps:number){
 s=activeSpec(s,frame/fps);
 const t=frame/fps,a=s.action,u=actionProgress(a,t);
 const pos=walkPosition(s.start,a,t);
 const distance=walkDistance(s.start,a,t);
 const walking=["walk","run","carry"].includes(a.type)&&Boolean(a.to);
 const walkWeight=walking?Math.min(M.smooth(u/.12),M.smooth((1-u)/.12)):0;
 return {pos,distance,walkWeight,gesture:actionPhase(a,t).gesture};
}
export const CardActor:React.FC<{spec:CardSpec;frame:number;fps:number}>=({spec,frame,fps})=>{
 const {camera}=useThree();
 const {canvas,texture}=useMemo(()=>{const canvas=document.createElement("canvas");canvas.width=W;canvas.height=H;const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;return {canvas,texture};},[]);
 const depth=useMemo(()=>new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:texture,alphaTest:.45,side:THREE.DoubleSide}),[texture]);
 useEffect(()=>()=>{depth.dispose();texture.dispose();},[texture,depth]);
 spec=activeSpec(spec,frame/fps);
 const state=cardState(spec,frame,fps),[x,y,z]=state.pos;
 const yaw=Math.atan2(camera.position.x-x,camera.position.z-z);
 const target=(["type","operate"].includes(spec.action.type)?typingKey(frame/fps,spec.action)?.position:undefined)??spec.action.target??[x,y+1.36,z];
 const dx=(target[0]-x)*Math.cos(yaw)-(target[2]-z)*Math.sin(yaw);
 const dy=target[1]-y-1.36;
 const norm=Math.hypot(dx,dy)||1,size=spec.look.size??1;
 const old=spec.priorAction?.target??target;
 const oldDx=(old[0]-x)*Math.cos(yaw)-(old[2]-z)*Math.sin(yaw),oldDy=old[1]-y-1.36,oldNorm=Math.hypot(oldDx,oldDy)||1;
 const priorLocal:Pt=[oldDx*PIX/size,-(old[1]-y)*PIX/size],priorGaze:Pt=[oldDx/oldNorm,-oldDy/oldNorm];
 const local:Pt=[dx*PIX/size,-(target[1]-y)*PIX/size];
 const before=walkPosition(spec.start,spec.action,(frame-1)/fps),after=walkPosition(spec.start,spec.action,(frame+1)/fps);
 const along=(after[0]-before[0])*Math.cos(yaw)-(after[2]-before[2])*Math.sin(yaw);
 const total=Math.hypot(after[0]-before[0],after[2]-before[2]);
 const points=[spec.start,...(spec.action.via??[]),...(spec.action.to?[spec.action.to]:[])];
 const last=points[points.length-1],prev=points[Math.max(0,points.length-2)];
 const fallback=(last[0]-prev[0])*Math.cos(yaw)-(last[2]-prev[2])*Math.sin(yaw),fallbackLength=Math.hypot(last[0]-prev[0],last[2]-prev[2]);
 const travelFacing=total>.000001?clamp(along/total,-1,1):fallbackLength>1e-6?clamp(fallback/fallbackLength,-1,1):spec.action.facing??1;
 const attention=spec.attentionTarget;
 const adx=attention?(attention[0]-x)*Math.cos(yaw)-(attention[2]-z)*Math.sin(yaw):dx,ady=attention?attention[1]-y-1.36:dy,anorm=Math.hypot(adx,ady)||1;
 const gaze:Pt=state.walkWeight>.001?[travelFacing,0]:[adx/anorm,-ady/anorm];
 draw(canvas.getContext("2d")!,spec,frame,fps,state.distance,state.walkWeight,gaze,local,travelFacing,priorLocal,priorGaze);
 texture.needsUpdate=true;
 const h=H/PIX,w=W/PIX;
 return <group position={state.pos}>
  {spec.shadow!==false&&<mesh rotation={[-Math.PI/2,0,0]} position={[0,.023,0]} scale={[.29,.19,1]}><circleGeometry args={[1,28]}/><meshBasicMaterial color="#171c13" transparent opacity={.25} depthWrite={false}/></mesh>}
  <mesh rotation={[0,yaw,0]} position={[0,h/2-(H-BASE)/PIX,0]} castShadow={spec.shadow!==false} customDepthMaterial={depth}><planeGeometry args={[w,h]}/><meshBasicMaterial map={texture} color={spec.tint??"#ffffff"} transparent alphaTest={.035} side={THREE.DoubleSide}/></mesh>
 </group>;
};
