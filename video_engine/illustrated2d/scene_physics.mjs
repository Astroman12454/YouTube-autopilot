function doorGeometry(l){
 const k=Math.max(0,Math.min(1,l.open??0)),a=k*Math.PI*.47,sign=l.hinge==="right"?-1:1,x=l.x+(sign<0?l.w:0),w=l.w*Math.cos(a)*sign,skew=l.w*Math.sin(a)*.19;
 const pt=(u,v)=>[x+w*u,l.y+l.h*v+skew*u];return {corners:[pt(0,0),pt(1,0),pt(1,1),pt(0,1)],handle:pt(.84,.57),pt};
}

function drawDoor(g,l){
 const d=doorGeometry(l),shape=(p,c,s)=>{g.beginPath();p.forEach((v,i)=>i?g.lineTo(...v):g.moveTo(...v));g.closePath();g.fillStyle=c;g.fill();g.strokeStyle=s;g.lineWidth=2;g.stroke();};
 if(!l.recess){
  g.fillStyle=l.interior||"#293943";g.fillRect(l.x,l.y,l.w,l.h);
 }
 if(l.material==="oak"){
  const progress=Math.max(0,Math.min(1,l.open??0));
  if(l.warmSpill&&progress>.06){
   const x=l.x+l.w*.62,y=l.y+l.h+35,radius=l.w*(.38+.39*progress);
   g.save();g.translate(x,y);g.scale(radius,radius*.38);
   const floor=g.createRadialGradient(0,0,0,0,0,1);
   floor.addColorStop(0,`rgba(224,175,111,${.17*progress})`);floor.addColorStop(1,"rgba(224,175,111,0)");
   g.fillStyle=floor;g.fillRect(-1,-1,2,2);g.restore();
   const light=g.createLinearGradient(l.x,l.y,l.x+l.w,l.y+l.h);
   light.addColorStop(0,"rgba(120,149,173,.02)");light.addColorStop(1,"rgba(202,168,121,.10)");
   g.fillStyle=light;g.fillRect(l.x,l.y,l.w,l.h);
  }
  const start=d.pt(0,.5),end=d.pt(1,.5),shade=g.createLinearGradient(...start,...end);
  shade.addColorStop(0,"#232729");shade.addColorStop(.31,l.color);shade.addColorStop(.79,l.color);shade.addColorStop(1,"#716757");
  shape(d.corners,shade,"#12181c");
  const path=(a,b,color,width)=>{
   g.beginPath();g.moveTo(...a);g.lineTo(...b);g.strokeStyle=color;g.lineWidth=width;g.stroke();
  };
  for(const [top,bottom] of [[.028,.45],[.48,.97]]){
   shape([d.pt(.085,top),d.pt(.91,top),d.pt(.91,bottom),d.pt(.085,bottom)],l.panel,"#181e20");
   path(d.pt(.095,top+.01),d.pt(.895,top+.01),"rgba(190,160,120,.25)",1.7);
   for(let i=0;i<10;i++){
    const u=.12+i*.082,from=top+.014+(i%3)*.011,to=bottom-.016-(i%4)*.011;
    path(d.pt(u,from),d.pt(u+.003,to),i%3?"rgba(170,150,124,.12)":"rgba(15,20,22,.35)",.85);
   }
  }
  for(const v of [.14,.80])path(d.pt(.02,v),d.pt(.038,v+.035),"#767365",2.5);
  g.beginPath();g.ellipse(...d.handle,Math.max(1.5,5.4-3*progress),5.2,0,0,Math.PI*2);g.fillStyle="#a19a7f";g.fill();
  return;
 }
 shape(d.corners,l.color||"#819b9d","#4c656a");
 for(const [a,b] of [[.05,.48],[.53,.94]])shape([d.pt(.09,a),d.pt(.89,a),d.pt(.89,b),d.pt(.09,b)],l.panel||"#a3b7b4","#627a7c");
 g.beginPath();g.ellipse(...d.handle,5,5,0,0,Math.PI*2);g.fillStyle="#dcc093";g.fill();
}

