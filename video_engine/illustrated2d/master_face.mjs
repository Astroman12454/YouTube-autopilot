import {faceLayout} from './evidence_direction.mjs';
import {blinkAmount} from './living_character.mjs';
import {hairDetails,facialDetails} from './character_detail.mjs';
function faceState(a,c,f){
 const expressions={neutral:[1,0,0,0,0],smile:[.68,.45,.85,.07,0],fear:[1.37,1,.06,.72,.30],sad:[.72,.50,-.76,.04,.95],angry:[.68,-.52,-.48,.08,-.82],blink:[.04,0,0,0,0],talk:[1,.1,.15,.6,0],doubt:[.85,.68,-.28,.04,.56],shock:[1.5,1.15,0,.95,.4],tired:[.46,-.1,-.28,.03,.25],relief:[.64,.22,.55,.05,.12],focus:[.72,-.16,-.12,.01,-.32]};
 const clamp=(x,l,h)=>Math.max(l,Math.min(h,x));const base=expressions[a.expression||"neutral"]||expressions.neutral,next=expressions[a.nextExpression]||base,t=clamp(a.expressionMix??0,0,1);
 const emotion=expressions[a.emotionExpression]||base,weight=clamp(a.emotionWeight??0,0,1);const [open,raise,curve,mouth,brow]=base.map((v,i)=>{const x=v+(next[i]-v)*t;return x+(emotion[i]-x)*weight;});
 const q=a.faceSignals||{};
 const automaticBlink=blinkAmount(a,c,f),authoredBlink=a.blinkAmount!==undefined||a.tracks?.blinkAmount;
 const blink=Math.max(authoredBlink?automaticBlink:automaticBlink*(1-.92*(q.still??0)),q.squeeze??0);
 const yaw=clamp(a.headYaw??a.yaw??({front:0,threeQuarter:.48,profile:.95,back:1.8}[a.view||"front"]??0),-1.8,1.8);
 const voice=clamp(Number(a.talk)||0,0,1);const micro=a.microExpression===false?0:Math.sin((f+(c.seed||0)*17)/23)*.035;
 const jaw=a.speechActive?0:q.jaw??0,tension=q.tension??0;
 const shapedMouth=clamp(Math.max(mouth*(1-.72*tension),voice*.72,jaw*.97),0,1);
 return {yaw,open:Math.max(.035,(open+micro+(q.eyes??0)*.69)*(1-blink)),
  raise:raise+micro+(q.brow??0)*.91,brow:brow+tension*.53,
  curve:clamp(curve+(q.smile??0)*.83,-1,1),mouth:a.speechActive?voice*.86:shapedMouth,
  round:clamp(a.mouthRound??.3,0,1),jaw,tension,smileAsym:q.asym??0,
  tremor:(q.tremor??0)*Math.sin(f*1.83),pupil:1-.19*(q.eyes??0),still:q.still??0,
  gazeX:clamp(a.gazeX??a.gaze??0,-1,1),gazeY:clamp(a.gazeY??0,-1,1)};
}

