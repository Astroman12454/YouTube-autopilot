import {roomFurnishings,roomVolume} from './room_volume.mjs';
import {materialPlane,renderCorridor} from './set_perspective.mjs';
import {installNoirCatalog} from './noir_catalog_art.mjs';
import {horrorArchitecture} from './horror_architecture.mjs';
import {materialDefs,textureFill} from './material_surfaces.mjs';
// Authored nocturnal sets for the horror production profile.
function horrorStages(lib){
 // Native SVG rasterizers need explicit opacity instead of CSS 8-digit hex.
 const paint=(name,c)=>{const m=/^#([0-9a-f]{6})([0-9a-f]{2})$/i.exec(c);return m?`${name}="#${m[1]}" ${name}-opacity="${(parseInt(m[2],16)/255).toFixed(5)}"`:`${name}="${c}"`;};
 const R=(x,y,w,h,c,rx=0)=>{const shape=col=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" ${paint("fill",col)}/>`;const tex=textureFill(c);return shape(c)+(tex?shape(tex):"");};
 const P=(d,c,stroke="none",sw=1)=>{const shape=(col,st)=>`<path d="${d}" ${paint("fill",col)} ${paint("stroke",st)} stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>`;const tex=textureFill(c);return shape(c,stroke)+(tex?shape(tex,"none"):"");};
 const radials={
  "contact-shadow":[["#090e12",.63],["#090e12",.30],["#090e12",0]],
  "window-pool":[["#9cb8c8",.30],["#83adb8",.14],["#6d9ca7",0]],
  "lamp-pool":[["#ebc28b",.34],["#c89971",.16],["#bc846e",0]],
  "threshold-spill":[["#edd0a0",.58],["#c0976a",.27],["#b69173",0]]
 };
 const E=(x,y,rx,ry,c)=>{
  const gradient=/^url\(#([\w-]+)\)$/.exec(c)?.[1],stops=radials[gradient];
  if(!stops)return `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" ${paint("fill",c)}/>`;
  // Native Canvas requires explicit user-space radial gradients for generated SVG.
  return `<g transform="translate(${x} ${y}) scale(${rx} ${ry})"><circle r="1" fill="${c}"/></g>`;
 };
 const radialDefs=Object.entries(radials).map(([id,stops])=>`<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1">${stops.map(([color,alpha],i)=>`<stop offset="${[0,.46,1][i]}" stop-color="${color}" stop-opacity="${alpha}"/>`).join("")}</radialGradient>`).join("");
 const architecture=horrorArchitecture({R,P,E}),furniture=roomFurnishings({R,P,E});
 const toneDefs=`<defs>${radialDefs}<linearGradient id="plaster" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#41494a"/><stop offset="1" stop-color="#252e33"/></linearGradient><linearGradient id="wood" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#292d2b"/><stop offset=".48" stop-color="#4a4a41"/><stop offset="1" stop-color="#292e30"/></linearGradient><linearGradient id="fabric" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#58666b"/><stop offset=".55" stop-color="#39474d"/><stop offset="1" stop-color="#212c32"/></linearGradient><linearGradient id="steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#333e44"/><stop offset=".24" stop-color="#637175"/><stop offset=".64" stop-color="#414e54"/><stop offset="1" stop-color="#252e33"/></linearGradient><linearGradient id="ceramic" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0" stop-color="#758384"/><stop offset=".38" stop-color="#4c5b60"/><stop offset="1" stop-color="#29383d"/></linearGradient><linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#536a74"/><stop offset=".4" stop-color="#344851"/><stop offset="1" stop-color="#17262d"/></linearGradient></defs>`;
 const put=(id,w,h,b)=>{if(lib.assets[id])throw Error("Duplicate horror asset "+id);lib.assets[id]="art/"+id+".svg";lib.files[id+".svg"]=`<svg xmlns="http://www.w3.org/2000/svg" width="${w*2}" height="${h*2}" viewBox="0 0 ${w} ${h}">${toneDefs}${architecture.defs}${materialDefs()}${b}</svg>`;};
 const noise=(seed)=>Array.from({length:1120},(_,i)=>{const x=(i*137.507+seed*41)%576,y=(i*83.81+seed*33)%1024;return R(x,y,1+i%4,.5+i%2,i%3===0?"#89919712":"#00000023");}).join("");
 const wall=(seed,floorMaterial)=>`<defs><linearGradient id="wall" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0" stop-color="#10171c"/><stop offset=".57" stop-color="#313b40"/><stop offset="1" stop-color="#1d2629"/></linearGradient><linearGradient id="floor" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0" stop-color="#343b3b"/><stop offset=".18" stop-color="#2b3334"/><stop offset="1" stop-color="#1b2327"/></linearGradient><radialGradient id="moon"><stop offset="0" stop-color="#7893a2" stop-opacity=".28"/><stop offset="1" stop-color="#1d2629" stop-opacity="0"/></radialGradient></defs>`+R(0,0,576,650,"url(#plaster)")+R(0,0,576,145,"#20292e38")+R(0,565,576,85,"#29333830")+R(0,66,18,575,"#11191e40")+R(558,66,18,575,"#11191e40")+architecture.floor(650,seed%2?316:270,floorMaterial,366)+R(0,623,576,27,"url(#wood)")+R(0,623,576,2,"#89918b52")+R(0,645,576,5,"#13191c")+architecture.architecture(seed)+P("M22 104l12 41-8 21 20 29-5 49M511 79l-9 58 17 27-12 46M418 420l12 41-5 31","none","#11191c",1.5)+noise(seed);
 // Baked spill follows the window and floor plane, and sits below the furniture shadows.
 const windowBounce=(name,[left,right,back,near],color)=>{
  const inner=right-left;
  return `<defs><linearGradient id="spill-${name}" x2="20%" y2="100%"><stop offset="0" stop-color="${color}" stop-opacity=".21"/>
   <stop offset=".60" stop-color="${color}" stop-opacity=".065"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>`
   +P(`M${left} ${back}H${right}L${right+inner*.32} ${near}H${left-inner*.42}Z`,`url(#spill-${name})`)
   +P(`M${left+inner*.48} ${back}L${left+inner*.44} ${near}`,"none","#25323b29",4);
 };
 const window=architecture.framedWindow(44,135,149,197);
 const cabinet=E(440,652,110,15,"url(#contact-shadow)")+R(345,195,190,455,"#111618",3)+R(355,205,170,435,"url(#wood)",1)+R(360,215,78,415,"url(#wood)")+R(442,215,78,415,"url(#wood)")+P("M360 215H438V630H360Z","none","#11191d",2)+P("M442 215H520V630H442Z","none","#11191d",2)+P("M365 225V614M515 225V614","none","#4b5050",2)+E(426,438,4,7,"#777978")+E(452,438,4,7,"#777978");
 const bed=R(55,396,191,155,"#2b3438",5)+R(65,405,171,104,"url(#wood)",4)
  +P("M67 410H233M69 416H224","none","#8f938058",1.5)+furniture.bed()
  +P("M106 522L118 503H171L165 526Z","#888b87","#555d5d",1.25)
  +P("M168 526L181 503H237L230 525Z","#777e7d","#4d595e",1.3);
 const bevel=(x,y,w,h)=>P(`M${x+w} ${y}H${x}V${y+h}`,"none","#91999255",1.7)+P(`M${x} ${y+h}H${x+w}V${y}`,"none","#0b111480",2.5);
 const corridor=renderCorridor({R,P,E});
 const slots={left:{x:157,y:478,scale:1.15},center:{x:288,y:478,scale:1.15},right:{x:425,y:478,scale:1.15}};
 // Fixed grain, paint wear and floor-board joints are drawn once into the SVG.
 const material=(seed)=>Array.from({length:85},(_,i)=>{const x=(i*137.91+seed*83)%576,y=100+(i*47.29)%530,len=2+i%9;return P(`M${x} ${y}l${len} ${i%3-1}`,"none",i%2?"#77818115":"#080e1420",.65);}).join("")+Array.from({length:6},(_,i)=>{const y=660+i*60,x=(i*163+seed*73)%576;return P(`M${x} ${y}v45`,"none","#111b202a",1.2);}).join("");
 const set=(id,b,props=[],edgeAccess=[])=>{const asset="set_"+id;put(asset,576,1024,b+material(id.length));lib.sets[id]={background:asset,slots:Object.fromEntries(Object.entries(slots).map(([k,v])=>[k,{...v}])),focus:{center:[288,512,1.2],closet:[439,428,1.3],room_left:[160,480,1.55],room_right:[419,480,1.55]},props,lights:[],edgeAccess};};
 const bedside=roomVolume({P,E},{x:237,ground:675,width:87,height:145,depth:.19,vanishing:[316,366],face:"#273236",side:"#363d3e",top:"url(#wood)"}).art+R(251,527,67,30,"#454b4a")+R(253,562,63,64,"#333c40")+E(285,543,3,3,"#93948a")+R(281,459,5,62,"#555b5a")+P("M264 441H302L313 473H254Z","#525854")+R(266,470,35,3,"#93948a")+P("M38 508Q83 501 114 523T235 518M42 555Q97 568 155 550T233 564","none","#74838b33",1.3);
 set("horror_bedroom",wall(3)+windowBounce("bed",[36,192,651,926],"#89adba")+window+bed+cabinet+bedside+architecture.bedroomWindowDetail);
 lib.sets.horror_bedroom.focus.window=[117,250,1.85];
 set("horror_hall",corridor.art,[],["left","right"]);
 const hallStage=lib.sets.horror_hall,[hallX,hallY,hallW,hallH]=corridor.opening;
 Object.assign(hallStage,{slots:corridor.slots,routes:{approach:corridor.route},edgeGround:971,
  surfaceProfile:{clock:[...corridor.clock,10],spill:[288,hallY+hallH+14,62,28]},
  humanScale:{ground:corridor.slots.center.groundY,scale:corridor.slots.center.scale,height:230*corridor.slots.center.scale}});
 hallStage.focus.doorway=[...corridor.doorway,1.72];
 hallStage.focus.corridor_axis=[288,512,1.08];
 hallStage.watchPoint={focus:"doorway",bounds:[hallX+18,hallY+22,hallW-33,hallH-42]};
 // Wardrobe opening stays on a flat frontal plane; only the door surface moves.
 const open=R(345,195,190,455,"#111618")+R(354,204,172,438,"#090e11")+R(366,288,148,5,"#454849")+P("M368 298V580M382 298L399 317V588M486 298L464 317V570","none","#252c2f",5)+R(360,604,160,6,"#343b3e");
 put("prop_horror_closet_panel",172,438,R(0,0,172,438,"#22292b")+R(7,9,158,420,"#343b3b")+R(17,22,138,394,"#242b2e")+E(30,354,5,8,"#858b88"));
 set("horror_closet",wall(3)+windowBounce("bed",[36,192,651,926],"#89adba")+window+bed+open+architecture.closetDepth+architecture.bedroomWindowDetail);
 lib.sets.horror_closet.slots.closet={x:397,y:405,scale:.95};
 // Single-plane domestic entrances and study. All light beams use solid translucent polygons.
 const entry=wall(8)+R(176,125,125,228,525,"#101619")+R(187,135,206,507,"url(#wood)")+bevel(187,135,206,507)+R(199,149,182,220,"#283134")+bevel(199,149,182,220)+R(199,383,182,245,"#30383a")+bevel(199,383,182,245)+P("M194 142H386M194 635H386","none","#697174",2)+E(359,446,7,7,"#73756e")+R(36,260,91,351,"#24292c")+R(41,270,80,94,"#30383a")+R(43,376,76,93,"#30383a")+R(43,482,76,120,"#30383a")+P("M459 240H536V600H459Z","#1c2226")+R(468,249,59,100,"#39464c")+R(488,110,9,93,"#383b3b")+P("M461 203H524L550 242H436Z","#414549")+P("M447 242H539L576 641H405Z","#b6a8920e");
 set("horror_entry",entry+P("M176 125H404L392 135H187ZM176 125L187 135V641L176 651Z","#52605e5e")
  +P("M404 125L392 135V642L404 651Z","#1b252850")+architecture.doorWear(187,137,206,502)+architecture.dampPlaster(405,473,49,145)+architecture.entryDetail,[],["left","right"]);
 const study=wall(9)+windowBounce("study",[388,516,652,888],"#87a9b5")+R(25,135,167,447,"#171d21")+R(35,145,147,428,"#2b3438")+Array.from({length:4},(_,i)=>R(35,239+i*99,147,8,"#161b1e")+Array.from({length:8},(_,j)=>R(40+j*17,165+i*99+(j%3)*7,12,67-(j%3)*7,["#51534c","#45494b","#35464b","#625953"][j%4])).join("")).join("")+R(346,151,182,210,"#151b1e")+R(357,162,160,188,"#39464c")+R(430,162,5,188,"#192124")+R(357,250,160,6,"#192124")+P("M357 162H423L357 228Z","#92a4aa21")+furniture.desk();
 set("horror_study",study+architecture.studyLighting);
 const stairs=wall(12)+P("M212 224H489V655H212Z","#242c30")
  +P("M212 224L264 273V626L212 655Z","#3e4141")+P("M489 224L438 273V626L489 655Z","#272d32")
  +R(265,273,170,355,"url(#recess)")+E(341,337,90,113,"url(#lamp-pool)")+architecture.staircase();
 set("horror_stairs",stairs);
 lib.sets.horror_stairs.focus.steps=[342,608,1.24];
 // Frontal bathroom: the framed mirror is a dynamic clipped layer, never a black SVG beam.
 const bath=wall(19,"tile")+R(28,133,520,517,"url(#ceramic)")+Array.from({length:7},(_,i)=>R(78+i*72,136,1,514,"#1f292d")).join("")+Array.from({length:7},(_,i)=>R(28,158+i*72,520,1,"#1f292d")).join("")+R(27,157,112,493,"#151e22")+R(36,168,94,471,"#273034")+E(119,438,4,5,"#737c7b")+R(291,191,248,411,"#151b20")+R(298,198,234,397,"url(#steel)")+R(303,203,224,387,"#34444b")+R(321,150,188,16,"#96a4a2")+P("M326 166H506L539 601H291Z","#b2c1c00c")+furniture.vanity()+P("M394 603V574Q394 557 414 557Q434 557 434 574V590","none","#8d9694",5)+R(325,668,184,2,"#151b20");
 const bathDetail=R(155,268,81,7,"#777e7b")+R(160,275,5,92,"#5d686b")+R(224,275,5,92,"#5d686b")+P("M166 278H220L217 370Q193 378 169 370Z","#566569")+P("M177 283V365M193 283V367M208 283V365","none","#899b9b55",1.2)+R(356,591,13,12,"#919d97",3)+R(350,579,22,12,"#353d3d",2)+R(466,575,22,26,"#6a736b",3)+R(469,569,15,6,"#9a9e91",2);
 set("horror_bathroom",bath+bathDetail,[],["left","right"]);
 lib.sets.horror_bathroom.slots.left={x:156,y:440,scale:1.16};
 lib.sets.horror_bathroom.slots.center={x:270,y:450,scale:1.1};
 lib.sets.horror_bathroom.focus.mirror=[415,397,2.2];
 // Original frontal underground railway, metal panels and glass, distinct from domestic sets.
 const metal=(x,y,w,h)=>R(x,y,w,h,"#1b242a")+R(x+3,y+3,w-6,h-6,"url(#steel)")+R(x+5,y+5,w-10,2,"#87918d45");
 const platform=wall(27)+R(0,95,576,536,"#273238")+Array.from({length:7},(_,i)=>R(i*83,95,2,536,"#171e22")).join("")+R(0,250,576,320,"#10191e")+R(15,263,546,290,"#35444c")+R(20,271,536,5,"#748187")+R(244,263,7,290,"#141d21")+R(0,631,576,32,"#7d7460")+Array.from({length:28},(_,i)=>R(i*21,637,11,18,"#aaa082")).join("")+R(0,665,576,7,"#141b20")+R(45,104,485,13,"#6d7d7e")+R(45,108,485,4,"#b2bbb4")+materialPlane(P,{seam:673,material:"concrete",ink:"#19222770"})+R(13,135,23,486,"#1c2529")+R(540,135,23,486,"#1c2529");
 set("horror_platform",platform,[],["left","right"]);
 lib.sets.horror_platform.focus.window=[288,400,1.55];
 const trainWall=wall(31,"tile")+R(0,72,576,574,"#434d50")+R(0,76,576,82,"#252e33")+P("M0 74L123 126H454L576 74M0 112L116 147H459L576 112","none","#9caba845",3)
  +P("M85 91L169 133M491 91L407 133","none","#aab3a16b",5)+R(20,153,536,8,"#8e9c98")+R(0,547,576,7,"#1a242a")+R(0,642,576,10,"#151b20");
 const trainWindow=(x)=>metal(x,210,159,180)+R(x+11,222,137,156,"#131e25")+P(`M${x+13} 225h61l-61 82z`,"#7f9ba41b")+R(x+78,222,3,156,"#313c42");
 const trainDoor=metal(203,183,170,460)+R(212,194,152,440,"#303b40")+R(286,194,3,440,"#10181e")+R(220,215,57,175,"#111b22")+R(299,215,57,175,"#111b22")+R(224,219,49,4,"#687c83")+R(303,219,49,4,"#687c83");
 const rails=R(0,411,190,7,"#78817e")+R(386,411,190,7,"#78817e")+R(177,412,7,232,"#465459")+R(392,412,7,232,"#465459")+R(20,118,536,6,"#7a8785");
 const seats=E(99,625,81,11,"url(#contact-shadow)")+E(478,625,81,11,"url(#contact-shadow)")+R(28,541,141,78,"#202e35",4)+R(31,531,135,41,"#4e5b5b",5)+R(407,541,141,78,"#202e35",4)+R(410,531,135,41,"#4e5b5b",5)+R(31,610,135,5,"#151c20")+R(410,610,135,5,"#151c20");
 const carriage=trainWall+trainWindow(27)+trainWindow(390)+trainDoor+rails+seats+R(267,115,42,7,"#b59c6a");
 set("horror_train",carriage,[],["left","right"]);
 // A darker carriage is a distinct background with the same spatial anchors.
 set("horror_train_dark",carriage+R(0,0,576,1024,"#060a1261"),[],["left","right"]);
 for(const id of ["horror_train","horror_train_dark"]){lib.sets[id].slots.left={x:185,y:467,scale:1.15};lib.sets[id].slots.right={x:420,y:467,scale:1.15};lib.sets[id].focus.doorway=[288,400,1.8];}
 // Three further frontal environments, built from distinct materials and readable architectural planes.
 const sofa=R(58,409,231,193,"#17222a",12)+R(68,420,211,155,"url(#fabric)",10)
  +P("M145 423V552M216 423V552M78 431Q175 421 269 432","none","#a4aaa05b",1.5)+furniture.sofa();
 const lounge=wall(37)+windowBounce("lounge",[382,548,652,933],"#84a8af")+P("M272 195V237Q272 244 281 244H294","none","#242b2d",4)
  +R(284,174,8,31,"url(#steel)",2)+P("M270 183H301L310 204H264Z","#67635c","#33363a",1.2)
  +P("M266 203H307","none","#b3a48a5f",2)+architecture.framedWindow(344,148,188,226)+architecture.loungeDetail+architecture.runner(120,648,226,260)+sofa+R(375,460,167,100,"#10171b",4)+R(382,468,153,84,"#23343b",3)+R(376,564,165,77,"url(#wood)")+R(381,579,155,2,"#81908730")+R(384,588,71,43,"#182529",2)+R(459,588,72,43,"#182529",2)+bevel(384,588,71,43)+bevel(459,588,72,43)+R(439,603,8,2,"#82908b")+R(476,603,8,2,"#82908b")+R(0,637,576,10,"#12191c");
 set("horror_living_room",lounge,[],["left","right"]);lib.sets.horror_living_room.focus.window=[437,270,1.75];lib.sets.horror_living_room.focus.television=[455,510,2.2];
 const tiles=R(24,200,531,449,"url(#ceramic)")+Array.from({length:11},(_,i)=>R(51+i*48,200,1,449,"#222e32")).join("")+Array.from({length:10},(_,i)=>R(24,200+i*48,531,1,"#222e32")).join("");
 const kitchen=wall(41,"tile")+tiles+R(24,153,242,159,"url(#wood)",3)+R(29,160,111,143,"url(#wood)")+R(148,160,111,143,"url(#wood)")+bevel(29,160,111,143)+bevel(148,160,111,143)+R(130,222,4,28,"#848c84")+R(153,222,4,28,"#848c84")+furniture.worktop()+P("M107 474V445Q107 424 125 424Q143 424 143 445V455","none","#a0aaa4",5)+R(410,150,127,165,"#131c21")+R(417,157,113,151,"url(#glass)")+R(473,157,4,151,"#26343b");
 set("horror_kitchen",kitchen,[],["left","right"]);lib.sets.horror_kitchen.focus.sink=[122,465,2.4];lib.sets.horror_kitchen.focus.faucet=[143,467,4.4];lib.sets.horror_kitchen.focus.window=[473,231,2.05];
 const street=architecture.street();
 set("horror_street",street,[],["left","right"]);lib.sets.horror_street.focus.lamp=[140,245,1.65];
 set("horror_basement",architecture.basement()+architecture.dampPlaster(368,345,96,312));
 lib.sets.horror_basement.focus.doorway=[292,467,1.85];
 lib.sets.horror_basement.watchPoint={focus:"doorway",bounds:[246,250,93,384]};
 set("horror_attic",architecture.attic());
 lib.sets.horror_attic.focus.window=[290,430,1.8];
 set("horror_porch",architecture.porch(),[],["left","right"]);
 lib.sets.horror_porch.focus.doorway=[292,406,1.65];
 for(const [id,side,focus] of [
  ["horror_hall","left","doorway"],["horror_entry","left","threshold"],
  ["horror_bedroom","right","window"],["horror_closet","left","closet"],
  ["horror_living_room","left","window"],["horror_study","right",null],
  ["horror_stairs","left",null],["horror_bathroom","right","mirror"],
  ["horror_kitchen","left","window"],["horror_basement","right","doorway"],["horror_attic","left","window"],["horror_porch","right","doorway"]
 ]){
  const stage=lib.sets[id],asset=id+"_foreground";
  put(asset,576,1024,architecture.foreground(side));
  stage.foreground=asset;
  if(focus)stage.suspenseFocus=focus;
 }
 lib.sets.horror_entry.focus.threshold=[289,613,2];
 lib.sets.horror_entry.focus.front_door=[289,394,1.6];
 lib.sets.horror_entry.houseDoor={id:"house_front_door",focus:"front_door",x:188,y:135,w:204,h:507,
  open:0,material:"oak",interior:"#101920",color:"#403e36",panel:"#35332d",warmSpill:true,depth:-5};
 lib.sets.horror_hall.houseDoor={id:"house_hall_door",focus:"doorway",x:hallX,y:hallY,w:hallW,h:hallH,
  open:.84,material:"oak",recess:true,color:"#3f413b",panel:"#333833",depth:-5};
 // Separate glass panes from solid frames so apparitions remain outside the building.
 const windowPoint=(bounds,barX,barWidth,barY,barHeight)=>{
  const [x,y,w,h]=bounds;
  const columns=barX===null?[[x,w]]:[[x,barX-x],[barX+barWidth,x+w-barX-barWidth]];
  const rows=barY===null?[[y,h]]:[[y,barY-y],[barY+barHeight,y+h-barY-barHeight]];
  return {focus:"window",bounds,panes:rows.flatMap(([y,h])=>columns.map(([x,w])=>[x,y,w,h]))};
 };
 for(const [id,point] of Object.entries({
  horror_bedroom:windowPoint([44,135,149,197],115.5,7,237.44,6),
  horror_closet:windowPoint([44,135,149,197],115.5,7,237.44,6),
  horror_living_room:windowPoint([344,148,188,226],435,7,265.52,6),
  horror_kitchen:windowPoint([417,157,113,151],473,4,null,0),
  horror_study:windowPoint([357,162,160,188],430,5,250,6),
  horror_attic:windowPoint([207,350,166,175],287,7,441,6),
  horror_train:windowPoint([401,222,137,156],468,3,null,0),
  horror_train_dark:windowPoint([401,222,137,156],468,3,null,0)
 })){
  const stage=lib.sets[id],[x,y,w,h]=point.bounds;
  stage.focus.apparition_window=[x+w*.5,y+h*.5,2.55];
  stage.focus.window??=stage.focus.apparition_window;
  point.focus="apparition_window";
  stage.apparitionPoints={window:point};
 }
 lib.sets.horror_closet.watchPoint={focus:"closet",bounds:[374,298,130,315]};
 lib.sets.horror_entry.apparitionPoints={shadow:{focus:"front_door",bounds:[189,139,202,500],door:"house_front_door"}};
 hallStage.apparitionPoints={shadow:{focus:"side_door",bounds:corridor.sideDoor.bounds,polygon:corridor.sideDoor.polygon}};
 hallStage.focus.side_door=[...corridor.sideDoor.focus,1.68];
 for(const id of ["horror_hall","horror_entry","horror_basement","horror_street","horror_porch","horror_train","horror_train_dark"]){
  const stage=lib.sets[id];
  stage.apparitionPoints={...stage.apparitionPoints,pursuit:{focus:"pursuit",bounds:[83,493,id==="horror_basement"?635:650,715]}};
  stage.focus.pursuit=[288,504,1.13];
  if(id==="horror_hall")Object.assign(stage.apparitionPoints.pursuit,{bounds:[85,491,568,650],walkway:corridor.walkway});
 }
 for(const [id,bounds] of Object.entries({
  horror_entry:[47,136,116,473],horror_hall:[125,322,68,207],horror_basement:[366,225,155,398],
  horror_bedroom:[198,154,139,277],horror_kitchen:[278,226,122,254],horror_living_room:[51,154,202,246],
  horror_study:[200,153,137,423]
 })){
  const stage=lib.sets[id],[x,y,w,h]=bounds;
  stage.apparitionPoints={...stage.apparitionPoints,wallShadow:{focus:"wall_shadow",bounds}};
  stage.focus.wall_shadow=[x+w*.5,y+h*.5,1.75];
 }
 // Keep sound and light anchored to the visible source, even across a cut.
 const coordinates={
  horror_porch:{fixture:[415,207],door:[356,429],wall:[470,390]},
  horror_hall:{fixture:corridor.fixture,door:[hallX+hallW*.82,hallY+hallH*.51],wall:corridor.wall},
  horror_entry:{fixture:[490,239],door:[357,445],wall:[103,338]},
  horror_basement:{fixture:[295,163],door:[294,465],wall:[423,385],pipe:[447,181]},
  horror_attic:{door:[139,524],wall:[460,355]},
  horror_living_room:{fixture:[286,201],door:[69,353],wall:[120,300]},
  horror_bedroom:{fixture:[281,459],door:[459,422],wall:[490,330]},
  horror_closet:{fixture:[117,225],door:[436,417],wall:[493,359]},
  horror_kitchen:{fixture:[473,215],door:[125,326],wall:[89,386],pipe:[106,480]},
  horror_bathroom:{fixture:[412,164],door:[112,436],wall:[152,342],pipe:[430,606]},
  horror_study:{fixture:[434,233],door:[81,383],wall:[220,324]},
  horror_stairs:{fixture:[408,180],door:[397,413],wall:[121,305]}
 };
 for(const [id,source] of Object.entries(coordinates)){
  lib.sets[id].practicalFixture=source.fixture;
  lib.sets[id].soundOrigins={door_scrape:source.door,wall_tick:source.wall,pipe_moan:source.pipe??source.wall};
 }
 // Calibrate each set in world units. The adult rig extends from roughly
 // -22 to +208 relative to its head anchor, including shoes. A standard
 // 2.05 m doorway of 496 units implies a 1.75 m adult about 423 units tall.
 // A slot specifies a floor contact, not an arbitrary head coordinate.
 const standing=(x,ground,scale)=>({x,y:ground-208*scale,scale,groundY:ground});
 const calibrated={
  horror_bedroom:{ground:750,scale:1.85,x:[116,288,460]},
  horror_closet:{ground:750,scale:1.85,x:[116,288,460]},
  horror_entry:{ground:705,scale:1.94,x:[116,288,460]},
  horror_study:{ground:795,scale:1.84,x:[116,288,460]},
  horror_stairs:{ground:844,scale:1.83,x:[116,288,460]},
  horror_bathroom:{ground:794,scale:1.84,x:[116,288,460]},
  horror_platform:{ground:727,scale:1.75,x:[116,288,460]},
  horror_train:{ground:684,scale:1.73,x:[116,288,460]},
  horror_train_dark:{ground:684,scale:1.73,x:[116,288,460]},
  horror_living_room:{ground:748,scale:1.85,x:[116,288,460]},
  horror_kitchen:{ground:726,scale:1.87,x:[116,288,460]},
  horror_street:{ground:773,scale:1.52,x:[116,288,460]},
  horror_basement:{ground:738,scale:1.83,x:[116,288,460]},
  horror_attic:{ground:737,scale:1.63,x:[116,288,460]},
  horror_porch:{ground:761,scale:1.72,x:[116,288,460]}
 };
 for(const [id,q] of Object.entries(calibrated)){
  const st=lib.sets[id];if(!st)throw Error("Missing calibrated set "+id);
  for(const [i,key] of ["left","center","right"].entries())st.slots[key]=standing(q.x[i],q.ground,q.scale);
  st.humanScale={ground:q.ground,scale:q.scale,height:230*q.scale};
 }
 for(const id of ["horror_bedroom","horror_closet","horror_entry","horror_study","horror_stairs","horror_bathroom",
  "horror_living_room","horror_kitchen","horror_basement","horror_attic","horror_train","horror_train_dark"]){
  lib.sets[id].focus.interior_axis=[288,512,1];
 }
 // Depth walks in rooms with a clear aisle, from the foreground to a scaled rear mark.
 for(const [id,x,ground] of [["horror_living_room",342,681],["horror_bedroom",322,696],["horror_bathroom",227,699]]){
  const stage=lib.sets[id],main=stage.slots.center;
  const scale=main.scale*(ground-366)/(main.groundY-366);
  const rear=standing(x,ground,scale);
  stage.slots.rear=rear;
  stage.routes={approach:{from:"center",to:"rear",points:[[main.x,main.y],[rear.x,rear.y]]}};
 }
 // The closet interior is a recessed plane and has its own floor.
 lib.sets.horror_closet.slots.closet=standing(437,638,1.56);
 installNoirCatalog(lib,{R,P,E,put,architecture});
 return lib;
}
export {horrorStages};
