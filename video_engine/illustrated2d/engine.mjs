import {responseCamera} from './scare_direction.mjs';
import {drawWatcher} from './suspense_direction.mjs';
import {drawEvidenceAsset} from './evidence_direction.mjs';
import {beamExposure,drawBoundedBeam,samplePractical,practicalLightingState,drawPracticalMotion,drawFixtureResponse} from './practical_motion.mjs';
import {drawSurfaceLife,drawCatalogMotion} from './surface_life.mjs';
import {cameraAt,focusAt} from './cinematic_camera.mjs';
import {sampleLight,localLight,drawCinematicFX,drawFloorReflections} from './cinematic_atmosphere.mjs';
import {drawTravelScenery,drawTravelVehicle} from './travel_language.mjs';
import {formatCounter} from './simulation_interface.mjs';
import {drawNarrativeTreatment,drawNarrativeTransition} from './narrative_effects.mjs';
import {composeCamera} from './montage_language.mjs';
import {sceneDepth,shadowGeometry,drawGroundShadow,applyOcclusion,focusBlur} from './depth_language.mjs';
import {drawMechanism,propTransform} from './mechanisms.mjs';
import {drawWeather,orderedLayers,parallaxOffset} from './advanced_direction.mjs';
import {clipCamera,groupCamera,transitionAlpha} from './edit_language.mjs';
import {frameSubject} from './visual_language.mjs';
import {drawDoor} from './scene_physics.mjs';
import {litCast,drawAtmosphere,mixColor} from './art_direction.mjs';
import {actorPerformance} from './actor_performance.mjs';
import {bodyGeometry} from './master_body.mjs';
import {drawDetailedHand} from './character_detail.mjs';
import {poseActor,drawIllustratedActor} from './rig.mjs';
// ORYNAX illustrated 2D scene compositor. Original art, no WebGL. Coordinates are independent of the camera.
function clamp(n,a=0,b=1){return Math.min(b,Math.max(a,n))}

function sample(keys,f,def){if(!keys?.length)return def; if(f<=keys[0].f)return keys[0].v;if(f>=keys.at(-1).f)return keys.at(-1).v;let lo=1,hi=keys.length-1;while(lo<hi){const mid=(lo+hi)>>1;if(keys[mid].f>f)hi=mid;else lo=mid+1;}const i=lo,a=keys[i-1],b=keys[i];let t=(f-a.f)/(b.f-a.f);if(a.ease==="hold")t=0;else if(a.ease!=="linear")t=t*t*(3-2*t);if(typeof a.v==="number"&&typeof b.v==="number")return a.v+(b.v-a.v)*t;if(Array.isArray(a.v)&&Array.isArray(b.v)&&a.v.length===b.v.length)return a.v.map((v,j)=>v+(b.v[j]-v)*t);return a.v}

function at(item,f){const o={...item};for(const [name,keys] of Object.entries(item.tracks||{}))o[name]=sample(keys,f,item[name]);return o}

function validateProject(p){if(p.fps!==30||!Number.isInteger(p.frames)||p.frames<1||!p.shots?.length||!p.sets||!p.cast)throw Error("Invalid film");let next=0;const ids=new Set;for(const s of p.shots){if(s.a!==next||!Number.isInteger(s.b)||s.b<s.a||!p.sets[s.set]||ids.has(s.id))throw Error("Invalid shot coverage "+s.id);ids.add(s.id);next=s.b+1}if(next!==p.frames)throw Error("Incomplete timeline");const types=new Set(["rect","ellipse","line","path","image","text","counter","mechanism","door","weather","actor","mirror","watcher","handProp","prop","particles","light","travel_scenery","travel_vehicle","cinematic_fx"]);for(const [set,room] of Object.entries(p.sets)){const ids=new Set(room.layers.map(l=>l.id));if(ids.size!==room.layers.length)throw Error("Duplicate layer "+set);for(const l of room.layers){if(!types.has(l.type))throw Error("Unsupported layer "+l.type);if(l.type==="actor"&&!p.cast[l.cast])throw Error("Unknown actor "+l.cast);if(["mirror","handProp"].includes(l.type)&&!room.layers.some(a=>a.id===l.source&&a.type==="actor"))throw Error("Missing source actor "+l.source);for(const k of Object.values(l.tracks||{}))if(k.some((x,i)=>!Number.isInteger(x.f)||i&&x.f<=k[i-1].f))throw Error("Unsorted animation keys "+l.id)}}return p}

