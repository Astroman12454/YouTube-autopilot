// Stage projection is shared by architecture, material seams and actor floor marks.
const pointsPath=(points,close=false)=>"M"+points.map(p=>p.map(v=>Number(v.toFixed(2))).join(" ")).join("L")+(close?"Z":"");
const projector=({x=288,y=355,focal=730,eye=1.55}={})=>([width,height,depth])=>[
 x+width*focal/depth,y+(eye-height)*focal/depth
];
const center=(polygon)=>polygon.reduce(([x,y],p)=>[x+p[0]/polygon.length,y+p[1]/polygon.length],[0,0]);
function boundsOf(polygon){
 const xs=polygon.map(p=>p[0]),ys=polygon.map(p=>p[1]),x=Math.min(...xs),y=Math.min(...ys);
 return [x,y,Math.max(...xs)-x,Math.max(...ys)-y];
}

function materialPlane(P,{seam=650,horizon=345,vanish=288,material="wood",ink="#151b2260",edge="#c1b39838"}={}){
 const depth=1024-seam,pattern=material==="wood"?68:material==="tile"?102:188;
 const project=(x,t)=>[vanish+(x-vanish)*(seam-horizon+depth*t)/(1024-horizon),seam+depth*t];
 const line=(points,tone,weight)=>P(pointsPath(points),"none",tone,weight);
 let seams="";
 if(material==="asphalt"||material==="earth"){
  for(let i=0;i<22;i++){
   const t=.06+(i*41%97)*.0094,x=-180+(i*113%950),len=8+(i%6)*12;
   const mark=[project(x,t),project(x+len*.42,t+.009),project(x+len,t+.006)];
   seams+=line(mark,i%3?ink:edge,.46+.9*t);
  }
  if(material==="asphalt")seams+=line([project(-80,.38),project(154,.48),project(395,.49),project(680,.59)],ink,1.2);
  return seams;
 }
 for(let x=-pattern*2;x<=576+pattern*2;x+=pattern){
  seams+=line([project(x,0),project(x,1)],ink,material==="concrete"?1.05:1.5);
  if(material!=="concrete")seams+=line([project(x+2,0),project(x+3,1)],edge,.72);
 }
 const rows=material==="concrete"?[.23,.63]:[.065,.153,.275,.446,.68,.95];
 for(const [i,t] of rows.entries()){
  if(material!=="wood"){
   const y=seam+depth*t;
   seams+=line([[0,y],[576,y]],ink,1.1+1.1*t);
  }else for(let col=-2;col<=9;col++){
   if((col*3+i)%4!==0)continue;
   const x=col*pattern;
   seams+=line([project(x,t),project(x+pattern,t)],ink,.85+.9*t);
  }
 }
 return seams;
}

function roomEnvelope(P,{seam=650,backTop=126,left=69,right=510,wall="#20292e",ceiling="#172127",trim="#807564",
 depth=1.90,vanishing=[288,355]}={}){
 const [vx,vy]=vanishing,extend=([x,y],scale=depth)=>[vx+(x-vx)*scale,vy+(y-vy)*scale];
 const L=[left,backTop],R=[right,backTop],A=[left,seam],B=[right,seam];
 const plane=(p,color)=>P(pointsPath(p,true),color);
 const line=(p,color,w)=>P(pointsPath(p),"none",color,w);
 const roof=fade=>[extend(L,fade),L,R,extend(R,fade)];
 const wallPanel=(corner,base,fade)=>[extend(corner,fade),corner,base,extend(base,fade)];
 let art=plane(roof(depth),ceiling)+plane(wallPanel(L,A,depth),wall)+plane(wallPanel(R,B,depth),wall);
 // Translucent planes separate the ceiling from the side returns as they recede toward the back wall.
 art+=plane(roof(depth),"#101a2428")+plane(wallPanel(L,A,depth),"#b4a17f16")+plane(wallPanel(R,B,depth),"#10182046")
  +line([extend(L),L,R,extend(R)],trim,2.5);
 const wallBand=(from,to)=>[extend(from),from,to,extend(to)];
 for(const x of [left,right]){
  const floor=[x,seam],cap=[x,seam-11],lineAbove=[x,seam-16];
  art+=plane(wallBand(floor,cap),trim)+line([extend(lineAbove),lineAbove],"#d9cbb046",1.45)
   +line([extend(floor),floor],"#0d192290",2.55)
   +line([[x,backTop],[x,seam-14]],"#11191e88",2);
 }
 art+=plane([[left,seam-10],[right,seam-10],B,A],trim)+line([A,B],"#141f2780",2);
 return art;
}

