function mechanismGeometry(l){
 const {x,y,w,h}=l,u=Math.max(0,Math.min(1,l.open??0));
 if(![x,y,w,h].every(Number.isFinite)||w<=0||h<=0)throw Error("Invalid mechanism bounds "+l.id);
 if(l.kind==="drawer"){const dx=w*.22*u,dy=h*.48*u;return {handle:[x+w*.5+dx,y+h*.65+dy],front:[[x+dx,y+dy+h*.25],[x+dx+w,y+dy+h*.25],[x+dx+w,y+dy+h],[x+dx,y+dy+h]],opening:[[x,y+h*.25],[x+w,y+h*.25],[x+w+dx,y+dy+h*.25],[x+dx,y+dy+h*.25]]};}
 if(l.kind==="cabinet"){const sign=l.hinge==="right"?-1:1,hinge=x+(sign<0?w:0),a=u*Math.PI*.47,dx=sign*w*Math.cos(a),dy=w*Math.sin(a)*.12;return {handle:[hinge+.84*dx,y+.56*h+.84*dy],front:[[hinge,y],[hinge+dx,y+dy],[hinge+dx,y+h+dy],[hinge,y+h]],opening:[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]};}
 if(l.kind==="lid"){const a=u*Math.PI*.48,dy=h*.38*Math.cos(a),rise=h*.8*Math.sin(a);return {handle:[x+w*.5,y+h*.3+dy-rise],front:[[x,y+h*.3],[x+w,y+h*.3],[x+w,y+h*.3+dy-rise],[x,y+h*.3+dy-rise]],opening:[[x,y+h*.3],[x+w,y+h*.3],[x+w,y+h*.68],[x,y+h*.68]]};}
 throw Error("Unknown mechanism kind "+l.kind);
}

function drawMechanism(g,l){
 const q=mechanismGeometry(l),{x,y,w,h}=l,base=l.color||"#849ba0",panel=l.panel||"#b0bfbc",ink="#405860";
 const poly=(pts,col)=>{g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.fillStyle=col;g.fill();g.strokeStyle=ink;g.lineWidth=1.8;g.stroke();};
 g.fillStyle=base;g.fillRect(x,y,w,h);g.strokeStyle=ink;g.strokeRect(x,y,w,h);
 poly(q.opening,"#344952");
 if(l.kind==="cabinet"&&(l.open??0)>.08){g.fillStyle="#a1b0a7";g.fillRect(x+5,y+h*.48,w-10,4);g.fillRect(x+5,y+h*.78,w-10,4);}
 if(l.kind==="lid"){g.fillStyle=base;g.fillRect(x,y+h*.68,w,h*.32);}
 poly(q.front,panel);
 g.fillStyle="#d8c8a1";g.beginPath();g.ellipse(q.handle[0],q.handle[1],Math.min(13,w*.13),4,0,0,Math.PI*2);g.fill();
}

function applyMechanisms(beat,stage,actors,first,last){
 const events=[],managed=new Map();
 for(const c of [...(beat.mechanismCommands||[])].sort((a,b)=>(a.from??0)-(b.from??0))){
 const l=stage.layers.find(v=>v.id===c.id&&["mechanism","door"].includes(v.type));if(!l)throw Error("Unknown mechanism "+c.id);
 const start=first+(c.from??0),end=first+(c.to??last-first);
 if(!Number.isInteger(start)||!Number.isInteger(end)||start<first||end>last||end<=start||!Number.isFinite(c.open)||c.open<0||c.open>1)throw Error("Invalid mechanism command");
 let keys=managed.get(l.id);if(!keys){const prior=l.tracks?.open||[];if(prior.length>1)throw Error("Mechanism already animated "+c.id);keys=prior.length?[{...prior[0],ease:"hold"}]:[{f:first,v:l.open??0,ease:"hold"}];managed.set(l.id,keys);}if(start<keys.at(-1).f)throw Error("Overlapping mechanism commands "+c.id);const initial=keys.at(-1).v;if(start===keys.at(-1).f)keys[keys.length-1]={f:start,v:initial};else keys.push({f:start,v:initial});keys.push({f:end,v:c.open,ease:"hold"});l.tracks={...(l.tracks||{}),open:keys};
 if(c.actor){const a=actors.find(v=>v.id===c.actor),side=c.side||"right";if(!a||!["left","right"].includes(side))throw Error("Invalid mechanism actor");
 const from=Math.max(first,start-6),to=Math.min(last,end+6);if(a.contacts?.some(k=>k.side===side&&k.from<=to&&k.to>=from))throw Error("Mechanism hand contact overlaps");(a.contacts??=[]).push({side,target:l.id,from,to,fadeIn:start-from,fadeOut:to-end,grip:"grip"});}
 if(Math.abs(initial-c.open)>.001){events.push({type:"latch",frame:start,source:l.id},{type:"door",frame:Math.min(end,start+2),source:l.id});}
 }
 for(const l of stage.layers.filter(v=>v.type==="mechanism"))mechanismGeometry(l);
 return events;
}

function propTransform(l,actor,frame,hand){
 const w=l.w||0,h=l.h||0;let x=l.x||0,y=l.y||0,angle=(l.angle||0)*Math.PI/180,scale=1;
 if(actor&&l.side==="both"&&l.gripPoints){
 const {left,right}=l.gripPoints;
 if(![left,right].every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)))throw Error("Invalid grip points");
 const a=hand(actor,"left",frame),b=hand(actor,"right",frame);
 const p=[left[0]*w,left[1]*h],q=[right[0]*w,right[1]*h],localLength=Math.hypot(q[0]-p[0],q[1]-p[1]);if(localLength<.001)throw Error("Coincident grip points");
 const dx=b[0]-a[0],dy=b[1]-a[1];if(!l.rigidGrip&&Math.hypot(dx,dy)>.001)angle=Math.atan2(dy,dx)-Math.atan2(q[1]-p[1],q[0]-p[0]);
 const mx=(p[0]+q[0])/2,my=(p[1]+q[1])/2;
 x=(a[0]+b[0])/2-(mx*Math.cos(angle)-my*Math.sin(angle));y=(a[1]+b[1])/2-(mx*Math.sin(angle)+my*Math.cos(angle));
 }else if(actor){[x,y]=hand(actor,l.side||"right",frame);const anchor=l.gripAnchor||[0,0],ax=anchor[0]*w,ay=anchor[1]*h;x-=ax*Math.cos(angle)-ay*Math.sin(angle);y-=ax*Math.sin(angle)+ay*Math.cos(angle);}
 return {x,y,angle,scale};
}
export {mechanismGeometry,drawMechanism,applyMechanisms,propTransform};