function stateAt(p,f){
 f=clamp(f,0,p.frames-1);
 let lo=0,hi=p.shots.length-1;
 while(lo<hi){const mid=(lo+hi)>>1;if(p.shots[mid].b<f)lo=mid+1;else hi=mid;}
 const shot=p.shots[lo],room=p.sets[shot.set],observer=shot.pointOfView;
 const layers=room.layers.map(l=>at(l,f)).filter(l=>{
  if(l.visible===false||(l.from??0)>f||f>(l.to??p.frames-1))return false;
  if(!observer)return true;
  return !(l.type==="actor"&&l.id===observer||l.type==="prop"&&l.holder===observer||
    ["handProp","mirror"].includes(l.type)&&l.source===observer);
 });
 return {shot,camera:at(shot.camera||{},f),layers};
}

function hand(a,side,f=0){if(side==="both"){const l=hand(a,"left",f),r=hand(a,"right",f);return [(l[0]+r[0])/2,(l[1]+r[1])/2];}if(a.masterBody)return bodyGeometry(a,f).arms[side].world;const x=side==="left"?-1:1;const h=a[side+"Hand"]||[x*58,120];return [a.x+(a.scale??1)*(a.facing===-1?-1:1)*h[0],a.y+(a.scale??1)*(h[1]-(a.bob||0))]}

function drawActor(g,a,c,f,images={}){a=a._posed?a:poseActor(a,f);if(drawIllustratedActor(g,a,c,f,images))return;const skin=c.skin||"#bb927d",hair=c.hair||"#3c2924",shirt=c.shirt||"#aaa8a3",pants=c.pants||"#44454c",ink="#392c2a";const back=a.view==="back",side=a.view==="profile",m=a.expression||"neutral",blink=(f+(c.seed||0)*29)%101<3;g.save();g.translate(a.x,a.y);g.scale(a.scale??1,a.scale??1);if(a.facing===-1)g.scale(-1,1);const path=(pts,fill,stroke=ink,w=1.5)=>{g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=fill;g.fill();if(w){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}};const oval=(x,y,rx,ry,col,w=1)=>{g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=col;g.fill();if(w){g.strokeStyle=ink;g.lineWidth=w;g.stroke()}};const line=(pts,col,w)=>{g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=col;g.lineWidth=w;g.lineJoin="round";g.lineCap="round";g.stroke()};const shift=a.step??0;for(const sign of [-1,1]){line([[sign*17,107],[sign*17+shift*sign,155],[sign*20+shift*sign,196]],ink,25);line([[sign*17,107],[sign*17+shift*sign,155],[sign*20+shift*sign,196]],pants,22);oval(sign*20+shift*sign,199,17,7,"#28282b")}path([[-30,41],[-40,69],[-32,117],[32,117],[40,69],[30,41],[12,31],[-12,31]],shirt);path([[-12,29],[-11,43],[0,53],[11,43],[12,29]],skin);for(const sign of [-1,1]){const key=sign<0?"leftHand":"rightHand",h=a[key]||[sign*58,120],el=a[sign<0?"leftElbow":"rightElbow"]||[sign*48,84];line([[sign*32,52],el,h],ink,19);line([[sign*32,52],el,h],shirt,16);oval(h[0],h[1],8,10,skin);for(let i=0;i<3;i++)line([[h[0]-3+i*3,h[1]+2],[h[0]-3+i*3,h[1]+7]],"#8d6e60",.65)}if(!back){path([[-12,39],[0,53],[-10,62],[-21,44]],"#e4ddd4");path([[12,39],[0,53],[10,62],[21,44]],"#e4ddd4");line([[0,57],[0,111]],"#77726e",1);for(let i=0;i<4;i++)oval(3,64+i*12,1.4,1.4,"#eee6da",0)}g.save();g.translate(0,-3);g.rotate((a.headTilt||0)*Math.PI/180);oval(-29,0,6,10,skin);oval(29,0,6,10,skin);oval(0,0,29,37,skin);if(back){oval(0,-8,31,30,hair);path([[-28,-2],[-25,25],[-9,33],[17,30],[28,5],[29,-20]],hair)}else{path([[-30,-5],[-29,-23],[-20,-34],[-9,-38],[6,-41],[24,-33],[31,-18],[29,-5],[17,-24],[5,-18],[-7,-25],[-18,-18]],hair);for(let i=0;i<5;i++)line([[-23+i*9,-27],[-18+i*9,-35],[-11+i*8,-28]],"#5b4236",.7);const wide=m==="fear"||m==="shock",tired=m==="tired",eyes=side?[10]:[-12,12];for(const x of eyes){const oy=wide?5:tired?1.9:3.5;line([[x-7,-8+(wide?0:2)],[x,-11+(m==="sad"?4:0)],[x+7,-8+(m==="angry"?4:0)]],hair,2);oval(x,0,7,blink?.4:oy,"#e6dfd7",.9);if(!blink)oval(x+(a.gaze||0)*2,0,2.5,Math.min(oy,3),"#3e3b36",0);if(tired)line([[x-6,7],[x+5,8]],"#977574",1.2)}line([[1,2],[-2,12],[3,13]],"#87695c",1.2);if(wide||a.talk>0)oval(0,22,wide?5:4,wide?5:1+4*(a.talk||0),"#593b37",.7);else line([[-7,22],[0,22+(m==="smile"?4:m==="sad"?-2:0)],[7,22]],"#69473f",1.5);if(c.beard){for(let i=0;i<18;i++)oval(Math.sin(i*12.3)*22,19+(i%6)*2.7,.6,.7,"#6e544a",0)}}g.restore();g.restore()}

