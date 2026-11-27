// Material-specific environment animation in world coordinates, behind the cast.
const SURFACES={
 set_horror_bedroom:{glass:[[44,135,71,102],[122,135,71,102],[44,243,71,89],[122,243,71,89]],curtains:[[21,112,32,243,1]],lamp:[281,460,70,42]},
 set_horror_closet:{glass:[[44,135,71,102],[122,135,71,102],[44,243,71,89],[122,243,71,89]],curtains:[[21,112,32,243,1]]},
 set_horror_basement:{spill:[299,711,152,37]},
 set_horror_attic:{glass:[[207,350,80,91],[293,350,80,91],[207,447,80,78],[293,447,80,78]]},
 set_horror_hall:{spill:[289,652,118,43],clock:[511,128,22]},
 set_horror_porch:{glass:[[75,260,39,72],[119,260,38,72],[75,337,39,73],[119,337,38,73],[423,260,32,58],[461,260,33,58]],wetFloor:[0,773,576,251]},
 set_horror_entry:{spill:[290,652,111,31]},
 set_horror_study:{glass:[[357,162,73,88],[435,162,82,88],[357,256,73,94],[435,256,82,94]]},
 set_horror_living_room:{glass:[[344,148,91,117],[442,148,90,117],[344,271,91,103],[442,271,90,103]],curtains:[[526,131,34,249,1]],screen:[382,468,153,84]},
 set_horror_kitchen:{glass:[[417,157,56,151],[477,157,53,151]],steel:[15,485,546,25],drip:[143,455,480]},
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
 if(/\b(?:faucet|tap) (?:stops?|stopped) dripping\b|\b(?:no |without )dripping\b/i.test(t))out.drip=false;
 else if(/\b(?:faucet|tap) (?:drips?|dripped|is dripping|keeps dripping|starts dripping)\b/i.test(t)
    &&!/\b(?:might|could|imagines?|never|doesn't)\b/i.test(t))out.drip=true;
 return out;
}
function mergeSurfaceState(old={},next={}){
 if(next.disabled)return {...old,disabled:true};
 const state={...old,...next,disabled:false};
 for(const k of ['rain','trainMoving','screenOn','drip'])if(state[k]!==undefined&&typeof state[k]!=='boolean')throw Error('Invalid surface state '+k);
 if(state.wind!==undefined&&(!Number.isFinite(state.wind)||state.wind<0||state.wind>1))throw Error('Invalid wind strength');
 return state;
}
function rectClip(g,r,fn){g.save();g.beginPath();g.rect(...r);g.clip();fn(...r);g.restore();}
const DRIP_PERIOD=39,DRIP_LAND=13;
function surfaceDripEvents(asset,state,first,last){
 const drip=SURFACES[asset]?.drip;
 if(!drip||!state.drip||state.disabled)return [];
 const out=[],start=first+mod(DRIP_LAND-first,DRIP_PERIOD);
 for(let frame=start;frame<=last;frame+=DRIP_PERIOD){
  out.push({type:"rain_drop",frame,gain:.45,source:"kitchen_faucet",pan:(drip[0]-288)/360});
 }
 return out;
}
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
 if(profile.clock){
  const [x,y,r]=profile.clock;
  g.save();g.translate(x,y);
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6;
   g.fillStyle=i%3?"rgba(160,163,147,.35)":"rgba(191,189,167,.7)";
   g.beginPath();g.ellipse(Math.sin(a)*r*.82,-Math.cos(a)*r*.82,i%3?1:1.5,i%3?1:1.5,0,0,Math.PI*2);g.fill();
  }
  const needle=(fraction,len,color,width)=>{
   const a=fraction*Math.PI*2;g.beginPath();g.moveTo(0,0);g.lineTo(Math.sin(a)*r*len,-Math.cos(a)*r*len);
   g.lineWidth=width;g.strokeStyle=color;g.stroke();
  };
  needle(.87+t/43200,.47,"#807869",1.8);
  needle(.22+t/3600,.65,"#a9a28e",1.4);
  needle(.47+Math.floor(t)/60,.76,"#ad876f",1);
  g.restore();
 }
 if(profile.drip&&state.drip){
  const [x,y,basin]=profile.drip,phase=mod(f,DRIP_PERIOD);
  if(phase<DRIP_LAND){
   const u=phase/DRIP_LAND;
   g.fillStyle=`rgba(189,212,217,${.48*level})`;g.beginPath();
   g.ellipse(x,y+(basin-y)*u*u,1.3,2.3+u,0,0,Math.PI*2);g.fill();
  }else if(phase<DRIP_LAND+10){
   const u=(phase-DRIP_LAND)/10;
   g.strokeStyle=`rgba(174,201,208,${.50*level*(1-u)})`;g.lineWidth=1;g.beginPath();
   g.ellipse(x,basin,2+u*11,1+u*2.7,0,0,Math.PI*2);g.stroke();
  }
 }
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
// Coordinates are authored with each background. Animated material stays behind
// performers and shares the clip clock instead of restarting at editorial cuts.
function drawCatalogMotion(g,motion,frame,light=1){
 if(!motion)return;
 const {kind,amount}=motion,[x,y,w,h]=motion.bounds,t=frame/30;
 const alpha=amount*clamp(light,.20,1.2);
 rectClip(g,motion.bounds,()=>{
  if(kind==="curtain"){
   const wind=3+Math.sin(t*.83)*4;
   const cloth=g.createLinearGradient(x,y,x+w,y);
   cloth.addColorStop(0,"#425052");cloth.addColorStop(.40,"#72786d");
   cloth.addColorStop(.67,"#454a46");cloth.addColorStop(1,"#252f36");
   g.fillStyle=cloth;g.beginPath();g.moveTo(x+8,y);g.lineTo(x+w-9,y);
   g.bezierCurveTo(x+w-16,y+h*.23,x+w+wind,y+h*.65,x+w-4+wind,y+h);
   g.quadraticCurveTo(x+w*.5,y+h*.96,x+wind,y+h);
   g.bezierCurveTo(x+19+wind,y+h*.70,x-3,y+h*.33,x+8,y);g.closePath();g.fill();
   for(let i=1;i<5;i++){
    const px=x+i*w/6;g.strokeStyle=i%2?"rgba(161,168,154,.32)":"rgba(18,29,34,.40)";g.lineWidth=1.5;
    g.beginPath();g.moveTo(px,y);g.bezierCurveTo(px-6,y+h*.37,px+wind+5,y+h*.67,px+wind,y+h);g.stroke();
   }
   return;
  }
  if(kind==="fixture"||kind==="passing_light"){
   const x0=kind==="passing_light"?x+w*(.5+.69*Math.sin(t*.42)):x+w*.5;
   const pulse=kind==="fixture"?.58+.34*Math.sin(t*1.44)+.08*Math.sin(t*3.2):.55;
   const gr=g.createLinearGradient(x0-w*.4,y,x0+w*.4,y+h*.32);
   gr.addColorStop(0,"rgba(183,206,211,0)");
   gr.addColorStop(.5,`rgba(193,206,190,${alpha*pulse})`);
   gr.addColorStop(1,"rgba(183,206,211,0)");g.fillStyle=gr;
   if(kind==="passing_light"){
    const middle=x+w*.5,bar=y+h*.52;
    for(const [px,py,pw,ph] of [[x,y,w*.5-3,h*.52],[middle+4,y,w*.5-4,h*.52],[x,bar+6,w*.5-3,h*.48-6],[middle+4,bar+6,w*.5-4,h*.48-6]])g.fillRect(px,py,pw,ph);
   }else g.fillRect(x,y,w,h);
   return;
  }
  if(kind==="drum"){
   const cx=x+w*.5,cy=y+h*.5;
   for(let i=0;i<3;i++){
    const u=t*1.55+i*Math.PI*2/3;
    g.beginPath();g.ellipse(cx+Math.cos(u)*w*.20,cy+Math.sin(u)*h*.22,w*.13,h*.09,u,0,Math.PI*2);
    g.fillStyle=`rgba(133,159,166,${alpha*(.38+i*.13)})`;g.fill();
   }
   return;
  }
  if(kind==="water"){
   for(let i=0;i<17;i++){
    const v=mod(hash(i+1)+t*.12,1),u=mod(hash(i+31)+t*(.022+hash(i+47)*.022),1),px=x+u*w,py=y+v*h;
    g.strokeStyle=`rgba(163,194,198,${alpha*Math.sin(Math.PI*v)**2})`;g.lineWidth=.8;
    g.beginPath();g.moveTo(px,py);g.quadraticCurveTo(px+w*.024,py-1,px+w*.064,py);g.stroke();
   }
   return;
  }
  if(kind==="steam"||kind==="fog"){
   for(let i=0;i<6;i++){
    const u=mod(t*(kind==="steam"?.20:.049)+i*.161,1);
    const cx=kind==="steam"?x+w*(.4+Math.sin(t*.49+i)*.16):x+w*(-.2+1.4*u);
    const cy=kind==="steam"?y+h*(.93-u*.86):y+h*(.31+hash(i)*.47);
    g.save();g.translate(cx,cy);g.scale(kind==="steam"?w*(.15+u*.36):w*.43,h*(.10+u*.08));
    const glow=g.createRadialGradient(0,0,0,0,0,1);
    glow.addColorStop(0,`rgba(171,190,191,${alpha*Math.sin(Math.PI*u)**2*.48})`);
    glow.addColorStop(1,"rgba(171,190,191,0)");g.fillStyle=glow;g.fillRect(-1,-1,2,2);g.restore();
   }
   return;
  }
  for(let i=0;i<22;i++){
   const u=mod(t*(.07+hash(i)*.11)+hash(i+90),1),px=x+w*hash(i+5)+Math.sin(t*.78+i)*w*.054;
   const py=y+h*(kind==="embers"?1-u:u),opacity=alpha*Math.sin(Math.PI*u)**2;
   g.fillStyle=kind==="embers"?`rgba(235,153,91,${opacity})`:`rgba(197,206,190,${opacity*.68})`;
   g.beginPath();g.ellipse(px,py,.7+hash(i+16)*1.15,.6+hash(i+25)*.95,0,0,Math.PI*2);g.fill();
  }
 });
}
export {SURFACES,surfaceState,mergeSurfaceState,drawSurfaceLife,surfaceReflection,surfaceDripEvents,drawCatalogMotion};
