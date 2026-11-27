import {depthStrip,materialPlane,roomEnvelope} from './set_perspective.mjs';
function expandedStages(lib){
 const R=(x,y,w,h,c,rx=0,stroke="none")=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${c}" stroke="${stroke}"/>`;
 const P=(d,c,stroke="none",sw=1)=>`<path d="${d}" fill="${c}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>`;
 const E=(x,y,rx,ry,c)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"/>`;
 const T=(x,y,t,size=19,c="#344b55")=>`<text x="${x}" y="${y}" font-family="sans-serif" font-weight="bold" font-size="${size}" text-anchor="middle" fill="${c}">${t}</text>`;
 const put=(id,w,h,b)=>{if(lib.assets[id])throw Error("Duplicate stage asset "+id);lib.assets[id]="art/"+id+".svg";lib.files[id+".svg"]=`<svg xmlns="http://www.w3.org/2000/svg" width="${w*2}" height="${h*2}" viewBox="0 0 ${w} ${h}">${b}</svg>`;};
 const interior=(wall,floor)=>R(0,0,576,650,wall)+R(0,650,576,374,floor)
  +materialPlane(P,{material:"tile",ink:"#445a6265"})+roomEnvelope(P,{wall:"#71898a",ceiling:"#829595",trim:"#5d777c",left:49,right:527})
  +Array.from({length:3},(_,i)=>R(150+i*110,60,75,12,"#f5eee0",4)).join("");
 const window=(x,y,w,h)=>R(x,y,w,h,"#6c8893",4)+R(x+6,y+6,w-12,h-12,"#b5ced1")+P(`M${x+6} ${y+h*.75}L${x+w*.35} ${y+h*.45}L${x+w*.65} ${y+h*.66}L${x+w-6} ${y+h*.38}V${y+h-6}H${x+6}Z`,"#79989e")+P(`M${x+w/2} ${y+6}V${y+h-6}`,"none","#6c8893",5);
 const slots={left:{x:145,y:440,scale:1.15},center:{x:288,y:440,scale:1.2},right:{x:431,y:440,scale:1.15}};
 const set=(id,b,props=[],extra={})=>{if(lib.sets[id])throw Error("Duplicate set "+id);const background="set_"+id;put(background,576,1024,b);lib.sets[id]={background,slots:Object.fromEntries(Object.entries(slots).map(([k,v])=>[k,{...v}])),focus:{center:[288,520,1.3]},props,lights:[],...extra};};
 put("prop_sofa",260,140,R(20,9,220,85,"#6d8b8c",18,"#405d63")+R(20,63,220,50,"#99aeaa",9,"#405d63")+R(0,54,31,65,"#56767b",12)+R(229,54,31,65,"#56767b",12)+R(15,116,17,20,"#37464c")+R(228,116,17,20,"#37464c")+P("M130 65V111","none","#68858a",2));
 put("prop_bench",230,155,R(8,10,214,64,"#ad9775",5,"#6b645b")+P("M12 32H218M12 53H218","none","#776751",3)+R(0,76,230,22,"#b9a486",3)+R(17,97,11,55,"#485961")+R(202,97,11,55,"#485961"));
 put("prop_bed_frame",245,190,R(10,0,225,87,"#73939b",9,"#485b67")+R(0,66,245,95,"#e3dfcd",10,"#657a80")+R(17,70,97,29,"#f6efe2",8)+R(131,70,97,29,"#f6efe2",8)+R(0,110,245,51,"#819eaa",8)+R(10,160,14,26,"#495963")+R(221,160,14,26,"#495963"));
 put("prop_laptop",150,100,R(17,3,116,72,"#34434b",6)+R(23,9,104,59,"#9abfc4",2)+P("M17 75H133L149 93H1Z","#899ba1","#3f555f",1.5)+R(52,80,46,5,"#617783",2));
 put("prop_keyboard",150,55,R(1,1,148,53,"#4b5e65",5)+Array.from({length:4},(_,i)=>Array.from({length:12},(_,j)=>R(7+j*11,6+i*10,8,7,"#c3d1ce",1)).join("")).join("")+R(47,45,56,5,"#c3d1ce",1));
 put("prop_suitcase",100,130,R(35,2,30,11,"#344953",4)+R(8,16,84,103,"#7a9094",8,"#344953")+P("M32 23V110M68 23V110","none","#465f66",4)+E(22,123,7,6,"#293d43")+E(78,123,7,6,"#293d43"));
 put("prop_card_reader",70,100,R(7,4,56,92,"#354d56",6)+R(13,12,44,31,"#b9d7bd",3)+Array.from({length:4},(_,i)=>Array.from({length:3},(_,j)=>R(14+j*15,52+i*9,11,6,"#849b9d",1)).join("")).join(""));
 put("prop_locker",120,250,R(2,2,116,246,"#92aaac",4,"#546d76")+R(10,10,100,230,"#aabdbb",2,"#627d82")+P("M20 24H100M20 32H100M20 40H100","none","#69858b",3)+R(87,115,11,25,"#d1c4a1",3));
 put("prop_counter",270,165,P("M0 15H252L270 36H0Z","#d5c6a7","#68787a")+R(0,36,270,129,"#789698",0,"#52686c")+R(17,52,236,95,"#8eaaa9",4));
 put("prop_steering_wheel",96,96,E(48,48,46,46,"#34454d")+E(48,48,32,32,"#a6b8b8")+P("M48 16V82M16 48H80","none","#34454d",9)+E(48,48,13,13,"#415963"));
 put("prop_car_side",340,145,P("M8 95L20 66L67 56L103 15H222L275 61L323 73L334 101V121H8Z","#72949d","#354c58",3)+P("M78 56L115 22H166V56ZM178 22H215L259 56H178Z","#c9dadd","#3d6570",2)+P("M178 60V118M266 65V118","none","#3f6470",2)+R(190,71,23,4,"#e2e4d7",2)+E(75,122,23,23,"#283940")+E(75,122,10,10,"#a0aeb2")+E(274,122,23,23,"#283940")+E(274,122,10,10,"#a0aeb2")+R(315,83,18,10,"#e5d39e",3));
 put("prop_train_side",390,180,R(4,8,382,143,"#99b4bc",14,"#435f6b")+R(11,18,368,66,"#506f7c",6)+Array.from({length:5},(_,i)=>R(21+i*69,24,55,53,"#c2d6d8",4)).join("")+R(12,97,366,13,"#467c83")+E(70,151,20,20,"#34454d")+E(321,151,20,20,"#34454d"));
 put("prop_car_door",125,135,P("M4 52L39 3H115V130H4Z","#72949d","#354c58",2)+P("M17 49L44 10H106V49Z","#c4d8d9","#496976",2)+R(83,64,25,5,"#e2e4d7",2));
 put("prop_vehicle_seat",118,180,R(29,2,60,112,"#54717d",14,"#334b56")+P("M25 95H92L112 130H5Z","#86a1a8","#3d5864",2)+R(22,132,13,44,"#415762")+R(87,132,13,44,"#415762"));
 put("prop_box_stack",150,180,Array.from({length:3},(_,i)=>R(8+i%2*5,6+i*56,135-i%2*8,52,"#b49b76",2,"#7d6e56")+R(64,6+i*56,21,52,"#d5c3a0")).join(""));
 put("prop_rail",210,120,P("M10 15H200M20 15V115M190 15V115","none","#647c84",8)+P("M10 13H200","none","#c3d0cb",3));
 let stair=interior("#b5c1bf","#839397");
 for(let i=0;i<7;i++){const x=88+i*57,y=785-i*29;stair+=P(`M${x} ${y}h57v29h-57Z`,i%2?"#94a4a5":"#a9b8b5","#657b80",1.4)+P(`M${x} ${y}h57`,"none","#e1e4d9",3);}
 stair+=P("M89 630L486 427M90 630V775M486 427V575","none","#607b82",7);
 const stairSlots={left:{x:113,y:584,scale:1},center:{x:284,y:497,scale:1},right:{x:455,y:410,scale:1}};
 const asc=Array.from({length:7},(_,i)=>[113+i*57,584-i*29]);
 set("stairwell",stair,[],{slots:stairSlots,focus:{steps:[288,605,1.1]},routes:{stairs_up:{from:"left",to:"right",points:asc},stairs_down:{from:"right",to:"left",points:[...asc].reverse()}}});
 set("living_room",interior("#b7c1ba","#a59783")+window(300,120,188,229)+R(92,140,132,94,"#829593",5)+R(101,149,114,76,"#d7d7c3")+E(158,187,35,22,"#a5b7b2"),[["sofa","prop_sofa",135,520,306,165,-1],["coffee_table","prop_table",172,720,232,155,2]],{anchors:{sofa:{seatAnchor:[.5,.65]}}});
 set("office",interior("#c2cbc7","#9ba9a5")+window(90,100,170,255)+window(280,100,206,255)+R(90,377,400,6,"#718b92"),[["office_chair","prop_chair",237,536,100,190,-1],["desk","prop_table",125,666,326,217,1],["laptop","prop_laptop",218,638,145,97,2],["keyboard","prop_keyboard",221,710,130,48,2]],{anchors:{office_chair:{seatAnchor:[.5,.55]}}});
 set("reception_lobby",interior("#bdcbc9","#91a1a1")+R(118,126,340,150,"#88a6ad",4)+T(288,208,"RECEPTION",30),[["counter","prop_counter",100,585,376,230,1],["reader","prop_card_reader",385,541,48,68,2],["bench","prop_bench",35,520,170,114,-1]],{anchors:{bench:{seatAnchor:[.5,.55]}}});
 set("locker_room",interior("#9eb1b4","#8c9b9e"),[["locker_a","prop_locker",40,205,120,250,-2],["locker_b","prop_locker",162,205,120,250,-2],["locker_c","prop_locker",284,205,120,250,-2],["locker_d","prop_locker",406,205,120,250,-2],["bench","prop_bench",158,642,260,175,1]],{anchors:{bench:{seatAnchor:[.5,.55]}}});
 set("station_platform",R(0,0,576,1024,"#c7d3d0")+R(0,0,576,140,"#536e79")+P("M0 141H576L489 415H87Z","#8ea7ac")+R(0,415,576,609,"#9ba7a7")+materialPlane(P,{seam:630,material:"concrete",ink:"#52636b68"})+R(0,840,576,12,"#d2b86d")+R(0,880,576,144,"#435660")
  +depthStrip(P,{far:[[262,884],[319,884]],near:[[171,1024],[405,1024]],fill:"#3c4d57",edge:"#a6aba38c",joint:"#222f38b0",rows:5})+T(288,99,"PLATFORM",31,"#f1eee0"),[["bench","prop_bench",50,560,220,148,-1],["rail","prop_rail",327,690,210,120,1]],{anchors:{bench:{seatAnchor:[.5,.55]}}});
 set("car_interior",R(0,0,576,1024,"#667e85")+P("M38 90H538L492 430H84Z","#c6dada","#425d67",12)+P("M88 359L221 250L338 322L486 218V423H88Z","#87a5ac")+R(0,434,576,190,"#465e69")+P("M0 625H576V1024H0Z","#a0aeac")+materialPlane(P,{seam:625,material:"concrete",ink:"#3d51566b"})
  +P("M0 625L159 613L171 824L91 1024H0ZM576 625L421 613L405 824L489 1024H576Z","#435a63")
  +P("M0 625L159 613L171 824L91 1024M576 625L421 613L405 824L489 1024","none","#95a39b90",3),[["driver_seat","prop_vehicle_seat",98,540,145,221,-1],["passenger_seat","prop_vehicle_seat",332,540,145,221,-1],["wheel","prop_steering_wheel",118,479,104,104,2]],{slots:{left:{x:170,y:430,scale:1.1},center:{x:288,y:440,scale:1.1},right:{x:404,y:430,scale:1.1}},anchors:{driver_seat:{seatAnchor:[.5,.63]},passenger_seat:{seatAnchor:[.5,.63]}}});
 set("warehouse",interior("#a5b4b4","#8b9d9d")+Array.from({length:3},(_,i)=>R(70+i*150,160,135,310,"#789298",2)+R(76+i*150,173,123,284,"#a9b8b5")+P(`M${70+i*150} 255h135M${70+i*150} 360h135`,"none","#566f75",6)).join(""),[["stack","prop_box_stack",382,500,150,180,-1],["suitcase","prop_suitcase",55,650,82,107,1]]);
 return lib;
}

function namedRoute(stage,name,from,to){
 const route=stage.routes?.[name];if(!route||route.from!==from||route.to!==to||!Array.isArray(route.points)||route.points.length<2)throw Error("Unknown or mismatched stage route "+name);
 const points=route.points.map(p=>{if(!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite))throw Error("Invalid stage route");return [...p];});
 const a=stage.slots[from],b=stage.slots[to];if(!a||!b||Math.hypot(points[0][0]-a.x,points[0][1]-a.y)>.01||Math.hypot(points.at(-1)[0]-b.x,points.at(-1)[1]-b.y)>.01)throw Error("Stage route does not meet slot anchors");
 return points;
}
export {expandedStages,namedRoute};
