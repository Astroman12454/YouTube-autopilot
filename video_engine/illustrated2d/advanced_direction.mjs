import {livingPose} from './living_character.mjs';
function secondaryMotion(p,a,f){return livingPose(p,a,f);}

function orchestrateGroup(beat,actors,first,last){
 const group=beat.groupPerformance;if(!group)return;
 const byId=new Map(actors.map(a=>[a.id,a]));
 for(const a of actors){if(group.depthSort)a.depthByFoot=true;}
 if(group.turns){
  const turns=[...group.turns].sort((a,b)=>a.from-b.from);let prev=-1;
  for(const t of turns){if(!byId.has(t.speaker)||!Number.isInteger(t.from)||!Number.isInteger(t.to)||t.from<0||t.to<t.from||first+t.to>last||t.from<=prev)throw Error("Invalid group speaking turn");prev=t.to;}
  for(const a of actors){
   a.groupTurns=turns.map(t=>({speaker:t.speaker,from:first+t.from,to:first+t.to}));
   a.groupListener=true;
  }
 }
}

function groupPose(a,f){
 if(!a.groupListener)return a;
 const turn=(a.groupTurns||[]).find(t=>f>=t.from&&f<=t.to);
 if(!turn)return {...a,action:"listen",talk:0};
 return {...a,action:turn.speaker===a.id?"talk":"listen",talk:turn.speaker===a.id?undefined:0,lookAt:turn.speaker===a.id?a.lookAt:turn.speaker};
}

function environmentLayers(spec,from,to,assets){
 if(!spec)return [];
 const layers=[];
 if(spec.mirror){
  const q=spec.mirror,mode=q.mode||"copy";
  if(!["copy","independent","empty"].includes(mode)||typeof q.source!=="string")throw Error("Invalid mirror specification");
  const x=q.x??303,y=q.y??203,w=q.w??224,h=q.h??387;
  if(![x,y,w,h].every(Number.isFinite)||w<20||h<20||x<0||y<0||x+w>576||y+h>1024)throw Error("Invalid mirror bounds");
  layers.push({id:"environment_mirror",type:"mirror",source:q.source,x,y,w,h,mode,from,to,depth:-1,delayFrames:Math.max(0,Math.min(90,q.delayFrames??0)),actorScale:q.actorScale??1.45,actorScaleFrom:q.actorScaleFrom,headY:q.headY??.35,glass:q.glass||"#3e4b50",reflectionExpression:q.expression,reflectionHand:q.rightHand,uncanny:!!q.uncanny,message:q.message,reflectionLight:q.light??1});
 }
 if(spec.weather){const kind=spec.weather.kind||spec.weather;if(!["rain","snow","dust"].includes(kind))throw Error("Unsupported weather "+kind);
  layers.push({id:"environment_weather",type:"weather",kind,count:Math.max(1,Math.min(150,spec.weather.count??65)),speed:spec.weather.speed??1,opacity:spec.weather.opacity??.65,from,to,depth:8});
 }
 if(spec.vehicle){const v=spec.vehicle;if(!assets[v.asset||"prop_bus"])throw Error("Missing environment vehicle");const w=v.w??200,h=v.h??100,y=v.y??610,x=v.fromX??-w,toX=v.toX??576+w;
  layers.push({id:"environment_vehicle",type:"image",asset:v.asset||"prop_bus",x,y,w,h,depth:v.depth??-1,tracks:{x:[{f:from,v:x,ease:"linear"},{f:to,v:toX}].filter((k,i,a)=>!i||k.f>a[i-1].f)}});
 }
 if(spec.light){const q=spec.light;layers.push({id:"environment_light",type:"light",x:q.x??288,y:q.y??250,radius:q.radius??450,color:q.color||"rgba(255,213,150,.25)",opacity:q.start??.1,depth:9,tracks:{opacity:[{f:from,v:q.start??.1},{f:to,v:q.end??.65}].filter((k,i,a)=>!i||k.f>a[i-1].f)}});}
 return layers;
}

function drawWeather(g,l,f,w=576,h=1024){
 const t=(f-(l.from||0))/30*(l.speed??1),mod=(n,m)=>((n%m)+m)%m;
 g.lineCap="round";
 for(let i=0;i<l.count;i++){
  const x=mod(i*137.508+t*(l.kind==="rain"?-75:12+Math.sin(i)*7),w+60)-30;
  const y=mod(i*89.391+t*(l.kind==="rain"?630:l.kind==="snow"?45:18),h+70)-35;
  g.beginPath();
  if(l.kind==="rain"){g.strokeStyle=i%3?"#bdd6e2a0":"#e1edf2b0";g.lineWidth=1.3;g.moveTo(x,y);g.lineTo(x-5,y+22+i%12);g.stroke();}
  else{g.fillStyle=l.kind==="snow"?"#eef4f2c0":"#f4d6a070";g.ellipse(x,y,1.2+i%3*.6,1.2+i%3*.6,0,0,Math.PI*2);g.fill();}
 }
}

function orderedLayers(layers,posed){
 const depth=l=>{if(l.type==="actor"&&l.depthByFoot){const a=posed.get(l.id)||l;return (l.depth??0)+(a.y+(a.scale??1)*201)/1024*.8;}return l.depth??0;};
 return [...layers].sort((a,b)=>depth(a)-depth(b));
}

