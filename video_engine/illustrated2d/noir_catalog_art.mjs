import {depthStrip,materialPlane,roomEnvelope} from './set_perspective.mjs';
import {NOIR_LOCATIONS} from './noir_catalog.mjs';

// Original elevation and perspective artwork; architectural definitions below
// share the catalog coordinates so inserts and environmental motion stay aligned.
function installNoirCatalog(lib,{R,P,E,put,architecture}){
 const ink="#141d23";
 const outline=(d,fill,stroke=ink,width=1.5)=>P(d,fill,stroke,width);
 const frame=(x,y,w,h,inside)=>R(x,y,w,h,ink,2)+R(x+4,y+4,w-8,h-8,"url(#steel)",1)
  +R(x+9,y+9,w-18,h-18,inside)+P(`M${x+7} ${y+h-3}V${y+6}H${x+w-6}`,"none","#9f9e884f",1.8);
 const brick=(x,y,w,h)=>R(x,y,w,h,"url(#plaster)")+Array.from({length:Math.floor(h/37)},(_,i)=>{
  const top=y+i*37;
  return P(`M${x} ${top}h${w}`,"none","#20292c90",1.3)
   +Array.from({length:Math.floor(w/81)},(_,j)=>P(`M${x+j*81+((i+1)%2)*40} ${top}v37`,"none","#85847742",.8)).join("");
 }).join("");
 const fixture=(x,y,w=150)=>R(x-w/2,y-7,w,15,ink,3)+R(x-w/2+5,y-3,w-10,5,"#b6c1b599",2)+P(`M${x} 0V${y-8}`,"none","#273036",4);
 const doorway=(x,y,w,h)=>frame(x,y,w,h,"#121d23")
  +P(`M${x+9} ${y+h-9}l${w*.19} ${-h*.12}h${w*.49}l${w*.19} ${h*.12}Z`,"#333b37")
  +P(`M${x+w*.27} ${y+h*.28}v${h*.58}H${x+w*.75}V${y+h*.30}Z`,"#1a262c");
 const room=(floor="concrete",ceiling=129)=>R(0,0,576,655,"url(#plaster)")+
  architecture.floor(640,286,floor)+roomEnvelope(P,{seam:640,backTop:ceiling,left:76,right:500,
   wall:"#263238",ceiling:"#151d22",trim:"#90866c50"});
 const pane=(x,y,w,h)=>architecture.framedWindow(x,y,w,h);
 const road=(material)=>R(0,0,576,580,"url(#street-sky)")+P("M0 541L214 379L282 413L395 350L576 494V738H0Z","#27383c")+R(0,633,576,391,"url(#concrete-floor)")+materialPlane(P,{seam:635,material,ink:"#17262d5b"});
 const path=depthStrip(P,{far:[[251,537],[309,537]],near:[[55,1024],[486,1024]],fill:"#474b45",edge:"#9b98744f",joint:"#302e2a62",rows:8});
 const trunk=(x,base,height,lean,w,color)=>{
  const top=x+lean,right=top+w*.18;
  return P(`M${x-w*.42} ${base}Q${x-w*.2} ${base-height*.5} ${top} ${base-height}L${right} ${base-height}Q${x+w*.35} ${base-height*.39} ${x+w*.50} ${base}Z`,color)
   +P(`M${top+3} ${base-height*.88}l${-height*.13} ${-height*.16}m${height*.15} ${height*.24}l${height*.21} ${-height*.24}m${-height*.18} ${height*.39}l${-height*.18} ${-height*.12}`,"none",color,Math.max(2,w*.13));
 };
 const forest=road("earth")+path+Array.from({length:18},(_,i)=>{
  const x=(i*83+31)%598,base=594+(i%5)*41,height=257+(i*71)%363;
  if(x>218&&x<351&&i%3===0)return "";
  return trunk(x,base,height,(i%5-2)*13,12+(i%4)*11,["#253438","#202e34","#1a242a"][i%3]);
 }).join("")+trunk(35,891,687,-28,68,"#19282e")+trunk(547,887,704,26,58,"#17242b")
 +P("M0 872q77-23 119 14m341 33q55-26 116-22","none","#9a9a654c",2);
 const gravestone=(x,y,w,h)=>outline(`M${x} ${y+h}V${y+h*.28}Q${x+w*.5} ${y-h*.24} ${x+w} ${y+h*.28}V${y+h}Z`,"url(#plaster)")
  +P(`M${x+w*.16} ${y+h*.70}h${w*.65}`,"none","#1b252bd1",1.5);
 const cemetery=road("earth")+path+P("M105 623V356H472V626M119 609V377H458V609","none","#1d282e",11)+Array.from({length:16},(_,i)=>{
  const x=114+i*23;return P(`M${x} 602v-225l4 -13 4 13v225`,"none","#333b38",2);
 }).join("")+Array.from({length:10},(_,i)=>gravestone(i<5?28+i*29:434+(i-5)*24,460+(i%5)*47,35+(i%3)*12,74+(i%4)*14)).join("")
 +trunk(533,668,475,-21,38,"#1a262a");
 const lake=R(0,0,576,681,"url(#street-sky)")+P("M0 376L98 318L162 379L287 303L401 375L478 317L576 369V464H0Z","#23353d")
 +R(0,440,576,260,"url(#night-pane)")+Array.from({length:27},(_,i)=>{
  const y=445+(i*27)%230,x=(i*97)%555;return P(`M${x} ${y}h${10+i%7*7}`,"none","#a2a99935",1);
 }).join("")+P("M253 463H339L545 1024H25Z","url(#wood)")
 +Array.from({length:14},(_,i)=>{const q=(i+1)/15,y=463+q*q*560;return P(`M${253-228*q*q} ${y}H${339+206*q*q}`,"none","#151e24",1+q*3);}).join("")
 +P("M179 810V606M411 810V606M223 650V510M370 650V510","none","#312e2b",8)
 +P("M160 824L253 463M414 831L339 463","none","#9a896645",2.4)
 +P("M63 927L191 611L252 471M513 933L395 606L340 470","none","#604e3d80",5)
 +P("M177 607L223 510L247 467M409 608L370 510L343 466","none","#5a56504e",2.4);
 const tunnel=room()+brick(139,165,291,467)+doorway(226,243,125,380)+fixture(289,170,102)
 +P("M0 547L215 566M576 424L365 499","none","#677674",5)
 +P("M0 388L196 422V633M576 355L372 401V636","none","#6b6356",8);
 const boiler=room()+brick(109,158,383,478)+P("M106 546V250Q106 220 142 220H414V319","none","#20292c",19)
 +P("M106 545V250Q106 220 142 220H414V319","none","#777865",4)
 +R(353,315,164,307,"url(#steel)",14)+E(435,326,81,24,"#56615b")
 +E(439,431,29,29,"#242e30")+E(439,431,22,22,"#7c8071")
 +P("M439 431l-12-10M386 519H492","none","#302d24",4)+fixture(278,100,133)
 +frame(148,345,109,282,"#293234")+P("M165 396h73m-72 30h70m-67 36h69","none","#696e60",4);
 const drain=room()+brick(107,201,367,458)+outline("M181 644V400Q181 252 287 234Q397 253 397 399V644Z","#182830")
 +P("M197 630V407Q196 286 287 260Q379 292 379 407V630","none","#66737166",6)
 +Array.from({length:9},(_,i)=>{const x=211+i*19;return P(`M${x} 427V615`,"none","#53615d",4);}).join("")
 +P("M254 605H322L452 1024H126Z","url(#night-pane)")+
 P("M251 603L126 1024M324 603L452 1024","none","#8a918248",4);
 const morgue=room("tile")+R(112,161,350,434,"url(#ceramic)")+
 Array.from({length:9},(_,i)=>{
  const x=128+(i%3)*110,y=198+Math.floor(i/3)*124;
  return frame(x,y,100,109,"url(#steel)")+P(`M${x+35} ${y+63}h33`,"none","#bac0af",4)
   +R(x+42,y+21,18,10,"#202831",2);
 }).join("")+fixture(287,124,233)+P("M63 604H233L277 645H32Z","#657473")+P("M57 646V716M239 646V712","none","#353f44",9);
 const ward=room("tile")+pane(96,159,146,207)+P("M294 530L451 500L510 547L332 582Z","url(#fabric)")
 +P("M294 530V620L332 661V582M510 547V613L332 661V582","none","#7b8380",7)
 +P("M314 526L440 502L470 528L342 555Z","#8a948e")+P("M441 161H531","none","#606b67",6)
 +fixture(289,113,167)+frame(83,430,107,160,"#303c3d");
 const school=room("tile")+doorway(236,214,106,405)+frame(253,229,72,149,"url(#glass)")
 +Array.from({length:9},(_,i)=>{
  const x=i<4?43+i*40:389+(i-4)*36;
  return R(x,265+(i%2)*8,30,328,["#495b5e","#53605b","#465355"][i%3],1)+P(`M${x+6} 311h17m-17 9h17m-17 8h17`,"none","#273a3f",1.7)+R(x+18,435,5,29,"#7d8374",1);
 }).join("")+fixture(288,102,157)+P("M84 666L240 609M493 660L365 610","none","#6e73704f",5);
 const archive=room()+fixture(293,126,133)+doorway(230,234,119,397)
 +[45,364].map(x=>R(x,201,163,430,ink)+R(x+9,211,145,411,"url(#wood)")
  +Array.from({length:4},(_,i)=>{const top=271+i*89;
   return P(`M${x+9} ${top}h144`,"none","#1c2528",8)+Array.from({length:7},(_,j)=>R(x+14+j*19,top-44-(j%3)*8,15,43+(j%3)*8,["#786f58","#525c53","#737267"][j%3],1)).join("");
  }).join("")).join("");
 const motel=room("wood")+P("M153 649H341L518 943H69Z","#504147","#796361",1.6)+pane(304,165,217,255)+R(49,464,233,146,"#1b252b",5)+P("M57 474H258L302 562H38Z","url(#fabric)")
 +P("M43 558Q151 545 297 557V601H43Z","#5e5354")+R(64,481,72,28,"#8b8d80",4)+R(149,478,74,31,"#747b75",4)
 +P("M75 405H128L137 426H66Z","#797064")+E(101,418,89,74,"url(#lamp-pool)")
 +R(76,427,5,37,"#464746")+R(403,510,102,92,"url(#wood)",3)+R(413,516,84,48,"#162329",3);
 const cabin=room("wood")+Array.from({length:11},(_,i)=>P(`M0 ${181+i*42}H576`,"none","#51453b50",7)).join("")
 +brick(55,218,210,366)+outline("M95 573V478Q94 419 152 408Q209 419 210 478V573Z","#141b20")
 +P("M96 543Q147 504 208 542V573H96Z","#544139")+E(155,503,110,80,"url(#lamp-pool)")
 +pane(361,210,153,191)+R(360,524,155,82,"url(#wood)",3)+P("M367 602V651M508 602V653","none","#302a28",8);
 const chapel=room("wood")+outline("M208 390V219Q207 151 287 125Q369 149 370 215V391Z","#1e333c")
 +P("M287 127V391M211 274H368M215 214L365 343M362 214L215 343","none","#455d61",5)
 +P("M212 279L287 151L366 282L287 369Z","#786d554e")+P("M247 453H331V560H247Z","url(#wood)")
 +P("M235 447H345V460H235Z","#85786a")+R(353,457,4,31,"#9a866d")+E(356,457,87,79,"url(#lamp-pool)")
 +[0,1,2].map(i=>P(`M0 ${568+i*63}h${136+i*21}l25 21H0ZM576 ${568+i*63}h${-137-i*21}l-25 21H576Z`,"#282a2c","#61584f",2)).join("");
 const garage=room()+P("M171 603L215 425H367L418 603Z","url(#concrete-floor)")
 +outline("M213 419H369V536H213Z","#17242b")+P("M235 520L259 460H327L353 520","none","#85877154",4)
 +[52,480].map(x=>R(x,149,53,508,"url(#plaster)")+Array.from({length:6},(_,i)=>P(`M${x} ${476+i*19}l53 -15v8l-53 15Z`,"#85724e")).join("")).join("")
 +P("M121 101H455M144 173H432","none","#1b2529",19)+fixture(289,135,182);
 const shelter=road("concrete")+P("M0 701L576 685V706L0 723Z","#81847a")+P("M37 864L223 856M349 850L533 842","none","#a8a18b50",3)
  +pane(124,243,335,244)+P("M111 231L145 199H454L482 231Z","#303e43")
  +P("M105 239H485M117 240V645M470 240V645","none","#65716d",7)
  +P("M156 535H407V552H156ZM172 551V624M395 549V625","none","#303a3d",7)
  +depthStrip(P,{far:[[134,627],[451,627]],near:[[35,728],[559,728]],fill:"#46575b",edge:"#7f8d8070",joint:"#27343d82",rows:3})
  +R(500,287,5,355,"#596764")+R(477,269,53,42,"#707d79",2)+E(294,207,122,44,"url(#window-pool)");
 const funfair=road("concrete")+P("M35 628L541 623L563 682H12Z","#394143")
 +depthStrip(P,{far:[[173,683],[408,683]],near:[[-62,1024],[626,1024]],fill:"#384247",edge:"#7870677a",joint:"#272c2f8e",rows:5})
  +P("M103 387L288 234L473 387Z","#524345","#262b30",6)
  +P("M289 240L184 383H268ZM289 240L349 383H438Z","#897353")
  +P("M101 387H475V408H101Z","#6d6250")+P("M144 410V653M232 410V636M344 410V643M433 410V650","none","#4c514b",6)
  +P("M108 642Q287 676 476 642L466 665Q287 699 118 665Z","#564741")
  +Array.from({length:14},(_,i)=>E(125+i*25,394,3,3,i%4?"#625d53":"#c5a476")).join("")
  +P("M185 564q-7-21 20-30l8-22 15 5-3 29 35 13-16 15h-53Zm160 7q-5-29 21-37l6-20 13 7-4 29 29 16-16 18h-41Z","#252e33");
 const greenhouse=room()+R(24,188,522,435,"url(#night-pane)")+doorway(221,268,130,355)
  +P("M14 212L286 82L561 215M16 216V628M558 215V635M112 161V627M465 161V628M200 124V626M372 124V627","none","#5f716c",5)
  +P("M21 330H209M368 330H556M21 486H209M368 486H556","none","#6b76706b",3)
  +Array.from({length:19},(_,i)=>{
   const side=i%2,base=side?418+(i%6)*22:28+(i%6)*22,top=438+(i*47)%160;
   return P(`M${base} 647q${side?-20:17} -90 0 ${top-647}q${side?27:-32} 27 0 58Z`,i%3?"#263a35":"#394b3b");
  }).join("")+P("M34 686Q140 662 189 709M348 764Q433 732 530 766","none","#a1b7b343",2);
 const laundry=room("tile")+fixture(287,124,183)+R(87,200,411,164,"url(#ceramic)")
  +Array.from({length:3},(_,i)=>{
   const x=112+i*116;
   return frame(x,376,108,245,"url(#steel)")+E(x+52,467,42,46,"#141f29")
    +E(x+52,467,38,41,"url(#night-pane)")+R(x+18,397,28,7,"#516f61",1)
    +E(x+82,401,5,5,"#95948b");
  }).join("")+P("M116 639H461","none","#272c2d",9);
 const art={horror_forest:forest,horror_cemetery:cemetery,horror_lake_dock:lake,horror_service_tunnel:tunnel,horror_boiler_room:boiler,
  horror_storm_drain:drain,horror_morgue:morgue,horror_hospital_ward:ward,horror_school_hall:school,horror_archive_vault:archive,
  horror_bus_shelter:shelter,horror_funfair:funfair,horror_greenhouse:greenhouse,horror_laundry:laundry,
  horror_motel_room:motel,horror_cabin:cabin,horror_chapel:chapel,horror_underground_garage:garage};
 for(const [id,location] of Object.entries(NOIR_LOCATIONS)){
  const asset="set_"+id;
  if(lib.sets[id]||!art[id])throw Error("Invalid catalog stage "+id);
  put(asset,576,1024,art[id]);
  const actor=(x,ground,scale)=>({x,y:ground-208*scale,scale,groundY:ground});
  const [lx,cx,rx]=location.marks??[120,288,456];
  const left=actor(lx,location.ground,location.scale),center=actor(cx,location.ground,location.scale),right=actor(rx,location.ground,location.scale);
  const rear=actor(location.rearX??286,location.ground-88,location.scale*.76);
  const approach=[[center.x,center.y],[(center.x+rear.x)/2,(center.y+rear.y)/2],[rear.x,rear.y]];
  const foreground=id+"_foreground";
  put(foreground,576,1024,architecture.foreground(location.family==="outdoor"?"right":"left"));
  lib.sets[id]={
   background:asset,foreground,
   props:["horror_motel_room","horror_cabin"].includes(id)?[["chair","prop_chair",398,619,89,151,-1]]:[],
   anchors:["horror_motel_room","horror_cabin"].includes(id)?{chair:{seatAnchor:[.5,.55]}}:undefined,
   lights:[],edgeAccess:["left","right"],
   slots:{left,center,right,rear},routes:{approach:{from:"center",to:"rear",points:approach}},
   focus:{center:[288,510,1.12],room_left:[164,474,1.45],room_right:[412,474,1.45],...(location.family==="outdoor"?{}:{interior_axis:[288,512,1]}),[location.focus]:location.mark},
   suspenseFocus:location.focus,practicalFixture:location.fixture,
   soundOrigins:{door_scrape:location.mark.slice(0,2),wall_tick:[112,375],pipe_moan:location.pipe??[432,237]},
   catalog:{name:location.name,family:location.family,aliases:location.aliases,ambience:location.ambience,surface:location.surface,
            installation:"noir",motion:location.motion.kind},
   ambientMotion:location.motion,
   ...(id==="horror_service_tunnel"?{watchPoint:{focus:"doorway",bounds:[253,278,70,320]}}:{})
  };
 }
}
export {installNoirCatalog};
