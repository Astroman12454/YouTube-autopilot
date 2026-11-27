import {drawDetailedHand,garmentDetails} from './character_detail.mjs';
import {gaitFoot} from './motion_language.mjs';
function solveJoint(origin,target,l1,l2,bend=1){
 const dx=target[0]-origin[0],dy=target[1]-origin[1],distance=Math.hypot(dx,dy),ux=distance>1e-8?dx/distance:0,uy=distance>1e-8?dy/distance:1;
 const d=Math.max(Math.abs(l1-l2)+.001,Math.min(l1+l2-.001,distance));
 const along=(l1*l1-l2*l2+d*d)/(2*d),perp=Math.sqrt(Math.max(0,l1*l1-along*along));
 return {joint:[origin[0]+ux*along-bend*uy*perp,origin[1]+uy*along+bend*ux*perp],end:[origin[0]+ux*d,origin[1]+uy*d]};
}

function bodyGeometry(a,f){
 const clamp=(x,l,h)=>Math.max(l,Math.min(h,x)),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
 const scale=a.scale??1,sign=a.facing===-1?-1:1;
 const t=Math.max(0,(f-(a.actionStart??0))/30),sit=clamp(a.sitAmount??(a.seated?1:0),0,1);
 const creature=Math.max(0,Math.min(1,a.creatureAmount??0));
 const longArms=["long_arms","hollow"].includes(a.creatureKind)?creature:0;
 const walking=!!a.gait||["walk","run","stairs_up","stairs_down"].includes(a.action),phase=t*(a.actionSpeed||1);
 const waveHand=a.waveHand||(a.action==="wave"?"right":null);
 const waveTarget=waveHand&&a[waveHand+"Hand"];
 const waveLean=a.adultAnatomy&&waveTarget&&!a.tracks?.bodyLean&&!a.fullBody&&!walking?
  (waveHand==="left"?-1:1)*2.7*smooth(clamp((92-waveTarget[1])/65,0,1)):0;
 const lean=clamp((a.bodyLean??(walking?4:a.action==="despair"?12:a.action==="recoil"?-7:0))+waveLean,a.fullBody?-90:-22,a.fullBody?90:22)*Math.PI/180;
 const standingRise=a.adultAnatomy&&!walking&&!sit&&!a.fullBody&&
  ["idle","wait","listen","look","talk"].includes(a.action||"idle")&&!a.tracks?.hipOffset&&Math.abs(a.hipOffset?.[1]??0)<.3?2.6:0;
 const bob=walking?(a.gait?1.2*(a.gaitWeight??1):2.3*Math.sin(phase*Math.PI*2)**2):0,hip=[a.hipOffset?.[0]??0,104+sit*35+(a.hipOffset?.[1]??0)-bob-standingRise];if(walking&&a.gait&&!sit){let lower=0;for(const side of [-1,1]){const ft=gaitFoot(a,side<0?"left":"right",f);if(!ft||ft.swing)continue;const width=(a.bodyWidth??1)*(a.view==="profile"?.66:a.view==="threeQuarter"?.84:1),dx=ft.local[0]-side*15*width*Math.cos(lean);const reach=Math.sqrt(Math.max(1,100.8**2-dx**2));lower=Math.max(lower,ft.local[1]-hip[1]-side*15*width*Math.sin(lean)-reach);}hip[1]+=Math.min(22,Math.max(0,lower));}
 const viewWidth=a.view==="profile"?.66:a.view==="threeQuarter"?.84:1,bodyWidth=(a.bodyWidth??1)*viewWidth;const transform=(p)=>{const x=p[0]*bodyWidth,y=p[1]-104-(a.breath||0)*Math.max(0,Math.min(1,(104-p[1])/60));return [hip[0]+x*Math.cos(lean)-y*Math.sin(lean),hip[1]+x*Math.sin(lean)+y*Math.cos(lean)]};
 const world=(p)=>[a.x+sign*scale*p[0],a.y+scale*p[1]];
 const sampleTrack=(k,frame,def)=>{if(!k?.length)return def;if(frame<=k[0].f)return k[0].v;if(frame>=k.at(-1).f)return k.at(-1).v;const i=k.findIndex(v=>v.f>frame),p=k[i-1],q=k[i];let u=(frame-p.f)/(q.f-p.f);if(p.ease==="hold")u=0;else if(p.ease!=="linear")u=smooth(u);return p.v+(q.v-p.v)*u};
 const arms={},legs={},head=transform([longArms*3,-longArms*5]);
 const standingFront=a.adultAnatomy&&!walking&&!sit&&!a.fullBody&&(!a.view||a.view==="front")
  &&["idle","wait","listen","look","talk"].includes(a.action||"idle");
 for(const side of [-1,1]){
  const name=side<0?"left":"right",hand=a[name+"Hand"]||[side*44,117];
  const engaged=a.occupiedHands?.includes(name)||a[name+"WorldTarget"];
  const controlled=engaged||a.tracks?.[name+"Hand"];
  const armRaise=a.adultAnatomy&&!engaged&&!a.fullBody?smooth(clamp((77-hand[1])/58,0,1)):0;
  const shoulder=transform([side*(28-4*longArms+2*armRaise),49+side*3*longArms-6*armRaise]);
  const stretch=controlled?0:longArms;
  let handTarget=transform([hand[0]+side*7*stretch,hand[1]+(side<0?36:45)*stretch]);const contact=a[name+"WorldTarget"],weight=clamp(a[name+"ContactWeight"]??0,0,1);if(contact){const local=[(contact[0]-a.x)/(scale*sign),(contact[1]-a.y)/scale];handTarget=handTarget.map((v,i)=>v+(local[i]-v)*weight);}
  const explicitBend=a[name+"ElbowBend"];
  // A raised wrist needs the elbow below and outside the hand. The bend
  // changes through foreshortening instead of snapping to the other solution.
  const up=[Math.sin(lean),-Math.cos(lean)];
  const elevation=(handTarget[0]-shoulder[0])*up[0]+(handTarget[1]-shoulder[1])*up[1];
  const lift=smooth(clamp((elevation+23)/43,0,1));
  const bend=explicitBend===1||explicitBend===-1?explicitBend:
   a.adultAnatomy&&!a.fullBody?side*(2*lift-1):-side;
  const defensiveForeshortening=a.adultAnatomy&&!controlled&&explicitBend===undefined?
   1-.58*clamp(a.startleProjection??0,0,1):1;
  const arm=solveJoint(shoulder,handTarget,39+7*stretch,40+32*stretch,bend*defensiveForeshortening);
  const quietArm=a.adultAnatomy&&!walking&&!sit&&!a.fullBody&&!controlled&&
   ["idle","wait","listen","look","wave"].includes(a.action||"idle");
  if(quietArm&&explicitBend!==1&&explicitBend!==-1){
   const center=(shoulder[0]+arm.end[0])/2,projection=1-(.54-.39*stretch)*(1-smooth(clamp(armRaise*3.5,0,1)));
   arm.joint[0]=center+(arm.joint[0]-center)*projection;
  }
  const waving=!engaged&&a.adultAnatomy&&waveHand===name;
  const axis=Math.atan2(arm.end[1]-arm.joint[1],arm.end[0]-arm.joint[0]);
  const palmUp=-Math.PI/2,delta=Math.atan2(Math.sin(palmUp-axis),Math.cos(palmUp-axis));
  const wristTurn=waving?clamp(delta,-.48,.48)*armRaise:0;
  arms[name]={start:shoulder,armRaise,wristTurn,palmOpen:waving?armRaise:undefined,joint:arm.joint,end:arm.end,world:world(arm.end),curl:Math.max(0,Math.min(1,a[name+"FingerCurl"]??(.38+.24*Math.sin(f/37+(side===1?1.4:0))))),grip:a[name+"Grip"]||(waving?"open":null)||(a.occupiedHands?.includes(name)?(["read","inspect"].includes(a.action)?"pinch":"grip"):null)||(a.action==="point"&&side===1?"point":(side===1&&["phone","drink","radio","write","receive","offer","open","drive"].includes(a.action)||a.action==="drive"?"grip":"relaxed"))};
  let foot=[...(a[name+"Foot"]||[side*18+sit*25,201])]; 
  if(walking&&!sit&&a.gait){foot=gaitFoot(a,name,f).local;}else if(walking&&!sit){
   const cycle=phase+(side<0?0:.5),step=Math.floor(cycle),u=cycle-step,rate=Math.max(.1,a.actionSpeed||1),start=(a.actionStart??0)+(step-(side<0?0:.5))*30/rate;
   const travel=!!a.tracks?.x?.length;
   if(travel){const old=sampleTrack(a.tracks.x,start,a.x),next=sampleTrack(a.tracks.x,start+30/rate,a.x);const wx=u<.6?old:old+(next-old)*smooth((u-.6)/.4);foot[0]=side*18+sign*(wx-a.x)/scale;}
   else foot[0]=side*18+(u<.6?11-22*u/.6:-11+22*smooth((u-.6)/.4));
   if(u>=.6)foot[1]-=12*Math.sin(Math.PI*(u-.6)/.4);
  }
  const pelvis=transform([side*15,104]),leg=solveJoint(pelvis,foot,50,51,side===1?-1:1);
  if(standingFront&&!a[name+"Foot"]){
   const central=(leg.end[0]+pelvis[0])/2;
   leg.joint[0]=central+(leg.joint[0]-central)*.40;
  }
  legs[name]={start:pelvis,joint:leg.joint,end:leg.end,world:world(leg.end)};
 }
 return {head,hip,arms,legs,lean,sit,world,transform};
}