// Ambient motion belongs to the background artwork, in world coordinates. The global
// frame clock prevents restarting window reflections or fixtures on every shot or beat.
const stageLifeProfiles={
 set_production_bedroom:{windows:[[89,111,155,240]]},
 set_production_bedroom_night:{windows:[[89,111,155,240]],night:true},
 set_production_living_room:{windows:[[313,110,177,233]],fixtures:[[289,128,112,65]]},
 set_production_living_room_night:{windows:[[313,110,177,233]],fixtures:[[289,128,112,65]],night:true},
 set_production_office:{windows:[[96,102,170,255],[280,102,204,255]],fixtures:[[288,66,140,65]]},
 set_production_office_night:{windows:[[96,102,170,255],[280,102,204,255]],fixtures:[[288,66,140,65]],night:true},
 set_production_warehouse:{fixtures:[[288,71,125,62]]},
 set_production_warehouse_night:{fixtures:[[288,71,125,62]],night:true},
 set_production_reception_lobby:{fixtures:[[288,58,140,68]]},
 set_detail_study:{windows:[[335,104,183,238]]},
 set_detail_study_night:{windows:[[335,104,183,238]],night:true},
 set_detail_interview:{fixtures:[[288,55,138,62]],indicator:[528,397]},
 set_detail_interview_warm:{fixtures:[[288,55,138,62]],indicator:[528,397],warm:true},
 set_detail_hallway:{fixtures:[[288,57,100,42],[288,88,92,37],[288,119,84,32]]},
 set_detail_hallway_old:{fixtures:[[288,57,100,42],[288,88,92,37],[288,119,84,32]],warm:true},
 set_detail_street_night:{fixtures:[[87,360,57,68]],night:true,warm:true}
};
function drawStageLife(g,asset,frame,x=0,y=0,w=576,h=1024){
 const profile=stageLifeProfiles[asset];
 if(!profile||!Number.isFinite(frame)||w<=0||h<=0)return;
 const t=frame/30,osc=(period,phase=0)=>(1+Math.sin(t*Math.PI*2/period+phase))/2;
 const alpha=g.globalAlpha;
 g.save();g.translate(x,y);g.scale(w/576,h/1024);
 for(const [i,[wx,wy,ww,wh]] of (profile.windows||[]).entries()){
  // Keep reflections strictly inside individual glass panes; never paint the mullions,
  // curtains, frame or a character standing in front of the window.
  const mx=wx+ww/2,my=wy+wh/2;
  const panes=[[wx+10,wy+10,mx-wx-13,my-wy-13],[mx+3,wy+10,wx+ww-10-mx-3,my-wy-13],[wx+10,my+3,mx-wx-13,wy+wh-10-my-3],[mx+3,my+3,wx+ww-10-mx-3,wy+wh-10-my-3]];
  const u=osc(profile.night?13:19,i*1.7),cx=wx+ww*(.15+.7*u),r=ww*.58;
  const light=g.createLinearGradient(cx-r,wy,cx+r,wy+wh*.22);
  light.addColorStop(0,"rgba(220,238,245,0)");
  light.addColorStop(.5,profile.night?"rgba(168,205,231,0.15)":"rgba(255,249,225,0.20)");
  light.addColorStop(1,"rgba(220,238,245,0)");
  g.globalAlpha=alpha*(.38+.48*osc(11,i));g.fillStyle=light;
  for(const [px,py,pw,ph] of panes){
   g.save();g.beginPath();g.rect(px,py,pw,ph);g.clip();
   g.fillRect(px,py,pw,ph);g.restore();
  }
 }
 for(const [i,[lx,ly,rx,ry]] of (profile.fixtures||[]).entries()){
  // Stable illumination with low-amplitude variation, not a repeated strobe.
  const intensity=(profile.night?.16:.10)+.035*osc(8.7,i*1.3);
  g.save();g.translate(lx,ly);g.scale(rx,ry);
  const halo=g.createRadialGradient(0,0,0,0,0,1);
  halo.addColorStop(0,profile.warm?"rgba(255,224,171,1)":"rgba(223,240,246,1)");
  halo.addColorStop(.38,profile.warm?"rgba(255,224,171,.38)":"rgba(223,240,246,.38)");
  halo.addColorStop(1,"rgba(223,240,246,0)");
  g.globalAlpha=alpha*intensity;g.fillStyle=halo;g.fillRect(-1,-1,2,2);g.restore();
 }
 if(profile.indicator){
  const [ix,iy]=profile.indicator;g.globalAlpha=alpha*(.26+.48*osc(2.4));
  g.fillStyle="#c57564";g.beginPath();g.ellipse(ix,iy,2.6,2.6,0,0,Math.PI*2);g.fill();
 }
 g.restore();
}

