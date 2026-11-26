import {narrativeVisual} from './narrative_effects.mjs';
function branchSimulation(plan){
 const initial=new Map(Object.entries(plan.simulation?.initial||{})),states=new Map([["present",new Map(initial)]]),beats=[],log=[];
 for(const v of initial.values())if(!Number.isFinite(v)||v<0||v>100)throw Error("Invalid simulation initial value");
 const scopeOf=mode=>{const q=narrativeVisual(mode);return q.kind==="present"?"present":q.kind+":"+q.branch;};
 const stateFor=scope=>{if(!states.has(scope)){const overrides=plan.simulation?.branches?.[scope]||{},m=new Map(initial);for(const [id,v] of Object.entries(overrides)){if(!m.has(id)||!Number.isFinite(v)||v<0||v>100)throw Error("Invalid branch override "+id);m.set(id,v);}states.set(scope,m);}return states.get(scope);};
 const read=(m,id)=>{if(!m.has(id))throw Error("Unknown scenario variable "+id);return m.get(id);};
 for(const [i,raw] of plan.beats.entries()){
 const b={...raw},scope=scopeOf(b.narrativeVisual),vars=stateFor(scope),changes=new Map();
 const commands=Array.isArray(b.scenarioState)?b.scenarioState:b.scenarioState?[b.scenarioState]:[];
 for(const q of commands){if(!Number.isFinite(q.delta)||changes.has(q.variable))throw Error("Invalid or repeated scenario delta");const start=read(vars,q.variable),end=Math.max(0,Math.min(100,start+q.delta));vars.set(q.variable,end);const row={label:q.label||q.variable,start,end,variable:q.variable,fictional:true};changes.set(q.variable,row);log.push({beat:i,scope,...row});}
 const requested=b.scenarioMeter?(Array.isArray(b.scenarioMeter)?b.scenarioMeter:[b.scenarioMeter]):[];
 const ids=[...new Set([...changes.keys(),...requested])];const meters=ids.map(id=>changes.get(id)||{label:id,start:read(vars,id),end:read(vars,id),variable:id,fictional:true});
 if(meters.length>3)throw Error("At most three visible scenario meters");
 if(meters.length){b.scenarioHUD={...(b.scenarioHUD||{}),meters};delete b.meter;}
 const resolveGraphic=g=>{if(g?.kind!=="branch_compare")return g;const entries=g.branches||[];if(entries.length!==2)throw Error("Comparison needs two branches");return {...g,columns:entries.map(e=>{const m=stateFor(e.scope);return {label:e.label||e.scope,value:read(m,g.variable)};})};};
 if(b.shots)b.shots=b.shots.map(d=>d.graphic?{...d,graphic:resolveGraphic(d.graphic)}:d);
 beats.push(b);
 }
 return {plan:{...plan,beats},log};
}