function parallaxOffset(layer,camera,shot){
 const amount=layer.parallax??0;if(!amount)return [0,0];
 return [(camera.x-(shot.camera.x??288))*amount,(camera.y-(shot.camera.y??512))*amount];
}

function specializedGraphic(spec,from,to){
 const layers=[],duration=to-from+1,ink="#e8edf0",accent="#6fc8bc",add=l=>layers.push({depth:2,...l});
 const rect=(id,x,y,w,h,color)=>add({id,type:"rect",x,y,w,h,color});
 const text=(id,value,x,y,w=464,size=25)=>add({id,type:"text",text:String(value??"").slice(0,90),x,y,w,font:`bold ${size}px sans-serif`,color:ink});
 const fade=(i,n)=>{const f=from+Math.floor(i*duration*.72/Math.max(1,n));return {opacity:[{f,v:0},{f:Math.min(to,f+8),v:1}].filter((v,j,a)=>!j||v.f>a[j-1].f)};};
 rect("special-bg",0,0,576,1024,"#152b3b");text("special-title",spec.title||"OVERVIEW",48,100,480,34);
 if(spec.kind==="timeline"){
  const entries=spec.entries||[];if(!entries.length||entries.length>6)throw Error("Timeline needs 1–6 entries");
  add({id:"timeline-spine",type:"line",points:[[70,240],[70,240+(entries.length-1)*118]],stroke:accent,lineWidth:4});
  entries.forEach((e,i)=>{const y=240+i*118,tr=fade(i,entries.length);add({id:"dot"+i,type:"ellipse",x:70,y,w:18,h:18,color:accent,tracks:tr});add({id:"date"+i,type:"text",text:String(e.date||"").slice(0,30),x:100,y:y-25,w:400,color:accent,font:"bold 23px sans-serif",tracks:tr});add({id:"event"+i,type:"text",text:String(e.label||"").slice(0,70),x:100,y:y+10,w:420,color:ink,font:"24px sans-serif",tracks:tr});});
 }else if(spec.kind==="schematic"){
  const nodes=spec.nodes||[];if(nodes.length<2||nodes.length>8)throw Error("Schematic needs 2–8 nodes");const map=new Map();
  for(const n of nodes){if(!n.id||map.has(n.id)||!Number.isFinite(n.x)||!Number.isFinite(n.y)||n.x<.1||n.x>.9||n.y<.1||n.y>.9)throw Error("Invalid schematic node");map.set(n.id,[48+n.x*480,210+n.y*580]);}
  for(const [i,e] of (spec.links||[]).entries()){if(!map.has(e[0])||!map.has(e[1]))throw Error("Unknown schematic link");add({id:"edge"+i,type:"line",points:[map.get(e[0]),map.get(e[1])],stroke:accent,lineWidth:3,tracks:fade(i,(spec.links||[]).length)});}
  nodes.forEach((n,i)=>{const [x,y]=map.get(n.id);add({id:"node"+i,type:"ellipse",x,y,w:24,h:24,color:accent});add({id:"label"+i,type:"text",x,y:y+23,w:130,align:"center",text:String(n.label||n.id).slice(0,22),font:"bold 18px sans-serif",color:ink});});
  text("schematic-note","SCHEMATIC · NOT TO SCALE",48,902,480,17);
 }else if(spec.kind==="sequence"){
  const entries=spec.entries||[];if(!entries.length||entries.length>4)throw Error("Sequence needs 1–4 entries");
  entries.forEach((e,i)=>{const y=215+i*165,tr=fade(i,entries.length);add({id:"sequence-box"+i,type:"rect",x:48,y,w:480,h:138,color:"#26485a",tracks:tr});add({id:"sequence-no"+i,type:"text",text:String(i+1).padStart(2,"0"),x:67,y:y+28,w:75,color:accent,font:"bold 32px sans-serif",tracks:tr});add({id:"sequence-label"+i,type:"text",text:String(e.label||e).slice(0,70),x:145,y:y+32,w:355,color:ink,font:"bold 24px sans-serif",tracks:tr});});
 }else throw Error("Unknown specialized graphic");
 return {layers,graphic:true};
}

function simulationState(plan){
 const vars=new Map(),beats=[],log=[];for(const [id,v] of Object.entries(plan.simulation?.initial||{})){if(!Number.isFinite(v)||v<0||v>100)throw Error("Invalid simulation initial value");vars.set(id,v);}
 for(const [i,beat] of plan.beats.entries()){
  const b={...beat},q=b.scenarioState;if(q){if(!vars.has(q.variable)||!Number.isFinite(q.delta))throw Error("Unknown scenario variable or invalid delta");const start=vars.get(q.variable),end=Math.max(0,Math.min(100,start+q.delta));vars.set(q.variable,end);b.meter={label:q.label||q.variable,start,end};log.push({beat:i,variable:q.variable,start,end,fictional:true});}
  else if(b.scenarioMeter){if(!vars.has(b.scenarioMeter))throw Error("Unknown scenario meter");b.meter={label:b.scenarioMeter,value:vars.get(b.scenarioMeter)};}
  beats.push(b);
 }
 return {plan:{...plan,beats},log};
}
export {secondaryMotion,orchestrateGroup,groupPose,environmentLayers,drawWeather,orderedLayers,parallaxOffset,specializedGraphic,simulationState};