function practicalLighting(lighting,background,frame){
 if(!lighting||lighting.dynamicLight||!background||background.stageMotion===false)return lighting;
 const profile=stageLifeProfiles[background.asset];if(!profile?.fixtures?.length)return lighting;
 const [x,y]=lighting.shadowSource||profile.fixtures[0],osc=(1+Math.sin(frame/30*Math.PI*2/8.7))/2;
 const strength=Math.max(0,Math.min(.55,(lighting.strength??.15)*(.94+.12*osc)));
 return {...lighting,strength,shadowSource:[x,y],shadowStrength:Math.max(0,Math.min(.4,(lighting.shadowStrength??.17)*(.95+.10*osc))),dynamicLight:{source:[x,y],radius:450,strength}};
}
function drawPracticalScreen(g,l,f){
 const box=l.screenRect;if(!box||!Array.isArray(box)||box.length!==4)return;
 const [a,b,c,d]=box,x=l.x+l.w*a,y=l.y+l.h*b,w=l.w*c,h=l.h*d,s=l.screenState||{};
 if(!(w>0&&h>0)||s.on===false)return;
 const t=f/30,mode=s.mode||"idle";
 g.save();g.beginPath();g.rect(x,y,w,h);g.clip();
 g.fillStyle="#263e49";g.fillRect(x,y,w,h);
 const grad=g.createLinearGradient(x,y,x+w,y+h);grad.addColorStop(0,"rgba(108,175,193,.36)");grad.addColorStop(1,"rgba(31,60,76,.2)");g.fillStyle=grad;g.fillRect(x,y,w,h);
 if(mode==="text"||mode==="news"){
  g.fillStyle="#dce8e6";g.font="bold "+Math.max(6,h*.14)+"px sans-serif";g.textBaseline="top";
  g.fillText(String(s.title||"").slice(0,72),x+w*.08,y+h*.09,w*.84);
  g.font=Math.max(5,h*.10)+"px sans-serif";(s.lines||[]).slice(0,4).forEach((v,i)=>g.fillText(String(v).slice(0,90),x+w*.08,y+h*(.32+i*.15),w*.84));
 }else if(mode==="document"){
  g.fillStyle="#c4d1cd";g.fillRect(x+w*.19,y+h*.08,w*.62,h*.84);
  g.fillStyle="#58727d";for(let i=0;i<5;i++)g.fillRect(x+w*.25,y+h*(.21+i*.12),w*(.45-i%3*.07),Math.max(.7,h*.027));
 }else{
  const u=(1+Math.sin(t*.8))/2;g.fillStyle="#7796a0";g.globalAlpha*=.28;
  g.fillRect(x+w*.12,y+h*.18,w*.76,h*.08);g.fillRect(x+w*.12,y+h*.36,w*.42,h*.4);g.fillRect(x+w*.62,y+h*.36,w*.26,h*.14);g.fillRect(x+w*.62,y+h*.58,w*.14+u*w*.12,h*.14);
 }
 g.restore();
}
function drawLayer(g,l,ctx){const {p,f,room,images,posed=new Map(),lighting}=ctx;g.save();g.globalAlpha=clamp(l.opacity??1)*(l.lightReveal?beamExposure([l.x+l.w*.5,l.y+l.h*.45],lighting?.emitter):1);g.fillStyle=l.color||"#aaa";g.strokeStyle=l.stroke||"#30282a";g.lineWidth=l.lineWidth||1;const x=l.x||0,y=l.y||0,w=l.w||0,h=l.h||0;const paint=(img,x,y,w,h)=>drawEvidenceAsset(g,img,p.evidence?.[l.asset],p.cast,x,y,w,h,drawActor,images);switch(l.type){case"rect":g.fillRect(x,y,w,h);if(l.stroke)g.strokeRect(x,y,w,h);break;case"ellipse":g.beginPath();g.ellipse(x,y,w/2,h/2,0,0,Math.PI*2);g.fill();if(l.stroke)g.stroke();break;case"line":g.beginPath();l.points.forEach(([a,b],i)=>i?g.lineTo(a,b):g.moveTo(a,b));g.stroke();break;case"path":{const path=new Path2D(l.d);g.translate(x,y);g.fill(path);if(l.stroke)g.stroke(path);break}case"image":{const img=images[l.asset];if(!img)throw Error("Missing art "+l.asset);if(l.angle){g.translate(x+w/2,y+h/2);g.rotate(l.angle*Math.PI/180);paint(img,-w/2,-h/2,w,h);}else{paint(img,x,y,w,h);if(l.id==="background"&&l.stageMotion!==false){drawStageLife(g,l.asset,f,x,y,w,h);
 if(l.ambientMotion&&!l.surfaceState?.disabled){
  g.save();g.translate(x,y);g.scale(w/576,h/1024);drawCatalogMotion(g,l.ambientMotion,f,(lighting?.strength??.23)/.23);g.restore();
 }
 if(l.surfaceState){g.save();g.translate(x,y);g.scale(w/576,h/1024);drawSurfaceLife(g,l.asset,f,l.surfaceState,Math.max(.05,Math.min(1,(lighting?.strength??.23)/.23)),l.surfaceProfile);g.restore();}}if(l.screenRect)drawPracticalScreen(g,l,f);}break}case"counter":{g.font=l.font||"bold 24px sans-serif";g.textBaseline="top";g.fillText(formatCounter(l.value,l.format,l.suffix||""),x,y,w||200);break}case"text":{g.font=l.font||"24px Georgia";g.textAlign=l.align||"left";g.textBaseline="top";const value=l.text.slice(0,Math.floor(clamp(l.reveal??1)*l.text.length));value.split("\n").forEach((t,i)=>w?g.fillText(t,x,y+i*(l.lineHeight||30),w):g.fillText(t,x,y+i*(l.lineHeight||30)));break}case"cinematic_fx":drawCinematicFX(g,l,f);break;case"travel_scenery":drawTravelScenery(g,l,f);break;case"travel_vehicle":{const img=images[l.asset];if(!img)throw Error("Missing vehicle "+l.asset);drawTravelVehicle(g,l,img);break;}case"weather":drawWeather(g,l,f,p.width,p.height);break;case"mechanism":drawMechanism(g,l);break;case"door":drawDoor(g,l);break;case"actor":{const c=litCast(p.cast[l.cast],localLight(lighting,l));drawActor(g,l,l.facing===-1&&Number.isFinite(c.lightDirection)?{...c,lightDirection:-c.lightDirection}:c,f,images);break;}case"watcher":{const target=posed.get(l.target),door=room.layers.find(q=>q.id===l.door);
 const [x,y]=l.bounds;drawWatcher(g,l,f,{target,room,sample:at,light:localLight(lighting,target||{x,y}),doorOpen:door?at(door,f).open:0});break;}case"mirror":{
 const delayed=f-(l.delayFrames||0);
 const prior=l.history?.find(beat=>beat.start<=delayed&&delayed<=beat.end);
 const preserved=prior&&p.sets[prior.id]?.layers.find(a=>a.id===l.source&&a.type==="actor");
 const source=preserved||room.layers.find(a=>a.id===l.source),sample=preserved?delayed:Math.max(l.from??0,delayed),mode=l.mode||"copy";
 g.beginPath();g.rect(x,y,w,h);g.clip();g.fillStyle=l.glass||"#454b53";g.fillRect(x,y,w,h);
 if(mode!=="empty"){
  const old=mode==="copy"&&sample===f&&posed.has(l.source)?posed.get(l.source):poseActor(at(source,sample),sample);
  const a={...old,x:x+w/2,y:y+h*(l.headY??.44),scale:l.actorScaleFrom===undefined?(l.actorScale||1):l.actorScaleFrom+((l.actorScale||1)-l.actorScaleFrom)*clamp((f-(l.from||0))/Math.max(1,(l.to||f)-(l.from||0))),view:"front",facing:-(old.facing||1),groundShadow:false,_posed:true};
  delete a.leftWorldTarget;delete a.rightWorldTarget;delete a.leftContactWeight;delete a.rightContactWeight;delete a.gait;
  if(mode==="independent"){Object.assign(a,{action:"idle",expression:l.reflectionExpression||"neutral",uncanny:l.uncanny,secondaryMotion:false,microExpression:false,talk:0,headTilt:0,bodyLean:0,breath:0,leftHand:[-44,118],rightHand:l.reflectionHand||[44,118]});}
  const incident=localLight(lighting,old),appearance=litCast(p.cast[old.cast],incident);
  const cast=Number.isFinite(appearance.lightDirection)?{...appearance,lightDirection:-appearance.lightDirection}:appearance;
  g.save();g.globalAlpha*=l.reflectionLight??1;drawActor(g,a,cast,sample,images);g.restore();
 }
 const reflectedGlass=g.createLinearGradient(x,y,x+w,y+h);
 reflectedGlass.addColorStop(0,"rgba(175,200,205,.19)");reflectedGlass.addColorStop(.33,"rgba(142,169,181,.035)");
 reflectedGlass.addColorStop(.74,"rgba(98,126,154,.075)");reflectedGlass.addColorStop(1,"rgba(13,24,35,.22)");
 g.fillStyle=reflectedGlass;g.fillRect(x,y,w,h);
 g.strokeStyle="rgba(172,190,193,.30)";g.lineWidth=1;g.strokeRect(x+2,y+2,w-4,h-4);
 if(l.message){g.fillStyle="#d8d7cc";g.textAlign="center";g.textBaseline="middle";g.font="bold 22px sans-serif";const words=String(l.message).split(" "),rows=[];let row="";for(const word of words){if(row&&row.length+word.length>11){rows.push(row);row=word;}else row+=(row?" ":"")+word;}if(row)rows.push(row);rows.forEach((v,i)=>g.fillText(v,x+w/2,y+h*.18+i*26,w-18));}
 break}case"prop":{const img=images[l.asset];if(!img)throw Error("Missing prop "+l.asset);let a=null;if(l.holder){const raw=room.layers.find(v=>v.id===l.holder&&v.type==="actor");if(!raw)throw Error("Missing prop holder "+l.holder);a=posed.get(raw.id)||poseActor(at(raw,f),f);}const tr=propTransform(l,a,f,hand);g.save();g.translate(tr.x,tr.y);g.rotate(tr.angle);if(!a&&l.groundY!==undefined){g.fillStyle="rgba(8,14,18,.22)";g.beginPath();g.ellipse(0,h/2+1,Math.max(3,w*.40),Math.max(2,h*.045),0,0,Math.PI*2);g.fill();}paint(img,-w/2,-h/2,w,h);g.restore();
// Paint the contact fingers after the held asset, using the exact shared IK wrist.
// This avoids a document or phone appearing to float in front of a hidden hand.
if(a&&p.cast[a.cast]?.adultAnatomy&&a.masterBody&&l.gripOverlay!==false){const b=bodyGeometry(a,f),c=litCast(p.cast[a.cast],localLight(lighting,a));g.save();g.translate(a.x,a.y);g.scale((a.scale??1)*(a.facing===-1?-1:1),a.scale??1);for(const side of l.side==="both"?["left","right"]:[l.side||"right"]){const limb=b.arms[side];if(limb)drawDetailedHand(g,{...limb,grip:l.side==="both"||p.evidence?.[l.asset]?.type==="document"?"pinch":"grip"},c,side);}g.restore();}break}case"handProp":{const a=posed.get(l.source)||poseActor(at(room.layers.find(v=>v.id===l.source),f),f),[hx,hy]=hand(a,l.side||"right",f);const img=images[l.asset];if(!img)throw Error("Missing prop "+l.asset);g.translate(hx,hy);g.rotate((l.angle||0)*Math.PI/180);paint(img,-w/2,-h/2,w,h);break}case"particles":{const dt=Math.max(0,f-(l.from||0))/p.fps;for(let i=0;i<(l.count||18);i++){const r=Math.sin(i*127.1)*.5+.5,t=Math.cos(i*71.9);g.save();g.translate(x+t*dt*(l.speed||90),y-(80+r*70)*dt+130*dt*dt);g.rotate(i+dt*3);g.beginPath();g.moveTo(0,0);g.lineTo(6+r*12,2);g.lineTo(2,12+r*16);g.closePath();g.fill();g.restore()}break}case"light":{const gr=g.createRadialGradient(x,y,0,x,y,l.radius||300);gr.addColorStop(0,l.color||"rgba(255,190,100,.4)");gr.addColorStop(1,"rgba(255,190,100,0)");g.fillStyle=gr;g.fillRect(x-(l.radius||300),y-(l.radius||300),2*(l.radius||300),2*(l.radius||300));break}}g.restore()}