function seatPosition(actor,seat){
 if(!seat||!(seat.w>0)||!(seat.h>0))throw Error("Seat anchor requires furniture dimensions");
 const q=seat.seatAnchor||[.5,.55],s=actor.scale??1;return [seat.x+seat.w*q[0],seat.y+seat.h*q[1]-139*s];
}

function routeAround(from,to,obstacles=[],radius=18,bounds=[0,0,576,1024]){
 const valid=p=>p[0]>=bounds[0]+radius&&p[0]<=bounds[2]-radius&&p[1]>=bounds[1]+radius&&p[1]<=bounds[3]-radius;
 const rects=obstacles.map(r=>[r.x-radius,r.y-radius,r.x+r.w+radius,r.y+r.h+radius]);
 const inside=(p,r)=>p[0]>r[0]&&p[0]<r[2]&&p[1]>r[1]&&p[1]<r[3];
 const clear=(a,b)=>{for(const r of rects){let lo=0,hi=1;for(let j=0;j<2;j++){const d=b[j]-a[j];if(Math.abs(d)<1e-8){if(a[j]<=r[j]||a[j]>=r[j+2]){lo=2;break;}continue;}const u=(r[j]-a[j])/d,v=(r[j+2]-a[j])/d;lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));}if(lo<hi-1e-8&&hi>0&&lo<1)return false;}return true;};
 if(!valid(from)||!valid(to)||rects.some(r=>inside(from,r)||inside(to,r)))throw Error("Walk endpoint blocked");
 const pts=[from,to,...rects.flatMap(r=>[[r[0]-.1,r[1]-.1],[r[2]+.1,r[1]-.1],[r[0]-.1,r[3]+.1],[r[2]+.1,r[3]+.1]]).filter(p=>valid(p)&&!rects.some(r=>inside(p,r)))];
 const dist=pts.map(()=>Infinity),prev=pts.map(()=>-1),seen=new Set();dist[0]=0;
 while(seen.size<pts.length){let i=-1;for(let j=0;j<pts.length;j++)if(!seen.has(j)&&(i<0||dist[j]<dist[i]))i=j;if(i<0||!Number.isFinite(dist[i])||i===1)break;seen.add(i);for(let j=0;j<pts.length;j++)if(!seen.has(j)&&clear(pts[i],pts[j])){const d=dist[i]+Math.hypot(pts[i][0]-pts[j][0],pts[i][1]-pts[j][1]);if(d<dist[j]){dist[j]=d;prev[j]=i;}}}
 if(!Number.isFinite(dist[1]))throw Error("No walkable path");const route=[];for(let i=1;i>=0;i=prev[i]){route.unshift(pts[i]);if(i===0)break;}return route;
}

function portalRoute(stage,slot,spec,obstacles=[],scale=1){
 const pos=stage.slots[slot],q=spec||{};
 if(!pos||!["enter","exit"].includes(q.kind))throw Error("Unknown portal slot or direction");
 let point=q.threshold;
 if(!point){const edges=stage.edgeAccess||[],edge=q.edge||(pos.x<=288?"left":"right");if(!edges.includes(edge))throw Error("Portal requires an authored threshold");point=[edge==="left"?-Math.ceil(85*scale):576+Math.ceil(85*scale),stage.edgeGround===undefined?pos.y:stage.edgeGround-208*scale];}
 if(!Array.isArray(point)||point.length!==2||!point.every(Number.isFinite))throw Error("Invalid portal threshold");
 const inside=[pos.x,pos.y],from=q.kind==="enter"?point:inside,to=q.kind==="enter"?inside:point;
 if(!obstacles.length)return [from,to];
 const radius=q.radius??18,bounds=[Math.min(0,from[0],to[0])-radius-1,Math.min(0,from[1],to[1])-radius-1,Math.max(576,from[0],to[0])+radius+1,Math.max(1024,from[1],to[1])+radius+1];
 return routeAround(from,to,obstacles,radius,bounds);
}
function routeTracks(route,start,end,scales){
 const lengths=route.slice(1).map((p,i)=>Math.hypot(p[0]-route[i][0],p[1]-route[i][1])),total=lengths.reduce((a,b)=>a+b,0);
 if(end-start<route.length-1)throw Error("Not enough frames for route");let acc=0,prev=start-1;
 const keys=route.map((p,i)=>{if(i)acc+=lengths[i-1];const f=i===0?start:i===route.length-1?end:Math.max(prev+1,Math.min(end-route.length+1+i,start+Math.round((end-start)*acc/(total||1))));prev=f;return {f,p,progress:total?acc/total:(f-start)/(end-start)};});
 const tracks=Object.fromEntries(["x","y"].map((k,j)=>[k,keys.map(q=>({f:q.f,v:q.p[j],ease:"linear"}))]));
 if(scales&&scales[0]!==scales[1]){
  const [from,to]=scales;
  tracks.scale=keys.map(({f,progress})=>({f,v:from+(to-from)*progress,ease:"linear"}));
 }
 return tracks;
}

