// Material-specific environment animation in world coordinates, behind the cast.
const SURFACES={
 set_horror_bedroom:{glass:[[44,135,71,102],[122,135,71,102],[44,243,71,89],[122,243,71,89]],curtains:[[21,112,32,243,1]],lamp:[281,460,70,42]},
 set_horror_closet:{glass:[[44,135,71,102],[122,135,71,102],[44,243,71,89],[122,243,71,89]],curtains:[[21,112,32,243,1]]},
 set_horror_basement:{spill:[299,711,152,37]},
 set_horror_attic:{glass:[[207,350,80,91],[293,350,80,91],[207,447,80,78],[293,447,80,78]]},
 set_horror_hall:{spill:[289,652,118,43]},
 set_horror_entry:{spill:[290,652,111,31]},
 set_horror_study:{glass:[[357,162,73,88],[435,162,82,88],[357,256,73,94],[435,256,82,94]]},
 set_horror_living_room:{glass:[[344,148,91,117],[442,148,90,117],[344,271,91,103],[442,271,90,103]],screen:[382,468,153,84]},
 set_horror_kitchen:{glass:[[417,157,56,151],[477,157,53,151]],steel:[15,485,546,25]},
 set_horror_bathroom:{glass:[],mirror:[303,203,224,387],steel:[293,603,248,30]},
 set_horror_train:{glass:[[38,222,67,156],[119,222,56,156],[401,222,67,156],[472,222,66,156],[220,215,57,175],[299,215,57,175]],train:true},
 set_horror_train_dark:{glass:[[38,222,67,156],[119,222,56,156],[401,222,67,156],[472,222,66,156],[220,215,57,175],[299,215,57,175]],train:true},
 set_horror_street:{wetFloor:[0,705,576,319]}
};
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mod=(v,m)=>((v%m)+m)%m;
const hash=i=>{const x=Math.sin(i*127.1+73.7)*43758.5453;return x-Math.floor(x)};
function surfaceState(line){
 if(line.surfaceMotion===false)return {disabled:true};
 if(line.surfaceMotion&&typeof line.surfaceMotion==='object')return {...line.surfaceMotion};
 const t=line.text||'',out={};
 if(/\b(?:no rain|not raining|without rain)\b/i.test(t))out.rain=false;
 if(/\b(?:rain stops|rain stopped|stops raining|stopped raining)\b/i.test(t))out.rain=false;
 else if(out.rain!==false&&/\b(?:rain|raining|raindrops|downpour)\b/i.test(t)&&! /\b(?:never rains|imagines? rain|might rain|could rain|will rain)\b/i.test(t))out.rain=true;
 if(/\b(?:wind (?:stops|stopped|dies down|died down)|no wind|without wind)\b/i.test(t))out.wind=0;
 else if(/\b(?:wind|breeze|draught|draft)\b/i.test(t))out.wind=.8;
 if(/\b(?:train|carriage) (?:stops?|stopped|comes? to a stop|came to a stop)\b/i.test(t))out.trainMoving=false;
 else if(/\b(?:train|carriage) (?:moves?|moved|pulls? away|pulled away|speeds? up|sped up|rolls?|rolled)\b/i.test(t))out.trainMoving=true;
 if(/\b(?:tv|television) (?:turns?|turned|switches?|switched) off\b/i.test(t))out.screenOn=false;
 else if(/\b(?:tv|television) (?:turns?|turned|switches?|switched) on\b/i.test(t))out.screenOn=true;
 return out;
}
function mergeSurfaceState(old={},next={}){
 if(next.disabled)return {...old,disabled:true};
 const state={...old,...next,disabled:false};
 for(const k of ['rain','trainMoving','screenOn'])if(state[k]!==undefined&&typeof state[k]!=='boolean')throw Error('Invalid surface state '+k);
 if(state.wind!==undefined&&(!Number.isFinite(state.wind)||state.wind<0||state.wind>1))throw Error('Invalid wind strength');
 return state;
}
function rectClip(g,r,fn){g.save();g.beginPath();g.rect(...r);g.clip();fn(...r);g.restore();}
function drawSurfaceLife(g,asset,f,state={},lightLevel=1){
 const profile=SURFACES[asset];if(!profile||state.disabled||!Number.isFinite(f))return;
 const t=f/30,level=clamp(lightLevel,.05,1.2);
 g.save();
 // Moving outside lights, droplets and specular glints are clipped to each pane.
 for(const [i,r] of (profile.glass||[]).entries())rectClip(g,r,(x,y,w,h)=>{
  if(profile.train&&state.trainMoving){for(let j=0;j<5;j++){const pos=mod(t*96+j*91+i*17,460)-120,gr=g.createLinearGradient(x+pos-16,y,x+pos+28,y);gr.addColorStop(0,'rgba(170,195,205,0)');gr.addColorStop(.45,'rgba(170,195,205,.19)');gr.addColorStop(1,'rgba(170,195,205,0)');g.fillStyle=gr;g.fillRect(x+pos-16,y+5,44,h-10);}}
  if(state.rain){for(let j=0;j<13;j++){const u=hash(i*21+j),px=x+u*w,py=y+mod(t*(13+hash(j+50)*34)+hash(j+71)*h,h);const len=4+hash(j+23)*16;g.strokeStyle='rgba(153,186,201,.25)';g.lineWidth=.7;g.beginPath();g.moveTo(px,py);g.quadraticCurveTo(px+.7,py+len*.55,px-.3,py+len);g.stroke();g.fillStyle='rgba(191,212,218,.27)';g.beginPath();g.ellipse(px-.3,py+len,.8,1.8,0,0,Math.PI*2);g.fill();}}
  const u=(1+Math.sin(t*.43+i*.65))/2,cx=x+w*(.1+.8*u),gr=g.createLinearGradient(cx-w*.32,y,cx+w*.3,y+h*.15);gr.addColorStop(0,'rgba(155,185,195,0)');gr.addColorStop(.5,'rgba(155,185,195,'+(.055*level)+')');gr.addColorStop(1,'rgba(155,185,195,0)');g.fillStyle=gr;g.fillRect(x,y,w,h);
 });
 if(profile.spill){
  const [x,y,rx,ry]=profile.spill,variation=.88+.12*Math.sin(t*.71);
  g.save();g.translate(x,y);g.scale(rx,ry);
  const falloff=g.createRadialGradient(0,0,0,0,0,1);
  falloff.addColorStop(0,`rgba(226,182,126,${.16*level*variation})`);
  falloff.addColorStop(.45,`rgba(196,157,112,${.075*level*variation})`);
  falloff.addColorStop(1,'rgba(168,119,89,0)');
  g.fillStyle=falloff;g.fillRect(-1,-1,2,2);g.restore();
 }
 // Curtains are drawn with a fixed rail and progressively displaced folds, not rigid translation.
 for(const [i,[x,y,w,h,side]] of (profile.curtains||[]).entries()){
  const amp=state.wind===undefined?1.5:state.wind*12,sway=(u)=>side*amp*u*u*Math.sin(t*1.15+i*1.7+u*1.5);
  const top=x,bottom=x+sway(1),gr=g.createLinearGradient(x,y,x+w,y);gr.addColorStop(0,'#201e25');gr.addColorStop(.38,'#514851');gr.addColorStop(.62,'#332b35');gr.addColorStop(1,'#1a1b22');
  g.beginPath();g.moveTo(top,y);g.lineTo(top+w,y);g.bezierCurveTo(top+w+sway(.35),y+h*.32,top+w+sway(.75),y+h*.72,bottom+w,y+h);g.quadraticCurveTo(bottom+w*.5,y+h+3,bottom,y+h);g.bezierCurveTo(top+sway(.75),y+h*.72,top+sway(.35),y+h*.32,top,y);g.closePath();g.fillStyle=gr;g.fill();
  for(let k=1;k<5;k++){const px=x+w*k/5;g.beginPath();g.moveTo(px,y+2);g.bezierCurveTo(px+sway(.35),y+h*.32,px+sway(.75),y+h*.72,px+sway(1),y+h-2);g.strokeStyle=k%2?'rgba(144,158,155,.20)':'rgba(10,18,22,.39)';g.lineWidth=k%2?1.3:2;g.stroke();}
 }
 if(profile.screen&&state.screenOn)rectClip(g,profile.screen,(x,y,w,h)=>{const gr=g.createLinearGradient(x,y,x+w,y+h);gr.addColorStop(0,'#334d58');gr.addColorStop(1,'#1b323f');g.fillStyle=gr;g.fillRect(x,y,w,h);g.fillStyle='rgba(145,181,194,.16)';g.fillRect(x+w*.08,y+h*.12,w*.84,h*.12);for(let i=0;i<4;i++)g.fillRect(x+w*.1,y+h*(.37+i*.14),w*(.64-.05*i),h*.035);});
 if(profile.steel)rectClip(g,profile.steel,(x,y,w,h)=>{const cx=x+w*(.5+.18*Math.sin(t*.37)),gr=g.createLinearGradient(cx-w*.22,y,cx+w*.22,y);gr.addColorStop(0,'rgba(195,209,206,0)');gr.addColorStop(.5,'rgba(195,209,206,.11)');gr.addColorStop(1,'rgba(195,209,206,0)');g.fillStyle=gr;g.fillRect(x,y,w,h);});
 if(profile.wetFloor&&state.rain)rectClip(g,profile.wetFloor,(x,y,w,h)=>{for(let i=0;i<12;i++){const u=mod(t*.35+hash(i),1),cx=x+hash(i+31)*w,cy=y+hash(i+41)*h,r=4+u*20;g.strokeStyle='rgba(161,186,198,'+((1-u)*.14)+')';g.lineWidth=.8;g.beginPath();g.ellipse(cx,cy,r,r*.22,0,0,Math.PI*2);g.stroke();}});
 g.restore();
}
function surfaceReflection(asset,state={}){
 if(state.disabled)return null;
 if(asset==='set_horror_bathroom')return {rect:[0,650,576,374],opacity:.08,compression:.24};
 if(asset==='set_horror_street'&&state.rain)return {rect:[0,705,576,319],opacity:.15,compression:.30};
 return null;
}
export {SURFACES,surfaceState,mergeSurfaceState,drawSurfaceLife,surfaceReflection};
