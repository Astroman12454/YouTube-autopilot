import {mixColor} from './art_direction.mjs';
// Adult illustrated portraits: curved anatomical landmarks, layered tonal planes and individual identity.
function drawNoirHead(g,a,c,f,faceState){
 const s=faceState(a,c,f),fear=s.open>1.17||['fear','shock'].includes(a.expression)&&!(a.expressionMix>.8),cold=a.uncanny===true,smile=s.curve>.43,age=c.ageDetail||0,seed=c.seed||1;
 const amount=Math.max(0,Math.min(1,a.creatureAmount??0)),distortion=a.creatureKind==="distorted"?amount:0;
 const hollow=a.creatureKind==="hollow"?amount:0;
 const faceless=a.creatureKind==="faceless"?amount:hollow,longArms=a.creatureKind==="long_arms"?amount:hollow;
 const skin=mixColor(c.skin||'#a5988b','#686970',hollow*.88),shade=mixColor(c.shade||'#625952','#242932',hollow*.9),ink='#171a1c',hair=c.hair||'#202224';
 const M=(...v)=>['moveTo',...v],L=(...v)=>['lineTo',...v],Q=(...v)=>['quadraticCurveTo',...v],B=(...v)=>['bezierCurveTo',...v],Z=['closePath'];
 const path=(steps,fill,stroke=null,w=.65)=>{g.beginPath();for(const [k,...v] of steps)g[k](...v);if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.stroke();}};
 const oval=(x,y,rx,ry,col)=>{g.beginPath();g.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,Math.PI*2);g.fillStyle=col;g.fill()};
 const grad=(x,y,X,Y,stops)=>{const v=g.createLinearGradient(x,y,X,Y);for(const [k,col] of stops)v.addColorStop(k,col);return v;};
 const tint=(hex,other,k)=>'#'+[1,3,5].map(i=>Math.round(parseInt(hex.slice(i,i+2),16)*(1-k)+parseInt(other.slice(i,i+2),16)*k).toString(16).padStart(2,'0')).join('');
 const intensity=Math.max(0,Math.min(1,c.lightIntensity??.45)),lit=tint(skin,'#d9c6b2',.12+intensity*.24),mid=tint(skin,shade,.24+intensity*.12),deep=tint(shade,'#20252a',.30+intensity*.13),side=c.lightDirection===1?1:-1;
 const turn=Math.max(-.85,Math.min(.85,s.yaw||0)),turnAbs=Math.abs(turn),shift=turn*9;
 const soft=(x,y,rx,ry,col,alpha)=>{g.save();g.translate(x,y);g.scale(rx,ry);const gr=g.createRadialGradient(0,0,0,0,0,1),rgb=[1,3,5].map(i=>parseInt(col.slice(i,i+2),16)).join(',');gr.addColorStop(0,'rgba('+rgb+','+alpha+')');gr.addColorStop(.55,'rgba('+rgb+','+(alpha*.55)+')');gr.addColorStop(1,'rgba('+rgb+',0)');g.fillStyle=gr;g.fillRect(-1,-1,2,2);g.restore();};
 const features=c.faceShape,old=features?Math.max(0,(age-.62)/.38):0,back=Math.abs(s.yaw)>1.15;
 const jaw=features?.jaw??(1+(seed===2?-.11:seed===3?.07:seed===5?.10:seed===4?-.05:0));
 const brow=features?.brow??(seed===3?-.8:seed===2?.45:0),nose=features?.nose??(seed===5?1.5:seed===2?-1.25:seed===4?-1:0);
 const fullHead=features&&!c.adultAnatomy?1.23:1;
 g.save();g.scale(fullHead*(c.headWidth??1)*.96*(1-turnAbs*.12)*(1-longArms*.16),(c.headHeight??1)*(1+distortion*.17+longArms*.13)*(features&&!c.adultAnatomy?1.10:1));
 if(distortion)g.transform(1,.13*distortion,-.11*distortion,1,0,0);
 if(!c.adultAnatomy)path([M(-9,22),L(-11,39),Q(0,49,11,39),L(9,22),Z],grad(-12,27,12,39,[[0,skin],[.6,shade],[1,deep]]),ink,.7);
 for(const k of [-1,1]){path([M(k*20,-8),Q(k*28,-11,k*26,2),Q(k*25,10,k*20,11),Z],shade,ink,.6);path([M(k*23,-3),Q(k*26,0,k*22,5)],null,deep,.8);}
 const jawDrop=s.jaw*6;
 const crease=(commands,width,alpha)=>{
  if(alpha<=0)return;
  g.save();g.globalAlpha*=alpha;path(commands,null,deep,width);
  g.translate(side*.48,.63);g.globalAlpha*=.60;path(commands,null,lit,Math.max(.32,width*.73));g.restore();
 };
 const outline=[M(-22,-19),B(-21,-35,-8,-40,5,-38),B(19,-37,24,-26,24,-10),B(25,4,22+old*1.9,16+old*2,17*jaw,23+old*2),Q(9*jaw+shift*.4,34+jawDrop+distortion*9,shift*.7+distortion*5,35+jawDrop+distortion*8),Q(-10*jaw+shift*.4,34+jawDrop+distortion*8,-18*jaw,23+old*2),B(-24-old*1.7,15,-25,0,-22,-19),Z];
 path(outline,grad(side*24,-17,-side*25,9,[[0,lit],[.46,skin],[.72,mid],[1,deep]]),ink,.75);
 g.save();g.beginPath();for(const [k,...v] of outline)g[k](...v);g.clip();soft(side*10,-17,19,16,lit,.22);soft(side*12,11,12,9,lit,.20);soft(-side*15,17,13,20,deep,.27);soft(shift,30,15,8,deep,.19);soft(shift+side*9,12,10,7,tint(skin,'#ae7968',.55),.18);soft(shift-side*10,9,11,9,tint(shade,'#576a73',.44),.19);soft(shift,8,6,6,tint(skin,'#b58a79',.55),.15);soft(shift,-5,5,12,lit,.13);
 // Stable, tiny skin marks use cast identity, never time-varying random noise.
 for(let i=0;i<62;i++){const u=Math.sin((seed*79+i)*127.1)*43758.5453,v=Math.sin((seed*89+i)*311.7)*43758.5453,x=-21+42*(u-Math.floor(u)),y=-28+59*(v-Math.floor(v));if(Math.abs(x-shift)<8&&y>15&&y<24)continue;oval(x,y,.12+(i%4)*.055,.12+(i%3)*.06,i%3?deep+'30':lit+'45');}g.restore();
 if(old>0){
  g.save();g.globalAlpha*=old*.44;
  for(let i=0;i<7;i++){
   const x=shift+(i%2?1:-1)*(11+(i%4)*2.1),y=8+((seed+i*7)%13);
   oval(x,y,.35+(i%3)*.18,.28+(i%2)*.22,shade);
  }
  g.restore();
 }
 // Soft plane transitions rather than a single opaque polygon splitting the face.
 path([M(side*20,-16),Q(side*10,-19,side*7,-9),Q(side*12,1,side*16,5),Q(side*20,9,side*17,18),Q(side*11,27,side*5,28),Q(side*16,19,side*12,12),Q(side*5,7,side*6,-2),Q(side*8,-12,side*20,-16),Z],tint(skin,lit,.45)+'55');
 path([M(-side*20,-17),Q(-side*12,-19,-side*6,-7),Q(-side*13,4,-side*14,10),Q(-side*20,17,-side*10,29),Q(-side*22,24,-side*23,6),Z],deep+'66');
 const hs=c.hairStyle||'short',hairLight=tint(hair,c.highlight||'#73726c',.40),hairDark=tint(hair,'#0e1519',.48),hairFill=grad(side*23,-40,-side*20,12,[[0,hairLight],[.37,hair],[1,hairDark]]);
 const hairShape=hs==='bun'?
  [M(-24,-12),Q(-29,-37,-9,-43),Q(9,-48,23,-31),Q(29,-16,21,-6),Q(21,-19,14,-27),Q(4,-32,-2,-30),Q(-16,-20,-23,-12),Z]:
  hs==='receding'?(back?
   [M(-22,-26),Q(-18,-10,0,-11),Q(17,-10,23,-25),Q(29,-18,21,8),Q(8,20,-10,16),Q(-25,7,-24,-10),Z]:
   [M(-24,-6),Q(-29,-23,-18,-35),Q(-8,-42,2,-39),Q(16,-42,21,-31),Q(27,-25,24,-5),L(19,-5),Q(19,-24,11,-29),Q(7,-33,2,-28),Q(-4,-33,-13,-29),Q(-20,-24,-19,-6),Z]):
  hs==='bob'?
   [M(-26,24),Q(-35,-27,-14,-41),Q(8,-50,24,-30),Q(32,-8,28,24),Q(20,29,14,26),Q(22,12,20,-14),Q(12,-16,3,-29),Q(-8,-18,-20,-18),Q(-23,12,-15,26),Q(-24,27,-26,24),Z]:
  hs==='long'?[M(-24,-12),Q(-30,-38,-6,-44),Q(17,-47,25,-25),Q(31,0,29,37),L(18,43),Q(22,10,18,-20),Q(3,-30,-15,-19),Q(-20,10,-17,42),L(-29,36),Z]:
  hs==='swept'?[M(-23,-15),Q(-29,-32,-15,-40),Q(1,-48,20,-37),Q(30,-29,24,-10),L(17,-24),Q(0,-38,-13,-24),Z]:
   [M(-24,-16),Q(-30,-34,-15,-39),Q(0,-47,18,-38),Q(28,-28,24,-12),Q(16,-25,6,-28),Q(-5,-23,-17,-25),Z];
 if(back&&features&&hs!=='receding')path(outline,hairDark);
 if(hs==='bun'){
  const x=back?2:-17+shift*.8,y=back?-19:-29;
  path([M(x-9,y+3),Q(x-14,y-8,x-1,y-12),Q(x+12,y-13,x+13,y-2),Q(x+10,y+8,x-9,y+3),Z],hairFill,ink,.55);
  for(let i=0;i<4;i++)path([M(x-7+i*3,y-5),Q(x-2+i*2,y-9,x+6+i*.8,y-1)],null,hairLight+'9a',.52);
 }
 path(hairShape,hairFill,ink,.65);
 if(features){g.save();g.beginPath();for(const [k,...v] of hairShape)g[k](...v);g.clip();}
 for(let i=0;i<34;i++){const x=-21+i*1.23,y=-28-Math.sin(i*Math.PI/33)*9,offset=Math.sin(seed*3+i*1.7)*1.5;path([M(x,y+offset),B(x+1,y-4,x+4+(hs==='swept'?4:0),y-7,x+6,y-1)],null,tint(hair,c.highlight||'#73726c',features ? .66 : .48)+(i%3===0?'85':'45'),.42);}
 if(hs==='long'||hs==='bob')for(const k of [-1,1])for(let i=0;i<5;i++){const x=k*(19+i*1.6);path([M(x,-18),B(x+k*3,-1,x-k*2,22,x+k*2,35)],null,tint(hair,c.highlight||'#73726c',.4)+'65',.5);}
 if(features)g.restore();
 if(back){if(!features)path(outline,hair);g.restore();return;}
 if(old>0){
  const lift=Math.max(-1,Math.min(2,s.raise));
  const forehead=hs==='receding'?3:2;
  for(let i=0;i<forehead;i++){
   const y=-26+i*3.5-lift*.55,spread=(12+i*1.3)*(1-turnAbs*.34);
   crease([M(shift-spread,y+1),Q(shift-2,y-.7,shift+spread*.33,y),Q(shift+spread*.73,y+.5,shift+spread,y+1.6)],.64,old*(i===1?.72:.49));
  }
  crease([M(shift-3,-17),Q(shift-2,-15,shift-3,-13),M(shift+1,-18),Q(shift+4,-15,shift+3,-13)],.61,old*.77);
 }
 for(const k of [-1,1]){
  const x=k*(10.7+(seed===2?.6:0))+shift*.70,y=-4+k*.35+brow+k*distortion*5,raise=fear?2.7+s.raise*.35:s.raise*1.4,open=cold&&!a.faceSignals&&!features?2.05:
   Math.max(.10,Math.min(fear?4.7:2.65-old*.43,3.12*s.open))*(1+k*distortion*.37);
  const far=Math.max(0,k*turn),eyeScale=1-far*(features ? .72 : .42);
  g.save();if(features)g.globalAlpha*=1-Math.max(0,(far-.38)/.47)*.90;
  g.translate(x,0);g.scale(eyeScale,1);g.translate(-x,0);
  soft(x,y-.5,9.5,7.8,deep,.48);soft(x,y+4,7.8,3.5,tint(shade,'#58616b',.35),.25);
  const inner=k<0?x+6:x-6,outer=k<0?x-7:x+7;const browTension=(s.brow||0)*1.1;
  path([M(outer,y-7-raise*.3),Q(x,y-10-raise,inner,y-7-raise*(fear?.95:.5)-browTension)],null,hair,1.35);for(let i=0;i<8;i++){const u=i/7,px=outer+(inner-outer)*u,py=y-7-Math.sin(Math.PI*u)*(2.5+raise*.5)-raise*.3;path([M(px,py+.5),Q(px+(inner-outer)*.04,py-.8,px+(inner-outer)*.08,py-1.15)],null,hair+'a0',.32);}
  if(old>0){
   crease([M(outer,y+1),Q(outer+k*3,y+1,outer+k*4,y+3),M(outer-k,y+2),Q(outer+k*2,y+4,outer+k*3,y+6)],.56,old*.68);
   crease([M(x-4.8,y+5.4),Q(x,y+8.7,x+3.8,y+6.9)],.73,old*.68);
  }
  if(open<.45){path([M(x-6,y),Q(x,y+1.6,x+6,y)],null,ink,1.2);g.restore();continue;}
  const eye=[M(x-6.3,y+.3),Q(x-1.5,y-open*1.65,x+6,y-.15),Q(x+1,y+open*.9,x-6.3,y+.3),Z];
  path(eye,grad(x,y-open*1.6,x,y+open,[[0,tint('#919b98',shade,.37)],[.52,tint('#b9b9ac',skin,.37)],[1,tint('#8e9a96',skin,.41)]]),deep,.5);
  g.save();g.beginPath();for(const [m,...v] of eye)g[m](...v);g.clip();
  const gx=x+(s.gazeX*(cold?1.15:1.7)),gy=y+(s.gazeY*(cold?.65:.9));
  oval(gx,gy,cold?2.28:2.5,2.7,cold?'#343b39':tint('#657574',shade,.35));
  oval(gx,gy,(cold?1.12:1.15)*s.pupil,1.8*s.pupil,ink);if(!cold){for(let i=0;i<7;i++){const t=i*2*Math.PI/7;path([M(gx+Math.cos(t)*1.35,gy+Math.sin(t)*1.35),L(gx+Math.cos(t)*2.2,gy+Math.sin(t)*2.35)],null,deep+'80',.24);}}oval(gx+side*.65,gy-.88,cold?.28:.40,cold?.26:.37,lit);g.restore();
  path([M(x-6.3,y+.3),Q(x-1.5,y-open*1.65,x+6,y-.15)],null,ink,1.05);
  path([M(x-6,y+4.7),Q(x,y+6.3+age*1.3,x+5.2,y+4.2)],null,deep+'bb',.63);
  if(fear||age>.3)path([M(x-6,y-11-raise),Q(x,y-13-raise,x+4,y-11-raise)],null,shade+'99',.5);
  g.restore();
 }
 g.save();g.translate(shift,0);
 path([M(-2,-5),Q(-1,2,-4.5-nose*.4,9),Q(-6,13,0,13),Q(5+nose,12,4+nose,8),Q(1,0,2,-4),Z],grad(-4,0,5,11,[[0,lit+'66'],[.5,skin],[1,shade]]));
 path([M(-5,10),Q(-3,14,0,12),Q(3,14,5+nose,10)],null,deep,.8);
 path([M(-3,10),Q(-4,11,-2,11.5)],null,ink,.7);path([M(2,11.5),Q(4,11,4+nose,10)],null,ink,.65);
 path([M(-2,-2),Q(-1,3,-2.8,8)],null,lit+'99',.7);
 path([M(-1,13),L(-1,16)],null,shade,.7);
 const y=20+distortion*3+s.tremor*.85,round=a.speechActive?s.round:.36*s.jaw;
 const w=(smile?10.5+age:7.2)*(1-round*.42)+distortion*4.5;
 const curve=Math.max(-2,Math.min(3,(s.curve||0)*3.1+(fear?-.95:0)));
 const opening=distortion*6+(a.speechActive?Math.min(7,s.mouth*(5.5+round*2)):
  cold&&!smile&&!a.faceSignals&&!features?0:Math.min(8,Math.max(fear?1.2:0,s.mouth*4)+s.jaw*3.8));
 const left=y-curve+s.smileAsym*2.1,right=y-curve+(cold?.7:0)-distortion*6-s.smileAsym*3.6;
 const lower=y+opening*1.55+1+jawDrop*.19;
 const upperLip=tint(skin,'#785451',.40),lowerLip=tint(skin,'#be9688',.27);
 path([M(-w,left),Q(-w*.40,y-3-opening*.18,0,y-1.9),Q(w*.38,y-3-opening*.18,w,right),Q(0,y+1,-w,left),Z],upperLip);
 path([M(-w,left),Q(-2,y-1.5-opening*.22,w,right),Q(3,lower,-w,left),Z],opening>.7?'#292225':tint(shade,skin,.2),deep,.48);
 path([M(-w,left),Q(0,lower+1,w,right),Q(0,lower+3,-w,left),Z],lowerLip+'95');
 if(smile&&opening>1.8)path([M(-w+2,left+1),Q(0,y+1,w-2,right+1),L(w-3,y+2.2),Q(0,y+3,-w+3,y+2),Z],'#a49d8d');
 path([M(-w,left),Q(0,y+curve*.55,w,right)],null,ink,.9+s.tension*.33);
 path([M(-w*.7,y+.5+opening*.6),Q(0,y+2.2+opening*.6,w*.67,y+.6+opening*.5)],null,lowerLip+'9a',.8);
 path([M(-4,25+jawDrop),Q(1,27+jawDrop,5,24.8+jawDrop)],null,lit+'88',.75);
 if(smile||age>.45)for(const k of [-1,1])path([M(k*9,12),Q(k*14,16,k*13,23)],null,deep+'99',.62);
 if(old>0){
  for(const k of [-1,1]){
   const reach=1-Math.max(0,k*turn)*.5;
   crease([M(k*7.9,11.5),Q(k*13,15.2,k*(13+Math.abs(curve)*.55),21.5+jawDrop*.22)],.88,old*reach*.77);
   crease([M(k*(w+1),y+1.4),Q(k*(w+2.5),y+4,k*(w+2),y+6.3+jawDrop*.26)],.61,old*reach*.70);
   crease([M(k*17,21),Q(k*17.3,25,k*12.2,28+jawDrop*.36)],.74,old*reach*.48);
  }
 }
 if(fear){path([M(-3,-17),Q(0,-20,4,-17)],null,shade,.7);path([M(-5,-20),Q(0,-23,5,-20)],null,shade+'88',.55);}
 g.restore();
 if(c.beard){for(let i=0;i<31;i++){const x=-17+(i%16)*2.2,y=20+Math.floor(i/16)*4+Math.sin((i%16)*Math.PI/15)*6;path([M(x,y),L(x-.3,y+1.4)],null,hair+'b0',.62);}}
 if(faceless>0){
  g.save();g.globalAlpha=faceless;
  path([M(-20,-20),Q(0,-27,20,-19),Q(24,6,17,22),Q(6,35,-4,32),Q(-22,25,-22,4),Z],
   grad(side*21,-17,-side*22,18,[[0,lit],[.43,skin],[.73,mid],[1,deep]]));
  soft(side*5,-6,13,12,lit,.20);soft(-side*8,13,9,13,deep,.18);
  if(hollow>0){
   const socket=(x,y,s)=>{
    soft(x,y,10*s,15*s,'#10141a',.78);
    path([M(x-4*s,y-7*s),Q(x+3*s,y-12*s,x+5*s,y-2*s),
          Q(x+4*s,y+10*s,x,y+9*s),Q(x-6*s,y+2*s,x-4*s,y-7*s),Z],'#11161a');
    path([M(x-4*s,y+4*s),Q(x,y+11*s,x+4*s,y+5*s)],null,lit+'50',.6);
   };
   socket(-9,-3,.91);socket(8,-5,1);
   path([M(-2,12),Q(3,11,4,18),Q(9,25,4,30),Q(-4,31,-4,23),Q(-2,18,-2,12),Z],'#1d2025',deep,.75);
  }
  g.restore();
 }
 if(c.glasses==='rect'&&faceless<.7){g.save();g.translate(shift*.70,0);for(const k of [-1,1])path([M(k*10.7-8,-11),Q(k*10.7+8,-12,k*10.7+8,-10),L(k*10.7+7,3),Q(k*10.7,6,k*10.7-7,3),Z],null,'#252c30',1.1);path([M(-2,-5),Q(0,-7,2,-5)],null,'#252c30',1);g.restore();}
 for(let i=0;i<10;i++){const x=-side*(12+(i%4)*1.9),y=8+Math.floor(i/4)*4;path([M(x,y),L(x-side*2.5,y+2)],null,deep+'60',.42);}
 g.restore();
}
function drawNoirBody(g,a,c,f,bodyGeometry,faceState,drawHand){
 const amount=Math.max(0,Math.min(1,a.creatureAmount??0)),hollow=a.creatureKind==="hollow"?amount:0;
 const stretch=a.creatureKind==="long_arms"?amount:hollow;
 if(hollow)c={...c,shirt:mixColor(c.shirt,'#282934',hollow*.88),dark:mixColor(c.dark,'#151921',hollow*.94),
  pants:mixColor(c.pants,'#25232a',hollow*.84),skin:mixColor(c.skin,'#77717a',hollow*.7),shade:mixColor(c.shade,'#30323a',hollow*.75)};
 const b=bodyGeometry(a,f),shirt=c.shirt||'#43494b',dark=c.dark||'#252a2e',pants=c.pants||'#22282b',ink='#111619';
 const poly=(p,col)=>{g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=col;g.fill()};
 const line=(p,col,w=.8)=>{g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=col;g.lineWidth=w;g.lineJoin='round';g.lineCap='round';g.stroke()};
 const normal=(p,q)=>{
  const dx=q[0]-p[0],dy=q[1]-p[1],length=Math.hypot(dx,dy)||1;
  return [-dy/length,dx/length];
 };
 const offset=(p,n,w)=>[p[0]+n[0]*w,p[1]+n[1]*w];
 const lerp=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t);
 const traceLimb=(l,widths)=>{
  const {start,joint,end}=l,n0=normal(start,joint),n1=normal(joint,end);
  const outline=side=>{
   const a=offset(start,n0,widths[0]*side),b=offset(joint,n0,widths[1]*side);
   const c=offset(joint,n1,widths[1]*side),d=offset(end,n1,widths[2]*side);
   return {a,b,c,d,softB:lerp(b,a,.20),softC:lerp(c,d,.20)};
  };
  const outer=outline(1),inner=outline(-1);
  g.moveTo(...outer.a);
  g.quadraticCurveTo(...lerp(outer.a,outer.b,.42),...outer.softB);
  g.bezierCurveTo(...outer.b,...outer.c,...outer.softC);
  g.lineTo(...outer.d);g.quadraticCurveTo(...end,...inner.d);
  g.lineTo(...inner.softC);g.bezierCurveTo(...inner.c,...inner.b,...inner.softB);
  g.quadraticCurveTo(...lerp(inner.a,inner.b,.42),...inner.a);
  const cap=lerp(start,joint,-widths[0]*.72/(Math.hypot(joint[0]-start[0],joint[1]-start[1])||1));
  g.quadraticCurveTo(...cap,...outer.a);g.closePath();
 };
 const clothLight=(p,q,color)=>{const gr=g.createLinearGradient(...p,...q);gr.addColorStop(0,color);gr.addColorStop(.45,color);gr.addColorStop(1,dark);return gr;};
 const legFabric=(l)=>{
  const n=normal(l.start,l.joint),side=c.lightDirection===1?-1:1;
  g.beginPath();traceLimb(l,[13,9.5,6.8]);
  g.fillStyle=clothLight(offset(l.start,n,13*side),offset(l.start,n,-13*side),pants);g.fill();
 };
 const T=b.transform;
 const sleeveBase=c.wardrobe==='hoodie'?1.12:c.wardrobe==='blouse'?.93:1;
 const sleeve=sleeveBase*(1-stretch*.22);
 const sleeves=Object.entries(b.arms).map(([name,l])=>{
  // Extend the garment into the chest at its shoulder socket. Only the
  // fabric overlaps here: the arm and hand anchors keep their rig geometry.
  const root=lerp(l.start,T([0,44]),.26);
  const fabric={...l,start:root};
  const widths=[12.2+1.7*l.armRaise,8.2,5.8].map(w=>w*sleeve);
  return {name,l,fabric,widths};
 });
 const finishSleeve=({l,name})=>{
  const n=normal(l.joint,l.end),cuff=lerp(l.end,l.joint,.115);
  poly([offset(cuff,n,6*sleeve),offset(l.end,n,5.8*sleeve),offset(l.end,n,-5.8*sleeve),offset(cuff,n,-6*sleeve)],dark);
  line([offset(cuff,n,-4.5*sleeve),offset(cuff,n,4.5*sleeve)],'#aab2ac40',.7);
  const crease=lerp(l.joint,l.end,.12);
  line([offset(crease,n,-3.9*sleeve),l.joint,offset(crease,n,3.9*sleeve)],'#19222938',.8);
  if(stretch>.01&&!a.occupiedHands?.includes(name)){
   g.save();const [x,y]=l.end;g.translate(x,y);g.scale(1+stretch*.1,1+stretch*.48);g.translate(-x,-y);
   drawHand(g,l,c,name);g.restore();
  }else drawHand(g,l,c,name);
 };
 g.save();g.translate(a.x,a.y);g.scale((a.scale??1)*(a.facing===-1?-1:1),a.scale??1);
 if(a.groundShadow!==false){const feet=Object.values(b.legs).map(l=>l.end);g.beginPath();g.ellipse((feet[0][0]+feet[1][0])/2,Math.max(feet[0][1],feet[1][1])+8,30,3,0,0,Math.PI*2);g.fillStyle='#090e1170';g.fill();}
 for(const [name,l] of Object.entries(b.legs)){
  legFabric(l);const [x,y]=l.end;
  const front=!a.view||a.view==="front"||a.view==="back",direction=front&&name==="left"?-1:1;
  const toe=front?11:16,point=(dx,dy)=>[x+dx*direction,y+dy];
  poly([point(-7,-5),point(6,-5),point(toe-2,0),point(toe,5),point(toe-2,8),point(-8,8)],ink);
  line([point(-6,6),point(toe-2,6)],'#72797980',.9);line([point(1,-3),point(6,1)],'#72797950',.65);
 }
 const hips=[[-23,101],[-22,115],[-14,124],[-7,123],[0,119],[7,123],[14,124],[22,115],[23,101]].map(T);
 const wool=g.createLinearGradient(...T([-24,104]),...T([25,121]));
 wool.addColorStop(0,mixColor(pants,dark,.55));wool.addColorStop(.55,pants);wool.addColorStop(1,mixColor(pants,'#14181d',.23));
 poly(hips,wool);line([[0,111],[0,119],[-5,124]].map(T),'#14191d77',.75);

 const torso=[[-10,34],[-24,39],[-32,48],[-33,57],[-28,77],[-25,99],[-23,111],[21,112],[26,103],[28,79],[33,57],[32,48],[24,39],[10,34]].map(([x,y])=>T([x*(1-.16*stretch),y]));
 const lightSide=c.lightDirection===1?1:-1,bodyGrad=clothLight(T([lightSide*48,38]),T([-lightSide*54,98]),shirt);
 const traceTorso=()=>{
  g.moveTo(...torso[0]);
  for(let i=1;i<torso.length;i++){
   const p=torso[i],q=torso[(i+1)%torso.length];
   g.quadraticCurveTo(...p,(p[0]+q[0])/2,(p[1]+q[1])/2);
  }
  g.quadraticCurveTo(...torso[0],...torso[0]);g.closePath();
 };
 // Use one fill and one light field for the upper garment, including both sleeves.
 g.beginPath();traceTorso();
 for(const {fabric,widths} of sleeves)traceLimb(fabric,widths);
 g.fillStyle=bodyGrad;g.fill();
 g.beginPath();traceTorso();
 // Fine weave and cloth shading follow the torso transform and stay clipped to its silhouette.
 g.save();g.clip();for(let i=0;i<38;i++){const x=-30+(i%13)*4.8,y=44+Math.floor(i/13)*21;line([[x,y],[x+.6,y+15]].map(T),'#a1a9a215',.32);}for(let i=0;i<8;i++){const y=55+i*6.5;line([[-26,y],[0,y+1.2],[26,y]].map(T),'#12191d20',.38);}g.restore();
 poly([[8,35],[28,41],[35,52],[28,82],[23,111],[3,110],[10,78]].map(([x,y])=>T([-lightSide*x,y])),dark+'42');
 for(const k of [-1,1]){const upper=b.arms[k<0?"left":"right"],seam=lerp(T([k*24,47]),upper.start,.7);line([T([k*23,42]),seam],dark+"48",.75);}
 // The neck is separate from the scaled head, connected to the original clavicle geometry.
 if(c.adultAnatomy){const neck=g.createLinearGradient(-9,19,9,36);neck.addColorStop(0,c.skin||'#a5988b');neck.addColorStop(1,c.shade||'#625952');poly([[-7,20],[-8,32],[-14,39],[0,46],[14,39],[8,32],[7,20]].map(T),neck);poly([[-7,20],[7,20],[7,27],[-6,30]].map(T),'#14191b60');
  if(c.faceShape&&c.ageDetail>.85){
   line([[-6,28],[-1,29],[4,28]].map(T),c.shade+'99',.60);
   line([[-5,32],[0,33],[5,31]].map(T),c.shade+'77',.56);
  }
  const swallow=a.faceSignals?.throat??0;
  if(swallow>0){
   const y=32+5*swallow;
   poly([[-2,y-2],[1,y-3],[4,y],[1,y+4],[-2,y+2]].map(T),mixColor(c.skin,c.shade,.48)+'92');
   line([[-2,y-2],[1,y-3],[3,y]].map(T),'#c5ad994f',.8);
  }}
 if(c.fieldKit){
  const back=a.view==="back";
  if(back){
   poly([[-22,40],[20,42],[24,75],[20,91],[-20,90],[-25,78]].map(T),'#303432');
   poly([[-17,46],[15,47],[17,56],[-17,55]].map(T),'#55564a');
   line([[-16,71],[16,71],[17,83],[-17,83],[-16,71]].map(T),'#8b8266',1.1);
  }else{
   for(const side of [-1,1]){
    poly([[side*14,35],[side*21,42],[side*17,88],[side*10,90]].map(T),'#303430');
    line([[side*16,56],[side*21,57],[side*20,64],[side*15,63]].map(T),'#9f9272',1.2);
   }
   poly([[5,54],[15,54],[16,62],[5,62]].map(T),'#c0a47d');
   line([[8,58],[13,58]].map(T),'#493d30',1.1);
   line([[-26,90],[0,97],[24,92]].map(T),'#584639',2.1);
  }
 }
 if(a.view==="back"){
  line([[-16,39],[-8,43],[0,44],[9,43],[16,39]].map(T),dark,2.6);
  line([[-27,51],[-16,54],[0,58],[16,54],[27,51]].map(T),'#a2a99c3b',.8);
  if(c.wardrobe==="hoodie")poly([[-18,37],[-10,43],[12,43],[18,37],[14,61],[0,72],[-15,62]].map(T),dark);
 }else if(c.wardrobe==='hoodie'){poly([[-19,36],[-27,43],[-13,54],[0,61],[13,54],[27,43],[19,36],[0,46]].map(T),dark);line([[-17,40],[0,53],[17,40]].map(T),'#969f963d',1.1);for(const k of [-1,1])line([[k*6,48],[k*8,65],[k*8,76]].map(T),'#9ca39b85',.9);poly([[-22,94],[-13,83],[13,83],[22,94],[19,104],[-19,104]].map(T),dark+'60');}else if(c.wardrobe==='sweater'){for(let i=-18;i<=18;i+=3)line([[i,102],[i,110]].map(T),'#a3aaa042',.55);line([[-15,36],[0,46],[15,36]].map(T),dark,3);}else if(c.wardrobe==='suit'){poly([[-10,34],[0,44],[10,34],[9,75],[-9,75]].map(T),'#9c9e98');poly([[0,44],[-3,50],[0,79],[4,50]].map(T),'#513e41');poly([[-12,35],[-24,43],[-7,70],[-13,78],[-2,108]].map(T),dark);poly([[12,35],[24,43],[7,70],[13,78],[2,108]].map(T),dark);}else if(c.wardrobe==='jacket'){poly([[-12,34],[-18,43],[-4,66],[0,49],[4,66],[18,43],[12,34]].map(T),dark);line([[0,49],[0,109]].map(T),ink,1.2);}else{poly([[-10,34],[0,45],[10,34],[16,43],[0,51],[-16,43]].map(T),dark);line([[-15,42],[0,49],[15,42]].map(T),'#777e794d',.9);}
 line([[-27,49],[-19,74],[-22,104]].map(T),'#90918b44',1);if(a.view!=='back'&&c.wardrobe==='jacket')line([[4,55],[3,106]].map(T),'#10171b',1);
 for(let i=0;i<5;i++)line([[-23+i,84+i*4],[-14+i,89+i*4]].map(T),'#14191d55',.65);
 for(const k of [-1,1]){line([[k*28,44],[k*22,57],[k*26,70]].map(T),'#aab0a43c',.85);line([[k*24,94],[k*17,102],[k*8,106]].map(T),'#14191d80',.8);}
 if(a.view!=='back'&&(c.wardrobe==='blouse'||c.wardrobe==='jacket'))for(let i=0;i<4;i++){const [x,y]=T([2,63+i*11]);g.beginPath();g.ellipse(x,y,1.15,1.15,0,0,Math.PI*2);g.fillStyle='#858a8060';g.fill();}
 for(const sleeve of sleeves){
  const {l,fabric,widths,name}=sleeve;
  const sign=name==="right"?1:-1,center=T([0,82])[0];
  if((l.end[0]-center)*sign<21){
   g.beginPath();traceLimb(fabric,widths);g.fillStyle=bodyGrad;g.fill();
  }
  finishSleeve(sleeve);
 }
 g.save();g.translate(...b.head);g.rotate(b.lean+(a.headTilt||0)*Math.PI/180);if(c.adultAnatomy){g.translate(0,6);g.scale(c.anatomyHeadScale??.59,c.anatomyHeadScale??.59);}drawNoirHead(g,a,c,f,faceState);
 if(c.fieldKit){
  const yaw=faceState(a,c,f).yaw;
  const arc=(commands,col,w)=>{g.beginPath();for(const [k,...v] of commands)g[k](...v);g.strokeStyle=col;g.lineWidth=w;g.lineCap="round";g.stroke();};
  const M=(...v)=>["moveTo",...v],Q=(...v)=>["quadraticCurveTo",...v];
  arc([M(-23,-3),Q(-29,-41,0,-40),Q(28,-42,24,-3)],"#242a2c",3.4);
  for(const k of [-1,1]){
   g.beginPath();g.ellipse(k*23,0,3.8,8,k*.11,0,Math.PI*2);g.fillStyle="#252b2e";g.fill();
   if(Math.abs(yaw)<1.14&&k===1)arc([M(24,3),Q(24,16,11,18)],"#343b3b",1.8);
  }
 }
 g.restore();g.restore();
}
export {drawNoirHead,drawNoirBody};