// A path, roadway, platform or aisle gets two receding boundaries and transverse paving seams.
function depthStrip(P,{far,near,fill,edge,joint,rows=7}){
 const pair=t=>[0,1].map(i=>[0,1].map(j=>far[i][j]+(near[i][j]-far[i][j])*t));
 const shape=(p,c)=>P(pointsPath(p,true),c);
 const line=(p,c,w)=>P(pointsPath(p),"none",c,w);
 let art=shape([far[0],far[1],near[1],near[0]],fill)
  +line([far[0],near[0]],edge,2.8)+line([far[1],near[1]],edge,2.8);
 for(let i=1;i<=rows;i++){
  const t=(i/(rows+1))**1.65;
  art+=line(pair(t),joint,.75+t*1.7);
 }
 return art;
}

function renderCorridor({R,P,E},{style="house"}={}){
 const home=style==="house",medical=style==="medical",old=style==="old";
 const geometry={x:288,y:355,focal:730,eye:1.55};
 const project=projector(geometry),half=1.14,ceiling=2.61,near=1.45,far=7.1;
 const colors=home?{
  back:"#3e403a",left:"#4a4b43",right:"#373f40",ceiling:"#34383a",floor:"#3d3934",trim:"#777262",
  door:"#424747",doorEdge:"#706e60",panels:"#494d49",key:"#c5b69a",joint:"#241f1dba"
 }:medical?{
  back:"#778e90",left:"#a3b6b3",right:"#7d989c",ceiling:"#688087",floor:"#657b80",trim:"#55727a",
  door:"#536f79",doorEdge:"#839891",panels:"#758f8f",key:"#adab98",joint:"#364c5488"
 }:{
  back:old?"#797e71":"#81999a",left:old?"#989488":"#9dafab",right:old?"#737d77":"#6f888b",
  ceiling:"#728489",floor:old?"#6c746c":"#6f8589",trim:"#586c6a",door:"#566f73",doorEdge:"#879890",
  panels:"#798e8c",key:"#b1a78b",joint:"#3c515380"
 };
 const plane=(coords,col,stroke="none",w=1)=>P(pointsPath(coords.map(project),true),col,stroke,w);
 const line=(coords,col,w=1)=>P(pointsPath(coords.map(project)),"none",col,w);
 const side=(x,y1,y2,z1,z2,col,stroke,w)=>plane([[x,y1,z1],[x,y1,z2],[x,y2,z2],[x,y2,z1]],col,stroke,w);
 const flat=(y,z1,z2,x1,x2,col,stroke,w)=>plane([[x1,y,z1],[x2,y,z1],[x2,y,z2],[x1,y,z2]],col,stroke,w);
 const shade=home?
  `<defs>
   <linearGradient id="hall-left" x2="100%" y2="20%"><stop offset="0" stop-color="#353a3b"/><stop offset="1" stop-color="${colors.left}"/></linearGradient>
   <linearGradient id="hall-right" x2="100%" y2="18%"><stop offset="0" stop-color="${colors.right}"/><stop offset="1" stop-color="#292f34"/></linearGradient>
   <linearGradient id="hall-floor" x2="0%" y2="100%"><stop offset="0" stop-color="#4b4640"/><stop offset="1" stop-color="#282a2b"/></linearGradient>
   <linearGradient id="hall-ceiling" x2="0%" y2="100%"><stop offset="0" stop-color="#252e33"/><stop offset="1" stop-color="${colors.ceiling}"/></linearGradient>
  </defs>`:"";
 const shadeOf=part=>home?`url(#hall-${part})`:colors[part];
 let art=shade+R(0,0,576,1024,colors.back)+plane([[-half,0,far],[half,0,far],[half,ceiling,far],[-half,ceiling,far]],colors.back)
  +flat(ceiling,near,far,-half,half,shadeOf("ceiling"))
  +flat(0,near,far,-half,half,shadeOf("floor"))
  +side(-half,0,ceiling,near,far,shadeOf("left"))+side(half,0,ceiling,near,far,shadeOf("right"));
 const fades=home?["#1517230b","#151c2324"]:["#101a2109","#1b293018"];
 for(const i of [-1,1]){
  const x=i*half;
  art+=side(x,0,ceiling,near,far,fades[0])+side(x,0,.58,near,far,fades[1])
   +side(x,0,.103,near,far,colors.trim)
   +line([[x,.105,near],[x,.105,far]],home?"#b69d705d":"#d7ddd77c",2.4)
   +line([[x,.044,near],[x,.044,far]],"#11182070",1.3)
   +line([[x,ceiling-.072,near],[x,ceiling-.072,far]],"#c5b9a44f",2.5)
   +line([[x,ceiling,near],[x,ceiling,far]],"#141d236b",1.8);
  if(!home)art+=side(x,.91,1.00,near,far,colors.trim)+line([[x,1.0,near],[x,1.0,far]],"#d3e0d28b",1.7);
 }
 for(let i=1;i<(home?12:6);i++){
  const x=-half+2*half*i/(home?12:6);
  art+=line([[x,0,near],[x,0,far]],colors.joint,home?1.28:1.6);
  art+=line([[x+.006,0,near],[x+.006,0,far]],"#d6bd8d2d",.6);
 }
 for(let i=0;i<13;i++){
  const z=near+.3+i*.40;
  if(!home)art+=line([[-half,0,z],[half,0,z]],colors.joint,1.4);
  else for(let j=0;j<11;j++){
   const x=-half+j*2*half/12;
   if((i+j*3)%7===0)art+=line([[x,0,z],[x+2*half/12,0,z]],colors.joint,.85);
  }
 }
 if(home){
  art+=flat(.003,2.0,6.45,-.41,.41,"#53413c","#1b1c20",1.6)+flat(.004,2.08,6.37,-.35,.35,"#3b3435","#99806a80",1.35)
   +flat(.005,2.17,6.28,-.311,.311,"#44383a","#8f75645d",.8);
  for(let i=0;i<19;i++){
   const z=2.19+i*.219;
   art+=line([[-.30,.006,z],[.30,.006,z]],i%3?"#b0916e22":"#a48d6c49",i%3?1:.80);
  }
 }
 const door=(wall,z,depth)=>{
  const x=wall*half,h=2.08,r=.072;
  let s=side(x,0,h+r,z-r,z+depth+r,colors.doorEdge,"#1d2123",1.5);
  s+=side(x,.018,h,z,z+depth,colors.door,"#22262a",1.45)
   +line([[x,.025,z+.024],[x,h-.027,z+.024],[x,h-.027,z+depth-.025]],"#deca9c72",1.25);
  if(home)for(const [lo,hi] of [[.12,.91],[1.02,1.93]]){
   s+=side(x,lo,hi,z+.11,z+depth-.12,colors.panels,"#22292b",1.4)
    +line([[x,lo+.029,z+.14],[x,hi-.027,z+.14],[x,hi-.027,z+depth-.145]],"#b1a08256",.85);
  }else s+=side(x,1.05,1.90,z+.20,z+depth-.20,medical?"#9badad":"#748f98","#344e54",1.8);
  const knob=project([x,.99,z+depth*.78]),k=geometry.focal/(z+depth*.78);
  s+=E(...knob,k*.025,k*.028,colors.key);
  for(const h of [.23,1.64]){const p=project([x,h,z+.006]);s+=R(p[0]-1.4,p[1]-4,2.8,8,"#999784",.6);}
  return {art:s,knob,polygon:[[x,.018,z],[x,2.08,z],[x,2.08,z+depth],[x,.018,z+depth]].map(project)};
 };
 const farSideLeft=door(-1,5.1,.80),farSideRight=door(1,5.4,.91),left=door(-1,2.96,1.05),right=door(1,3.22,1.08);
 art+=farSideLeft.art+farSideRight.art+left.art+right.art;
 const top=project([-.51,2.13,far]),base=project([.51,0,far]),opening=[top[0],top[1],base[0]-top[0],base[1]-top[1]];
 const [x,y,w,h]=opening;
 art+=R(x-9,y-8,w+18,h+9,colors.doorEdge,1)+R(x-3,y-3,w+6,h+4,"#1c2224")
  +R(x,y,w,h,home?"url(#recess)":colors.door,1);
 if(home){
  art+=P(pointsPath([[x,y],[x+17,y+22],[x+17,y+h-20],[x,y+h]],true),"#424745")
   +P(pointsPath([[x+w,y],[x+w-15,y+22],[x+w-15,y+h-20],[x+w,y+h]],true),"#22292c")
   +P(pointsPath([[x,y+h],[x+17,y+h-20],[x+w-15,y+h-20],[x+w,y+h]],true),"#5a5549")
   +R(x+21,y+25,w-41,h-44,"#1c2428")
   +P(pointsPath([[x+9,y+h],[x+w-9,y+h],[x+w+30,y+h+73],[x-31,y+h+73]],true),"#b8986a29");
 }else{
  art+=R(x+12,y+16,w-24,h*.40,colors.panels)+P(pointsPath([[x+13,y+17],[x+w-14,y+17],[x+13,y+h*.38]],true),"#dce3cf45")
   +R(x+11,y+h*.56,w-22,h*.36,colors.panels)+E(x+w-14,y+h*.57,3,4,colors.key);
 }
 art+=line([[-half,.085,far],[-.51,.085,far]],colors.trim,3)+line([[.51,.085,far],[half,.085,far]],colors.trim,3);
 const lamps=[2.58,4.20,6.08];
 for(const [i,z] of lamps.entries()){
  const opening=flat(ceiling-.019,z,z+.29,-.34,.34,"#1b2327","#1a1f22",1);
  const panel=flat(ceiling-.042,z+.036,z+.255,-.29,.29,i===0&&home?"#dbc4a0":"#b7bdab");
  const [cx,cy]=project([0,ceiling-.043,z+.145]);
  if(home)art+=E(cx,cy,82/(1+i*.42),45/(1+i*.37),"url(#lamp-pool)");
  art+=opening+panel;
  if(i!==1&&home){const [fx,fy]=project([0,0,z+.34]);art+=E(fx,fy,169/(1+i*.64),56/(1+i*.5),"url(#lamp-pool)");}
 }
 const [wx,wy]=project([half,1.24,4.88]),[sx,sy]=project([-half,1.13,4.73]);
 art+=R(sx-5,sy-9,10,18,home?"#a7a18d":"#708986",1)+R(sx-1,sy-4,2,7,"#4d5653",1);
 if(home){
  const [cx,cy]=project([-.77,2.23,far]);
  art+=E(cx,cy,14,14,"#232b2e")+E(cx,cy,11,11,"#827e6f");
 }else if(medical){
  art+=R(wx-23,wy-24,46,13,"#aeb9b2",1)+R(wx-15,wy-20,22,3,"#698186",1);
 }
 const actor=(metres,z)=>{const [x,groundY]=project([metres,0,z]),scale=geometry.focal/z*1.75/230;return {x,groundY,y:groundY-208*scale,scale};};
 const leftMark=actor(-.72,3.25),middle=actor(0,3.25),rightMark=actor(.72,3.25),rear=actor(0,5.24);
 const fixture=project([0,ceiling-.043,lamps[0]+.145]);
 return {art,fixture,walkway:{x:geometry.x,y:geometry.y,spread:half/geometry.eye},
  clock:home?project([-.77,2.23,far]):null,wall:[wx,wy],opening,
  doorway:[x+w*.5,y+h*.5],sideDoor:{...right,bounds:boundsOf(right.polygon),focus:center(right.polygon)},
  slots:{left:leftMark,center:middle,right:rightMark,rear},
  route:{from:"center",to:"rear",points:[[middle.x,middle.y],[rear.x,rear.y]]}};
}
export {materialPlane,roomEnvelope,depthStrip,renderCorridor,projector,pointsPath};
