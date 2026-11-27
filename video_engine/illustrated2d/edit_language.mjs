function fitCamera(x,y,subjectWidth,subjectHeight,coverage=.78){
 const zoom=Math.max(1,Math.min(7,576*coverage/Math.max(1,subjectWidth),1024*coverage/Math.max(1,subjectHeight)));
 return {x,y,zoom};
}

function clipCamera(camera,w=576,h=1024){
 const z=Math.max(1,Math.min(7,camera.zoom||1)),hw=w/(2*z),hh=h/(2*z);
 return {x:Math.max(hw,Math.min(w-hw,camera.x??w/2)),y:Math.max(hh,Math.min(h-hh,camera.y??h/2)),zoom:z};
}

function groupCamera(actors){
 if(!actors.length)return {x:288,y:512,zoom:1};
 const bounds=actors.map(a=>{const s=a.scale??1,bw=a.bodyWidth??1;if(a.adultAnatomy){const half=Math.max(49,51*bw,...['leftHand','rightHand'].map(k=>Math.abs(a[k]?.[0]??44)*bw+8));return [a.x-half*s,a.y-27*s,a.x+half*s,a.y+210*s];}return [a.x-65*s,a.y-48*s,a.x+65*s,a.y+208*s]});
 const x1=Math.min(...bounds.map(b=>b[0])),y1=Math.min(...bounds.map(b=>b[1])),x2=Math.max(...bounds.map(b=>b[2])),y2=Math.max(...bounds.map(b=>b[3]));
 return fitCamera((x1+x2)/2,(y1+y2)/2,x2-x1,y2-y1,.86);
}

function transitionAlpha(shot,f){
 const t=shot.transition;if(!t||t.kind==="cut")return 0;
 if(t.kind!=="dip")throw Error("Unknown transition "+t.kind);
 const n=Math.min(t.frames??6,Math.max(1,Math.floor((shot.b-shot.a+1)/3)));
 const u=Math.max(0,Math.min(1,(f-shot.a)/n));return (1-u)*(1-u);
}

function eventClock(beat,actors,first,last,existing){
 const events=[];const add=(type,frame,source,details={})=>{if(frame>=first&&frame<=last&&!existing.some(e=>e.type===type&&e.source===source&&Math.abs(e.frame-frame)<=2)&&!events.some(e=>e.type===type&&e.source===source&&Math.abs(e.frame-frame)<=2))events.push({type,frame,source,...details});};
 for(const d of beat.doors||[]){const keys=d.keys||[];for(let i=1;i<keys.length;i++)if(Math.abs(keys[i].v-keys[i-1].v)>.05){add("door",first+keys[i-1].f+1,d.id);if(keys[i].v<=.05){
  add("latch",first+keys[i].f,d.id);
  if(d.slam)add("soft_impact",first+keys[i].f,d.id,{gain:1.0,surface:"wood"});
 }}}
 for(const t of beat.transfers||[])add("lift",first+t.frame,t.from);
 for(const a of actors){if(a.actionPhases?.length)continue;if(!["walk","run","stairs_up","stairs_down","carry"].includes(a.action)||!a.tracks?.x?.length)continue;if(a.gait){for(const k of a.gait.contacts)add("step",k.frame,a.id);continue;}const interval=15/Math.max(.1,a.actionSpeed||1);for(let t=interval;t<=last-first;t+=interval)add("step",first+Math.round(t),a.id);}
 return events;
}
export {fitCamera,clipCamera,groupCamera,transitionAlpha,eventClock};