function applyInteractions(beat,stage,actors,first,last){
 const layers=stage.layers,find=id=>layers.find(l=>l.id===id),person=id=>{const a=actors.find(a=>a.id===id);if(!a)throw Error("Unknown interaction actor "+id);return a;};
 const frame=n=>{if(!Number.isInteger(n)||first+n<first||first+n>last)throw Error("Interaction outside beat");return first+n;};
 const contact=(a,side,target,from,to,fadeIn,fadeOut)=>{if(!["left","right"].includes(side))throw Error("Invalid interaction hand");(a.contacts??=[]).push({side,target,from,to,fadeIn,fadeOut,grip:"grip"});};
 for(const a of actors)if(a.seat){const [x,y]=seatPosition(a,find(a.seat));a.x=x;a.y=y;a.groundShadow=false;if(["idle","wait","talk","listen","look","phone","read","write","drink","inspect","drive","sit"].includes(a.action)){a.seated=true;}}
 for(const d of beat.doors||[]){if(find(d.id)||!(d.w>0)||!(d.h>0))throw Error("Invalid door "+d.id);const layer={...d,type:"door",depth:d.depth??-2,open:d.open??0,tracks:{open:(d.keys||[{f:0,v:d.open??0}]).map(k=>({...k,f:frame(k.f)}))}};layers.push(layer);if(d.actor)contact(person(d.actor),d.side||"right",d.id,frame(d.contactFrom??0),frame(d.contactTo??last-first),d.fadeIn??6,d.fadeOut??6);}
 for(const t of beat.transfers||[]){const p=find(t.prop),a=person(t.from),b=person(t.to);if(!p||p.type!=="prop"||a===b||!Array.isArray(t.point)||t.point.length!==2||!t.point.every(Number.isFinite)||p.tracks?.holder?.length)throw Error("Invalid prop transfer");const f=frame(t.frame),start=Math.max(first,f-(t.lead??10)),end=Math.min(last,f+(t.trail??10)),left=t.fromSide||"right",right=t.toSide||"right";contact(a,left,t.point,start,end,f-start,end-f);contact(b,right,t.point,start,end,f-start,end-f);p.holder=a.id;p.side=left;p.tracks={...(p.tracks||{}),holder:f===first?[{f,v:b.id}]:[{f:first,v:a.id,ease:"hold"},{f,v:b.id}],side:f===first?[{f,v:right}]:[{f:first,v:left,ease:"hold"},{f,v:right}]};}
 for(const a of actors){const i=layers.findIndex(l=>l.id===a.id&&l.type==="actor");if(i>=0)layers[i]={...layers[i],...a};}layers.sort((a,b)=>(a.depth??0)-(b.depth??0));return stage;
}
export {doorGeometry,drawDoor,seatPosition,routeAround,routeTracks,portalRoute,applyInteractions};
