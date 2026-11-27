// Practical light choreography, sampled deterministically on the measured frame clock.
// Levels are relative illumination; avoid rapid strobing or repeated full-screen flashes.
const PRACTICAL_MOTIONS={
 light_flicker:{level:[[0,1],[.18,1],[.29,.43],[.43,.95],[.62,.58],[.77,1],[1,1]],minFrames:60},
 light_blackout:{level:[[0,1],[.28,1],[.42,.09],[1,.09]],minFrames:30,persist:.09},
 light_restore:{level:[[0,.09],[.18,.09],[.47,1],[1,1]],minFrames:30,persist:1},
 light_dim:{level:[[0,1],[.25,1],[1,.45]],persist:.45},
 light_brighten:{level:[[0,.45],[.2,.45],[1,1]],persist:1},
 light_fail:{level:[[0,1],[.24,.92],[.54,.45],[.76,.15],[1,.08]],persist:.08},
 unstable_fluorescent:{level:[[0,.94],[.25,.70],[.5,.94],[.75,.76],[1,.94]],minFrames:60},
 passing_headlights:{level:[[0,.75],[.3,1.16],[.65,1.16],[1,.75]],source:[[0,[-80,380]],[1,[656,380]]],color:"#d5be9a",radius:360},
 searchlight_sweep:{level:[[0,.65],[.28,1.10],[.72,1.10],[1,.65]],source:[[0,[-100,220]],[1,[676,480]]],radius:220},
 flashlight_search:{level:[[0,.55],[.22,.85],[.65,1.08],[1,.6]],source:[[0,[90,450]],[.5,[288,300]],[1,[486,430]]],radius:155},
 phone_glow:{level:[[0,.64],[.28,.93],[.82,.93],[1,.64]],source:[[0,[288,570]],[1,[288,570]]],color:"#91c6e0",radius:145},
 tv_glow:{level:[[0,.78],[.25,.94],[.5,.82],[.75,.98],[1,.80]],source:[[0,[510,390]],[1,[510,390]]],color:"#7cadd0",radius:300,minFrames:60},
 emergency_glow:{level:[[0,.72],[.38,1.05],[.7,.76],[1,.72]],source:[[0,[288,135]],[1,[288,135]]],color:"#a0605c",radius:360,minFrames:60},
 door_light:{level:[[0,.58],[.22,.60],[.82,1.08],[1,1.08]],source:[[0,[440,400]],[1,[440,400]]],color:"#cfb78b",radius:230},
 moon_cloud:{level:[[0,.85],[.3,.56],[.7,.56],[1,.85]],color:"#a0bfd1",radius:460},
 distant_lightning:{level:[[0,.75],[.42,.75],[.55,1.18],[.77,.75],[1,.75]],color:"#bccbd9",radius:520,minFrames:45},
 power_surge:{level:[[0,.75],[.25,1.12],[.5,.8],[.75,.94],[1,.85]],minFrames:60},
 candle_flutter:{level:[[0,.82],[.3,.92],[.55,.78],[.8,.9],[1,.82]],color:"#d4ab75",radius:180,minFrames:60},
 window_pulse:{level:[[0,.76],[.4,1.03],[.65,1.03],[1,.76]],source:[[0,[110,250]],[1,[110,250]]],color:"#a5c2cd",radius:300},
 shadow_pass:{level:[[0,1],[.24,.9],[.48,.51],[.72,.91],[1,1]],source:[[0,[80,220]],[1,[500,220]]],radius:420}
};
const RULES=[
 ["light_blackout",/\b(?:lights? (?:go|goes|went) out|power (?:cuts?|cut) out|lights? (?:shut|switch|switched|turn|turned) off)\b/i],
 ["light_restore",/\b(?:lights? (?:return|returns|returned|come back|came back|turn on|turned on)|power (?:returns|returned))\b/i],
 ["light_flicker",/\b(?:lights?|bulbs?|lamp) (?:flickers?|flickered|flickering|blinks?|blinked)\b/i],
 ["unstable_fluorescent",/\bfluorescent (?:tube|light) (?:buzzes?|buzzed|wavers?|wavered)\b/i],
 ["light_dim",/\b(?:lights?|lamp) (?:dims?|dimmed|dimming)\b/i],
 ["light_fail",/\b(?:bulb|light) (?:dies|died|fails|failed)\b/i],
 ["passing_headlights",/\bheadlights? (?:sweep|swept|pass|passed)\b/i],
 ["flashlight_search",/\b(?:flashlight|torch) (?:sweeps?|swept|moves?|moved)\b/i],
 ["phone_glow",/\b(?:phone|screen) (?:lights?|lit) up\b/i],
 ["distant_lightning",/\blightning (?:flashes?|flashed)\b/i],
 ["shadow_pass",/\b(?:a|the) shadow (?:passes|passed|moves|moved)\b/i]
];
function inferPractical(line){
 if(line.practicalMotion===false)return null;
 if(typeof line.practicalMotion==="string")return {kind:line.practicalMotion};
 if(line.practicalMotion)return line.practicalMotion;
 const t=line.text||"";if(/\b(?:never|didn't|doesn't|don't|cannot|can't|without|imagines?)\b/i.test(t))return null;
 const matches=RULES.filter(([,re])=>re.test(t));
 return matches.length===1?{kind:matches[0][0]}:null;
}
const fixtureKinds=new Set(["light_flicker","unstable_fluorescent","light_restore","light_fail","light_blackout","held_light"]);
function atStageFixture(spec,stage){
 return !spec||spec.source||spec.sourceProp||!stage.practicalFixture||!fixtureKinds.has(spec.kind)
  ?spec:{...spec,source:stage.practicalFixture,fixture:true};
}
function compilePractical(spec,first,last,previous=1){
 const p=spec&&PRACTICAL_MOTIONS[spec.kind];if(spec&&!p)throw Error("Unknown practical motion "+spec.kind);
 if(!p)return {motion:previous<.999?{kind:"held_light",first,last,level:[[0,previous],[1,previous]]}:null,next:previous};
 const n=last-first+1,level=p.level.map(([f,v])=>[f,v]);
 if(previous!==1&&spec.kind!=="light_restore"&&spec.kind!=="light_brighten")for(const k of level)k[1]=Math.min(k[1],previous);
 // Short shots get a single smooth dip rather than repeated flicker.
 const safe=p.minFrames&&n<p.minFrames?[[0,level[0][1]],[.5,Math.min(...level.map(k=>k[1]))],[1,level.at(-1)[1]]]:level;
 const motion={kind:spec.kind,first,last,level:safe,fixture:spec.fixture,sourceProp:spec.sourceProp,source:spec.source?[[0,spec.source],[1,spec.source]]:p.source,color:p.color,radius:spec.radius||p.radius,aim:spec.aim,reach:spec.reach};
 return {motion,next:p.persist===undefined?previous:p.persist};
}
function practicalSwitchFrame(motion){
 if(!motion||!["light_blackout","light_restore","light_fail","light_flicker","unstable_fluorescent"].includes(motion.kind))return null;
 // Align the cue to the midpoint of the first visible change in exposure.
 for(let i=1;i<motion.level.length;i++){
  const [t0,v0]=motion.level[i-1],[t1,v1]=motion.level[i];
  if(Math.abs(v1-v0)>=.05)return motion.first+Math.round((motion.last-motion.first)*(t0+t1)*.5);
 }
 return null;
}
function sampleKeys(keys,u){if(!keys)return null;if(u<=keys[0][0])return keys[0][1];if(u>=keys.at(-1)[0])return keys.at(-1)[1];const j=keys.findIndex(k=>k[0]>u),a=keys[j-1],b=keys[j];let t=(u-a[0])/(b[0]-a[0]);t=t*t*(3-2*t);return Array.isArray(a[1])?a[1].map((v,i)=>v+(b[1][i]-v)*t):a[1]+(b[1]-a[1])*t;}
function samplePractical(m,f,lighting,resolveProp){
 if(!m)return null;const u=Math.max(0,Math.min(1,(f-m.first)/Math.max(1,m.last-m.first)));
 const level=sampleKeys(m.level,u),radius=m.radius||lighting?.dynamicLight?.radius||380;
 const color=m.color||lighting?.key||"#a5b9c1";
 if(m.sourceProp){
  const prop=resolveProp?.(m.sourceProp);
  if(!prop)return null;
  const directional=m.kind==="flashlight_search",axis=[Math.sin(prop.angle),-Math.cos(prop.angle)];
  const source=directional?[prop.x+axis[0]*prop.h*.46,prop.y+axis[1]*prop.h*.46]:[prop.x,prop.y];
  const aim=m.aim?sampleKeys(m.aim,u):null;
  const dx=aim?.[0]-source[0],dy=aim?.[1]-source[1],len=Math.hypot(dx,dy);
  const direction=len>1?[dx/len,dy/len]:axis;
  const target=directional?source.map((v,i)=>v+direction[i]*(m.reach??radius*2.4)):null;
  return {source,level,radius,color,target,localized:true,bounded:directional&&Number.isFinite(m.reach)};
 }
 const source=sampleKeys(m.source,u)||lighting?.shadowSource||[288,160];
 return {level,source,radius,color,fixture:m.fixture,kind:m.kind};
}
function beamExposure(point,emitter){
 if(!emitter?.target)return 0;
 const [x,y]=emitter.source,[tx,ty]=emitter.target,dx=tx-x,dy=ty-y;
 const length=Math.hypot(dx,dy);
 if(length<1)return 0;
 const progress=((point[0]-x)*dx+(point[1]-y)*dy)/(length*length);
 if(progress<0||progress>1)return 0;
 const cross=Math.abs((point[0]-x)*dy-(point[1]-y)*dx)/length;
 const width=8+progress*emitter.radius*.56;
 const edge=Math.max(0,1-cross/width),end=Math.min(1,(1-progress)*6);
 return Math.min(1,edge*edge*end*emitter.level*1.65);
}
function practicalLightingState(base,q){if(!base||!q)return base;const level=q.level;if(q.localized)return {...base,emitter:q};return {...base,key:q.color,strength:Math.max(.01,(base.strength??.23)*level),ambient:(base.ambient??.05)*level,shadowSource:q.source,shadowStrength:(base.shadowStrength??.25)*level,dynamicLight:{source:q.source,strength:Math.max(.01,(base.strength??.23)*level),radius:q.radius},direction:q.source[0]<288?-1:1};}
function drawBoundedBeam(g,beam){
 const [x,y]=beam.source,[tx,ty]=beam.target,dx=tx-x,dy=ty-y,length=Math.hypot(dx,dy);
 if(length<1)return;
 g.save();g.translate(x,y);g.rotate(Math.atan2(dy,dx));
 const rgb=[1,3,5].map(i=>parseInt(beam.color.slice(i,i+2),16)).join(",");
 const color=a=>`rgba(${rgb},${a*beam.level})`;
 for(const spread of [1,.79,.59,.40]){
  const light=g.createLinearGradient(0,0,length,0);
  light.addColorStop(0,color(.023));light.addColorStop(.38,color(.039));
  light.addColorStop(.76,color(.02));light.addColorStop(1,color(0));
  const edge=beam.radius*.62*spread;
  g.fillStyle=light;g.beginPath();g.moveTo(0,-3);
  g.quadraticCurveTo(length*.5,-edge*.42,length,-edge);
  g.lineTo(length,edge);g.quadraticCurveTo(length*.5,edge*.42,0,3);g.fill();
 }
 g.translate(length*.69,0);g.scale(length*.30,beam.radius*.50);
 const pool=g.createRadialGradient(0,0,0,0,0,1);
 pool.addColorStop(0,color(.145));pool.addColorStop(1,color(0));
 g.fillStyle=pool;g.fillRect(-1,-1,2,2);g.restore();
}
function drawPracticalMotion(g,q,w,h){if(!q)return;g.save();
 const partial=q.fixture&&["light_flicker","unstable_fluorescent"].includes(q.kind);
 const darkness=q.localized?0:Math.max(0,Math.min(.78,(1-q.level)*(partial?.30:.86)));
 if(darkness){g.fillStyle="rgba(3,7,12,"+darkness+")";g.fillRect(0,0,w,h);}
 const color=q.color,alpha=Math.max(.012,Math.min(.14,q.level*.075)),rgba=(a)=>"rgba("+[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)).join(",")+","+a+")";
 if(!q.fixture&&q.level>.16){const gr=g.createRadialGradient(q.source[0],q.source[1],0,q.source[0],q.source[1],q.radius);gr.addColorStop(0,rgba(alpha));gr.addColorStop(1,rgba(0));g.fillStyle=gr;g.fillRect(0,0,w,h);}
 g.restore();}
