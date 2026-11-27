function drawDetailedHand(g,l,c,side){
 const skin=c.skin||"#d6a47e",shade=c.shade||"#ad7d64",size=c.handScale??1,angle=Math.atan2(l.end[1]-l.joint[1],l.end[0]-l.joint[0])-Math.PI/2+(l.wristTurn??0),mode=l.grip||"relaxed";
 const path=(steps,fill,stroke=shade,width=.75)=>{g.beginPath();for(const [k,...v] of steps)g[k](...v);if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.lineCap="round";g.lineJoin="round";g.stroke();}};
 const M=(...v)=>["moveTo",...v],L=(...v)=>["lineTo",...v],Q=(...v)=>["quadraticCurveTo",...v],Z=["closePath"];
 g.save();g.translate(...l.end);g.rotate(angle);g.scale((side==="left"?-1:1)*size,size);
 const dir=c.lightDirection===1?1:-1,gr=g.createLinearGradient(dir*7,-3,-dir*7,9);gr.addColorStop(0,skin);gr.addColorStop(.42,skin);gr.addColorStop(1,shade);
 if(c.noir&&mode==="open"){
 const palm=Math.max(0,Math.min(1,l.palmOpen??1));
 const fingers=(steps,fill,stroke,width)=>path(steps.map(([verb,...coords])=>[verb,...coords.map((v,i)=>
  coords[i-i%2+1]>3?(i%2?3+(v-3)*(.56+.44*palm):v*(.68+.32*palm)):v)]),fill,stroke,width);
 fingers([M(-5,-5),Q(0,-7,5,-4),L(6,2),L(12,6),Q(14,9,11,10),L(6,7),L(8,16),Q(7,19,5,16),L(3,9),L(3,20),Q(1,23,-1,20),L(-1,9),L(-4,18),Q(-6,20,-7,17),L(-5,8),L(-9,12),Q(-12,12,-12,9),L(-7,3),Z],gr,shade,.65);for(let i=0;i<3;i++)fingers([M(-3+i*3,7),Q(-2+i*3,8,-1+i*3,7)],null,shade,.45);path([M(-5,0),Q(0,4,4,2),M(-3,4),Q(1,7,4,5)],null,shade,.55);}
 else if(c.noir&&mode==="relaxed"){
  const curl=Math.max(0,Math.min(1,l.curl??.36)),bend=3*curl;
  path([M(-4,-5),Q(1,-6,4,-4),Q(6,0,5,4),Q(8,7,5,9),
   L(3,8),L(2,14-bend),Q(1,16-bend,-1,14-bend),Q(-2,17-bend,-4,14-bend),
   Q(-6,15-bend,-7,12-bend),Q(-9,12-bend,-8,9-bend),L(-7,3),Z],gr,shade,.63);
  path([M(-3,6),Q(-3,10,-4,13-bend),M(-.5,7),Q(0,11,-1,14-bend),
   M(4,2),Q(1,3,2,7)],null,shade,.56);
 }
 else if(mode==="point"){path([M(-5,-5),Q(1,-7,5,-4),L(6,3),Q(8,7,4,10),L(1,10),L(1,21),Q(-2,25,-4,21),L(-4,9),Q(-9,10,-9,5),L(-5,-5),Z],gr);path([M(-2,7),L(-2,10),M(2,4),L(2,8)],null,shade,.65);}
 else if(mode==="grip"||mode==="fist"){path([M(-6,-5),Q(0,-7,5,-4),Q(10,-2,9,5),Q(8,10,3,11),L(-4,10),Q(-10,8,-8,2),Z],gr);for(let i=0;i<3;i++)path([M(-2+i*3,3),Q(-1+i*3,6,-2+i*3,8)],null,shade,.65);path([M(-6,-1),Q(0,-1,1,4),Q(-1,7,-5,5)],skin,shade,.7);}
 else if(mode==="pinch"){path([M(-5,-5),Q(1,-6,5,-3),L(6,7),Q(3,13,-1,11),L(-6,5),Q(-10,1,-7,-1),Q(-5,-2,-2,3),L(0,5),L(3,1),Q(4,-1,6,1)],gr);path([M(0,6),Q(2,8,4,5)],null,shade,.8);}
 else if(mode==="open"){path([M(-5,-5),L(4,-5),Q(7,-3,7,1),L(12,7),Q(13,10,10,10),L(6,6),L(7,15),Q(6,18,4,15),L(3,9),L(2,19),Q(0,22,-2,19),L(-2,9),L(-4,16),Q(-7,18,-7,15),L(-5,6),L(-9,10),Q(-12,9,-10,6),L(-5,-5),Z],gr);path([M(-5,1),Q(0,3,5,2),M(-2,5),L(1,8)],null,shade,.6);}
 else{const curl=Math.max(0,Math.min(1,l.curl??.45)),tip=15-4*curl;
 path([M(-5,-5),Q(0,-6,5,-4),L(7,2),Q(10,4,7,7),L(5,tip-2),Q(4,tip+1,2,tip-1),Q(0,tip+2,-2,tip),Q(-4,tip+1,-5,tip-1),Q(-8,tip-1,-8,8),L(-7,3),Z],gr);
 for(let i=0;i<3;i++){const x=-4+i*3;path([M(x,6),Q(x+.7,8+curl,x,tip-1)],null,shade,.55);}
 path([M(5,-1),Q(1,1,3,5)],null,shade,.8);
 if(c.handDetail!==false){path([M(-3,-3),Q(0,-1,3,-3)],null,shade,.45);path([M(-3,5),Q(0,7,2,5)],null,shade,.45);}
 }
 if(c.noir){path([M(-4,-3),Q(0,-2,4,-3)],null,shade+'85',.55);if(mode==='open'||mode==='relaxed'){for(let i=0;i<3;i++){const x=-4+i*3;path([M(x,9),Q(x+.5,10,x+1.4,9)],null,skin+'a0',.55);}}}
 g.restore();
}