function drawFrame(g,p,f,images={}){const {shot,camera:baseCamera,layers}=stateAt(p,f),w=p.width||576,h=p.height||1024;const posed=new Map(actorPerformance(layers.filter(l=>l.type==="actor").map(l=>{const hands=layers.filter(p=>p.type==="prop"&&p.holder===l.id).flatMap(p=>p.side==="both"?["left","right"]:[p.side||"right"]);return poseActor(hands.length?{...l,occupiedHands:[...new Set([...(l.occupiedHands||[]),...hands])]}:l,f);}),layers,f,p.dialogue).map(a=>[a.id,a]));let camera=baseCamera;if(shot.follow){let target=null;if(shot.follow.group){target=groupCamera(shot.follow.group.map(id=>posed.get(id)).filter(Boolean));}else{const l=posed.get(shot.follow.id)||layers.find(a=>a.id===shot.follow.id);if(l){let subject=l;if(l.type==="prop"&&l.holder&&posed.has(l.holder)){const tr=propTransform(l,posed.get(l.holder),f,hand);subject={...l,x:tr.x,y:tr.y};}target=frameSubject({...subject,_frame:f},shot.follow.framing);}}if(target){const base=shot.camera.zoom||1;camera=clipCamera({...target,x:target.x+(baseCamera.x-(shot.camera.x??baseCamera.x)),y:target.y+(baseCamera.y-(shot.camera.y??baseCamera.y)),zoom:target.zoom*(baseCamera.zoom||1)/base},w,h);}}if(shot.composition&&shot.follow?.id){const subject=posed.get(shot.follow.id)||layers.find(l=>l.id===shot.follow.id);camera=clipCamera(composeCamera(camera,subject,posed,shot.composition,f),w,h);}const resolveCameraSubject=id=>{const l=posed.get(id)||layers.find(v=>v.id===id);if(!l)return null;if(l.type==="prop"&&l.holder&&posed.has(l.holder)){const tr=propTransform(l,posed.get(l.holder),f,hand);return {...l,x:tr.x,y:tr.y};}return l;};camera=cameraAt(shot.cameraSequence,f,camera,resolveCameraSubject,frameSubject,clipCamera);camera=responseCamera(camera,shot.cameraImpulse,f,clipCamera);g.save();g.setTransform(1,0,0,1,0,0);g.fillStyle="#101116";g.fillRect(0,0,g.canvas.width,g.canvas.height);g.scale(g.canvas.width/w,g.canvas.height/h);g.save();g.translate(w/2,h/2);g.scale(camera.zoom||1,camera.zoom||1);g.translate(-(camera.x??w/2),-(camera.y??h/2));const depth=shot.depthSettings||{},ordered=sceneDepth(layers,posed,depth);const baseLighting=practicalLighting(sampleLight(shot.lighting,shot.atmosphere?.lights,f,mixColor),layers.find(l=>l.id==='background'),f),practical=samplePractical(shot.practicalMotion,f,baseLighting,id=>{
 const room=p.sets[shot.set],raw=room.layers.find(l=>l.id===id&&l.type==="prop");
 if(!raw)return null;
 const prop=at(raw,f);
 if(prop.visible===false||(prop.opacity??1)<=0||(prop.from??0)>f||(prop.to??p.frames-1)<f)return null;
 const holder=room.layers.find(l=>l.id===prop.holder&&l.type==="actor");
 const actor=posed.get(prop.holder)??(holder?poseActor(at(holder,f),f):null);
 return {...propTransform(prop,actor,f,hand),h:prop.h??0};
}),lighting=practicalLightingState(baseLighting,practical);const shadows=!!lighting&&depth.shadows!==false;let shadowsDrawn=false;for(const l of ordered){if(!shadowsDrawn&&(l.depth??0)>-9){drawFixtureResponse(g,practical);drawFloorReflections(g,shot.atmosphere?.reflection,posed.values(),f,bodyGeometry,a=>drawActor(g,a,litCast(p.cast[a.cast],localLight(lighting,a)),f,images));if(shadows){for(const a of posed.values()){if(a.masterBody&&a.groundShadow!==false&&a.visible!==false){const offset=parallaxOffset(a,camera,shot);g.save();g.translate(...offset);drawGroundShadow(g,shadowGeometry(a,lighting,bodyGeometry,f));g.restore();}}}shadowsDrawn=true;}const offset=parallaxOffset(l,camera,shot);g.save();g.translate(...offset);applyOcclusion(g,l,depth.occlusion);const blur=focusAt(shot.cameraSequence,f,l,resolveCameraSubject,camera.zoom,focusBlur(l,posed,depth.focus,camera.zoom));const softBackground=l.id==="background"&&Number.isFinite(depth.backgroundBlur)?Math.max(0,Math.min(2.5,depth.backgroundBlur)):0;const amount=Math.max(blur,softBackground);if(amount>0&&"filter" in g)g.filter=`blur(${amount.toFixed(2)}px)`;let item=posed.get(l.id)||l;if(shadows&&l.type==="actor"&&item.masterBody)item={...item,groundShadow:false};drawLayer(g,item,{p,f,room:p.sets[shot.set],images,posed,lighting});g.restore();}if(practical?.bounded){
 drawBoundedBeam(g,practical);
}else if(practical?.target){
 g.save();g.globalAlpha=Math.min(.22,practical.level*.2);
 drawCinematicFX(g,{kind:"beam",x:practical.source[0],y:practical.source[1],target:practical.target,
                     radius:practical.radius*.58,color:practical.color,from:f,speed:1},f);
 g.restore();
}
drawPracticalMotion(g,practical,w,h);g.restore();drawAtmosphere(g,w,h,lighting);if(shot.horror){g.save();const fall=g.createRadialGradient(w*.5,h*.43,h*.12,w*.5,h*.46,h*.72);fall.addColorStop(0,'rgba(6,10,15,0)');fall.addColorStop(.55,shot.noir?'rgba(6,10,15,.065)':'rgba(6,10,15,.15)');fall.addColorStop(1,shot.noir?'rgba(2,5,8,.25)':'rgba(2,5,8,.46)');g.fillStyle=fall;g.fillRect(0,0,w,h);g.restore();}const grad=g.createRadialGradient(w*.5,h*.48,h*.16,w*.5,h*.48,h*.64);grad.addColorStop(0,"rgba(0,0,0,0)");grad.addColorStop(1,`rgba(0,0,0,${shot.vignette??.26})`);g.fillStyle=grad;g.fillRect(0,0,w,h);drawNarrativeTreatment(g,shot.narrativeVisual,w,h,f);const handled=drawNarrativeTransition(g,shot,f,w,h);const dip=handled?0:transitionAlpha(shot,f);if(dip>0){g.save();g.globalAlpha=dip;g.fillStyle=shot.transition.color||"#151c25";g.fillRect(0,0,w,h);g.restore();}for(const l of shot.overlay||[])drawLayer(g,at(l,f),{p,f,room:p.sets[shot.set],images});g.restore()}
export {sample,at,validateProject,stateAt,hand,drawFrame};
