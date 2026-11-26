// Adult illustrated portraits: curved anatomical landmarks, layered tonal planes and individual identity.
function drawNoirHead(g,a,c,f,faceState){
 const s=faceState(a,c,f),fear=s.open>1.17||['fear','shock'].includes(a.expression)&&!(a.expressionMix>.8),cold=a.uncanny===true,smile=s.curve>.43,age=c.ageDetail||0,seed=c.seed||1;
 const skin=c.skin||'#a5988b',shade=c.shade||'#625952',ink='#171a1c',hair=c.hair||'#202224';
 const M=(...v)=>['moveTo',...v],L=(...v)=>['lineTo',...v],Q=(...v)=>['quadraticCurveTo',...v],B=(...v)=>['bezierCurveTo',...v],Z=['closePath'];
 const path=(steps,fill,stroke=null,w=.65)=>{g.beginPath();for(const [k,...v] of steps)g[k](...v);if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.stroke();}};
 const oval=(x,y,rx,ry,col)=>{g.beginPath();g.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,Math.PI*2);g.fillStyle=col;g.fill()};
 const grad=(x,y,X,Y,stops)=>{const v=g.createLinearGradient(x,y,X,Y);for(const [k,col] of stops)v.addColorStop(k,col);return v;};
 const tint=(hex,other,k)=>'#'+[1,3,5].map(i=>Math.round(parseInt(hex.slice(i,i+2),16)*(1-k)+parseInt(other.slice(i,i+2),16)*k).toString(16).padStart(2,'0')).join('');
 const lit=tint(skin,'#d9c6b2',.28),mid=tint(skin,shade,.33),deep=tint(shade,'#20252a',.38),side=c.lightDirection===1?1:-1;
 const jaw=1+(seed===2?.07:seed===4?-.10:0),brow=seed===3?-.8:0,nose=seed===5?1.5:seed===4?-1:0;
 g.save();g.scale((c.headWidth??1)*.96,c.headHeight??1);
 path([M(-9,22),L(-11,39),Q(0,49,11,39),L(9,22),Z],grad(-12,27,12,39,[[0,skin],[.6,shade],[1,deep]]),ink,.7);
 for(const k of [-1,1]){path([M(k*20,-8),Q(k*28,-11,k*26,2),Q(k*25,10,k*20,11),Z],shade,ink,.6);path([M(k*23,-3),Q(k*26,0,k*22,5)],null,deep,.8);}
 const outline=[M(-22,-19),B(-21,-35,-8,-40,5,-38),B(19,-37,24,-26,24,-10),B(25,4,22,16,17*jaw,23),Q(9*jaw,34,0,35),Q(-10*jaw,34,-18*jaw,23),B(-24,15,-25,0,-22,-19),Z];
 path(outline,grad(side*24,-17,-side*25,9,[[0,lit],[.46,skin],[.72,mid],[1,deep]]),ink,1.1);
 // Soft plane transitions rather than a single opaque polygon splitting the face.
 path([M(side*20,-16),Q(side*10,-19,side*7,-9),Q(side*12,1,side*16,5),Q(side*20,9,side*17,18),Q(side*11,27,side*5,28),Q(side*16,19,side*12,12),Q(side*5,7,side*6,-2),Q(side*8,-12,side*20,-16),Z],tint(skin,lit,.45)+'55');
 path([M(-side*20,-17),Q(-side*12,-19,-side*6,-7),Q(-side*13,4,-side*14,10),Q(-side*20,17,-side*10,29),Q(-side*22,24,-side*23,6),Z],deep+'66');
 const hs=c.hairStyle||'short';
 if(hs==='long')path([M(-24,-12),Q(-30,-38,-6,-44),Q(17,-47,25,-25),Q(31,0,29,37),L(18,43),Q(22,10,18,-20),Q(3,-30,-15,-19),Q(-20,10,-17,42),L(-29,36),Z],hair,ink,1);
 else if(hs==='swept')path([M(-23,-15),Q(-29,-32,-15,-40),Q(1,-48,20,-37),Q(30,-29,24,-10),L(17,-24),Q(0,-38,-13,-24),Z],hair,ink,.9);
 else path([M(-24,-16),Q(-30,-34,-15,-39),Q(0,-47,18,-38),Q(28,-28,24,-12),Q(16,-25,6,-28),Q(-5,-23,-17,-25),Z],hair,ink,.9);
 for(let i=0;i<14;i++){const x=-20+i*3.15,y=-29-Math.sin(i*Math.PI/13)*8;path([M(x,y),Q(x+3+(hs==='swept'?4:0),y-5,x+6,y-2)],null,tint(hair,c.highlight||'#73726c',.55)+'80',.55);}
 if(Math.abs(s.yaw)>1.15){path(outline,hair);g.restore();return;}
 for(const k of [-1,1]){
  const x=k*(10.7+(seed===2?.6:0)),y=-4+k*.35+brow,raise=fear?2.7:s.raise*1.4,open=cold?2.1:Math.max(.13,Math.min(fear?4.3:3.0,3.35*s.open));
  path([M(x-8.4,y-1),Q(x-5,y-8,x+2,y-7),Q(x+9,y-5,x+8,y+2),Q(x+4,y+8,x-4,y+6),Q(x-9,y+4,x-8.4,y-1),Z],deep+'9a');
  const inner=k<0?x+6:x-6,outer=k<0?x-7:x+7;
  path([M(outer,y-7-raise*.3),Q(x,y-10-raise,inner,y-7-raise*(fear?.95:.5))],null,hair,1.65);
  if(open<.45){path([M(x-6,y),Q(x,y+1.6,x+6,y)],null,ink,1.2);continue;}
  const eye=[M(x-6.3,y+.3),Q(x-1.5,y-open*1.65,x+6,y-.15),Q(x+1,y+open*.9,x-6.3,y+.3),Z];
  path(eye,tint('#c4c1b5',skin,.20),ink,.7);
  g.save();g.beginPath();for(const [m,...v] of eye)g[m](...v);g.clip();
  const gx=x+(cold?0:s.gazeX*1.7),gy=y+(cold?0:s.gazeY*.9);
  oval(gx,gy,cold?1.35:2.5,2.7,cold?'#343c3b':tint('#657574',shade,.35));
  oval(gx,gy,cold?.8:1.15,1.8,ink);oval(gx-.62,gy-.88,.46,.46,'#d0c9b7');g.restore();
  path([M(x-6.3,y+.3),Q(x-1.5,y-open*1.65,x+6,y-.15)],null,ink,1.05);
  path([M(x-6,y+4.7),Q(x,y+6.3+age*1.3,x+5.2,y+4.2)],null,deep+'bb',.63);
  if(fear||age>.3)path([M(x-6,y-11-raise),Q(x,y-13-raise,x+4,y-11-raise)],null,shade+'99',.5);
 }
 path([M(-2,-5),Q(-1,2,-4.5-nose*.4,9),Q(-6,13,0,13),Q(5+nose,12,4+nose,8),Q(1,0,2,-4),Z],grad(-4,0,5,11,[[0,lit+'66'],[.5,skin],[1,shade]]));
 path([M(-5,10),Q(-3,14,0,12),Q(3,14,5+nose,10)],null,deep,.8);
 path([M(-1,13),L(-1,16)],null,shade,.7);
 const y=20,round=a.speechActive?s.round:0,w=(smile?10.5+age:7.2)*(1-round*.42),curve=smile?2.7:fear?-1.1:0,opening=a.speechActive?Math.min(7,s.mouth*(5.5+round*2)):cold&&!smile?0:Math.min(5,Math.max(fear?1.3:0,s.mouth*4));
 path([M(-w,y-curve),Q(-2,y-1.5-opening*.22,w,y-curve+(cold?.7:0)),Q(3,y+opening*1.55+1,-w,y-curve),Z],opening>.7?'#292225':tint(shade,skin,.2),deep,.65);
 if(smile&&opening>1.8)path([M(-w+2,y-curve+1),Q(0,y+1,w-2,y-curve+1),L(w-3,y+2.2),Q(0,y+3,-w+3,y+2),Z],'#a49d8d');
 path([M(-w,y-curve),Q(0,y+curve*.55,w,y-curve+(cold?.7:0))],null,ink,.9);
 path([M(-4,25),Q(1,27,5,24.8)],null,lit+'88',.75);
 if(smile||age>.45)for(const k of [-1,1])path([M(k*9,12),Q(k*14,16,k*13,23)],null,deep+'99',.62);
 if(fear){path([M(-3,-17),Q(0,-20,4,-17)],null,shade,.7);path([M(-5,-20),Q(0,-23,5,-20)],null,shade+'88',.55);}
 if(c.beard){for(let i=0;i<31;i++){const x=-17+(i%16)*2.2,y=20+Math.floor(i/16)*4+Math.sin((i%16)*Math.PI/15)*6;path([M(x,y),L(x-.3,y+1.4)],null,hair+'b0',.62);}}
 if(c.glasses==='rect'){for(const k of [-1,1])path([M(k*10.7-8,-11),Q(k*10.7+8,-12,k*10.7+8,-10),L(k*10.7+7,3),Q(k*10.7,6,k*10.7-7,3),Z],null,'#252c30',1.3);path([M(-2,-5),Q(0,-7,2,-5)],null,'#252c30',1);}
 for(let i=0;i<10;i++){const x=-side*(12+(i%4)*1.9),y=8+Math.floor(i/4)*4;path([M(x,y),L(x-side*2.5,y+2)],null,deep+'60',.42);}
 g.restore();
}
function drawNoirBody(g,a,c,f,bodyGeometry,faceState,drawHand){
 const b=bodyGeometry(a,f),shirt=c.shirt||'#43494b',dark=c.dark||'#252a2e',pants=c.pants||'#22282b',ink='#111619';
 const poly=(p,col)=>{g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=col;g.fill()};
 const line=(p,col,w=.8)=>{g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=col;g.lineWidth=w;g.lineJoin='round';g.lineCap='round';g.stroke()};
 const segment=(p,q,w1,w2,col)=>{const dx=q[0]-p[0],dy=q[1]-p[1],n=Math.hypot(dx,dy)||1,x=-dy/n,y=dx/n;const l=(v,w,s)=>[v[0]+x*w*s,v[1]+y*w*s];poly([l(p,w1,1),l(q,w2,1),l(q,w2,-1),l(p,w1,-1)],col);poly([p,q,l(q,w2,-1),l(p,w1,-1)],ink+'55');line([l(p,w1,1),l(q,w2,1)],'#7b80804a',.8)};
 const arm=(l,name)=>{segment(l.start,l.joint,9,7.8,shirt);segment(l.joint,l.end,7.8,5.8,shirt);const q=l.end.map((v,i)=>v+(l.joint[i]-v)*.15);segment(q,l.end,6.2,5.8,dark);const bend=l.joint;line([[bend[0]-3,bend[1]-2],[bend[0]+4,bend[1]+2]],ink+'85',.7);drawHand(g,l,c,name)};
 g.save();g.translate(a.x,a.y);g.scale((a.scale??1)*(a.facing===-1?-1:1),a.scale??1);
 if(a.groundShadow!==false){const feet=Object.values(b.legs).map(l=>l.end);g.beginPath();g.ellipse((feet[0][0]+feet[1][0])/2,Math.max(feet[0][1],feet[1][1])+8,30,3,0,0,Math.PI*2);g.fillStyle='#090e1170';g.fill();}
 for(const l of Object.values(b.legs)){segment(l.start,l.joint,12,9,pants);segment(l.joint,l.end,9,6.5,pants);const [x,y]=l.end;poly([[x-8,y-5],[x+7,y-5],[x+13,y+1],[x+13,y+7],[x-9,y+7]],ink);}
 arm(b.arms.left,'left');
 const T=b.transform;
 poly([[-10,34],[-28,41],[-35,52],[-28,81],[-23,111],[23,111],[28,82],[35,52],[28,41],[10,34]].map(T),(()=>{const gr=g.createLinearGradient(-30,45,30,110);gr.addColorStop(0,shirt);gr.addColorStop(.62,shirt);gr.addColorStop(1,dark);return gr;})());
 poly([[8,35],[28,41],[35,52],[28,82],[23,111],[3,110],[10,78]].map(T),dark);
 if(c.wardrobe==='suit'){poly([[-10,34],[0,44],[10,34],[9,75],[-9,75]].map(T),'#9c9e98');poly([[0,44],[-3,50],[0,79],[4,50]].map(T),'#513e41');poly([[-12,35],[-24,43],[-7,70],[-13,78],[-2,108]].map(T),dark);poly([[12,35],[24,43],[7,70],[13,78],[2,108]].map(T),dark);}else if(c.wardrobe==='jacket'){poly([[-12,34],[-18,43],[-4,66],[0,49],[4,66],[18,43],[12,34]].map(T),dark);line([[0,49],[0,109]].map(T),ink,1.2);}else{poly([[-10,34],[0,45],[10,34],[16,43],[0,51],[-16,43]].map(T),dark);line([[-15,42],[0,49],[15,42]].map(T),'#777e794d',.9);}
 line([[-27,49],[-19,74],[-22,104]].map(T),'#90918b44',1);line([[4,55],[3,106]].map(T),'#10171b',1);
 for(let i=0;i<5;i++)line([[-23+i,84+i*4],[-14+i,89+i*4]].map(T),'#14191d55',.65);
 arm(b.arms.right,'right');
 g.save();g.translate(...b.head);g.rotate(b.lean+(a.headTilt||0)*Math.PI/180);drawNoirHead(g,a,c,f,faceState);g.restore();g.restore();
}
export {drawNoirHead,drawNoirBody};
