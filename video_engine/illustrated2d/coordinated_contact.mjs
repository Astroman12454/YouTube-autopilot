function gripOffsets(l){
 const angle=(l.angle||0)*Math.PI/180,rotate=([x,y])=>[x*l.w*Math.cos(angle)-y*l.h*Math.sin(angle),x*l.w*Math.sin(angle)+y*l.h*Math.cos(angle)];
 return Object.fromEntries(["left","right"].map(k=>[k,rotate(l.gripPoints[k])]));
}

function solveRigidGrip(l,a,f,bodyGeometry){
 const g=bodyGeometry(a,f),offset=gripOffsets(l),scale=a.scale??1;
 const add=(p,q)=>p.map((v,i)=>v+q[i]),sub=(p,q)=>p.map((v,i)=>v-q[i]),mean=(p,q)=>p.map((v,i)=>(v+q[i])/2),distance=(p,q)=>Math.hypot(...sub(p,q));
 // Both hands target a single rigid center. Project it into the intersection
 // of their reachable disks; preserve prop size and authored orientation.
 const centers=["left","right"].map(side=>sub(g.world(g.arms[side].start),offset[side])),radius=78.8*scale;
 let c=mean(sub(g.arms.left.world,offset.left),sub(g.arms.right.world,offset.right));
 const active=["left","right"].filter(side=>a[side+"WorldTarget"]&&(a[side+"ContactWeight"]??0)>.999);
 if(active.length)c=mean(sub(a[active[0]+"WorldTarget"],offset[active[0]]),sub(a[active.at(-1)+"WorldTarget"],offset[active.at(-1)]));
 if(distance(...centers)>2*radius)return null;
 for(let i=0;i<32;i++)for(const origin of centers){const d=distance(c,origin);if(d>radius)c=add(origin,sub(c,origin).map(x=>x*radius/d));}
 if(centers.some(o=>distance(c,o)>radius+.02))return null;
 return {center:c,left:add(c,offset.left),right:add(c,offset.right)};
}

function dynamicContactPoint(c,actor,others,f,bodyGeometry){
 const target=others.get(c.partner);if(!target)return null;
 const a=bodyGeometry(actor,f),b=bodyGeometry(target,f),x=a.world(a.arms[c.side].start),y=b.world(b.arms[c.partnerSide].start);
 if(c.kind==="shoulder_touch"||c.kind==="embrace")return y;
 return [(x[0]+y[0])/2,(x[1]+y[1])/2+(c.kind==="high_five"?-40:25)*Math.min(actor.scale??1,target.scale??1)];
}
export {gripOffsets,solveRigidGrip,dynamicContactPoint};