function hairDetails(g,c,turn,back){
 const hair=c.hair||"#393332",highlight=c.highlight||"#685047",style=c.hairStyle||"short",seed=c.seed||1;
 const path=(pts,col,width)=>{g.beginPath();g.moveTo(...pts[0]);g.quadraticCurveTo(...pts[1],...pts[2]);g.strokeStyle=col;g.lineWidth=width;g.lineCap="round";g.stroke();};
 g.save();g.globalAlpha*=.66;
 const sign=style==="swept"?1:-1;
 if(style==="curly"){for(let i=0;i<9;i++){const x=-24+i*6,y=-32-Math.sin(i*Math.PI/8)*9;g.beginPath();g.ellipse(x,y,6.5,6,0,0,Math.PI*2);g.fillStyle=hair;g.fill();path([[x-3,y-2],[x,y-6],[x+3,y-2]],highlight,.85);}}
 else if(style==="buzz"){for(let i=0;i<17;i++){const x=-24+(i%9)*6,y=-30-Math.sin((i%9)*Math.PI/8)*8+Math.floor(i/9)*5;path([[x,y],[x+1,y-2],[x+2,y-1]],highlight,.7);}}
 else{for(let i=0;i<7;i++){const x=-18+i*6,off=Math.sin(seed+i*1.7)*1.7;path([[x,-25-Math.sin(i*Math.PI/6)*7],[x+sign*4,-38+off],[x+sign*7,-32+off]],highlight,.8);}}
 if(style==="long"){for(const k of [-1,1])for(let i=0;i<3;i++)path([[k*(27+i*2),-12],[k*(34+i),10],[k*(26+i*2),35]],highlight,.85);}
 if(back)path([[-20,-10],[turn*5,-20],[22,-7]],highlight,.65);g.restore();
}

