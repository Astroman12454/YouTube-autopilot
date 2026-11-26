function clearanceMetric(a,b,padding=8){
 const sa=a.scale??1,sb=b.scale??1,dx=a.x-b.x,dy=a.y+201*sa-b.y-201*sb;
 return Math.hypot(dx/(32*(sa+sb)+padding),dy/(22*(sa+sb)+padding));
}

function routeVia(from,to,waypoints,obstacles,radius,bounds,routeAround){
 const pts=[from,...(waypoints||[]),to];let route=[];
 for(let i=1;i<pts.length;i++){const segment=routeAround(pts[i-1],pts[i],obstacles,radius,bounds);route.push(...(i===1?segment:segment.slice(1)));}
 return route;
}

function planGroupMotion(beat,stage,at,locomotionPath,routeAround,routeTracks){
 const spec=beat.groupMotion;if(!spec)return beat;
 const n=beat.frames,byId=new Map((beat.actors||[]).map(a=>[a.id,a])),members=spec.members||[],ids=new Set(members.map(m=>m.id));
 if(members.length<2||members.length>6||ids.size!==members.length||n<20)throw Error("Group motion needs 2–6 distinct actors and enough measured frames");
 const padding=spec.padding??8,lane=spec.laneOffset??92,stagger=spec.stagger??0;
 if(![padding,lane,stagger].every(Number.isFinite)||padding<0||padding>30||lane<35||lane>180||!Number.isInteger(stagger)||stagger<0)throw Error("Invalid group spacing");
 const planned=[],out=new Map(),obstacles=beat.obstacles||[],bounds=spec.bounds||[0,0,576,1024],staticActors=[];
 for(const a of byId.values())if(!ids.has(a.id)){
 if(a.move||a.actionSequence||a.seat||a.tracks?.x||a.tracks?.y||["walk","run","stairs_up","stairs_down","carry"].includes(a.action))throw Error("Non-member motion must be authored separately");
 const p=stage.slots[a.slot||"center"];if(!p)throw Error("Unknown static anchor");staticActors.push({...p,scale:a.scale??p.scale});
 }
 for(const [i,m] of members.entries()){
 const a=byId.get(m.id),start=stage.slots[a?.slot],end=stage.slots[m.destination],action=m.action||"walk";
 if(!a||!start||!end||a.slot===m.destination||a.move||a.actionSequence||a.seat||a.tracks?.x||a.tracks?.y||!["walk","run","carry"].includes(action))throw Error("Invalid group member "+m.id);
 const scale=a.scale??start.scale,targetScale=a.scale??end.scale,from=[start.x,start.y],to=[end.x,end.y],dx=to[0]-from[0],dy=to[1]-from[1],len=Math.hypot(dx,dy)||1,mid=[(from[0]+to[0])/2,(from[1]+to[1])/2],normal=[-dy/len,dx/len];
 const waypoints=[[],...[-1,1,-1.45,1.45].map(k=>[mid.map((v,j)=>v+normal[j]*lane*k)])];
 const baseDelay=m.delay??i*stagger,rest=m.rest??8;
 if(!Number.isInteger(baseDelay)||!Number.isInteger(rest)||baseDelay<0||rest<0||baseDelay+rest>n-12||baseDelay===1||rest===1)throw Error("Invalid group timing "+m.id);
 let chosen=null;
 for(const extra of [0,6,12,18,24]){
 const delay=baseDelay+extra,stop=n-1-rest;if(delay===1||stop-delay<10)continue;
 for(const via of waypoints){
 let route;try{route=routeVia(from,to,via,obstacles,18,bounds,routeAround);}catch{continue;}
 const scaleKeys=a.tracks?.scale;
 const track=routeTracks(route,delay,stop,scaleKeys?undefined:[scale,targetScale]);
 if(scaleKeys)track.scale=scaleKeys;
 const motion=locomotionPath({...a,scale,x:from[0],y:from[1],action,tracks:track},delay,stop,at);
 if(!motion.gait)continue;
 const samples=Array.from({length:n},(_,f)=>{const p=at(motion,f);return {x:p.x,y:p.y,scale:scaleKeys&&(f<delay||f>stop)?at({scale,tracks:{scale:scaleKeys}},f).scale:p.scale};});
 const safe=samples.every((p,f)=>staticActors.every(q=>clearanceMetric(p,q,padding)>=1)&&planned.every(q=>clearanceMetric(p,q.samples[f],padding)>=1));
 if(!safe)continue;
 chosen={samples,delay,stop,via,motion};break;
 }
 if(chosen)break;
 }
 if(!chosen)throw Error("No separated group route for "+m.id+"; adjust anchors or shot length");
 const phases=[];if(chosen.delay)phases.push({frames:chosen.delay,action:"idle",facing:chosen.motion.facing});
 phases.push({frames:chosen.stop-chosen.delay+1,action,destination:m.destination,waypoints:chosen.via,radius:18,bounds});
 if(rest)phases.push({frames:rest,action:"idle",facing:chosen.motion.facing});
 planned.push(chosen);out.set(m.id,{...a,action:"idle",actionSequence:phases,depthByFoot:true});
 }
 return {...beat,actors:beat.actors.map(a=>out.get(a.id)||a),depthSettings:{...beat.depthSettings,sortActors:true,attachProps:true}};
}
export {clearanceMetric,routeVia,planGroupMotion};
