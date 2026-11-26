const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const isPoint=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
const isColor=c=>typeof c==="string"&&/^#[0-9a-f]{6}$/i.test(c);
function compileAtmosphere(spec,first,last){
 if(!spec)return null;
 const n=last-first+1,number=(v,def,min,max)=>{v=v??def;if(!Number.isFinite(v)||v<min||v>max)throw Error("Invalid atmosphere value");return v;};
 const effects=(spec.effects||[]).map((q,i)=>{
 if(!["fog","smoke","dust","embers","beam"].includes(q.kind))throw Error("Unknown atmosphere effect");
 const color=q.color||({fog:"#b8c9d0",smoke:"#a3a9ac",dust:"#d7cdb3",embers:"#e8ae6e",beam:"#f4e3b6"}[q.kind]);
 if(!isColor(color))throw Error("Invalid atmosphere color");
 const from=q.from??0,to=q.to??n-1;
 if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to>=n||from>to)throw Error("Atmosphere outside beat");
 const origin=q.origin||[288,720],target=q.target||[470,760];if(!isPoint(origin)||!isPoint(target))throw Error("Invalid effect origin");
 const front=q.front===true,opacity=number(q.opacity,.16,0,front?.32:.65);
 return {id:"cinematic_fx_"+i,type:"cinematic_fx",kind:q.kind,color,from:first+from,to:first+to,depth:front?7:-5,x:origin[0],y:origin[1],target,opacity,count:Math.round(number(q.count,q.kind==="fog"?8:18,1,64)),radius:number(q.radius,110,6,320),speed:number(q.speed,1,.05,5),seed:Math.round(number(q.seed,i+1,0,99999))};
 });
 if(effects.length>8)throw Error("Too many atmosphere layers");
 const lights=(spec.lights||[]).map(q=>{if(!Number.isInteger(q.frame)||q.frame<0||q.frame>=n||!isColor(q.color)||!isPoint(q.source))throw Error("Invalid light cue");return {f:first+q.frame,color:q.color,source:q.source,strength:number(q.strength,.2,0,.55),radius:number(q.radius,260,50,900)};});
 if(lights.some((q,i)=>i&&q.f<=lights[i-1].f))throw Error("Light cues must be sorted");
 let reflection=null;if(spec.reflection){const q=spec.reflection,rect=q.rect;
 if(!Array.isArray(rect)||rect.length!==4||!rect.every(Number.isFinite)||rect[2]<=0||rect[3]<=0||rect[0]<0||rect[1]<0||rect[0]+rect[2]>576||rect[1]+rect[3]>1024)throw Error("Invalid reflective surface");
 reflection={rect,opacity:number(q.opacity,.18,0,.35),compression:number(q.compression,.35,.12,.65)};
 }
 return {effects,lights,reflection};
}

function sampleLight(base,cues,f,blendColor){
 if(!base||!cues?.length)return base;
 let a=cues[0],b=a;if(f>=cues.at(-1).f)a=b=cues.at(-1);else if(f>a.f){const i=cues.findIndex(q=>q.f>f);a=cues[i-1];b=cues[i];}
 const t=a===b?0:clamp((f-a.f)/(b.f-a.f),0,1),u=t*t*(3-2*t),mix=(x,y)=>x+(y-x)*u;
 const source=a.source.map((v,i)=>mix(v,b.source[i])),strength=mix(a.strength,b.strength);
 return {...base,key:blendColor(a.color,b.color,u),strength,shadowSource:source,direction:source[0]<288?-1:1,shadowStrength:Math.min(.33,.08+strength*.4),dynamicLight:{source,strength,radius:mix(a.radius,b.radius)}};
}