function blendBodyPose(current,previous,u){
 const k=Math.max(0,Math.min(1,u)),t=k*k*(3-2*k),p={...current};
 for(const key of ["leftHand","rightHand","leftFoot","rightFoot","hipOffset"]){const defaults={leftHand:[-44,118],rightHand:[44,118],leftFoot:[-18,201],rightFoot:[18,201],hipOffset:[0,0]};if(!current.tracks?.[key]&&(previous[key]||current[key])){const a=previous[key]||defaults[key],b=current[key]||defaults[key];p[key]=a.map((x,i)=>x+(b[i]-x)*t);}}
 for(const key of ["headTilt","bodyLean","breath"]){if(!current.tracks?.[key]&&(previous[key]!==undefined||current[key]!==undefined))p[key]=(previous[key]||0)+((current[key]||0)-(previous[key]||0))*t;}
 if(previous.fullBody||current.fullBody)p.fullBody=true;
 const a=previous.sitAmount??(previous.seated?1:0),b=current.sitAmount??(current.seated?1:0);if(!current.tracks?.sitAmount)p.sitAmount=a+(b-a)*t;
 return p;
}

function drawMasterBody(g,a,c,f,drawHead){
 const b=bodyGeometry(a,f),ink="#3b3435",shirt=c.shirt||"#81939c",dark=c.dark||"#596872",pants=c.pants||"#424850",skin=c.skin||"#d6a47e",shade=c.shade||"#ad7d64";
 const line=(points,color,width)=>{g.beginPath();points.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.strokeStyle=color;g.lineWidth=width;g.lineJoin="round";g.lineCap="round";g.stroke()};
 const shape=(points,fill,stroke=ink,width=1.3)=>{g.beginPath();points.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.lineJoin="round";g.stroke();}};
 const oval=(x,y,rx,ry,color)=>{g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=color;g.fill()};
 const limb=(l,color,width)=>{line([l.start,l.joint,l.end],ink,width+2.3);line([l.start,l.joint,l.end],color,width);line([l.start,l.joint,l.end],color,width-1);};
 const drawHand=(l,side)=>drawDetailedHand(g,l,c,side);
 const drawArm=(l,name)=>{limb(l,shirt,c.sleeveWidth??15);line([l.joint,l.end],shirt,(c.sleeveWidth??15)-2);const cuff=l.end.map((x,i)=>x+(l.joint[i]-x)*.14);line([cuff,l.end],dark,12);drawHand(l,name);};
 g.save();g.translate(a.x,a.y);g.scale((a.scale??1)*(a.facing===-1?-1:1),a.scale??1);
 if(a.groundShadow!==false){const feet=Object.values(b.legs).map(l=>l.end);oval((feet[0][0]+feet[1][0])/2,Math.max(feet[0][1],feet[1][1])+8,37,5,"#15161a30");}for(const name of ["left","right"]){const l=b.legs[name];limb(l,pants,20);const [x,y]=l.end;shape([[x-11,y-4],[x+7,y-4],[x+17,y+2],[x+17,y+7],[x-12,y+7]],"#303238",ink,1);line([[x-10,y+5],[x+15,y+5]],"#55565b",1);}
 drawArm(b.arms.left,"left");
 const T=b.transform,view=a.view||"front";
 const torso=[[-11,32],[-28,40],[-35,53],[-30,83],[-24,111],[24,111],[30,83],[35,53],[28,40],[11,32]].map(T);
 const lightDir=c.lightDirection??-1;const cloth=g.createLinearGradient(32*lightDir,36,-32*lightDir,110);cloth.addColorStop(0,shirt);cloth.addColorStop(1,dark);shape(torso,cloth);
 shape([[20,43],[35,53],[30,83],[24,111],[15,108]].map(T),dark,null);
 if(view!=="back"){
  const wardrobe=c.wardrobe||"jacket";
  if(wardrobe==="sweater"){line([[-13,34],[0,42],[13,34]].map(T),dark,3.1);line([[-19,101],[19,101]].map(T),dark,1.2);}
  else if(wardrobe==="hoodie"||wardrobe==="tshirt"){line([[-12,34],[0,44],[12,34]].map(T),dark,2);}
  else if(wardrobe==="suit"){shape([[-11,32],[0,47],[11,32],[14,80],[-14,80]].map(T),"#e7e3d6",dark,.6);shape([[0,44],[-5,50],[0,78],[5,50]].map(T),"#a75e4d",dark,.5);shape([[-13,33],[-25,42],[-9,69],[-18,83],[-4,107]].map(T),dark,null);shape([[13,33],[25,42],[9,69],[18,83],[4,107]].map(T),dark,null);}
  else if(wardrobe==="blouse"){line([[-13,34],[-8,43],[0,47],[8,43],[13,34]].map(T),"#e0b9b2",2.4);line([[0,48],[0,104]].map(T),dark,.9);for(let i=0;i<4;i++){const [x,y]=T([0,59+i*10]);oval(x,y,1.3,1.3,"#e6c3ba");}}
  else{shape([[-11,32],[0,46],[-10,57],[-20,39]].map(T),"#d6d4c9",dark,.7);shape([[11,32],[0,46],[10,57],[20,39]].map(T),"#d6d4c9",dark,.7);line([[0,47],[0,109]].map(T),dark,1.8);line([[-23,79],[-13,79]].map(T),dark,1.4);line([[13,79],[23,79]].map(T),dark,1.4);}
 }else line([[-18,47],[0,51],[18,47]].map(T),dark,1);
 line([[-21,106],[21,106]].map(T),dark,1.3);garmentDetails(g,b,a,c);
 drawArm(b.arms.right,"right");
 g.save();g.translate(...b.head);g.rotate(b.lean+(a.headTilt||0)*Math.PI/180);drawHead(g,a,c,f);g.restore();g.restore();
}
export {solveJoint,bodyGeometry,blendBodyPose,drawMasterBody};
