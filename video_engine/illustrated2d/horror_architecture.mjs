import {materialPlane,roomEnvelope,projector,pointsPath} from './set_perspective.mjs';
// Original set dressing in the same 576×1024 coordinates as the stage rig.
function horrorArchitecture({R,P,E}){
 const defs=`<defs>
  <linearGradient id="oak-parquet" x2="0%" y2="100%"><stop offset="0" stop-color="#42413b"/><stop offset=".4" stop-color="#302d2a"/><stop offset="1" stop-color="#151a1d"/></linearGradient>
  <linearGradient id="wall-return" x2="100%" y2="35%"><stop offset="0" stop-color="#181c20"/><stop offset=".78" stop-color="#39383a"/><stop offset="1" stop-color="#514946"/></linearGradient>
  <linearGradient id="recess" x2="12%" y2="100%"><stop offset="0" stop-color="#060b0e"/><stop offset=".66" stop-color="#1d272a"/><stop offset="1" stop-color="#2b2b27"/></linearGradient>
  <linearGradient id="night-pane" x2="20%" y2="100%"><stop offset="0" stop-color="#15252e"/><stop offset=".58" stop-color="#435b65"/><stop offset="1" stop-color="#25343c"/></linearGradient>
  <linearGradient id="cloth-edge" x2="100%" y2="0%"><stop offset="0" stop-color="#211e25"/><stop offset=".42" stop-color="#514851"/><stop offset=".62" stop-color="#332b35"/><stop offset="1" stop-color="#1a1b22"/></linearGradient>
  <linearGradient id="tile-floor" x2="0%" y2="100%"><stop offset="0" stop-color="#51585a"/><stop offset=".46" stop-color="#37424a"/><stop offset="1" stop-color="#212a32"/></linearGradient>
  <linearGradient id="concrete-floor" x2="0%" y2="100%"><stop offset="0" stop-color="#51504a"/><stop offset=".48" stop-color="#393d3d"/><stop offset="1" stop-color="#242d33"/></linearGradient>
  <linearGradient id="street-sky" x2="0%" y2="100%"><stop offset="0" stop-color="#111e29"/><stop offset="1" stop-color="#4f5a5a"/></linearGradient>
  <linearGradient id="street-asphalt" x2="0%" y2="100%"><stop offset="0" stop-color="#4a5353"/><stop offset=".42" stop-color="#2b363b"/><stop offset="1" stop-color="#141e28"/></linearGradient>
  <linearGradient id="porch-brick" x2="95%" y2="100%"><stop offset="0" stop-color="#51423c"/><stop offset="1" stop-color="#24282e"/></linearGradient>
 </defs>`;
 const floor=(seam=650,vanish=288,material="wood",horizon=355)=>{
  const fill={wood:"oak-parquet",tile:"tile-floor",concrete:"concrete-floor"}[material];
  const grain=materialPlane(P,{seam,vanish,material,horizon});
  return R(0,seam,576,1024-seam,`url(#${fill})`)+grain+(material==="concrete"?
   P(`M417 ${seam}L386 739l31 28-19 56 18 26-36 88`,"none","#1b242851",1.1)+
   P("M185 836l-51 17-40-7-94 23","none","#9091853e",.8):"");
 };
 const architecture=(seed)=>roomEnvelope(P,{left:seed%2?41:67,right:seed%2?542:509,backTop:132,
  depth:2.25,vanishing:[seed%2?316:270,366],wall:"url(#wall-return)",trim:"#736c5d"});
 const framedWindow=(x,y,w,h)=>{
  const middle=x+w*.5,bar=y+h*.52;
  const sx=x+w*.2,base=y+h;
  return R(x-7,y-6,w+14,h+15,"#151b20",2)+R(x,y,w,h,"url(#night-pane)")
   +P(`M${x} ${y+h*.8}l${w*.21} ${-h*.14} ${w*.18} ${h*.11} ${w*.28} ${-h*.18} ${w*.33} ${h*.16}V${base}H${x}Z`,"#12222d80")
   +P(`M${sx} ${base}q-3 -${h*.32} -15 -${h*.54}m12 ${h*.42}l39 -${h*.25}m-30 ${h*.11}l-29 -28m48 -11l15 -26`,"none","#0c161db3",3)
   +E(x+w*.77,y+h*.40,w*.18,h*.09,"url(#window-pool)")
   +R(x+w*.76,y+h*.40,3,4,"#d0b18590",1)
   +R(middle-3,y,6,h,"#1b2428")+R(middle+3,y,1,h,"#87929470")
   +R(x,bar,w,5,"#1b2428")+R(x,bar+5,w,1,"#76858b70")
   +P(`M${x-10} ${base}H${x+w+10}l5 7h${-w-30}Z`,"#62615b")
   +P(`M${x-15} ${base+7}H${x+w+15}v7h${-w-30}Z`,"#24292a");
 };
 const curtain=(x,y,w,h)=>P(`M${x} ${y}h${w}q${-w*.18} ${h*.42} ${-w*.32} ${h*.72}q7 33 18 ${h*.28}q${-w*.58} 13 ${-w*.68-18} 3Z`,"url(#cloth-edge)","#171a20",1)
  +P(`M${x+w*.24} ${y+5}q-3 ${h*.38} -5 ${h*.72}q0 25 8 ${h*.28}`,"none","#a68e9a40",2)
  +P(`M${x+w*.60} ${y+5}q-6 ${h*.47} -10 ${h*.74}`,"none","#171921b5",2.4);
 const runner=(x,y,w,l)=>P(`M${x} ${y}h${w}l${w*.26} ${l}H${x-w*.24}Z`,"#15141978")
  +P(`M${x+3} ${y}h${w-6}l${w*.24} ${l-4}H${x-w*.22}Z`,"#534042","#796063",1)
  +P(`M${x+11} ${y+7}h${w-20}l${w*.20} ${l-18}H${x-w*.12}Z`,"#322c31","#926d685e",1.6)
  +Array.from({length:18},(_,i)=>P(`M${x-w*.12+i*w*.071} ${y+l-5}l-2 8`,"none","#9b7c6966",.8)).join("");
 const entryDetail=E(480,300,178,242,"url(#lamp-pool)")
  +P("M12 470H145L135 493H9Z","#56463c")+R(13,493,120,119,"url(#wood)",2)
  +R(20,503,105,27,"#342f2c",2)+E(73,517,4,2,"#afa089")+R(21,539,104,63,"#38312d")
  +P("M34 466Q55 453 84 463L80 473H42Z","#9a8b78")
  +P("M53 463L69 464l7-4m-7 4l8 3","none","#b6ab90",1.2)
  +P("M200 641H379","none","#dbaf8269",2)+E(291,656,107,28,"url(#threshold-spill)");
 const closetDepth=P("M354 204H526L497 249H381Z","#1e2427")
  +P("M354 204L381 249V602L354 642Z","#332f2d")
  +P("M526 204L497 249V602L526 642Z","#181d21")
  +P("M354 642L381 602H497L526 642Z","url(#wood)")
  +P("M383 292H492","none","#666b67",3)
  +P("M391 294q-9 7-18 20l8 29 7-5 1 153 33-5-1-178-16-7Z","url(#cloth-edge)")
  +P("M484 295q14 9 21 21l-5 30-8-6-1 168-15-7-9-190Z","#3c4140")
  +P("M381 602H497M354 641H526","none","#86847755",1.7);
 const bedroomWindowDetail=curtain(19,112,32,252)+E(119,379,126,234,"url(#window-pool)");
 const loungeDetail=E(437,275,193,259,"url(#window-pool)")
  +R(51,174,103,135,"#201d22",2)+R(56,180,93,122,"#827361",1)+R(62,186,81,110,"#302d30")
  +P("M66 269L94 227L116 246L139 206V291H66Z","#70665d")
  +curtain(522,131,39,255);
 const studyLighting=E(443,332,143,201,"url(#window-pool)");
 const street=()=>{
  const windows=(x,y,w,rows,warmIndex)=>Array.from({length:rows},(_,i)=>{
   const top=y+i*84;
   return R(x-4,top-4,w+8,61,"#171e25")+R(x,top,w,52,i===warmIndex?"#8b7152":"#263740")
    +R(x+w*.53,top,4,52,"#1b262c")+R(x,top+24,w,3,"#222a29")+R(x-6,top+53,w+12,4,"#66716b70");
  }).join("");
  return R(0,0,576,710,"url(#street-sky)")
   +P("M0 267L85 237L136 255L178 204L219 207L265 162L307 184L365 169L414 234L483 189L576 267V623H0Z","#26343b")
   +P("M178 160L302 118L420 177V613H178Z","url(#porch-brick)")
   +P("M157 165L296 111L448 171L438 190L296 136L169 185Z","#1c262d")
   +P("M420 177L515 237V612H420Z","#28343a")
   +P("M420 201L515 255M420 215L515 267M420 592L515 599","none","#796b5951",1.65)
   +P("M441 249L486 272V322L441 302ZM441 332L486 351V401L441 384Z","#172934","#526065",1.5)
   +P("M0 153L129 187L160 224V615H0Z","#2d3538")
   +P("M576 111L462 212L439 253V619H576Z","#29343a")
   +Array.from({length:25},(_,i)=>P(`M179 ${194+i*16}H419`,"none","#b3a3911e",.7)).join("")
   +windows(212,219,56,3,-1)+windows(321,219,58,3,1)+windows(26,233,63,3,-1)+windows(468,274,65,3,-1)
   +R(246,475,107,143,"#141b21")+R(254,485,90,126,"#233238")
   +P("M240 479H361L342 469H259Z","#5a5246")+R(285,492,16,31,"#7c6953")
   +R(0,612,576,93,"#3e4849")+P("M0 614H576M0 682H576","none","#82918d66",1.6)
   +P("M91 612L45 704M238 612L227 704M389 612L425 704M505 612L558 704","none","#171e2470",1.5)
   +R(0,705,576,319,"url(#street-asphalt)")+R(0,700,576,6,"#79807a")
   +materialPlane(P,{seam:705,vanish:370,material:"asphalt",ink:"#18252c45"})
   +P("M0 823L576 866","none","#151c2340",3)
   +P("M31 915L112 922M183 929L266 935M367 944L453 952","none","#b1a9974a",3.4)
   +E(83,784,120,64,"url(#lamp-pool)")+E(337,743,112,21,"url(#window-pool)")
   +P("M0 755Q81 734 174 753M240 781Q353 767 435 783M340 878Q475 854 572 878","none","#9aaea44a",1.4)
   +P("M86 637V220Q86 187 119 189L148 189","none","#1a2227",7)
   +P("M124 185H157L166 195H119Z","#4d5350")+P("M126 195H160V200H126Z","#d2ae7e")
   +E(144,204,64,55,"url(#lamp-pool)");
 };
 const basement=()=>{
  const bricks=Array.from({length:10},(_,row)=>{
   const y=177+row*46;
   return P(`M0 ${y}H576`,"none","#a1a09434",2)
    +Array.from({length:7},(_,col)=>{
     const x=col*91+(row%2)*46;
     return P(`M${x} ${y}v46`,"none","#99938125",1.6);
    }).join("");
  }).join("");
  return R(0,0,576,690,"url(#plaster)")+bricks
   +P("M0 0H576V154L472 134H104L0 155Z","#151e24")
   +floor(674,315,"concrete")
   +P("M0 154L104 134V675L0 761Z","#282f34")
   +P("M576 154L472 134V675L576 761Z","#20292f")
   +R(213,204,157,470,"#111a1f")
   +P("M219 211L246 250V635L219 669Z","#383c3c")
   +P("M364 211L339 250V635L364 669Z","#242b30")
   +P("M219 211H364L339 250H246Z","#232a30")
   +R(246,250,93,385,"url(#recess)")+P("M218 674L247 634H339L367 674Z","#676056")
   +P("M121 674L132 192L147 175L153 674ZM438 668L431 172L416 185L411 671Z","#202a31")
   +P("M136 674V193M421 669V184","none","#92918052",2)
   +P("M65 177H434Q446 178 446 194V518","none","#1b2226",14)
   +P("M65 173H433Q450 173 450 193V518","none","#777a71",3)
   +P("M164 163V186M381 163V186","none","#5c605b",7)
   +R(63,399,102,197,"url(#wood)",3)+R(76,411,79,172,"#2b3236")
   +P("M74 421L153 579M153 421L74 579","none","#807d6c45",4)
   +R(293,0,5,153,"#272622")+R(275,144,40,10,"#423c32",2)
   +E(295,163,11,17,"#e1b987")+E(295,171,115,82,"url(#lamp-pool)")
   +E(299,711,152,37,"url(#lamp-pool)");
 };
 const attic=()=>{
  const beams=[0,1,2,3].map(i=>{
   const y=135+i*51,span=155+i*26,foot=358+i*25;
   return P(`M${288-span} ${foot}L288 ${y}L${288+span} ${foot}`,"none",i%2?"#322c2a":"#453b34",6+i*1.4)
    +P(`M${288-span} ${foot-3}L288 ${y-3}L${288+span} ${foot-3}`,"none","#937c6342",1.1);
  }).join("");
  return R(0,0,576,675,"#151c24")
   +P("M288 45L576 344V674H0V344Z","url(#plaster)")
   +P("M288 45L0 344V674L135 489L288 92Z","#24282b")
   +P("M288 45L576 344V674L441 489L288 92Z","#24272a")
   +P("M288 62L0 358M288 62L576 358","none","#514541",21)
   +P("M288 59L0 347M288 59L576 347","none","#7e6b5f55",3)
   +P("M85 373H491M119 307H457","none","#2a2627",15)
   +P("M85 369H491M119 302H457","none","#86715a55",2)
   +beams+floor(655,288)
   +R(190,332,199,226,"#181d21")
   +framedWindow(207,350,166,175)
   +E(289,534,156,172,"url(#window-pool)")
   +P("M228 527H355L453 705H110Z","#759aab19")
   +P("M32 536L126 520L160 547L61 570Z","#61503d")
   +P("M61 570L160 547V657L61 677Z","#342c28")
   +P("M32 536L61 570V677L30 644Z","#282526")
   +R(451,526,85,127,"url(#wood)",2)
   +P("M457 544H527M484 541V649","none","#93806950",2)
   +P("M451 526L433 541V671L451 653ZM451 526L433 541H508L536 526Z","#413831","#222629",1.3)
   +P("M433 671L451 653H536","none","#9d896d64",2)
   +E(93,672,88,19,"url(#contact-shadow)");
 };
 // Local traces of damp and peeling paint follow the architecture rather than covering the frame.
 const dampPlaster=(x,y,w,h)=>E(x+w*.5,y+h*.68,w*.51,h*.49,"url(#contact-shadow)")
  +P(`M${x} ${y+h*.69}q${w*.16} -13 ${w*.27} -4t${w*.34} 4t${w*.37} -9l6 ${h*.19}l${-w} 2Z`,"#83908025")
  +Array.from({length:12},(_,i)=>{
   const px=x+((i*23)%97)*w/100,py=y+h*(.16+(i*11%61)/100),length=h*(.1+(i%4)*.04);
   return P(`M${px} ${py}q-2 ${length*.32} -.8 ${length}`,"none",i%3?"#78796824":"#1b252b36",.65+i%3*.65);
  }).join("");
 const doorWear=(x,y,w,h)=>P(`M${x+6} ${y+32}v${h-64}M${x+w-4} ${y+38}v${h-70}`,"none","#a393794a",1.6)
  +P(`M${x+8} ${y+h-18}q${w*.4} -7 ${w*.85} -2`,"none","#9b907545",2)
  +Array.from({length:9},(_,i)=>{
   const px=x+w*(.07+(i*9%82)/100),py=y+h-12-(i*5%34);
   return P(`M${px} ${py}l${2+i%7} -${2+i%5}`,"none",i%2?"#aaa08758":"#151a1e70",.65);
  }).join("");
 const porch=()=>{
  const siding=Array.from({length:18},(_,i)=>{
   const y=124+i*34;
   return P(`M49 ${y}H528`,"none","#141c22",2)+P(`M49 ${y+2}H528`,"none","#83918a53",.9);
  }).join("");
  return R(0,0,576,715,"url(#street-sky)")
   +P("M0 735L185 619H512L576 719V1024H0Z","url(#concrete-floor)")
   +R(44,105,488,550,"url(#wall-return)")+siding
   +P("M44 148L9 177V666L44 654ZM532 148L574 179V695L532 654Z","#283035")
   +P("M44 148L9 177M532 148L574 179M44 654L9 666M532 654L574 695","none","#aaa48b50",1.8)
   +P("M10 140L290 34L565 142L550 163L290 61L24 158Z","#252b2d")
   +P("M26 151L290 55L550 151","none","#696c62",3)
   +R(183,170,214,485,"#151d22",4)+R(191,180,198,466,"url(#wood)")
   +R(201,193,178,197,"#303a3d")+R(201,406,178,229,"#35342d")
   +P("M202 389H378M203 628H377","none","#9a8d7656",2)
   +E(356,429,5,6,"#8e8b74")
   +R(67,251,98,173,"#111b22")+R(75,260,82,150,"url(#night-pane)")
   +P("M116 260V410M76 333H156","none","#1a2326",4)
   +R(416,252,84,145,"#171f23")+R(423,260,70,126,"url(#night-pane)")
   +R(456,260,4,127,"#263239")+R(424,319,69,4,"#263239")
   +P("M29 665H547L569 698H5Z","#5b5b52")
   +P("M5 698H569V723H5Z","#373e3e")
   +P("M5 722H569L576 760H0Z","#4d514a")
   +P("M0 760H576V773H0Z","#30373c")+materialPlane(P,{seam:773,material:"concrete",ink:"#18242a65"})
   +P("M16 169V710M555 169V710","none","#202a30",19)
   +P("M9 170V710M548 170V710","none","#8485785a",3)
   +R(403,184,22,42,"#1a2226",3)+R(407,189,14,29,"#b39362",2)
   +E(414,218,128,156,"url(#lamp-pool)")
   +E(316,723,135,36,"url(#threshold-spill)")
   +P("M202 672H395L418 704H176Z","#342b2e","#65544a",2)
   +P("M192 696H402","none","#a18a745e",1.1);
 };
 const staircase=()=>{
  const project=projector({x:344,y:390,eye:1.57,focal:637});
  const polygon=(points,fill,stroke="none",width=1)=>P(pointsPath(points.map(project),true),fill,stroke,width);
  const line=(points,color,width)=>P(pointsPath(points.map(project)),"none",color,width);
  const near=2.4,far=5.27,rise=.168,tread=.32,left=-.62,right=.62;
  let built=polygon([[left,0,near],[right,0,near],[right,1.75,far],[left,1.75,far]],"#10191e");
  for(let i=8;i>=0;i--){
   const z=near+i*tread,y=i*rise,up=y+rise;
   built+=polygon([[left,up,z],[right,up,z],[right,up,z+tread],[left,up,z+tread]],
    i%2?"#595752":"#5c5c55","#292b2b",1.2)
    +polygon([[left,y,z],[right,y,z],[right,up,z],[left,up,z]],"#33373a","#282d30",1.2)
    +line([[left+.025,up,z+.010],[right-.025,up,z+.010]],"#9c917465",1.7);
  }
  for(const side of [left,right]){
   const posts=[0,3,6,9].map(i=>[side,.93+i*rise,near+i*tread]);
   built+=line(posts,"#202629",6)+line(posts.map(([x,y,z])=>[x,y+.013,z]),"#7d756751",1.5);
   for(const [x,y,z] of posts)built+=line([[x,y-.94,z],[x,y,z]],"#24282b",3.8);
  }
  return built;
 };
 const foreground=(side)=>{
  const s=side==="right"?`<g transform="translate(576 0) scale(-1 1)">`:"<g>";
  return s+P("M0 0H62L45 108L36 779L62 1024H0Z","#0e151c")
   +P("M60 0L45 114L35 780L62 1024L53 1024L28 780L36 112L51 0Z","#6f686250")
   +P("M0 714L26 692V781L0 806Z","#1a2025")+"</g>";
 };
 return {defs,floor,architecture,framedWindow,runner,staircase,entryDetail,closetDepth,bedroomWindowDetail,loungeDetail,studyLighting,street,basement,attic,porch,dampPlaster,doorWear,foreground};
}
export {horrorArchitecture};
