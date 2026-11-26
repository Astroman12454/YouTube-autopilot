function locomotionPath(actor,first,last,at){
 if(!["walk","run","stairs_up","stairs_down","carry"].includes(actor.action)||!actor.tracks?.x?.length||last-first<4||actor.motionProfile===false)return actor;
 const frames=[...new Set([first,last,...(actor.tracks.x||[]).map(k=>k.f),...(actor.tracks.y||[]).map(k=>k.f),...(actor.tracks.scale||[]).map(k=>k.f)])].filter(f=>f>=first&&f<=last).sort((a,b)=>a-b);
 const points=frames.map(f=>{const p=at(actor,f);return [p.x,p.y,p.scale??1];});
 const contactY=p=>p[1]+201*p[2];
 const lengths=points.slice(1).map((p,i)=>Math.hypot(p[0]-points[i][0],contactY(p)-contactY(points[i]))),total=lengths.reduce((a,b)=>a+b,0);
 if(total<.01)return actor;
 const duration=last-first,scale=actor.scale??1,ramp=Math.min(8,duration*.22);
 // Integrate a trapezoidal velocity profile: no overshoot, no cutting waypoint corners.
 const progress=f=>{const t=Math.max(0,Math.min(duration,f-first));const area=t<ramp?t*t/(2*ramp):t<=duration-ramp?t-ramp/2:duration-ramp-(duration-t)**2/(2*ramp);return area/(duration-ramp);};
 const pointAt=f=>{let d=total*progress(f);for(let i=0;i<lengths.length;i++){const len=lengths[i];if(d<=len||i===lengths.length-1){const u=len?Math.max(0,Math.min(1,d/len)):0;return points[i].map((p,j)=>p+(points[i+1][j]-p)*u);}d-=len;}return points.at(-1);};
 const tracks={...actor.tracks};
 const samples=Array.from({length:duration+1},(_,j)=>pointAt(first+j));
 const channels=actor.tracks.scale?.length?["x","y","scale"]:["x","y"];
 for(const [i,key] of channels.entries())tracks[key]=samples.map((p,j)=>({f:first+j,v:p[i],ease:"linear"}));
 const sign=actor.frontFacing?(actor.facing===-1?-1:1):points.at(-1)[0]<points[0][0]?-1:points.at(-1)[0]>points[0][0]?1:actor.facing===-1?-1:1;
 const frontal=actor.frontFacing&&actor.action==="walk",stride=frontal?34:actor.action==="run"?35:24;
 const intervals=Math.max(2,Math.min(Math.floor(duration/(frontal?9:5)),Math.ceil(total/(stride*scale))+1));
 const interval=duration/intervals,foot=(side,f)=>{
  const [x,y,localScale]=pointAt(f);
  return [x+side*18*localScale*sign,y+201*localScale];
 };
 const feet={left:[],right:[]},contacts=[];let current={left:foot(-1,first),right:foot(1,first)};
 for(let i=0;i<intervals;i++){
  const side=i%2===0?"left":"right",n=side==="left"?-1:1,start=first+Math.round(i*interval),end=first+Math.round((i+1)*interval*.85+i*interval*.15),landing=i>=intervals-2?last:Math.min(last,end+interval*.45);
  const to=foot(n,landing);
  feet[side].push({start,end:Math.max(start+1,end),from:current[side],to});current[side]=to;
  contacts.push({frame:Math.max(start+1,end),side});
 }
 return {...actor,facing:sign,tracks,gait:{first,last,scale,feet,contacts,initial:{left:foot(-1,first),right:foot(1,first)},distance:total,stepCount:intervals,lift:actor.action==="run"?18:actor.action.startsWith("stairs_")?17:7.5}};
}

function gaitFoot(a,side,f){
 const gait=a.gait;if(!gait)return null;
 const scale=a.scale??1,sign=a.facing===-1?-1:1;let p=gait.initial[side],swing=false;
 for(const step of gait.feet[side]){
  if(f<step.start)break;
  if(f>=step.end){p=step.to;continue;}
  const u=(f-step.start)/(step.end-step.start),e=u*u*(3-2*u);p=step.from.map((x,i)=>x+(step.to[i]-x)*e);p[1]-=Math.sin(Math.PI*u)**2*(gait.lift??10)*scale;swing=true;break;
 }
 return {local:[(p[0]-a.x)/(scale*sign),(p[1]-a.y)/scale],world:p,swing};
}

function motionAccent(p,a,f){
 if(!a.masterBody||a.motionProfile===false)return p;
 const action=a.action||"idle",t=f-(a.actionStart??0),out={...p};
 if(a.gait&&["walk","run","stairs_up","stairs_down","carry"].includes(action)){
  const elapsed=f-a.gait.first,left=a.gait.last-f,weight=Math.max(0,Math.min(1,elapsed/8,left/8)),contacts=a.gait.contacts;
  let previous=a.gait.first,next=a.gait.last;for(const k of contacts){if(k.frame<=f)previous=k.frame;else{next=k.frame;break;}}
  const u=Math.max(0,Math.min(1,(f-previous)/Math.max(1,next-previous))),wave=Math.sin(Math.PI*2*u)*(contacts.filter(k=>k.frame<=f).length%2?-1:1);
  if(action!=="carry"&&!a.occupiedHands?.includes("left")&&a.leftHand===undefined&&!a.tracks?.leftHand)out.leftHand=[-46+12*wave*weight,116-4*Math.abs(wave)*weight];
  if(action!=="carry"&&!a.occupiedHands?.includes("right")&&a.rightHand===undefined&&!a.tracks?.rightHand)out.rightHand=[46-12*wave*weight,116-4*Math.abs(wave)*weight];
  if(a.bodyLean===undefined&&!a.tracks?.bodyLean)out.bodyLean=(a.frontFacing&&action==="walk"?1.5:action==="run"?12:action==="stairs_up"?8:action==="stairs_down"?-3:4)*weight;
  out.gaitWeight=weight;
 }
 const actions={reach:16,offer:20,receive:16,point:18,open:22,inspect:18};
 if(actions[action]&&!a.occupiedHands?.includes("right")&&a.rightHand===undefined&&!a.tracks?.rightHand&&!a.rightWorldTarget&&!a.contacts?.some(c=>c.side==="right")){
  const duration=actions[action],u=Math.max(0,Math.min(1,t/duration));const k=u<.22?-.12*Math.sin(Math.PI*u/.22):((u-.22)/.78)**2*(3-2*(u-.22)/.78);
  const h=p.rightHand||[55,118];out.rightHand=[55+(h[0]-55)*k,118+(h[1]-118)*k];
 }
 return out;
}
export {locomotionPath,gaitFoot,motionAccent};
