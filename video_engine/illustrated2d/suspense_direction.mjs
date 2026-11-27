import {horrorCast} from './horror_cast.mjs';

const negated=/\b(?:not|never|nothing|imagines?|could|might|as if|what if|thought (?:you|he|she) saw)\b/i;

function inferReflectionDelay(line,stage,source){
 if(line.autoVisual===false||line.environment?.mirror||!stage.focus.mirror||!source||negated.test(line.text))return null;
 if(!/\b(?:you|he|she|they) (?:wave|waves|waved|(?:raise|raises|raised) (?:your|his|her|their) hand)\b/i.test(line.text))return null;
 const match=/\breflection (?:waves?|waved|moves?|moved|follows?|followed)(?: back)? (half a second|a second|one second|two seconds) (?:late|later)\b/i.exec(line.text);
 if(!match)return null;
 const delay=match[1].toLowerCase();
 return {source,mode:"copy",delayFrames:delay==="half a second"?15:delay==="two seconds"?60:30,coverage:"wide"};
}

const figure="(?:figure|silhouette|creature|something|shape|coat|walker|crawler|widow|passenger|guest)";
const verb="(?:(?:suddenly|abruptly) )?(?:is|was|stands?|stood|waits?|waited|appears?|appeared|lingers?|lingered|emerges?|emerged|moves?|moved|presses?|pressed|stares?|stared|leans?|leaned|crawls?|crawled)";
const doorway=new RegExp(`\\b${figure} ${verb} (?:in|inside|at|through|from) (?:the |a )?(?:dark |open )?(?:doorway|door|end of the hall|closet)\\b`,"i");
const window=new RegExp(`\\b${figure} (?:${verb}(?: its (?:face|hands?))? )?(?:behind|outside|beyond|against|at|through) (?:the |a |your )?(?:window|glass|pane)\\b`,"i");
const shadow=/\bshadow (?:suddenly |abruptly )?(?:falls?|fell|appears?|appeared|moves?|moved|crosses?|crossed|slides?|slid|stretches?|stretched|creeps?|crept|passes?|passed) (?:over|on|across|along|onto|against|up) (?:the |a |your )?(?:(?:closed|front) )?door\b/i;
const wallShadow=/\bshadow (?:suddenly |abruptly )?(?:falls?|fell|appears?|appeared|moves?|moved|crosses?|crossed|slides?|slid|stretches?|stretched|creeps?|crept|passes?|passed) (?:over|on|across|along|onto|against|up)? ?(?:the |a |your )?(?:back |side )?wall\b/i;
const vagueShadow=/\b(?:a|the) shadow (?:suddenly |abruptly )?(?:appears?|appeared|moves?|moved)(?=[.,;!?]|$)/i;
const crossingShadow=/\bshadow (?:crosses?|crossed) (?:the |a |your )?(?:(?:closed|front) )?door\b/i;
const pursuit=new RegExp(`\\b${figure} (?:(?:${verb}|follows?|followed|walks?|walked|keeps? pace|kept pace)(?: (?:right|close|closely))? (?:right |close )?behind|follows?|followed) (?:you|him|her|them)\\b`,"i");
const turn=/\b(?:you|he|she|they) (?:(?:quickly|slowly) )?(?:(?:turns?|turned) (?:around|round|back)|(?:looks?|looked|glances?|glanced) (?:back|over (?:your|his|her|their) shoulder))\b/i;
const gone=/\b(?:vanishes?|vanished|disappears?|disappeared|(?:is|was|it's) gone|(?:no one|nobody|nothing) (?:is|was) there)\b/i;
const defaults={doorway:["folded_man","empty_coat","backward_guest"],window:["glass_widow","pale_passenger","pane_child"],
 shadow:["latch_shadow","antler_shadow"],pursuit:["sack_walker","backward_guest","jointed_crawler"]};
const holdLength=9;
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
const smooth=v=>{v=clamp(v);return v*v*(3-2*v)};

function directWatcher(line,stage,frames,resolveWordCue,previous,castMemory=new Map()){
 if(line.watcher===false)return null;
 const spec=line.watcher||{},text=line.text;
 const literal=line.autoVisual!==false&&!negated.test(text);
 const named=literal?Object.keys(horrorCast).find(id=>horrorCast[id].names.test(text)):null;
 const depiction=named?text.replace(horrorCast[named].names,"figure"):text;
 const turnAway=spec.turnFrame!=null||spec.turnWord!==undefined||literal&&turn.test(text);
 const disappearing=literal&&gone.test(text);
 const projectsOnWall=wallShadow.test(text),projectsOnDoor=shadow.test(text)||crossingShadow.test(text);
 const isShadow=projectsOnWall||projectsOnDoor||vagueShadow.test(text);
 const inferred=literal?(isShadow?"shadow":window.test(depiction)||window.test(text)?"window":
  pursuit.test(depiction)?"pursuit":doorway.test(depiction)?"doorway":named&&horrorCast[named].placements[0]==="shadow"&&/\b(?:on|across|over|onto) (?:the |a )?(?:front |closed )?door\b/i.test(text)?"shadow":null):null;
 const continuation=previous?.exit===null&&!inferred&&!named&&!line.watcher&&literal&&
  (previous.placement==="pursuit"&&turnAway||disappearing&&/^(?:(?:and |then |now |but )?(?:it|the figure|the shadow)\b)/i.test(text.trim()));
 if(!inferred&&!line.watcher&&!continuation)return null;
 const remembered=spec.id?castMemory.get(spec.id):null;
 const placement=spec.placement??inferred??(continuation?previous.placement:null)??remembered?.placement??horrorCast[spec.character]?.placements[0]??"doorway";
 const surface=placement==="shadow"?(spec.surface??(continuation?previous.surface:null)??(projectsOnWall||!projectsOnDoor&&!stage.apparitionPoints?.shadow?"wall":"door")):null;
 const key=placement==="shadow"&&surface==="wall"?"wallShadow":placement;
 if(surface!==null&&!["door","wall"].includes(surface))throw Error("Invalid shadow surface "+surface);
 const anchor=placement==="doorway"?stage.watchPoint:stage.apparitionPoints?.[key];
 if(!anchor)throw Error("Stage has no "+placement+" apparition anchor");
 const choices=defaults[placement],available=choices?.find(id=>![...castMemory.values()].some(entry=>entry.character===id));
 const character=spec.character??named??remembered?.character??(continuation?previous.character:available??choices?.[0]);
 if(!Object.hasOwn(horrorCast,character)||!horrorCast[character].placements.includes(placement))throw Error("Incompatible horror character "+character+" at "+placement);
 const id=spec.id??(continuation?previous.presenceId:character);
 if(typeof id!=="string"||!id)throw Error("Invalid horror character id");
 const previousDesign=castMemory.get(id);
 if(previousDesign&&previousDesign.character!==character)throw Error("Horror character changes identity: "+id);
 const target=placement==="pursuit"?(spec.target??line.subject??line.actors?.[0]?.id??(continuation?previous.target:null)):null;
 if(placement==="pursuit"&&!target)throw Error("A pursuing horror character needs a visible target");
 const cue=(word,val)=>word!==undefined?resolveWordCue(line,word):val;
 const reveal=cue(spec.word,spec.frame??(continuation?0:Math.round((frames-1)*(placement==="pursuit"?.19:.54))));
 const turnFrame=placement==="pursuit"&&turnAway?cue(spec.turnWord,spec.turnFrame??Math.round((frames-1)*(continuation?.34:.72))):null;
 const stays=/\b(?:still there|still follows?|keeps? following|does not move)\b/i.test(text);
 const exit=Object.hasOwn(spec,"exit")?spec.exit:(stays?null:turnFrame??(disappearing?Math.round((frames-1)*.84):null));
 if(!Number.isInteger(reveal)||reveal<0||reveal>=frames||exit!==null&&(!Number.isInteger(exit)||exit<=reveal||exit>=frames)
   ||turnFrame!==null&&(!Number.isInteger(turnFrame)||turnFrame<=reveal||turnFrame>=frames))throw Error("Invalid horror character timing");
 const sound=spec.sound??(placement==="window"&&/\b(?:taps?|tapped|knocks?|knocked) (?:on|against) (?:the )?(?:glass|window|pane)\b/i.test(text)?"tap":null);
 if(sound!==null&&!["tap","knock","cloth","breath","step"].includes(sound))throw Error("Unknown horror character sound "+sound);
 castMemory.set(id,{character,placement});
 return {...anchor,character,presenceId:id,placement,surface,target,reveal,exit,turnFrame,sound,
  ...(spec.side!==undefined?{side:spec.side}:{}),...(continuation?{elapsedBefore:(previous.elapsedBefore??0)+previous.beatFrames-previous.reveal,continued:true}:{})};
}

function compileWatcher(watcher,first,last,actors=[],previous=null){
 if(!watcher)return null;
 const enter=first+watcher.reveal,exit=watcher.exit==null?null:first+watcher.exit,placement=watcher.placement??"doorway";
 const character=watcher.character??"folded_man";
 if(!Object.hasOwn(horrorCast,character)||!horrorCast[character].placements.includes(placement))throw Error("Incompatible horror character "+character+" at "+placement);
 const target=placement==="pursuit"?actors.find(a=>a.id===watcher.target):null;
 if(placement==="pursuit"&&!target)throw Error("Pursuit needs a visible target: "+watcher.target);
 const initialX=target?.tracks?.x?.[0]?.v??target?.x;
 const finalX=target?.tracks?.x?.at(-1)?.v??initialX;
 const defaultSide=Math.abs(finalX-initialX)>35?-Math.sign(finalX-initialX):(initialX<288?1:-1);
 const side=target?(watcher.side??(watcher.continued?previous?.side:null)??defaultSide):1;
 const available=target?(side<0?initialX-watcher.bounds[0]:watcher.bounds[1]-initialX):0;
 const gap=target?((watcher.continued?previous?.gap:null)??clamp(available-2,66,110+(target.scale??1)*22)):0;
 if(watcher.side!==undefined&&![1,-1].includes(watcher.side))throw Error("Horror character side must be -1 or 1");
 if(watcher.turnFrame!=null&&(placement!=="pursuit"||!Number.isInteger(watcher.turnFrame)||first+watcher.turnFrame<=enter||first+watcher.turnFrame>last))
  throw Error("Invalid pursuit turn frame");
 if(!Number.isInteger(enter)||enter<first||enter>last||exit!==null&&(!Number.isInteger(exit)||exit<=enter||exit>last))throw Error("Invalid horror character timing");
 if(target&&watcher.turnFrame!=null)target.presenceTurn={frame:first+watcher.turnFrame,side,last};
 return {...watcher,character,placement,side,gap,id:"doorway_watcher",type:"watcher",depth:placement==="shadow"?-4:placement==="pursuit"?-2:-6,
  x:target?target.x+side*95:watcher.bounds[0]+watcher.bounds[2]*.5,y:target?target.y:watcher.bounds[1],
  contact:watcher.contactFrame===undefined?null:first+watcher.contactFrame,
  from:watcher.abrupt||watcher.continued?enter:enter+1,to:Math.min(last,exit===null?last:exit+(placement==="pursuit"?-1:5)),enter,exit};
}

function watcherShots(watcher,n,actor){
 if(watcher.placement==="pursuit"){
  const cut=watcher.turnFrame===null?null:watcher.turnFrame+12;
  const wide={focus:watcher.focus,movement:"hold",role:"presence_pursuit"};
  return actor&&cut!==null&&n-cut>=18?
   [{...wide,frames:cut},{focus:actor,movement:"hold",framing:"portrait",follow:true,role:"presence_aftermath",frames:n-cut}]:
   [{...wide,frames:n}];
 }
 const hold={focus:watcher.focus,movement:"hold",role:"watcher_hold",...(actor?{pointOfView:actor}:{})};
 const cut=actor&&n>=64&&!watcher.continued?Math.max(18,Math.min(n-28,watcher.reveal-12)):0;
 return cut?[{focus:actor,framing:"portrait",movement:"hold",follow:true,frames:cut,role:"look_setup"},{...hold,frames:n-cut}]:
  [{...hold,frames:n}];
}

function posePresenceTurn(a,p,f){
 const cue=a.presenceTurn;
 if(!cue||f<cue.frame-6||a.tracks?.yaw||a.tracks?.headYaw||a.yaw!==undefined||a.headYaw!==undefined||a.view==="back")return p;
 const elapsed=f-cue.frame,releaseAt=Math.max(7,Math.min(23,cue.last-cue.frame-8));
 const release=1-smooth((elapsed-releaseAt)/12);
 const head=smooth((elapsed+6)/10)*release,body=smooth((elapsed+2)/13)*release;
 if(!head&&!body)return p;
 const sign=cue.side*(a.facing===-1?-1:1);
 const yaw=p.yaw??({threeQuarter:.48,profile:.95}[p.view]??0);
 return {...p,view:body>.25?(body>.74?"profile":"threeQuarter"):p.view,frontFacing:false,
  yaw:yaw*(1-body)+sign*.93*body,headYaw:(p.headYaw??yaw)*(1-head)+sign*1.18*head,
  gazeX:(p.gazeX??0)*(1-head)+sign*.45*head,headTilt:(p.headTilt??0)-sign*5*head};
}

function watcherPosition(l,f,target,room,sample){
 if(l.placement!=="pursuit"){
  const [x,y,w,h]=l.bounds;
  return {x:x+w*.5,y:y+h*.97,height:l.placement==="doorway"?h*.77:h*.91};
 }
 if(!target)return null;
 const raw=room?.layers.find(q=>q.type==="actor"&&q.id===l.target),lag=raw&&sample?sample(raw,Math.max(raw.actionStart??0,f-10)):target;
 const [lo,hi,back,front]=l.bounds,scale=target.scale??1,ground=target.y+221*scale;
 const y=clamp(ground-95*scale,back,front),lane=l.walkway;
 const gait=Math.hypot(target.x-lag.x,target.y-lag.y)>.9;
 if(lane){
  const ratio=(y-lane.y)/Math.max(1,ground-lane.y),width=Math.max(18,(y-lane.y)*lane.spread-26);
  const lagX=lane.x+(lag.x-lane.x)*ratio+l.side*Math.min(48,l.gap*.52);
  return {x:clamp(lagX,lane.x-width,lane.x+width),y,height:184*scale*ratio,gait};
 }
 return {x:clamp(lag.x+l.side*l.gap,lo,hi),y,height:153*scale,gait};
}

function drawWatcher(g,l,f,{target,room,sample,light,doorOpen=0}={}){
 if(!l.placement)l={...l,placement:"doorway"};
 const dt=f-l.enter+(l.elapsedBefore??0);
 const tap=l.sound==="tap"&&l.contact!=null?Math.exp(-((f-l.contact)**2)/18):0;
 const fade=(l.continued?1:smooth((f-l.enter+(l.abrupt?2:0))/(l.abrupt?2:holdLength)))*
  (l.exit===null?1:l.placement==="pursuit"?Number(f<l.exit):1-smooth((f-l.exit)/6));
 if(fade<=0||l.placement==="shadow"&&doorOpen>=.18)return;
 const d=horrorCast[l.character]??horrorCast.folded_man,pos=watcherPosition(l,f,target,room,sample);
 if(!pos)return;
 const pane=l.placement==="window",projection=l.placement==="shadow",moving=!!pos.gait;
 const sway=Math.sin(dt/d.tempo),phase=dt*2*Math.PI/24;
 const approach=smooth(dt/26),withdraw=l.exit===null?0:smooth((f-l.exit)/6);
 const height=pos.height*d.size*(l.placement==="pursuit"?.88+.12*approach:projection?.83:1);
 const drift=projection?l.bounds[2]*(-.16+.30*smooth(dt/64))+5*sway:pane?l.bounds[2]*(-.22+.27*approach):l.placement==="doorway"?4*sway:0;
 g.save();
 if(l.placement!=="pursuit"){
  g.beginPath();
  if(l.polygon){l.polygon.forEach((point,i)=>i?g.lineTo(...point):g.moveTo(...point));g.closePath();}
  else for(const box of l.panes??[l.bounds])g.rect(...box);
  g.clip();
 }
 if(l.placement==="pursuit"){
  g.save();g.translate(pos.x,pos.y);g.scale(height*.19,height*.036);
  const shadow=g.createRadialGradient(0,0,0,0,0,1);
  shadow.addColorStop(0,`rgba(5,8,9,${.54*fade})`);shadow.addColorStop(1,"rgba(5,8,9,0)");
  g.fillStyle=shadow;g.fillRect(-1,-1,2,2);g.restore();
 }
 g.translate(pos.x+drift+(l.placement==="doorway"?withdraw*7:0),pos.y-(moving?2.3*Math.abs(Math.sin(phase)):0));
 const width=l.placement==="doorway"?Math.min(height/180,l.bounds[2]/86):
  projection?Math.min(height/180,l.bounds[2]/101):height/180*(pane?.88:1);
 g.scale(width,height/180);
 if(projection)g.transform(1,0,.10+.05*sway,1,0,0);
 else g.rotate(sway*(l.character==="jointed_crawler"?.034:.015)+(moving?Math.sin(phase)*.033:0));
 g.translate(-60,-180);
 const illumination=clamp((light?.strength??.25)*1.5,.12,.56);
 g.globalAlpha*=fade*(projection?.78*(1-doorOpen/.18)*Math.min(1,.30+illumination*2.8):pane?.87:.98);
 const ink=projection?"#080b0e":"#0a1014";
 const gradient=g.createLinearGradient(7,50,112,97);
 gradient.addColorStop(0,d.tone);gradient.addColorStop(.49,pane?"#1b252b":"#202a2e");gradient.addColorStop(1,ink);
 const skin=g.createLinearGradient(33,78,77,21);
 skin.addColorStop(0,d.tone);skin.addColorStop(1,d.face??d.tone);
 const fill=(path,color)=>{if(path){g.fillStyle=color;g.fill(path);}};
 const edge=path=>{
  if(!path||projection)return;
  g.save();g.globalAlpha*=.25+illumination*.6;g.strokeStyle=d.edge;g.lineWidth=.85;g.lineJoin="round";g.stroke(path);g.restore();
 };
 if(moving){
  // Alternate silhouette support across the floor instead of lifting the entire body in lockstep.
  const step=Math.sin(phase),split=l.character==="jointed_crawler"?151:136;
  for(const [x,w,offset] of [[-20,80,step],[60,80,-step]]){
   g.save();g.beginPath();g.rect(x,split,w,49);g.clip();
   g.translate(0,-5*Math.max(0,offset));g.transform(1,0,.10*offset,1,-.10*offset*split,0);fill(d.body,gradient);g.restore();
  }
  g.save();g.beginPath();g.rect(-20,-10,160,split+10);g.clip();fill(d.body,gradient);g.restore();
 }else fill(d.body,projection?ink:gradient);
 edge(d.contours);
 g.save();const [px,py]=d.pivot;
 g.translate(px,py);g.rotate(d.tilt*(l.character==="backward_guest"?smooth((dt-8)/17):sway)-tap*.055);g.translate(-px,-py);
 fill(d.head,projection?ink:gradient);
 if(!projection){
  g.save();g.globalAlpha*=.60+illumination*.70;fill(d.accent,skin);fill(d.marks,ink);g.restore();edge(d.head);
 }
 g.restore();
 if(pane){
  // The muntins remain untouched. Cool reflection runs over the figure within each pane.
  g.globalAlpha*=.12;
  g.fillStyle="#8097a0";g.beginPath();g.moveTo(9,101);g.lineTo(88,1);g.lineTo(99,1);g.lineTo(23,103);g.closePath();g.fill();
 }
 g.restore();
}
export {inferReflectionDelay,directWatcher,compileWatcher,watcherShots,posePresenceTurn,watcherPosition,drawWatcher};