function drawFixtureResponse(g,practical){
 if(!practical?.fixture)return;
 const [x,y]=practical.source,level=Math.max(0,Math.min(1,practical.level));
 if(level<.1)return;
 const color=[1,3,5].map(i=>parseInt(practical.color.slice(i,i+2),16)).join(",");
 g.save();g.translate(x,y);g.scale(172,214);
 const pool=g.createRadialGradient(0,0,0,0,0,1);
 pool.addColorStop(0,`rgba(${color},${level*.26})`);
 pool.addColorStop(.24,`rgba(${color},${level*.13})`);
 pool.addColorStop(1,`rgba(${color},0)`);
 g.fillStyle=pool;g.fillRect(-1,-1,2,2);g.restore();
 g.save();g.fillStyle=`rgba(${color},${level*.48})`;
 g.beginPath();g.ellipse(x,y,9,3.6,0,0,Math.PI*2);g.fill();g.restore();
}

function practicalSound(motion,existing,first,last){
 const frame=practicalSwitchFrame(motion);
 if(frame===null||existing.some(event=>["switch","fixture_buzz"].includes(event.type)&&event.frame>=first&&event.frame<=last))return null;
 const buzz=["light_flicker","light_fail","unstable_fluorescent"].includes(motion.kind);
 const x=motion.source?.[0]?.[1]?.[0]??288;
 return {type:buzz?"fixture_buzz":"switch",frame,gain:buzz?.73:.55,source:"practical_light",
         pan:Math.max(-.68,Math.min(.68,(x-288)/360))};
}
export {beamExposure,drawBoundedBeam,PRACTICAL_MOTIONS,inferPractical,atStageFixture,compilePractical,practicalSwitchFrame,samplePractical,practicalLightingState,drawPracticalMotion,drawFixtureResponse,practicalSound};