function interfaceLayers(spec,from,to,overlay=false){
 const layers=[],ink="#edf4f2",muted="#a8bdc2",accent="#7ad5bd",bg="#152b39",panel="#284655",warning="#e5bb7a";
 const rect=(id,x,y,w,h,color,tracks)=>layers.push({id,type:"rect",x,y,w,h,color,...(tracks?{tracks}:{})});
 const text=(id,value,x,y,w,size=24,color=ink,align="left",tracks)=>layers.push({id,type:"text",text:String(value??"").slice(0,75),x,y,w,font:`bold ${size}px sans-serif`,color,align,...(tracks?{tracks}:{})});
 const key=(a,b,start=from,end=to)=>[{f:start,v:a,ease:"linear"},{f:end,v:b}].filter((v,i,arr)=>!i||v.f>arr[i-1].f);
 const fade=(i,n)=>{const start=from+Math.floor((to-from)*.55*i/Math.max(1,n));return {opacity:key(0,1,start,Math.min(to,start+8))};};
 const meter=(id,m,x,y,w)=>{const a=m.start??m.value,b=m.end??m.value;if(![a,b].every(v=>Number.isFinite(v)&&v>=0&&v<=100))throw Error("Invalid meter");
 rect(id+"-track",x,y+48,w,9,"#49616c");rect(id+"-fill",x,y+48,w*a/100,9,b<a?warning:accent,{w:key(w*a/100,w*b/100)});
 text(id+"-label",m.label,x,y,w-48,15);layers.push({id:id+"-value",type:"counter",x:x+w-45,y:y+17,w:45,font:"bold 23px sans-serif",color:ink,value:a,tracks:{value:key(a,b)}});};
 const clock=(id,q,x,y,w,size)=>{const seconds=q.seconds;if(!Number.isFinite(seconds)||seconds<0||seconds>86400)throw Error("Invalid countdown seconds");const end=Math.max(0,seconds-(to-from)/30);layers.push({id,type:"counter",format:"clock",x,y,w,font:`bold ${size}px monospace`,color:accent,value:seconds,tracks:{value:key(seconds,end)}});};
 if(overlay){
 const meters=spec.meters||[];if(meters.length>3)throw Error("Too many HUD meters");
 if(meters.length){const height=30+meters.length*76;rect("hud-panel",24,86,202,height,bg);text("hud-label","FICTIONAL SCORE",36,96,178,13,muted);meters.forEach((m,i)=>meter("hud-"+i,m,36,118+i*76,178));}
 if(spec.countdown){rect("hud-clock-panel",354,86,198,90,bg);text("hud-clock-label",spec.countdown.label||"TIME LEFT",367,98,172,14,muted);clock("hud-clock",spec.countdown,367,122,170,33);}
 return layers;
 }
 rect("interface-bg",0,0,576,1024,bg);text("interface-title",spec.title||"WHAT IF?",48,142,480,34);text("interface-footer","FICTIONAL SCENARIO",48,905,480,18,muted);
 if(spec.kind==="decision_tree"){
 const options=spec.options||[];if(options.length!==2)throw Error("Decision tree needs two options");
 rect("root",100,245,376,94,panel);text("root-label",spec.question||"CHOOSE A PATH",288,275,344,25,ink,"center");
 layers.push({id:"tree-stem",type:"line",points:[[288,339],[288,389],[150,389],[150,440]],stroke:accent,lineWidth:3},{id:"tree-stem-b",type:"line",points:[[288,389],[426,389],[426,440]],stroke:accent,lineWidth:3});
 options.forEach((o,i)=>{const x=34+i*276,selected=spec.selected===i;rect("option-"+i,x,440,232,114,selected?"#376b64":panel,fade(i,2));text("option-title-"+i,o.label,x+116,467,204,25,ink,"center",fade(i,2));text("option-sub-"+i,o.outcome||"",x+116,509,204,17,muted,"center",fade(i,2));});
 }else if(spec.kind==="branch_compare"){
 if(spec.columns?.length!==2)throw Error("Comparison requires two resolved columns");
 spec.columns.forEach((c,i)=>{const x=34+i*276;if(!Number.isFinite(c.value)||c.value<0||c.value>100)throw Error("Invalid comparison value");rect("column-"+i,x,280,232,390,panel);text("column-name-"+i,c.label,x+116,310,200,25,ink,"center");rect("column-track-"+i,x+76,380,80,200,"#49616c");const h=c.value*2;rect("column-fill-"+i,x+76,580-h,80,h,i?warning:accent,{h:key(0,h),y:key(580,580-h)});text("column-value-"+i,`${c.value}/100`,x+116,602,200,29,ink,"center");});
 text("compare-variable",spec.variable||"SCENARIO SCORE",288,730,470,24,muted,"center");
 }else if(spec.kind==="countdown"){
 text("countdown-label",spec.label||"TIME REMAINING",288,310,460,28,muted,"center");clock("countdown-clock",spec,68,400,440,84);rect("clock-track",68,525,440,14,"#49616c");
 const duration=spec.seconds||1,remaining=Math.max(0,spec.seconds-(to-from)/30);rect("clock-fill",68,525,440,14,accent,{w:key(440,440*remaining/duration)});
 }else if(spec.kind==="progress"||spec.kind==="consequences"){
 const entries=spec.entries||[];if(!entries.length||entries.length>5)throw Error("Progress needs 1–5 entries");
 entries.forEach((e,i)=>{const y=238+i*123,done=e.doneAt===undefined?false:null;if(e.doneAt!==undefined&&(!Number.isInteger(e.doneAt)||e.doneAt<0||from+e.doneAt>to))throw Error("Progress completion outside shot");rect("step-"+i,48,y,480,102,panel,fade(i,entries.length));text("step-label-"+i,e.label,105,y+18,390,23);text("step-result-"+i,e.outcome||"",105,y+53,390,18,muted);const f=e.doneAt===undefined?to+1:from+e.doneAt;rect("step-status-"+i,64,y+28,24,24,"#48616b");if(f<=to)rect("step-done-"+i,64,y+28,24,24,accent,{opacity:[{f:from,v:f===from?1:0,ease:"hold"},...(f>from?[{f,v:1}]:[])]});});
 }else throw Error("Unknown simulation interface "+spec.kind);
 return {layers,graphic:true};
}

function formatCounter(value,format,suffix=""){
 if(format!=="clock")return String(Math.round(value))+suffix;
 const seconds=Math.max(0,Math.ceil(value-1e-8));return String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0");
}
export {branchSimulation,interfaceLayers,formatCounter};
