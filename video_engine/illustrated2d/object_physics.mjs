const MATERIALS={"wood":{"bounce":0.23,"friction":4.5,"sound":"box_set"},"metal":{"bounce":0.36,"friction":3.4,"sound":"metal_clink"},"glass":{"bounce":0.2,"friction":3.1,"sound":"glass_set"},"rubber":{"bounce":0.62,"friction":5,"sound":"soft_impact"},"paper":{"bounce":0.03,"friction":8,"sound":"paper"},"fabric":{"bounce":0.01,"friction":9,"sound":"cloth"},"plastic":{"bounce":0.32,"friction":4,"sound":"tap"}};
function simulateObject(initial,config,first,last){
 const mat=MATERIALS[config.material||"wood"];if(!mat)throw Error("Unknown object material");
 const {floor,radius}=config,gravity=config.gravity??780,bounce=config.bounce??mat.bounce,friction=config.friction??mat.friction;
 const bounds=config.bounds??[0,576];if(![floor,radius,gravity,bounce,friction,...bounds].every(Number.isFinite)||radius<=0||floor<=radius||gravity<0||bounce<0||bounce>.9||friction<0||bounds[1]-bounds[0]<2*radius)throw Error("Invalid projected object physics");
 let {x,y,angle=0,vx=0,vy=0,spin=0}=initial;
 if(![x,y,angle,vx,vy,spin].every(Number.isFinite)||x<bounds[0]+radius||x>bounds[1]-radius||y>floor-radius+.01)throw Error("Object starts outside physics region");
 const events=[],tracks={x:[],y:[],angle:[]},bottom=floor-radius,dt=1/120;
 const platforms=(config.platforms||[]).map(p=>{if(!Array.isArray(p.x)||p.x.length!==2||![...p.x,p.y].every(Number.isFinite)||p.x[0]>=p.x[1]||p.y<=radius||p.y>=floor)throw Error("Invalid support platform");return {left:p.x[0],right:p.x[1],y:p.y,id:p.id||"platform"};});
 const supports=[...platforms,{left:bounds[0],right:bounds[1],y:floor,id:"floor"}].sort((a,b)=>a.y-b.y);
 const over=(p,xx)=>xx>=p.left&&xx<=p.right;
 let support=supports.find(p=>over(p,x)&&Math.abs(y-(p.y-radius))<.01&&Math.abs(vy)<20)||null;
 let grounded=!!support;
 if(grounded)vy=0;
 const hit=(speed,f,source)=>{if(speed>24&&!events.some(e=>f-e.frame<4))events.push({frame:f,type:mat.sound,gain:Math.min(1.2,.18+speed/500),contact:source});};
 for(let f=first;f<=last;f++){
  for(const [k,v] of Object.entries({x,y,angle}))tracks[k].push({f,v,ease:"linear"});
  if(f===last)break;
  for(let step=0;step<4;step++){
   if(grounded&&!over(support,x)){grounded=false;support=null;}
   const oldX=x,oldY=y;
   if(!grounded)vy+=gravity*dt;
   x+=vx*dt;y+=vy*dt;angle+=spin*dt;
   if(x<bounds[0]+radius||x>bounds[1]-radius){hit(Math.abs(vx),f+1,"wall");x=Math.max(bounds[0]+radius,Math.min(bounds[1]-radius,x));vx*=-bounce;}
   if(grounded&&!over(support,x)){grounded=false;support=null;}
   if(!grounded&&vy>=0){const surface=supports.find(p=>{const top=p.y-radius;if(oldY>top+.01||y<top)return false;const u=y===oldY?1:(top-oldY)/(y-oldY);return over(p,oldX+(x-oldX)*u);});
    if(surface){y=surface.y-radius;const impact=vy;hit(impact,f+1,surface.id);vy=-impact*bounce;grounded=Math.abs(vy)<22;if(grounded){vy=0;support=surface;}spin*=.65;}}
   if(y>bottom){y=bottom;hit(Math.max(0,vy),f+1,"floor");vy=0;grounded=true;support=supports.find(p=>p.id==="floor");}
   if(grounded){y=support.y-radius;vy=0;vx*=Math.exp(-friction*dt);spin*=Math.exp(-friction*dt);if(Math.abs(vx)<.4)vx=0;if(Math.abs(spin)<.4)spin=0;}
  }
 }
 return {tracks,events,resting:grounded&&Math.abs(vx)<1&&Math.abs(spin)<1,final:{x,y,angle,vx,vy,spin,support:grounded?support?.id:null}};
}

function applyObjectPhysics(beat,stage,first,last,at,poseActor,actorPerformance,hand,propTransform){
 const events=[],seen=new Set();
 for(const command of beat.objectPhysics||[]){
 const p=stage.layers.find(l=>l.id===command.prop&&l.type==="prop"),start=first+command.frame;
 if(!p||seen.has(p.id)||!Number.isInteger(command.frame)||start<first||start>=last)throw Error("Invalid object physics command");
 seen.add(p.id);
 if(["x","y","angle","holder"].some(k=>p.tracks?.[k]?.some(q=>q.f>=start)))throw Error("Physics overlaps authored prop tracks");
 const layers=stage.layers.map(l=>at(l,start)),obj=layers.find(l=>l.id===p.id),poses=actorPerformance(layers.filter(l=>l.type==="actor").map(l=>poseActor(l,start)),layers,start,[]),owner=poses.find(a=>a.id===obj.holder);
 if(obj.holder&&!owner)throw Error("Missing releasing actor");
 const tr=propTransform(obj,owner,start,hand),radius=command.radius??Math.hypot(p.w,p.h)/2;
 const result=simulateObject({x:tr.x,y:tr.y,angle:tr.angle*180/Math.PI,vx:command.vx??0,vy:command.vy??0,spin:command.spin??0},{...command,radius},start,last);
 const tracks={...p.tracks};for(const k of ["x","y","angle"]){const prev=(tracks[k]||[]).filter(q=>q.f<start);if(!prev.length&&start>first)prev.push({f:first,v:p[k]??0,ease:"hold"});else if(prev.length)prev[prev.length-1]={...prev.at(-1),ease:"hold"};tracks[k]=[...prev,...result.tracks[k]];}
 const holders=(tracks.holder||[]).filter(q=>q.f<start);if(!holders.length&&start>first)holders.push({f:first,v:obj.holder||null,ease:"hold"});if(holders.length)holders[holders.length-1]={...holders.at(-1),ease:"hold"};tracks.holder=[...holders,{f:start,v:null,ease:"hold"}];p.tracks=tracks;
 events.push(...result.events.map(e=>({...e,source:p.id,...(command.surface?{surface:command.surface}:{})})));
 }
 return events;
}
export {MATERIALS,simulateObject,applyObjectPhysics};
