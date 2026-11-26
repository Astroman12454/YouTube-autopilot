// Original flat, front-elevation nocturnal sets for the horror production profile.
function horrorStages(lib){
 // Native SVG rasterizers need explicit opacity instead of CSS 8-digit hex.
 const paint=(name,c)=>{const m=/^#([0-9a-f]{6})([0-9a-f]{2})$/i.exec(c);return m?`${name}="#${m[1]}" ${name}-opacity="${(parseInt(m[2],16)/255).toFixed(5)}"`:`${name}="${c}"`;};
 const R=(x,y,w,h,c,rx=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" ${paint("fill",c)}/>`;
 const P=(d,c,stroke="none",sw=1)=>`<path d="${d}" ${paint("fill",c)} ${paint("stroke",stroke)} stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>`;
 const E=(x,y,rx,ry,c)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" ${paint("fill",c)}/>`;
 const put=(id,w,h,b)=>{if(lib.assets[id])throw Error("Duplicate horror asset "+id);lib.assets[id]="art/"+id+".svg";lib.files[id+".svg"]=`<svg xmlns="http://www.w3.org/2000/svg" width="${w*2}" height="${h*2}" viewBox="0 0 ${w} ${h}">${b}</svg>`;};
 const noise=(seed)=>Array.from({length:1120},(_,i)=>{const x=(i*137.507+seed*41)%576,y=(i*83.81+seed*33)%1024;return R(x,y,1+i%4,.5+i%2,i%3===0?"#89919712":"#00000023");}).join("");
 const wall=(seed)=>`<defs><linearGradient id="wall" x1="0%" y1="0%" x2="0%" y2="100%"><stop stop-color="#10171c"/><stop offset=".57" stop-color="#313b40"/><stop offset="1" stop-color="#1d2629"/></linearGradient><radialGradient id="moon"><stop stop-color="#7893a2" stop-opacity=".28"/><stop offset="1" stop-color="#1d2629" stop-opacity="0"/></radialGradient></defs>`+R(0,0,576,650,"#30393e")+R(0,0,576,145,"#20292e")+R(0,565,576,85,"#293338")+R(0,650,576,374,"#242829")+R(0,641,576,13,"#13191c")+R(0,0,576,65,"#0b1014")+[705,782,875,984].map(y=>P(`M0 ${y}H576`,"none","#171b1d",3)).join("")+P("M22 104l12 41-8 21 20 29-5 49M511 79l-9 58 17 27-12 46M418 420l12 41-5 31","none","#11191c",1.5)+noise(seed);
 const window=R(34,125,169,217,"#11171d",2)+R(44,135,149,197,"#344652")+R(113,135,7,197,"#141b21")+R(44,223,149,6,"#141b21")+P("M44 135H92L44 207Z","#a3b4bf14")+P("M23 112H69L58 354H20ZM167 112H218V353H177Z","#202326")+R(27,341,183,10,"#11171b")+P("M44 135H192L329 638H91Z","#93aeb012");
 const cabinet=R(345,195,190,455,"#111618",3)+R(355,205,170,435,"#363b3c",1)+R(360,215,78,415,"#272f31")+R(442,215,78,415,"#202729")+P("M365 225V614M515 225V614","none","#4b5050",2)+E(426,438,4,7,"#777978")+E(452,438,4,7,"#777978");
 const bed=R(32,430,210,223,"#12171b",4)+R(41,446,192,129,"#454849",4)+R(49,461,80,38,"#778086",5)+R(141,461,81,38,"#626b70",5)+R(35,505,204,129,"#313d46",4)+P("M35 530Q140 544 239 528M35 595Q120 580 239 597","none","#4a5359",2)+R(45,634,14,19,"#101518")+R(211,634,14,19,"#101518");
 const door=(x,closed=true)=>R(x,154,154,496,"#0a0f12",2)+R(x+8,162,138,480,closed?"#2a3032":"#090d10")+ (closed?R(x+18,176,118,191,"#333b3c")+R(x+18,377,118,248,"#242a2d")+E(x+125,436,5,6,"#777d79"):P(`M${x+13} 162H${x+40}V642H${x+13}Z`,"#22282b"));
 const hall=wall(5)+door(42)+door(385)+door(211,false)+R(0,401,576,3,"#151c20")+R(244,58,88,10,"#829096")+P("M244 69H332L410 640H165Z","#a1b7bd0b");
 const slots={left:{x:157,y:478,scale:1.15},center:{x:288,y:478,scale:1.15},right:{x:425,y:478,scale:1.15}};
 // Fixed grain, paint wear and floor-board joints are drawn once into the SVG.
 const material=(seed)=>Array.from({length:85},(_,i)=>{const x=(i*137.91+seed*83)%576,y=100+(i*47.29)%530,len=2+i%9;return P(`M${x} ${y}l${len} ${i%3-1}`,"none",i%2?"#77818115":"#080e1420",.65);}).join("")+Array.from({length:6},(_,i)=>{const y=660+i*60,x=(i*163+seed*73)%576;return P(`M${x} ${y}v45`,"none","#111b202a",1.2);}).join("");
 const set=(id,b,props=[],edgeAccess=[])=>{const asset="set_"+id;put(asset,576,1024,b+material(id.length));lib.sets[id]={background:asset,slots:Object.fromEntries(Object.entries(slots).map(([k,v])=>[k,{...v}])),focus:{center:[288,512,1.2],closet:[439,428,1.3],room_left:[160,480,1.55],room_right:[419,480,1.55]},props,lights:[],edgeAccess};};
 const bedside=R(246,520,77,121,"#171e22",3)+R(251,527,67,30,"#454b4a")+R(253,562,63,64,"#333c40")+E(285,543,3,3,"#93948a")+R(281,459,5,62,"#555b5a")+P("M264 441H302L313 473H254Z","#525854")+R(266,470,35,3,"#93948a")+P("M38 508Q83 501 114 523T235 518M42 555Q97 568 155 550T233 564","none","#74838b33",1.3);
 set("horror_bedroom",wall(3)+window+bed+cabinet+bedside);
 lib.sets.horror_bedroom.focus.window=[117,250,1.85];
 const hallTrim=R(0,614,576,7,"#535b592c")+R(8,81,12,530,"#172024")+R(556,81,12,530,"#172024")+R(8,350,22,44,"#394347",2)+R(12,359,12,23,"#a6aba1",2)+R(16,362,4,14,"#586260");
 set("horror_hall",hall+hallTrim,[],["left","right"]);
 lib.sets.horror_hall.focus.doorway=[288,393,1.8];
 // Wardrobe opening stays on a flat frontal plane; only the door surface moves.
 const open=R(345,195,190,455,"#111618")+R(354,204,172,438,"#090e11")+R(366,288,148,5,"#454849")+P("M368 298V580M382 298L399 317V588M486 298L464 317V570","none","#252c2f",5)+R(360,604,160,6,"#343b3e");
 put("prop_horror_closet_panel",172,438,R(0,0,172,438,"#22292b")+R(7,9,158,420,"#343b3b")+R(17,22,138,394,"#242b2e")+E(30,354,5,8,"#858b88"));
 set("horror_closet",wall(3)+window+bed+open);
 lib.sets.horror_closet.slots.closet={x:397,y:405,scale:.95};
 // Single-plane domestic entrances and study. All light beams use solid translucent polygons.
 const entry=wall(8)+R(176,125,228,525,"#101619")+R(187,135,206,507,"#3c4444")+R(199,149,182,220,"#283134")+R(199,383,182,245,"#30383a")+P("M194 142H386M194 635H386","none","#697174",2)+E(359,446,7,7,"#73756e")+R(36,260,91,351,"#24292c")+R(41,270,80,94,"#30383a")+R(43,376,76,93,"#30383a")+R(43,482,76,120,"#30383a")+P("M459 240H536V600H459Z","#1c2226")+R(468,249,59,100,"#39464c")+R(488,110,9,93,"#383b3b")+P("M461 203H524L550 242H436Z","#414549")+P("M447 242H539L576 641H405Z","#b6a8920e");
 set("horror_entry",entry,[],["left","right"]);
 const study=wall(9)+R(25,135,167,447,"#171d21")+R(35,145,147,428,"#2b3438")+Array.from({length:4},(_,i)=>R(35,239+i*99,147,8,"#161b1e")+Array.from({length:8},(_,j)=>R(40+j*17,165+i*99+(j%3)*7,12,67-(j%3)*7,["#51534c","#45494b","#35464b","#625953"][j%4])).join("")).join("")+R(346,151,182,210,"#151b1e")+R(357,162,160,188,"#39464c")+R(430,162,5,188,"#192124")+R(357,250,160,6,"#192124")+P("M357 162H423L357 228Z","#92a4aa21")+R(231,610,302,24,"#3d3d3b")+R(243,634,12,141,"#1b2023")+R(510,634,12,141,"#1b2023");
 set("horror_study",study);
 const stairs=wall(12)+R(290,159,201,488,"#151a1d")+R(302,171,178,470,"#232c30")+P("M41 650H535V710H41Z","#171d21")+Array.from({length:7},(_,i)=>R(46+i*58,660-i*37,58,38,i%2?"#434748":"#343b3e")+P(`M${46+i*58} ${660-i*37}h58`,"none","#757b79",1)).join("")+P("M50 540L457 281M50 540V660M457 281V438","none","#1b2124",8);
 set("horror_stairs",stairs);
 // Frontal bathroom: the framed mirror is a dynamic clipped layer, never a black SVG beam.
 const bath=wall(19)+R(0,90,576,560,"#303c40")+Array.from({length:8},(_,i)=>R(i*72,90,1,560,"#1f292d")).join("")+Array.from({length:8},(_,i)=>R(0,90+i*72,576,1,"#1f292d")).join("")+R(27,157,112,493,"#151e22")+R(36,168,94,471,"#273034")+E(119,438,4,5,"#737c7b")+R(291,191,248,411,"#151b20")+R(298,198,234,397,"#666b69")+R(303,203,224,387,"#34444b")+R(321,150,188,16,"#96a4a2")+P("M326 166H506L539 601H291Z","#b2c1c00c")+R(293,603,248,30,"#636b6b",3)+R(311,632,212,108,"#293339",2)+P("M394 603V574Q394 557 414 557Q434 557 434 574V590","none","#8d9694",5)+R(325,668,184,2,"#151b20");
 const bathDetail=R(155,268,81,7,"#777e7b")+R(160,275,5,92,"#5d686b")+R(224,275,5,92,"#5d686b")+P("M166 278H220L217 370Q193 378 169 370Z","#566569")+P("M177 283V365M193 283V367M208 283V365","none","#899b9b55",1.2)+R(356,591,13,12,"#919d97",3)+R(350,579,22,12,"#353d3d",2)+R(466,575,22,26,"#6a736b",3)+R(469,569,15,6,"#9a9e91",2);
 set("horror_bathroom",bath+bathDetail,[],["left","right"]);
 lib.sets.horror_bathroom.slots.left={x:156,y:440,scale:1.16};
 lib.sets.horror_bathroom.slots.center={x:270,y:450,scale:1.1};
 lib.sets.horror_bathroom.focus.mirror=[415,397,2.2];
 // Original frontal underground railway, metal panels and glass, distinct from domestic sets.
 const metal=(x,y,w,h)=>R(x,y,w,h,"#1b242a")+R(x+3,y+3,w-6,h-6,"#404c52")+R(x+5,y+5,w-10,2,"#87918d45");
 const platform=wall(27)+R(0,95,576,536,"#273238")+Array.from({length:7},(_,i)=>R(i*83,95,2,536,"#171e22")).join("")+R(0,250,576,320,"#10191e")+R(15,263,546,290,"#35444c")+R(20,271,536,5,"#748187")+R(244,263,7,290,"#141d21")+R(0,631,576,32,"#7d7460")+Array.from({length:28},(_,i)=>R(i*21,637,11,18,"#aaa082")).join("")+R(0,665,576,7,"#141b20")+R(45,104,485,13,"#6d7d7e")+R(45,108,485,4,"#b2bbb4")+R(13,135,23,486,"#1c2529")+R(540,135,23,486,"#1c2529");
 set("horror_platform",platform,[],["left","right"]);
 lib.sets.horror_platform.focus.window=[288,400,1.55];
 const trainWall=wall(31)+R(0,72,576,574,"#434d50")+R(0,76,576,82,"#252e33")+R(20,153,536,8,"#8e9c98")+R(0,547,576,7,"#1a242a")+R(0,642,576,10,"#151b20");
 const trainWindow=(x)=>metal(x,210,159,180)+R(x+11,222,137,156,"#131e25")+P(`M${x+13} 225h61l-61 82z`,"#7f9ba41b")+R(x+78,222,3,156,"#313c42");
 const trainDoor=metal(203,183,170,460)+R(212,194,152,440,"#303b40")+R(286,194,3,440,"#10181e")+R(220,215,57,175,"#111b22")+R(299,215,57,175,"#111b22")+R(224,219,49,4,"#687c83")+R(303,219,49,4,"#687c83");
 const rails=R(0,411,190,7,"#78817e")+R(386,411,190,7,"#78817e")+R(177,412,7,232,"#465459")+R(392,412,7,232,"#465459")+R(20,118,536,6,"#7a8785");
 const seats=R(28,541,141,78,"#202e35",4)+R(31,531,135,41,"#4e5b5b",5)+R(407,541,141,78,"#202e35",4)+R(410,531,135,41,"#4e5b5b",5)+R(31,610,135,5,"#151c20")+R(410,610,135,5,"#151c20");
 const carriage=trainWall+trainWindow(27)+trainWindow(390)+trainDoor+rails+seats+R(267,115,42,7,"#b59c6a");
 set("horror_train",carriage,[],["left","right"]);
 // A darker carriage is a distinct background with the same spatial anchors.
 set("horror_train_dark",carriage+R(0,0,576,1024,"#060a1261"),[],["left","right"]);
 for(const id of ["horror_train","horror_train_dark"]){lib.sets[id].slots.left={x:185,y:467,scale:1.15};lib.sets[id].slots.right={x:420,y:467,scale:1.15};lib.sets[id].focus.doorway=[288,400,1.8];}
 return lib;
}
export {horrorStages};
