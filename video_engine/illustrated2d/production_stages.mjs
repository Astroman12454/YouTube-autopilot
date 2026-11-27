import {materialPlane,roomEnvelope,renderCorridor} from './set_perspective.mjs';
function productionStages(lib){
 const R=(x,y,w,h,c,rx=0,stroke="none")=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${c}" stroke="${stroke}"/>`;
 const P=(d,c,stroke="none",sw=1)=>`<path d="${d}" fill="${c}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>`;
 const E=(x,y,rx,ry,c)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"/>`;
 const T=(x,y,v,size=12,c="#41545c")=>`<text x="${x}" y="${y}" font-family="sans-serif" font-weight="bold" font-size="${size}" fill="${c}">${v}</text>`;
 const G=(id,a,b,x2="1",y2="1")=>`<linearGradient id="${id}" x2="${x2}" y2="${y2}"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
 const svg=b=>`<svg xmlns="http://www.w3.org/2000/svg" width="1152" height="2048" viewBox="0 0 576 1024">${b}</svg>`;
 const architecture=(p,{tile=false,wood=false,horizon=650}={})=>{
  const [wall,shade,fl,low,edge]=p;
  let b=`<defs>${G("floor-plane",fl,low,"0%","100%")}${G("wall-plane",wall,shade,"0%","100%")}</defs>`
   +R(0,0,576,horizon,"url(#wall-plane)")+R(0,horizon,576,1024-horizon,"url(#floor-plane)");
  if(tile){for(let y=80;y<horizon;y+=70)b+=P(`M0 ${y}H576`,"none",edge+"50",.85);for(let x=0;x<576;x+=72)b+=P(`M${x} 80V${horizon}`,"none",edge+"58",1);}
  return b+materialPlane(P,{seam:horizon,material:tile?"tile":wood?"wood":"concrete",ink:low+"ae"})
   +roomEnvelope(P,{seam:horizon,left:46,right:532,backTop:90,wall:shade,ceiling:edge,trim:edge});
 };
 const frame=(x,y,w,h,content,c="#6a777b")=>R(x+5,y+6,w,h,"#263b4426",3)+R(x,y,w,h,c,3)+R(x+5,y+5,w-10,h-10,"#e5e2d1",2)+content;
 const window=(x,y,w,h,night)=>frame(x,y,w,h,R(x+9,y+9,w-18,h-18,night?"#304b65":"#b9d5dc")+P(`M${x+9} ${y+h-9}V${y+h*.63}L${x+w*.32} ${y+h*.42}L${x+w*.57} ${y+h*.65}L${x+w-9} ${y+h*.39}V${y+h-9}Z`,night?"#425971":"#8aa8ac")+P(`M${x+9} ${y+9}H${x+w*.45}L${x+9} ${y+h*.58}Z`,"#ffffff30")+R(x+w/2-2,y+8,4,h-16,"#84928f")+R(x+8,y+h/2-2,w-16,4,"#84928f"))+R(x-7,y+h,w+14,8,"#c2b7a4",2);
 const drawer=(x,y,w,h,c="#8e9d99")=>R(x+5,y+5,w,h,"#253a4320",3)+R(x,y,w,h,"#667676",3)+Array.from({length:3},(_,i)=>R(x+4,y+5+i*(h-8)/3,w-8,(h-17)/3,c,2)+R(x+w*.37,y+15+i*(h-8)/3,w*.26,4,"#4d6064",2)).join("");
 const plant=(x,y)=>R(x-19,y,38,39,"#a97959",4)+P(`M${x} ${y}Q${x-8} ${y-40} ${x-25} ${y-65}M${x} ${y}Q${x+15} ${y-43} ${x+31} ${y-72}M${x} ${y}V${y-89}`,"none","#4e735b",3)+E(x-26,y-61,18,9,"#75966c")+E(x+26,y-66,19,10,"#68865e")+E(x,y-82,13,19,"#537e65");
 const pendant=(x,y,w=116)=>P(`M${x} 0V${y}`,"none","#52656a",3)+P(`M${x- w/2} ${y+24}Q${x} ${y-25} ${x+w/2} ${y+24}Z`,"#63797b")+E(x,y+24,w/2,5,"#f2dfb7");
 const books=(x,y,w)=>R(x,y,w,88,"#816f5b",3)+R(x+5,y+5,w-10,78,"#554e46",2)+Array.from({length:10},(_,i)=>R(x+9+i*(w-18)/10,y+14+i%3*5,(w-25)/10,60-i%3*5,["#8ca0a0","#aa8b68","#b67e69","#92a481","#d4c7ad"][i%5],1)).join("")+R(x,y+79,w,9,"#ad9778");
 const painting=(x,y,w,h)=>frame(x,y,w,h,R(x+9,y+9,w-18,h-18,"#ccd5c6")+P(`M${x+9} ${y+h-12}L${x+w*.37} ${y+h*.4}L${x+w*.63} ${y+h*.63}L${x+w-9} ${y+h*.29}V${y+h-9}H${x+9}Z`,"#7d9b90"));
 const bedroom=night=>architecture(night?["#899ba6","#53677e","#91877d","#5c606b","#70808d"]:["#d4d0c4","#adbcb8","#b6a28a","#83786b","#8f948b"],{wood:true})+window(89,111,155,240,night)+P("M82 94Q107 140 97 360H64V94ZM249 94Q220 190 248 360H270V94Z",night?"#817685":"#b29b91")+painting(334,113,132,94)+R(330,383,175,134,"#746a65",9)+P("M322 494H513L529 619H305Z","#d9d4c6","#746a65",2)+R(336,496,72,39,"#efeadb",8)+R(427,496,72,39,"#d3dbd7",8)+P("M318 542Q419 561 519 542L529 619H305Z",night?"#6f879f":"#93aa9d")+P("M315 579Q416 600 525 580","none","#c2cbd0",2)+R(312,619,16,38,"#6a5c56")+R(505,619,16,38,"#6a5c56")+drawer(37,543,120,90,"#b4a58f");
 const bathroom=()=>architecture(["#d2dcda","#a3b4b4","#9bafaf","#6d8288","#789499"],{tile:true})+frame(96,164,135,285,R(105,173,117,267,"#8ea7b2")+P("M106 174H223L106 330Z","#eef8f54a")+P("M147 440L221 325V440Z","#d5e5e43b"))+R(94,451,140,13,"#e2e2d8",4)+R(100,469,132,174,"#8e9c97",4,"#657d81")+R(110,480,112,77,"#b5c3bc",2)+R(110,564,112,70,"#a9b9b3",2)+R(196,501,17,5,"#60777b",2)+R(196,587,17,5,"#60777b",2)+P("M99 450Q110 422 164 422Q222 422 230 450Z","#ecebe1","#728b8d",2)+P("M164 426V410Q164 402 175 402H186","none","#66868d",5)+R(367,163,138,311,"#8fa9ad",2,"#607a83")+R(374,170,124,297,"#d2e4e34a",2)+P("M435 170V465","none","#688890",3)+R(365,461,142,12,"#85999b",3)+R(380,508,97,12,"#748d90")+R(390,516,77,91,"#b3a399",2)+P("M399 531H457M399 545H457","none","#d5c4b2",2);
 const living=night=>architecture(night?["#8b9698","#5a6e7b","#8b8173","#5f6365","#6e7b7a"]:["#dbd4c1","#aebbb2","#b3a18a","#82776c","#8e9388"],{wood:true})+window(313,110,177,233,night)+books(92,285,160)+R(93,373,160,11,"#af9a7d",2)+plant(506,572)+pendant(289,104,128)+P("M135 720L440 720L510 898H62Z","#b1a18c","#887b6b",2)+P("M147 735H428L477 876H93Z","none","#d5c7b1",3);
 const office=night=>architecture(night?["#8c9ba2","#526b7c","#9aa2a1","#66797d","#71858c"]:["#d4ded8","#a7b9ba","#aebcba","#748b8d","#859b9d"])+window(96,102,170,255,night)+window(280,102,204,255,night)+R(87,365,407,10,"#93a4a0",2)+drawer(45,416,96,221,"#bdc9c4")+frame(366,389,132,95,R(375,398,114,77,"#bbc9bf")+P("M383 452L410 432L429 442L454 418L480 426","none","#73968b",3))+R(146,57,285,22,"#71878b",4)+R(154,61,269,10,"#f1f0df",3)+plant(519,591);
 const lobby=()=>architecture(["#d9dfd3","#a7b9b5","#b0bcb7","#7d9395","#879e9e"])+R(117,127,342,155,"#688a94",5)+R(127,137,322,135,"#a6bfc0",4)+T(187,210,"RECEPTION",27)+P("M135 244H441","none","#c8d5cd",2)+frame(95,327,110,105,R(104,336,92,87,"#bac9bc")+P("M115 359H184M115 374H184M115 389H174","none","#748d89",3))+R(381,322,96,125,"#789396",3)+R(387,328,84,112,"#c3d0c7",2)+T(396,353,"VISITORS",12)+P("M396 367H460M396 384H460M396 401H450","none","#839c97",3)+plant(511,570)+R(157,51,262,15,"#f1efdc",3);
 const warehouse=night=>architecture(night?["#87989d","#4f6876","#85999a","#4c6570","#71868e"]:["#bccccc","#8ca2a6","#a5b5b2","#6f878b","#7d979b"])+Array.from({length:3},(_,i)=>{const x=70+i*150;return R(x,160,135,310,"#637e85",3)+R(x+7,172,121,286,"#9aadae")+P(`M${x+5} 253H${x+130}M${x+5} 357H${x+130}`,"none","#4d6872",7)+[0,1].map(j=>R(x+13+j*53,198,48,50,"#ac9879",2,"#7b6e5c")+R(x+31+j*53,198,12,50,"#d3c0a1")).join("")+[0,1].map(j=>R(x+13+j*53,287,48,64,"#9ca9a5",2,"#647f85")).join("")+R(x+13,385,109,65,"#b5a589",2);}).join("")+P("M0 108H576M0 116H576","none","#607982",5)+R(173,63,230,16,"#e4e9d9",3)+P("M0 733H576M0 742H576","none","#c5b16c",3);
 const variants=[["bedroom","bedroom",bedroom(false)],["bedroom_night","bedroom",bedroom(true)],["bathroom","bathroom",bathroom()],["living_room","living_room",living(false)],["living_room_night","living_room",living(true)],["office","office",office(false)],["office_night","office",office(true)],["reception_lobby","reception_lobby",lobby()],["warehouse","warehouse",warehouse(false)],["warehouse_night","warehouse",warehouse(true)]];
 for(const [id,base,body] of variants){const old=lib.sets[base];if(!old)continue;const asset="set_production_"+id;lib.assets[asset]="art/"+asset+".svg";lib.files[asset+".svg"]=svg(body);lib.sets[id]={...old,background:asset,slots:Object.fromEntries(Object.entries(old.slots).map(([k,v])=>[k,{...v}])),props:old.props.map(p=>[...p]),focus:{...old.focus},lights:[]};}
 const tv="prop_wall_tv";
 lib.assets[tv]="art/"+tv+".svg";
 lib.files[tv+".svg"]=`<svg xmlns="http://www.w3.org/2000/svg" width="360" height="240" viewBox="0 0 180 120">${R(2,2,176,112,"#2b353c",5,"#657579")}${R(9,9,162,94,"#1c2c36",2)}${P("M12 12H75L12 64Z","#7c909b24")}${E(164,108,2,2,"#92756a")}</svg>`;
 for(const id of ["living_room","living_room_night"]){const st=lib.sets[id];if(st){st.props=[...st.props,["television",tv,92,137,135,95,-3]];st.anchors={...st.anchors,television:{screenRect:[.05,.075,.9,.783],screenState:{on:false}}};}}
 for(const id of ["office","office_night"]){const st=lib.sets[id];if(st)st.anchors={...st.anchors,laptop:{...st.anchors?.laptop,screenRect:[23/150,9/100,104/150,59/100],screenState:{on:true,mode:"idle"}}};}

 // Additional independently illustrated locations; all props retain their own layer.
 const addProp=(id,w,h,body)=>{if(lib.assets[id])throw Error("Duplicate prop "+id);lib.assets[id]="art/"+id+".svg";lib.files[id+".svg"]=`<svg xmlns="http://www.w3.org/2000/svg" width="${w*3}" height="${h*3}" viewBox="0 0 ${w} ${h}">${body}</svg>`;};
 const setRoom=(id,body,props=[],anchors={},focus={})=>{const asset="set_production_"+id;if(lib.sets[id]||lib.assets[asset])throw Error("Duplicate set "+id);lib.assets[asset]="art/"+asset+".svg";lib.files[asset+".svg"]=svg(body);lib.sets[id]={background:asset,slots:{left:{x:145,y:448,scale:1.12},center:{x:288,y:442,scale:1.16},right:{x:431,y:448,scale:1.12}},props,anchors,focus:{center:[288,535,1.25],room_left:[173,465,1.4],room_right:[403,465,1.4],...focus},lights:[]};};
 addProp("prop_archive_cart",138,152,P("M8 12H130L136 23H3Z","#bac2bf","#4e676d",2)+R(8,24,122,10,"#667d81",2)+P("M16 34V135M122 34V135","none","#63777a",5)+R(12,89,114,9,"#879a9c",2)+R(24,40,49,46,"#ab9574",2,"#6d6759")+R(32,48,33,8,"#ddd6bd",1)+R(78,54,37,33,"#7f9397",2)+E(17,141,9,9,"#34464b")+E(121,141,9,9,"#34464b"));
 addProp("prop_diner_booth",250,164,R(7,4,236,103,"#684e4d",13,"#403f43")+R(14,11,222,87,"#9f7165",10)+P("M76 14V95M130 14V95M182 14V95","none","#c49986",2)+P("M0 99H250L240 137H10Z","#b28c7c","#604c49",2)+R(11,136,228,18,"#554f4c",3));
 addProp("prop_medical_chair",105,180,R(13,6,79,100,"#63838a",12,"#3e5962")+R(20,14,65,82,"#91a9a6",8)+P("M10 101H95L103 124H2Z","#abc1bd","#5e777b",2)+P("M10 124L14 174M95 124L91 174","none","#536d73",7)+P("M4 74H24M81 74H102","none","#657b80",5));
 addProp("prop_archive_box",110,86,P("M2 17L55 2L108 17V78L55 85L2 76Z","#aa9779","#746956",2)+P("M2 17L55 30L108 17M55 30V85","none","#786a53",1.4)+R(12,37,31,17,"#e5dfca",2)+P("M17 42H38M17 47H34","none","#7f8279",1));
 const fixture=(x,y,w)=>R(x,y,w,18,"#60777d",4)+R(x+5,y+4,w-10,9,"#e9eddf",3);
 const metalShelves=(x,y,w)=>R(x,y,w,380,"#53686d",3)+R(x+6,y+8,w-12,365,"#87979a",2)+Array.from({length:4},(_,i)=>{const yy=y+20+i*88;return R(x+4,yy+71,w-8,7,"#435960",1)+Array.from({length:3},(_,j)=>{const xx=x+10+j*(w-22)/3,ww=(w-30)/3;return R(xx,yy+6,ww,62,["#ab987e","#b7ad92","#8d9f9e"][(i+j)%3],2,"#6c6c60")+R(xx+5,yy+16,ww-10,13,"#e5ddc9",1)+P(`M${xx+8} ${yy+21}h${ww-17}`,"none","#82918c",1);}).join("");}).join("");
 const archive=architecture(["#a5b6b1","#788c8e","#929e9b","#677a7d","#627c80"])+metalShelves(88,151,183)+metalShelves(310,151,183)+fixture(160,54,256)+R(80,552,416,10,"#667a7a",2);
 setRoom("archive",archive,[["archive_cart","prop_archive_cart",72,655,135,149,1],["archive_box","prop_archive_box",390,697,85,67,1]],{}, {shelves:[288,345,1.45]});
 const hospital=renderCorridor({R,P,E},{style:"medical"});
 setRoom("hospital_corridor",hospital.art,[["medical_chair_l","prop_medical_chair",60,620,95,163,-1],["medical_chair_r","prop_medical_chair",420,620,95,163,-1]],{medical_chair_l:{seatAnchor:[.5,.63]},medical_chair_r:{seatAnchor:[.5,.63]}},{exam_door:[...hospital.sideDoor.focus,1.55],corridor_axis:[288,512,1.06]});
 lib.sets.hospital_corridor.edgeGround=954;
 lib.sets.hospital_corridor.practicalFixture=hospital.fixture;
 const diner=architecture(["#d5c4aa","#9da69e","#b0a48e","#80786c","#7c8a82"],{tile:true})+window(100,120,376,267,false)+R(92,394,392,11,"#8c9a94")+R(92,417,392,105,"#a88270",4)+P("M96 431H480M96 507H480","none","#e3cfb4",3)+pendant(171,84,95)+pendant(405,84,95)+R(88,567,400,6,"#7a7368",2);
 setRoom("diner",diner,[["booth","prop_diner_booth",103,535,370,243,-1],["table","prop_table",171,723,234,156,2],["mug","prop_mug",212,721,45,41,3]],{booth:{seatAnchor:[.5,.72]}},{window:[288,285,1.4]});
 const motel=night=>{const sky=night?"#273a50":"#adcad1",wall=night?"#728587":"#c4b49b",roof=night?"#475866":"#826e60";let b=R(0,0,576,1024,sky)+E(460,120,33,33,night?"#d7dfd7":"#f3e3b4")+P("M0 390L78 300L178 343L285 250L384 355L490 279L576 340V628H0Z",night?"#374e61":"#8eaaa9")+R(0,420,576,252,wall)+P("M0 419H576L554 369H23Z",roof)+R(0,420,576,14,"#586b70");for(let i=0;i<3;i++){const x=22+i*185;b+=R(x,451,168,207,"#748483",3)+R(x+7,458,154,193,wall,2)+R(x+12,477,67,172,night?"#4d6574":"#859c98",2,"#526a6c")+R(x+88,477,62,88,night?"#c1ae87":"#a3c3c8",2,"#657b80")+P(`M${x+119} 479V563`,"none","#6b7d7b",2)+E(x+70,566,4,4,"#d9c4a0")+T(x+31,470,String(i+1).padStart(2,"0"),12,night?"#e7d8bd":"#53666a")+R(x+7,650,154,7,"#52666d");}return b+R(0,672,576,352,night?"#43535b":"#9a9e94")+P("M0 694H576M0 820H576","none","#dad2ba",3)+P("M125 696L70 1024M290 696V1024M455 696L510 1024","none",night?"#9ca7a2":"#dddac7",2)+R(486,214,6,206,"#425962")+R(441,209,112,64,night?"#9d8069":"#d2b6a0",5,"#50646b")+T(456,248,"MOTEL",24,night?"#f1e0bd":"#3a525d")+materialPlane(P,{seam:822,material:"asphalt",vanish:375,ink:"#293a405f"})
  +P("M0 672H576L576 702H0Z",night?"#657677":"#9ea79b")
  +P("M0 702L576 702V714H0Z",night?"#2d414c":"#738680")
  +P("M70 676L58 702M203 676L197 702M348 676L351 702M499 676L512 702","none","#445e655b",1.7);};
 setRoom("motel_exterior",motel(false),[],{}, {entrances:[288,540,1.3]});
 setRoom("motel_exterior_night",motel(true),[],{}, {entrances:[288,540,1.3]});
 const garage=architecture(["#97a7a8","#61747a","#839495","#4a6169","#526a71"])+P("M0 108H576M0 124H576","none","#455c65",12)+fixture(110,57,356)+Array.from({length:3},(_,i)=>R(75+i*170,165,37,486,"#758b8e",2)+R(77+i*170,501,33,22,"#c9b679")+R(77+i*170,550,33,22,"#c9b679")).join("")+P("M0 742H576M110 742L44 1024M290 742V1024M466 742L530 1024","none","#c0c0a9",3);
 setRoom("parking_garage",garage,[["parked_car","prop_car_side",301,510,252,107,-1]],{}, {car:[422,575,1.45]});
 // Decorative material marks confined to wall and floor; no interference with object layers.
 for(const [id,base] of Object.entries(lib.sets)){
  if(!/^set_production_/.test(base.background)||["motel_exterior","motel_exterior_night","parking_garage"].includes(id))continue;
  const key=base.background+".svg",source=lib.files[key];if(!source)continue;
  const grain=Array.from({length:18},(_,i)=>{const x=12+(i*37)%552,y=890+(i*29)%110;return P(`M${x} ${y}l${8+i%5} -1`,"none","#364c5020",.7);}).join("");
  lib.files[key]=source.replace("</svg>",grain+"</svg>");
 }
 // Separately drawn architectural insert views; never replace a shot containing a cast member.
 const detailViews={
  archive:()=>R(0,0,576,1024,"#637b80")+R(0,0,576,1024,"#8fa3a52b")+metalShelves(45,154,486)+R(25,550,526,14,"#40565c")+R(0,720,576,304,"#657d80")+P("M0 720H576","none","#a1afaa",5)+R(130,643,316,172,"#a58e70",4,"#655f55")+R(144,659,288,40,"#d6c8a7",3)+R(244,680,84,12,"#756b59",3),
  hospital_corridor:()=>R(0,0,576,1024,"#afc5c3")+R(0,0,576,1024,"#d2dfd944")+R(72,170,432,721,"#5c7983",5)+R(88,187,400,692,"#96b1b6",3)+R(117,220,342,263,"#c5dbd9",2)+P("M119 222H315L119 415Z","#eef9f453")+R(115,508,346,343,"#87a5a9",3)+R(397,588,57,13,"#e4d9bc",4)+R(134,93,308,48,"#e6e6d9",3)+T(158,125,"EXAM ROOM",29)+R(0,905,576,119,"#829b9a"),
  diner:()=>R(0,0,576,1024,"#b0a291")+window(42,79,492,438,false)+R(36,520,504,20,"#85786b",3)+R(36,572,504,236,"#8a615b",12)+R(48,583,480,215,"#ac8071",8)+P("M154 586V798M288 586V798M422 586V798","none","#d6ad94",3)+P("M0 835H576V1024H0Z","#917b64")+P("M10 835H566","none","#c6b29a",4),
  motel_exterior:()=>R(0,0,576,1024,"#c0cbd0")+R(0,208,576,610,"#b6a890")+P("M0 205H576L553 128H23Z","#6f7a79")+R(40,266,218,512,"#6e898c",4)+R(52,280,194,484,"#839d9d",3)+R(199,525,29,9,"#dfd0ae",3)+R(316,282,224,245,"#6b8d97",3)+R(326,292,204,225,"#b0ccd0",3)+P("M428 292V517","none","#627e89",5)+R(70,232,130,24,"#e2d5bc",2)+T(114,250,"01",16)+R(0,818,576,206,"#87958e"),
  motel_exterior_night:()=>R(0,0,576,1024,"#31475a")+R(0,208,576,610,"#67797b")+P("M0 205H576L553 128H23Z","#455c69")+R(40,266,218,512,"#4a626d",4)+R(52,280,194,484,"#536b79",3)+R(199,525,29,9,"#c5b18c",3)+R(316,282,224,245,"#4b6976",3)+R(326,292,204,225,"#c3ad82",3)+P("M428 292V517","none","#6b7e82",5)+R(70,232,130,24,"#9eab9e",2)+T(114,250,"01",16)+R(0,818,576,206,"#425660")
 };
 for(const [id,render] of Object.entries(detailViews)){if(!lib.sets[id])continue;const asset="set_insert_"+id;lib.assets[asset]="art/"+asset+".svg";lib.files[asset+".svg"]=svg(render());lib.sets[id].detailViews={architecture:asset};}
 // Render foreground silhouettes as separate reusable transparent assets. Only use on wide establishing shots by explicit framing request.
 const foregrounds={doorway:P("M0 0H48L30 1024H0ZM576 0H528L546 1024H576Z","#273941")+P("M48 0L30 1024M528 0L546 1024","none","#657980",3),
 domestic:P("M0 820Q27 795 47 825L52 1024H0Z","#34494d")+P("M0 843Q25 822 47 844","none","#78908b",3),
 street:P("M0 600H16L29 1024H0ZM576 735H557L548 1024H576Z","#344c53")};
 for(const [key,body] of Object.entries(foregrounds)){const asset="foreground_"+key;lib.assets[asset]="art/"+asset+".svg";lib.files[asset+".svg"]=svg(body);}
 for(const [id,set] of Object.entries(lib.sets)){const key=/^street/.test(id)?"street":/^(study|bedroom|living_room|bathroom)/.test(id)?"domestic":/^(interview|hallway|office|reception|warehouse)/.test(id)?"doorway":null;if(key)set.foreground="foreground_"+key;}
 return lib;
}
export {productionStages};
