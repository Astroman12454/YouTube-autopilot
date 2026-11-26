// Original adult graphic-novel rendering. Pose and contact geometry remain shared.
function drawNoirHead(g,a,c,f,faceState){
 const s=faceState(a,c,f),fear=['fear','shock'].includes(a.expression),cold=a.uncanny===true;
 const poly=(p,col)=>{g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=col;g.fill()};
 const line=(p,col,w=.8)=>{g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=col;g.lineWidth=w;g.lineJoin='round';g.lineCap='round';g.stroke()};
 const oval=(x,y,rx,ry,col)=>{g.beginPath();g.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,Math.PI*2);g.fillStyle=col;g.fill()};
 const skin=c.skin||'#a5988b',shade=c.shade||'#625952',ink='#15191b',light='#c5b5a2';
 g.save();g.scale((c.headWidth??1)*.96,c.headHeight??1);
 poly([[-9,24],[-10,42],[0,47],[10,42],[9,24]],shade);
 // Adult angular skull, asymmetrical directional lighting; no round cartoon outline.
 poly([[-23,-19],[-18,-34],[-5,-39],[10,-37],[22,-26],[25,-7],[23,11],[18,23],[8,33],[-3,35],[-15,28],[-22,16],[-25,-2]],ink);
 poly([[-20,-20],[-16,-30],[-4,-34],[12,-32],[20,-19],[22,1],[18,18],[8,29],[-2,31],[-13,24],[-20,12],[-22,-3]],skin);
 poly([[-21,-15],[-13,-22],[-7,-14],[-9,-4],[-14,6],[-10,17],[-1,31],[-13,24],[-20,12],[-22,-3]],light+'40');
 poly([[12,-32],[20,-19],[22,1],[18,18],[8,29],[-2,31],[3,19],[10,10],[6,1],[10,-9],[4,-19]],shade);
 poly([[18,-6],[24,-7],[25,2],[20,10],[17,6]],shade);
 poly([[-20,-7],[-25,-8],[-26,0],[-21,9],[-19,5]],shade);
 const hair=c.hair||'#1c1e20';
 if(c.hairStyle==='long'){poly([[-24,-24],[-17,-37],[1,-42],[18,-34],[27,-20],[29,31],[20,41],[17,-17],[7,-28],[-14,-23],[-19,39],[-29,30]],hair);}
 else{poly([[-24,-18],[-25,-27],[-17,-38],[-3,-43],[11,-39],[24,-29],[25,-12],[18,-22],[8,-29],[-6,-25],[-18,-19]],hair);}
 for(let i=0;i<6;i++){const x=-17+i*6;line([[x,-30-(i%3)*2],[x+5,-36+(i%2)],[x+9,-32]],'#66655b55',.55);}
 if(Math.abs(s.yaw)>1.15){poly([[-22,-25],[-11,-39],[11,-38],[24,-22],[22,13],[10,30],[-13,27],[-24,11]],hair);g.restore();return;}
 for(const side of [-1,1]){
  const x=side*10.6,raise=fear?2.0:s.raise*1.7,y=-4+(side===1?.7:0),h=Math.max(.2,Math.min(fear?3.5:2.1,2.7*s.open));
  poly([[x-8,y-3],[x-4,y-6],[x+5,y-5],[x+8,y-2],[x+6,y+5],[x-3,y+6],[x-8,y+1]],'#343034');
  line([[x-7,y-7-raise],[x-2,y-9-raise],[x+6,y-6-raise]],ink,1.3);
  if(h<.55&&!cold){line([[x-6,y],[x+5,y+1]],ink,1.1);continue;}
  const hi=cold?2.0:h;
  poly([[x-5.8,y],[x-2.8,y-hi],[x+2.5,y-hi*.78],[x+5.5,y+.25],[x+2,y+hi*.6],[x-2,y+hi*.66]],'#b7b0a4');
  oval(x+(cold?0:s.gazeX*1.5),y+(cold?0:s.gazeY*.65),cold?1.0:1.55,Math.min(hi+.1,2.6),'#14191b');
  line([[x-6,y],[x-2.8,y-hi],[x+2.5,y-hi*.78],[x+5.5,y+.25]],ink,.85);
  line([[x-5,y+5],[x+1,y+6],[x+4,y+5]],shade,.6);
 }
 poly([[-2,-2],[1,0],[5,10],[1,13],[-5,10],[-2,8]],shade);
 line([[-1,-1],[-4,8],[-2,11]],'#dfc6a443',.8);line([[-4,11],[0,12],[4,11]],ink,.8);
 const y=20,mouth=Math.min(4.0,Math.max(0,s.mouth*4)),smile=cold||a.expression==='smile',w=smile?10:6.8;
 if(mouth>.8&&!cold){poly([[-w,y],[0,y-1.2],[w,y+.5],[3,y+mouth],[-2,y+mouth+1]],'#272126');line([[-w+1,y],[0,y-1],[w-1,y+.5]],'#8a776c',.65);}
 else{line([[-w,y-(smile?2.4:0)],[0,y+(smile?2.1:-.5)],[w,y-(smile?2.4:0)]],ink,1.25);if(smile){line([[-w-1,y-3],[-w-2,y]],shade,.9);line([[w+1,y-3],[w+2,y]],shade,.9);}}
 line([[-4,26],[1,27],[5,25]],'#6d615a',.65);
 if(c.beard)poly([[-18,16],[-11,24],[-2,30],[8,28],[16,18],[10,30],[-2,33],[-15,26]],'#292a2a99');
 // sparse ink hatching on the shadow plane, fixed to the face, not animated noise
 for(let i=0;i<6;i++)line([[12+i*.75,10+i*1.9],[17+i*.35,7+i*1.9]],'#29292c65',.45);
 g.restore();
}
function drawNoirBody(g,a,c,f,bodyGeometry,faceState,drawHand){
 const b=bodyGeometry(a,f),shirt=c.shirt||'#43494b',dark=c.dark||'#252a2e',pants=c.pants||'#22282b',ink='#111619';
 const poly=(p,col)=>{g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=col;g.fill()};
 const line=(p,col,w=.8)=>{g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=col;g.lineWidth=w;g.lineJoin='round';g.lineCap='round';g.stroke()};
 const segment=(p,q,w1,w2,col)=>{const dx=q[0]-p[0],dy=q[1]-p[1],n=Math.hypot(dx,dy)||1,x=-dy/n,y=dx/n;const l=(v,w,s)=>[v[0]+x*w*s,v[1]+y*w*s];poly([l(p,w1,1),l(q,w2,1),l(q,w2,-1),l(p,w1,-1)],col);poly([p,q,l(q,w2,-1),l(p,w1,-1)],ink+'55');line([l(p,w1,1),l(q,w2,1)],'#7b80804a',.8)};
 const arm=(l,name)=>{segment(l.start,l.joint,9,7,shirt);segment(l.joint,l.end,7,5.4,dark);drawHand(g,l,c,name)};
 g.save();g.translate(a.x,a.y);g.scale((a.scale??1)*(a.facing===-1?-1:1),a.scale??1);
 if(a.groundShadow!==false){const feet=Object.values(b.legs).map(l=>l.end);g.beginPath();g.ellipse((feet[0][0]+feet[1][0])/2,Math.max(feet[0][1],feet[1][1])+8,30,3,0,0,Math.PI*2);g.fillStyle='#090e1170';g.fill();}
 for(const l of Object.values(b.legs)){segment(l.start,l.joint,12,9,pants);segment(l.joint,l.end,9,6.5,pants);const [x,y]=l.end;poly([[x-8,y-5],[x+7,y-5],[x+13,y+1],[x+13,y+7],[x-9,y+7]],ink);}
 arm(b.arms.left,'left');
 const T=b.transform;
 poly([[-10,34],[-28,41],[-35,52],[-28,81],[-23,111],[23,111],[28,82],[35,52],[28,41],[10,34]].map(T),shirt);
 poly([[8,35],[28,41],[35,52],[28,82],[23,111],[3,110],[10,78]].map(T),dark);
 poly([[-10,34],[0,45],[10,34],[16,43],[0,56],[-16,43]].map(T),'#171c20');
 line([[-27,49],[-19,74],[-22,104]].map(T),'#90918b44',1);line([[4,55],[3,106]].map(T),'#10171b',1);
 for(let i=0;i<5;i++)line([[-23+i,84+i*4],[-14+i,89+i*4]].map(T),'#14191d55',.65);
 arm(b.arms.right,'right');
 g.save();g.translate(...b.head);g.rotate(b.lean+(a.headTilt||0)*Math.PI/180);drawNoirHead(g,a,c,f,faceState);g.restore();g.restore();
}
export {drawNoirHead,drawNoirBody};