function facialDetails(g,c,s,shift,profile,eyes){
 const shade=c.shade||"#a77b63",hair=c.hair||"#393332",age=c.ageDetail??0,glasses=c.glasses||"none";
 const path=(pts,col,w=.8)=>{g.beginPath();g.moveTo(...pts[0]);g.quadraticCurveTo(...pts[1],...pts[2]);g.strokeStyle=col;g.lineWidth=w;g.lineCap="round";g.stroke();};
 g.save();g.globalAlpha*=.65;
 const xs=eyes?eyes.map(e=>e.x):profile?[s.yaw>0?17:-17]:[-12+shift*.72,12+shift*.72];
 for(const x of xs){if(s.open<.65||age>.3)path([[x-5,5],[x,8+age*2],[x+5,6]],shade,.75);if(age>.45)path([[x-7,-12],[x,-14],[x+7,-12]],shade,.65);}
 if(s.curve>.4){path([[shift-15,15],[shift-18,19],[shift-15,23]],shade,.65);path([[shift+15,15],[shift+18,19],[shift+15,23]],shade,.65);}
 if(c.beard){for(let i=0;i<22;i++){const x=-19+(i%11)*3.8+shift*.2,y=19+Math.floor(i/11)*4+Math.sin(i%11*Math.PI/10)*7;path([[x,y],[x-.3,y+1],[x+.3,y+1.8]],hair,.65);}}
 g.restore();
 if(glasses!=="none"){g.save();g.strokeStyle=c.frameColor||"#34454d";g.lineWidth=1.7;for(const [i,x] of xs.entries()){const r=eyes?Math.min(9,eyes[i].w*1.65):9;g.beginPath();if(glasses==="round")g.ellipse(x,-3,r,8,0,0,Math.PI*2);else{g.moveTo(x-r,-10);g.lineTo(x+r,-10);g.quadraticCurveTo(x+r+1,4,x+r*.55,5);g.lineTo(x-r*.55,5);g.quadraticCurveTo(x-r-1,4,x-r,-10);}g.stroke();}if(xs.length===2)path([[Math.min(...xs)+5,-4],[shift,-7],[Math.max(...xs)-5,-4]],c.frameColor||"#34454d",1.5);g.restore();}
}

function garmentDetails(g,b,a,c){
 const T=b.transform,dark=c.dark||"#596872",shirt=c.shirt||"#81939c",wardrobe=c.wardrobe||"jacket";
 const line=(pts,col,w=.8)=>{g.beginPath();pts.map(T).forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.strokeStyle=col;g.lineWidth=w;g.lineCap="round";g.stroke();};
 const dot=(x,y,r,col)=>{g.beginPath();g.ellipse(...T([x,y]),r,r,0,0,Math.PI*2);g.fillStyle=col;g.fill();};
 g.save();g.globalAlpha*=.72;
 line([[-27,48],[-19,45],[-14,38]],dark);line([[27,48],[19,45],[14,38]],dark);
 const flex=Math.min(1,Math.abs(a.bodyLean||0)/45+(a.sitAmount||0)*.4);
 for(const side of [-1,1]){line([[side*25,79],[side*20,84+flex*4],[side*25,89]],dark,.85);line([[side*22,98],[side*14,100+flex*3]],dark,.7);}
 if(a.view!=="back"){
 if(wardrobe==="sweater"){for(let i=-17;i<=17;i+=4)line([[i,103],[i,109]],dark,.7);for(let i=-16;i<=16;i+=5)line([[i,58],[i+.8,76],[i,92]],dark,.28);line([[-17,52],[0,55],[17,52]],shirt,.8);}
 else if(wardrobe==="hoodie"){line([[-19,37],[0,51],[19,37]],dark,2);line([[-7,43],[-9,66]],"#d7d7c8",1.1);line([[7,43],[9,66]],"#d7d7c8",1.1);line([[-22,88],[-12,80],[12,80],[22,88],[20,100],[-20,100],[-22,88]],dark,1.1);}
 else if(wardrobe==="tshirt"){line([[-12,34],[0,44],[12,34]],dark,2);line([[-24,105],[24,105]],dark,.85);}
 else if(wardrobe==="suit"){for(let i=0;i<3;i++)dot(3,79+i*9,1.7,"#c0b59d");line([[-25,66],[-12,66]],dark,1.4);}
 else if(wardrobe==="jacket"){for(let i=0;i<5;i++)dot(2,58+i*9,1.15,"#bdb8a4");for(const side of [-1,1]){line([[side*19,43],[side*22,65],[side*20,103]],shirt,.65);line([[side*26,87],[side*15,87],[side*15,93]],dark,.7);}}
 }
 g.restore();
}
export {drawDetailedHand,hairDetails,facialDetails,garmentDetails};
