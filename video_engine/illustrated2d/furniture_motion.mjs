function applyFurnitureMoves(beat,stage,actors,first,last,at,poseActor,actorPerformance,hand){
 const events=[],used=new Set();
 for(const c of beat.furnitureMoves||[]){
 const l=stage.layers.find(l=>l.id===c.id&&["prop","image"].includes(l.type)),start=first+c.from,end=first+c.to;
 if(!l||l.holder||l.angle||used.has(c.id)||!Number.isInteger(c.from)||!Number.isInteger(c.to)||start<first||end>last||end-start<6||!Array.isArray(c.point)||c.point.length!==2||!c.point.every(Number.isFinite)||[l.x,l.y,l.w,l.h].some(v=>!Number.isFinite(v))||l.w<=0||l.h<=0)throw Error("Invalid furniture move "+c.id);
 if(["x","y","holder","angle"].some(k=>l.tracks?.[k]?.length)||(beat.objectPhysics||[]).some(q=>q.prop===c.id)||(beat.objectActions||[]).some(q=>q.prop===c.id))throw Error("Furniture motion conflicts with another command");
 const origin=[l.x,l.y],target=c.point,center=l.type==="image"?[l.w/2,l.h/2]:[0,0],inside=p=>p[0]+center[0]-l.w/2>=0&&p[0]+center[0]+l.w/2<=576&&p[1]+center[1]-l.h/2>=0&&p[1]+center[1]+l.h/2<=1024;
 if(!inside(origin)||!inside(target))throw Error("Furniture moves out of scene");
 used.add(c.id);l.tracks={...l.tracks,x:[{f:start,v:origin[0]},{f:end,v:target[0]}],y:[{f:start,v:origin[1]},{f:end,v:target[1]}]};
 if(c.actor){
 const a=actors.find(v=>v.id===c.actor),side=c.side||"right",offset=c.offset||[0,0];
 if(!a||!["left","right"].includes(side)||!Array.isArray(offset)||offset.length!==2||!offset.every(Number.isFinite)||Math.abs(offset[0])>l.w/2+2||Math.abs(offset[1])>l.h/2+2)throw Error("Invalid furniture grip");
 if(a.contacts?.some(k=>k.side===side&&k.from<=end&&k.to>=start))throw Error("Furniture contact overlaps");
 (a.contacts??=[]).push({side,target:l.id,offset,from:start,to:end,fadeIn:0,fadeOut:0,grip:"grip"});
 const actorLayer=stage.layers.find(v=>v.id===a.id&&v.type==="actor");actorLayer.contacts=a.contacts;
 for(let f=start;f<=end;f++){const layers=stage.layers.map(v=>at(v,f)),posed=actorPerformance(layers.filter(v=>v.type==="actor").map(v=>poseActor(v,f)),layers,f,[]),o=layers.find(v=>v.id===l.id),h=hand(posed.find(v=>v.id===a.id),side,f),q=[o.x+center[0]+offset[0],o.y+center[1]+offset[1]];if(Math.hypot(h[0]-q[0],h[1]-q[1])>.75)throw Error("Furniture grip out of reach "+c.id+" frame "+f);}
 }
 const distance=Math.hypot(target[0]-origin[0],target[1]-origin[1]);if(distance>1){const soft=/sofa|bench|chair|bed/.test(l.asset||"")||c.surface==="fabric";events.push({type:soft?"cloth":"drawer_slide",frame:start,source:l.id,gain:.5},{type:soft?"soft_impact":"box_set",frame:end,source:l.id,gain:.35,...(c.surface?{surface:c.surface}:{})});}
 }
 return events;
}
export {applyFurnitureMoves};
