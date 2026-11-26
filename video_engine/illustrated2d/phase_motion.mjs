import {routeVia} from './group_motion.mjs';
import {gripOffsets} from './coordinated_contact.mjs';
function compilePhaseMotion(actor,stage,beat,first,last,at,locomotionPath,routeAround,routeTracks,namedRoute){
 if(!actor.actionPhases?.length)return actor;
 const moving=new Set(["walk","run","stairs_up","stairs_down","carry"]);
 if(actor.tracks?.x?.length||actor.tracks?.y?.length||actor.tracks?.facing?.length)throw Error("Sequence owns root tracks");
 let slot=actor.slot,x=actor.x,y=actor.y,scale=actor.scale??1,facing=actor.facing===-1?-1:1;
 const authoredScale=actor.tracks?.scale;
 const tracks={...actor.tracks,x:[],y:[],scale:[],facing:[]},phases=[];
 for(const q of actor.actionPhases){
  const p={...q};
  let root={x,y,scale,tracks:authoredScale?{scale:authoredScale}:{}};
  if(moving.has(q.action)){
   if(!q.destination||!stage.slots[q.destination]||q.destination===slot||q.frames<9)throw Error("Movement phase needs distinct destination and at least 9 frames");
   const target=stage.slots[q.destination],from=[x,y],to=[target.x,target.y];
   const route=q.route?namedRoute(stage,q.route,slot,q.destination):routeVia(from,to,q.waypoints,beat.obstacles||[],q.radius??18,q.bounds||[0,0,576,1024],routeAround);
   route[0]=from;
   const moveTracks=routeTracks(route,q.start,q.end,authoredScale?undefined:[scale,actor.scaleOverride??target.scale]);
   if(authoredScale)moveTracks.scale=authoredScale;
   root=locomotionPath({...actor,action:q.action,x,y,scale,facing,tracks:moveTracks},q.start,q.end,at);
   if(!root.gait)throw Error("No phase gait");
   p.gait=root.gait;facing=root.facing;slot=q.destination;
  }else{
   if(q.destination||q.route)throw Error("Stationary phase cannot move root");
   if(q.facing!==undefined)facing=q.facing;
  }
  p.facing=facing;
  for(let f=q.start;f<=q.end;f++){
   const point=at(root,f);
   for(const key of ["x","y","scale"])tracks[key].push({f,v:point[key],ease:"linear"});
   tracks.facing.push({f,v:facing,ease:"hold"});
  }
  ({x,y,scale}=at(root,q.end));
  phases.push(p);
 }
 if(!authoredScale&&tracks.scale.every(k=>k.v===actor.scale))delete tracks.scale;
 return {...actor,actionPhases:phases,tracks,finalSlot:slot};
}

function applyObjectActions(beat,stage,actors,first,last,at,poseActor,actorPerformance,hand){
 const events=[],layers=stage.layers,byId=new Map(actors.map(a=>[a.id,a])),commands=[...(beat.objectActions||[])].sort((a,b)=>a.frame-b.frame),managed=new Map();
 const point=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
 for(const c of commands){
 const p=layers.find(l=>l.id===c.prop&&l.type==="prop"),a=byId.get(c.actor),side=c.side||"right",f=first+c.frame;
 if(!p||!a||!["pick_up","put_down"].includes(c.kind)||!["left","right","both"].includes(side)||!Number.isInteger(c.frame)||f<first||f>last)throw Error("Invalid object action");
 if(side==="both"){if(!p.gripPoints||!["left","right"].every(k=>point(p.gripPoints[k])))throw Error("Two-hand object requires grip points");p.rigidGrip=true;}else if(p.gripPoints)throw Error("Use both hands for a two-grip object");
 let state=managed.get(p.id);
 if(!state){
 if(["holder","side","x","y","angle"].some(k=>p.tracks?.[k]?.length))throw Error("Object action conflicts with authored motion");
 state={holder:p.holder||null,side:p.side||"right",x:p.x,y:p.y,last:first-1};managed.set(p.id,state);
 p.tracks={...(p.tracks||{}),holder:[{f:first,v:state.holder,ease:"hold"}],side:[{f:first,v:state.side,ease:"hold"}],x:[{f:first,v:p.x,ease:"hold"}],y:[{f:first,v:p.y,ease:"hold"}]};
 }
 if(f<=state.last)throw Error("Object action timing overlaps");
 const pick=c.kind==="pick_up";
 if(pick?!!state.holder:state.holder!==a.id||state.side!==side)throw Error("Object ownership conflict "+p.id);
 const center=pick?[state.x,state.y]:c.point;if(!point(center))throw Error("Missing object placement point");
 const angle=(p.angle||0)*Math.PI/180,anchor=p.gripAnchor||[0,0],ax=anchor[0]*p.w,ay=anchor[1]*p.h,grip=[center[0]+ax*Math.cos(angle)-ay*Math.sin(angle),center[1]+ax*Math.sin(angle)+ay*Math.cos(angle)];
 const offsets=side==="both"?gripOffsets(p):null,sides=side==="both"?["left","right"]:[side];const grips=Object.fromEntries(sides.map(k=>[k,offsets?center.map((v,i)=>v+offsets[k][i]):grip]));
 const lead=c.lead??10,trail=c.trail??8;
 if(!Number.isInteger(lead)||!Number.isInteger(trail)||lead<0||trail<0)throw Error("Invalid object action fade");
 const from=Math.max(first,f-lead),to=Math.min(last,f+trail);
 if(from<=state.last)throw Error("Object action windows overlap");
 if(a.contacts?.some(k=>sides.includes(k.side)&&k.from<=to&&k.to>=from))throw Error("Object action hand already occupied");
 for(const k of sides)(a.contacts??=[]).push({side:k,target:grips[k],from,to,fadeIn:f-from,fadeOut:to-f,grip:"grip"});
 const layer=layers.find(l=>l.id===a.id&&l.type==="actor");layer.contacts=a.contacts;
 const sampled=layers.map(l=>at(l,f)),posed=actorPerformance(sampled.filter(l=>l.type==="actor").map(l=>poseActor(l,f)),sampled,f,[]),person=posed.find(v=>v.id===a.id);
 for(const k of sides){const actual=hand(person,k,f),target=grips[k];if(Math.hypot(actual[0]-target[0],actual[1]-target[1])>.75)throw Error("Object action point out of reach "+p.id);}
 const set=(k,v)=>{const ks=p.tracks[k],key={f,v,ease:"hold"};if(ks.at(-1).f===f)ks[ks.length-1]=key;else ks.push(key);};
 set("holder",pick?a.id:null);set("side",side);set("x",center[0]);set("y",center[1]);
 Object.assign(state,{holder:pick?a.id:null,side,x:center[0],y:center[1],last:to});
 events.push({type:c.sound||(pick?"lift":"tap"),frame:f,source:a.id});
 }
 return events;
}
export {compilePhaseMotion,applyObjectActions};
