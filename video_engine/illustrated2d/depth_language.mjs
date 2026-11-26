function sceneDepth(layers,posed,settings={}){
 const actorDepth=a=>(a.depth??0)+(settings.sortActors||a.depthByFoot?(a.y+(a.scale??1)*201)/1024*.8:0);
 const depth=l=>{if(l.type==="actor")return actorDepth(posed.get(l.id)||l);if(settings.attachProps&&l.type==="prop"&&l.holder&&posed.has(l.holder))return actorDepth(posed.get(l.holder));if(settings.groundSort&&Number.isFinite(l.groundY))return (l.depth??0)+Math.max(0,Math.min(1,l.groundY/1024))*.8;return l.depth??0;};
 const sub=l=>settings.attachProps&&l.type==="prop"&&l.holder&&posed.has(l.holder)?1:0;
 return [...layers].sort((a,b)=>depth(a)-depth(b)||sub(a)-sub(b));
}

function shadowGeometry(actor,lighting,bodyGeometry,frame){
 const b=bodyGeometry(actor,frame),feet=Object.values(b.legs).map(v=>v.world),ground=Math.max(...feet.map(p=>p[1]))+7*(actor.scale??1),x=(feet[0][0]+feet[1][0])/2;
 const head=b.world(b.head),height=Math.max(12,ground-head[1]),s=actor.scale??1,point=lighting?.shadowSource;
 const dx=Array.isArray(point)?x-point[0]:-(lighting?.direction??-1)*140,dy=Array.isArray(point)?ground-point[1]:280,len=Math.hypot(dx,dy)||1,reach=Math.min(110*s,height*.34),vx=dx/len*reach,vy=dy/len*reach*.29;
 return {x,ground,feet,head,height,end:[x+vx,ground+vy],radius:Math.max(16,28*s+Math.abs(feet[0][0]-feet[1][0])*.24),angle:Math.atan2(vy,vx),length:Math.hypot(vx,vy),strength:Math.max(0,Math.min(.4,lighting?.shadowStrength??.17))};
}

function drawGroundShadow(g,q){
 if(!q.strength)return;
 const ellipse=(x,y,rx,ry,strength)=>{g.save();g.translate(x,y);g.scale(rx,ry);const grad=g.createRadialGradient(0,0,0,0,0,1);grad.addColorStop(0,`rgba(18,24,30,${strength})`);grad.addColorStop(.52,`rgba(18,24,30,${strength*.74})`);grad.addColorStop(1,"rgba(18,24,30,0)");g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore();};
 g.save();g.translate(q.x,q.ground);g.rotate(q.angle);ellipse(q.length*.5,0,q.radius+q.length*.5,Math.max(5,q.radius*.25),q.strength);g.restore();
 for(const p of q.feet)if(q.ground-p[1]<=16){const contact=Math.max(0,1-(q.ground-p[1]-5)/13);ellipse(p[0],p[1]+5,q.radius*.46,5.5,Math.min(.32,q.strength*1.35)*contact);ellipse(p[0],p[1]+6,q.radius*.28,2.6,Math.min(.38,q.strength*1.65)*contact);}
}

function applyOcclusion(g,l,masks){
 const selected=masks?.[l.id];if(!Array.isArray(selected)||!selected.length)return;
 for(const poly of selected){if(!Array.isArray(poly)||poly.length<3||poly.some(p=>!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite)))throw Error("Invalid occlusion polygon "+l.id);g.beginPath();g.rect(-4096,-4096,8192,8192);poly.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.clip("evenodd");}
}

function focusBlur(layer,posed,focus,zoom=1){
 if(!focus||["light","weather","text","counter"].includes(layer.type))return 0;
 const id=layer.holder||layer.source||layer.id;if(id===focus.subject||focus.subjects?.includes(id))return 0;
 const subject=posed.get(focus.subject),a=posed.get(id),y=subject?subject.y+(subject.scale??1)*201:focus.groundY??700;
 const z=a?a.y+(a.scale??1)*201:layer.groundY??(layer.id==="background"?y-180:(layer.y??y)+(layer.h??0));
 return Math.min(10,Math.max(0,Math.abs(z-y)-(focus.range??75))/180*Math.max(0,Math.min(8,focus.strength??3))*Math.max(1,Math.min(2,zoom)));
}

function perspectiveTracks(actor,spec,first,last,at){
 if(!spec||!actor.tracks?.y?.length||!actor.tracks?.x?.length||actor.gait||actor.move?.route)return actor;
 const {nearY=850,farY=500,nearScale=1.35,farScale=.85}=spec;
 if(![nearY,farY,nearScale,farScale].every(Number.isFinite)||nearY<=farY||nearScale<farScale||farScale<=0)throw Error("Invalid perspective range");
 const scaleAt=y=>farScale+(nearScale-farScale)*Math.max(0,Math.min(1,(y-farY)/(nearY-farY)));
 const base=actor.scale??1,initial=at(actor,first),reference=scaleAt(initial.y+201*base),tracks={...actor.tracks};
 const samples=Array.from({length:last-first+1},(_,i)=>{const f=first+i,p=at(actor,f),foot=p.y+201*base,scale=base*scaleAt(foot)/reference;return {f,scale,y:foot-201*scale};});
 for(const k of ["scale","y"])tracks[k]=samples.map(p=>({f:p.f,v:p[k],ease:"linear"}));return {...actor,tracks};
}
export {sceneDepth,shadowGeometry,drawGroundShadow,applyOcclusion,focusBlur,perspectiveTracks};