function drawMasterHead(g,a,c,f){
 const s=faceState(a,c,f),skin=c.skin||"#d6a47e",shade=c.shade||"#a77b63",hair=c.hair||"#393332",highlight=c.highlight||"#685047",back=Math.abs(s.yaw)>1.15,turn=Math.max(-1,Math.min(1,s.yaw)),layout=faceLayout(turn),shift=layout.shift,profile=layout.eyes.length===1,edge="#49382f";
 const ellipse=(x,y,rx,ry,fill)=>{g.beginPath();g.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,Math.PI*2);g.fillStyle=fill;g.fill()};
 const path=(commands,fill,stroke,width=1)=>{g.beginPath();for(const [method,...args] of commands)g[method](...args);if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.lineCap="round";g.lineJoin="round";g.stroke()}};
 const M=(...a)=>["moveTo",...a],Q=(...a)=>["quadraticCurveTo",...a],C=(...a)=>["bezierCurveTo",...a],L=(...a)=>["lineTo",...a],Z=["closePath"];
 g.save();g.scale((c.headWidth??1)*(1-.16*Math.min(1,Math.abs(turn))),(c.headHeight??1));
 // Fixed head pivot and one silhouette; only features, gaze and visible side change.
 path([M(-12,25),L(-12,41),Q(0,49,12,41),L(12,25),Z],shade);
 if(c.hairStyle==="long")path([M(-31,-17),Q(-38,7,-30,40),Q(-19,45,-13,31),L(18,29),Q(22,44,31,42),Q(39,5,30,-18),Z],hair);
 if(!back){const near=turn<0?1:-1;ellipse(near*31,2,6,10,shade);if(!profile)ellipse(-near*31,2,6*(1-Math.abs(turn)*.55),10,skin);}else{ellipse(-31,2,5,9,shade);ellipse(31,2,5,9,shade);}
 const lightDir=c.lightDirection??-1;const grad=g.createLinearGradient(26*lightDir,-34,-30*lightDir,32);grad.addColorStop(0,skin);grad.addColorStop(.75,skin);grad.addColorStop(1,shade);
 path([M(-32,-8),C(-32,-33,-17,-43,0,-43),C(21,-43,33,-27,33,-5),Q(33+Math.max(0,turn)*7,1,33+Math.max(0,turn)*7,7),Q(31,12,32,16),C(33,20,23+turn*6,35,turn*8,37),C(-23+turn*5,35,-32,20,-32,16),Q(-31,12,-33+Math.min(0,turn)*7,7),Q(-33+Math.min(0,turn)*7,1,-32,-8),Z],back?hair:grad,edge,.65);
 if(back){path([M(-25,-15),Q(-7,-39,19,-29),Q(27,-25,27,-13)],null,highlight,1.1);if(c.hairStyle==="long")ellipse(0,-41,13,12,hair);hairDetails(g,c,turn,true);g.restore();return;}
 if(c.hairStyle==="long"){path([M(-32,-4),Q(-38,-25,-21,-39),Q(4,-53,24,-36),Q(36,-27,32,-5),L(24,-16),Q(13,-20,5,-29),Q(-12,-12,-25,-14),L(-30,8),Z],hair);ellipse(-10,-43,12,10,hair)}
 else if(c.hairStyle==="swept")path([M(-32,-3),Q(-37,-31,-17,-40),Q(13,-48,30,-29),L(32,-9),Q(18,-24,9,-24),Q(-5,-18,-21,-22),L(-29,-3),Z],hair);
 else path([M(-32,-3),Q(-36,-26,-20,-39),Q(3,-48,22,-35),Q(36,-26,32,-4),L(24,-18),Q(10,-27,-2,-21),Q(-14,-18,-25,-22),Z],hair);
 g.save();
 if(c.hairStyle!=="curly"&&c.hairStyle!=="long"){g.beginPath();if(c.hairStyle==="swept"){g.moveTo(-32,-3);g.quadraticCurveTo(-37,-31,-17,-40);g.quadraticCurveTo(13,-48,30,-29);g.lineTo(32,-9);g.quadraticCurveTo(18,-24,9,-24);g.quadraticCurveTo(-5,-18,-21,-22);g.lineTo(-29,-3);}else{g.moveTo(-32,-3);g.quadraticCurveTo(-36,-26,-20,-39);g.quadraticCurveTo(3,-48,22,-35);g.quadraticCurveTo(36,-26,32,-4);g.lineTo(24,-18);g.quadraticCurveTo(10,-27,-2,-21);g.quadraticCurveTo(-14,-18,-25,-22);}g.closePath();g.clip();}
 path([M(-21,-32),Q(-5,-42,15,-33)],null,highlight,.9);hairDetails(g,c,turn,false);g.restore();
 const eyes=layout.eyes;
 if(c.horror){
  // Chiaroscuro facial planes; narrow tired eyes and angular cheek shadows.
  path([M(-29,-13),Q(-22,-3,-18,13),L(-8,27),Q(-23,26,-29,11),Z],'#29282c55');
  path([M(29,-14),Q(21,-2,17,13),L(9,29),Q(25,22,30,7),Z],'#181d2266');
  path([M(-8,-20),Q(-2,-10,-4,7),L(-9,15),Q(0,11,5,14),L(8,4),Q(4,-10,8,-19)],'#302d3355');
  path([M(-16,21),Q(-7,26,-4,29),Q(0,34,8,28),L(18,21),Q(11,34,0,36),Q(-12,34,-16,21),Z],'#1e20234d');
  for(const eye of eyes){const x=eye.x;ellipse(x,-2,9.0*eye.hScale,10.5,'#343035');path([M(x-8,-1),Q(x,5,x+8,1),Q(x+4,9,x-4,8),Z],'#62565b');path([M(x-7,8),Q(x,10,x+6,8)],null,'#392e32',.65);}
  path([M(-23,-19),Q(-17,-24,-7,-21)],null,'#b0a39b35',.8);path([M(7,-20),Q(16,-23,23,-18)],null,'#b0a39b24',.8);
 }
 for(const eye of eyes){const {x,w,hScale,side}=eye;
  const y=-3,h=(c.horror?3.2:5.3)*s.open*hScale;const visibility=Math.min(1,w/1.6);g.save();g.globalAlpha*=visibility;
  const by=y-11-s.raise*3,tilt=-s.brow*side;
  path([M(x-w-1,by+tilt*2),Q(x,by-2.4,x+w+1,by-tilt*2)],null,hair,2.3);
  if(h<.7){path([M(x-w,y),Q(x,y+1,x+w,y)],null,edge,Math.min(1.7,w));g.restore();continue}
  ellipse(x,y,w,h,c.horror?"#a5a4a0":"#f6e9d6");g.save();g.beginPath();g.ellipse(x,y,Math.max(.1,w),Math.max(.1,h),0,0,Math.PI*2);g.clip();
  const irisX=x+s.gazeX*w*.38,irisY=y+s.gazeY*Math.min(h*.35,1.8);ellipse(irisX,irisY,Math.min(c.horror?1.8:2.7,w*.68),Math.min(c.horror?2.4:4.0,h*.89),c.horror?"#13171a":"#342f2b");ellipse(irisX-.7,irisY-1.1,Math.min(c.horror?.35:.75,w*.22),Math.min(c.horror?.45:.9,h*.3),c.horror?"#9daab0":"#fff4df");
  g.restore();path([M(x-w,y),Q(x,y-h-1,x+w,y)],null,edge,Math.min(.85,w));g.restore();
 }
 const nose=layout.nose;path([M(nose,1),Q(nose+turn*6-1,7,nose+turn*5+2,10)],null,shade,1.4);
 const mx=layout.mouth,my=20,mw=((c.horror?10:8)+Math.abs(s.curve)*(c.horror?5:2))*(a.speechActive?1-.38*s.round:1);
 if(s.mouth>.15){const mh=2+s.mouth*6;path([M(mx-mw*.75,my),Q(mx,my-2-s.curve*2,mx+mw*.75,my),Q(mx,my+mh*2,mx-mw*.75,my),Z],"#593a35");if(s.curve>.3)path([M(mx-mw*.58,my),Q(mx,my+3,mx+mw*.58,my)],null,"#f5e5cc",2);}
 else path([M(mx-mw,my-s.curve*2),Q(mx,my+s.curve*(c.horror?4:7),mx+mw,my-s.curve*2)],null,c.horror?"#2b2227":"#67483e",c.horror?1.3:1.8);
 if(c.horror){path([M(mx-5,my+5),Q(mx,my+7,mx+5,my+5)],null,"#91817c55",.7);path([M(nose-3,2),L(nose-5,9),Q(nose,13,nose+4,9)],null,"#42383b",.7);if(a.expression==="smile"){path([M(mx-mw-1,my-3),L(mx-mw-3,my+1)],null,"#372b30",.9);path([M(mx+mw+1,my-3),L(mx+mw+3,my+1)],null,"#372b30",.9);}}
 if(c.beard){path([M(-21+shift*.3,15),Q(0,34,21+shift*.3,15),Q(18,33,0,36),Q(-18,33,-21+shift*.3,15),Z],"#493e352b");}
 facialDetails(g,c,s,shift,profile,layout.eyes);g.restore();
}
export {faceState,drawMasterHead};