function localLight(light,actor){
 if(!light)return light;
 const q=light.dynamicLight;
 let result=light;
 if(q){
  const d=Math.hypot(actor.x-q.source[0],actor.y-q.source[1]),attenuation=1/(1+(d/q.radius)**2);
  result={...light,strength:q.strength*attenuation,direction:q.source[0]<actor.x?-1:1};
 }
 const emitter=light.emitter;
 if(!emitter)return result;
 const dx=actor.x-emitter.source[0],dy=actor.y-emitter.source[1],dist=Math.hypot(dx,dy);
 let contribution=.26*emitter.level/(1+(dist/emitter.radius)**2);
 if(emitter.target&&dist>12){
  const vx=emitter.target[0]-emitter.source[0],vy=emitter.target[1]-emitter.source[1];
  const alignment=(dx*vx+dy*vy)/(dist*Math.hypot(vx,vy));
  contribution*=clamp((alignment-.88)/.12,0,1);
 }
 if(contribution<.025)return result;
 return {...result,key:emitter.color,strength:Math.min(.55,(result.strength??.15)+contribution),
         direction:emitter.source[0]<actor.x?-1:1};
}

function rgba(hex,a){return "rgba("+[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)).join(",")+","+clamp(a,0,1)+")";}

function drawCinematicFX(g,l,f){
 const t=(f-l.from)/30*l.speed,random=i=>{const n=Math.sin(i*127.1+l.seed*71.7)*43758.5453;return n-Math.floor(n);},mod=(x,m)=>((x%m)+m)%m;
 g.save();
 if(l.kind==="beam"){const [tx,ty]=l.target,dx=tx-l.x,dy=ty-l.y,len=Math.hypot(dx,dy)||1,nx=-dy/len*l.radius,ny=dx/len*l.radius;const grad=g.createLinearGradient(l.x,l.y,tx,ty);grad.addColorStop(0,rgba(l.color,.9));grad.addColorStop(1,rgba(l.color,0));g.fillStyle=grad;g.beginPath();g.moveTo(l.x,l.y);g.lineTo(tx+nx,ty+ny);g.lineTo(tx-nx,ty-ny);g.closePath();g.fill();}
 else for(let i=0;i<l.count;i++){
 let x,y,r,alpha;
 if(l.kind==="fog"){const life=mod(random(i)*8+t*.28,8)/8;x=mod(l.x+random(i+100)*850+t*19,850)-137;y=l.y+(random(i+200)-.5)*l.radius*.85;r=l.radius*(.6+random(i+300)*.8);alpha=.22*Math.sin(Math.PI*life);}
 else if(l.kind==="smoke"){const u=mod(random(i)*3+t*.6,3)/3;x=l.x+Math.sin(i+u*4)*l.radius*.44*u;y=l.y-u*l.radius*2.4;r=l.radius*(.13+.65*u);alpha=.23*Math.sin(Math.PI*u);}
 else{const u=mod(random(i)*5+t*.45,5)/5;x=mod(l.x+random(i+100)*576+t*(l.kind==="embers"?14:8),616)-20;y=l.y-random(i+200)*l.radius*2-u*l.radius;r=(l.kind==="embers"?2.1:1.1)*(1+random(i+300));alpha=.75*Math.sin(Math.PI*u);}
 if(l.kind==="fog"||l.kind==="smoke"){const grad=g.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,rgba(l.color,alpha));grad.addColorStop(1,rgba(l.color,0));g.fillStyle=grad;g.fillRect(x-r,y-r,r*2,r*2);}
 else{g.fillStyle=rgba(l.color,alpha);g.beginPath();g.ellipse(x,y,r,r,0,0,Math.PI*2);g.fill();}
 }
 g.restore();
}

function drawFloorReflections(g,spec,actors,frame,bodyGeometry,draw){
 if(!spec)return;const [x,y,w,h]=spec.rect;
 for(const a of actors){if(!a.masterBody||a.groundShadow===false)continue;
 const b=bodyGeometry(a,frame),ground=Math.max(...Object.values(b.legs).map(v=>v.world[1]))+7*(a.scale??1);
 if(ground<y||ground>y+h||a.x<x-80||a.x>x+w+80)continue;
 g.save();g.beginPath();g.rect(x,Math.max(y,ground),w,Math.max(0,y+h-Math.max(y,ground)));g.clip();g.globalAlpha*=spec.opacity;
 g.translate(0,ground);g.scale(1,-spec.compression);g.translate(0,-ground);draw({...a,groundShadow:false});g.restore();
 }
}
export {compileAtmosphere,sampleLight,localLight,drawCinematicFX,drawFloorReflections};
