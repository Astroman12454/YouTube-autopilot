import {NOIR_LOCATIONS} from './noir_catalog.mjs';
function artProfiles(){
 return {
 analyst:{handScale:.98,ageDetail:.1,glasses:"none",bodyWidth:.94,headWidth:.98,headHeight:1.04,wardrobe:"sweater",shirt:"#587b8b",dark:"#354e60",pants:"#394959"},
 friend:{handScale:1.04,ageDetail:0,glasses:"none",bodyWidth:1.06,headWidth:1.07,headHeight:.96,wardrobe:"jacket",shirt:"#b26b4d",dark:"#774333",pants:"#393b46"},
 detective:{handScale:1.06,ageDetail:.55,glasses:"rect",bodyWidth:1.12,headWidth:1.01,headHeight:1.02,wardrobe:"suit",shirt:"#526772",dark:"#293e4b",pants:"#263843"},
 witness:{handScale:.92,ageDetail:0,glasses:"none",bodyWidth:.83,headWidth:.94,headHeight:1.03,wardrobe:"blouse",shirt:"#ae777e",dark:"#76515f",pants:"#494457"},
 relative:{handScale:1.02,ageDetail:.7,glasses:"none",bodyWidth:1.04,headWidth:1.10,headHeight:.98,wardrobe:"sweater",shirt:"#8c9572",dark:"#59674f",pants:"#484b43"}
 };
}

function lightingFor(stage,override,worldFixture){
 if(stage.startsWith('horror_')){
 const sources={horror_bedroom:[117,230],horror_closet:[117,230],horror_entry:[489,247],horror_study:[433,244],horror_stairs:[408,180],horror_bathroom:[415,157],horror_platform:[288,108],horror_train:[288,157],horror_train_dark:[288,157],horror_living_room:[437,270],horror_kitchen:[473,231],horror_basement:[295,163],horror_attic:[289,430],horror_porch:[415,207],horror_street:[143,201]};
 const source=worldFixture||NOIR_LOCATIONS[stage]?.fixture||sources[stage]||[118,170],warm=["horror_hall","horror_entry","horror_street","horror_basement","horror_porch","horror_cabin","horror_motel_room","horror_chapel","horror_funfair"].includes(stage);
 return {key:warm?'#c6b6a0':'#a5b9c1',fill:'#222b32',strength:.23,direction:source[0]<288?-1:1,ambient:.07,shadowSource:source,shadowStrength:.27,dynamicLight:{source,strength:.24,radius:400},...(override||{})};
 }
 const moods={study:{key:"#ffe6b8",fill:"#658ca5",strength:.19,direction:-1,ambient:.10},bedroom:{key:"#e9c59e",fill:"#547ba4",strength:.13,direction:1,ambient:.13},interview:{key:"#e2f2f6",fill:"#7298ac",strength:.20,direction:-1,ambient:.08},hallway:{key:"#f5e5bc",fill:"#8295a6",strength:.17,direction:1,ambient:.08},street:{key:"#efc98b",fill:"#59799e",strength:.18,direction:-1,ambient:.14},city_day:{key:"#fff2c9",fill:"#91bfcd",strength:.24,direction:-1,ambient:.04},city_night:{key:"#f3d99f",fill:"#536d9e",strength:.18,direction:1,ambient:.14},market:{key:"#f7f7e8",fill:"#9bbfc8",strength:.19,direction:-1,ambient:.04},default:{key:"#fff0d6",fill:"#829bac",strength:.15,direction:-1,ambient:.05}};
 const variant={bedroom_night:{key:'#e5c79f',fill:'#4f7195',strength:.18,direction:1,ambient:.13},living_room:{key:'#ffedcb',fill:'#91aba2',strength:.15,direction:-1,ambient:.07},living_room_night:{key:'#ebc9a0',fill:'#567695',strength:.19,direction:-1,ambient:.13},office:{key:'#edf2e6',fill:'#89a5b0',strength:.16,direction:1,ambient:.06},office_night:{key:'#d8e5e7',fill:'#526e9a',strength:.20,direction:1,ambient:.12},warehouse:{key:'#e4e7d7',fill:'#7b9aa4',strength:.17,direction:-1,ambient:.08},warehouse_night:{key:'#d3e2e4',fill:'#4b6986',strength:.21,direction:-1,ambient:.13},bathroom:{key:'#e7f0e9',fill:'#83a6b3',strength:.14,direction:-1,ambient:.05},reception_lobby:{key:'#f3ead2',fill:'#88a6aa',strength:.17,direction:-1,ambient:.06},study_night:{key:'#e7cb9a',fill:'#536f95',strength:.20,direction:-1,ambient:.14},interview_warm:{...moods.interview,key:'#f0dfbd',fill:'#85949b'},hallway_old:{...moods.hallway,key:'#e8d5b0',fill:'#8c958a'},street_night:{key:'#e8cf94',fill:'#50698b',strength:.21,direction:-1,ambient:.14}};const origins={study:[426,210],study_night:[426,210],bedroom:[166,230],bedroom_night:[166,230],living_room:[289,128],living_room_night:[289,128],office:[288,66],office_night:[288,66],warehouse:[288,71],warehouse_night:[288,71],interview:[288,55],interview_warm:[288,55],hallway:[288,57],hallway_old:[288,57],street_night:[87,360],street:[460,122],reception_lobby:[288,58]};
 const extra={archive:{key:"#dbe6de",fill:"#6b8b91",strength:.19,ambient:.08,direction:1,shadowSource:[288,63]},hospital_corridor:{key:"#eff3e6",fill:"#8aa5b1",strength:.17,ambient:.06,direction:1,shadowSource:[288,64]},diner:{key:"#f3d6ad",fill:"#849b99",strength:.20,ambient:.10,direction:-1,shadowSource:[171,108]},motel_exterior:{key:"#f0d5aa",fill:"#789cac",strength:.20,ambient:.08,direction:1,shadowSource:[460,120]},motel_exterior_night:{key:"#d9c5a3",fill:"#4e668d",strength:.20,ambient:.14,direction:1,shadowSource:[460,120]},parking_garage:{key:"#d6e4e0",fill:"#56727f",strength:.20,ambient:.12,direction:1,shadowSource:[288,66]}};
 const source=worldFixture||origins[stage],base=moods[stage]||variant[stage]||extra[stage]||moods.default;return {...base,...(source?{shadowSource:source,direction:Math.abs(source[0]-288)<12?base.direction:source[0]<288?-1:1}:{}),...(override||{})};
}

function mixColor(hex,tint,amount){
 if(!/^#[0-9a-f]{6}$/i.test(hex)||!/^#[0-9a-f]{6}$/i.test(tint))return hex;
 const k=Math.max(0,Math.min(1,amount));return "#"+[1,3,5].map(i=>Math.round(parseInt(hex.slice(i,i+2),16)*(1-k)+parseInt(tint.slice(i,i+2),16)*k).toString(16).padStart(2,"0")).join("");
}

function litCast(c,lighting){
 if(!lighting)return c;const k=lighting.strength??.15;
 const out={...c,lightDirection:lighting.direction??-1};
 if(c.horror){const strength=Math.max(.01,Math.min(.55,k));out.lightIntensity=Math.min(1,strength/.30);const ambient=Math.max(.02,Math.min(.2,lighting.ambient??.07)),darkening=Math.max(0,.20-strength-ambient*.45)*1.8;for(const name of ['skin','shirt','highlight'])if(c[name])out[name]=mixColor(mixColor(c[name],lighting.key,strength*.65),lighting.fill,darkening);for(const name of ['shade','dark','pants'])if(c[name])out[name]=mixColor(c[name],lighting.fill,.16+(1-strength)*.15);return out;}
 for(const name of ["skin","shirt","highlight"])if(c[name])out[name]=mixColor(c[name],lighting.key,k);
 for(const name of ["shade","dark","pants"])if(c[name])out[name]=mixColor(c[name],lighting.fill,k*.7);
 return out;
}

function redrawStages(lib){
 const R=(x,y,w,h,c,rx=0,stroke="none")=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${c}" stroke="${stroke}"/>`;
 const P=(d,c,stroke="none",sw=1)=>`<path d="${d}" fill="${c}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
 const E=(x,y,rx,ry,c)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"/>`;
 const svg=body=>`<svg xmlns="http://www.w3.org/2000/svg" width="1152" height="2048" viewBox="0 0 576 1024">${body}</svg>`;
 const base=(wall,shade,floor,trim)=>`<defs><linearGradient id="wall" x1="0%" y1="0%" x2="100%" y2="100%"><stop stop-color="${wall}"/><stop offset="1" stop-color="${shade}"/></linearGradient><linearGradient id="floor" x1="0%" y1="0%" x2="0%" y2="100%"><stop stop-color="${floor}"/><stop offset="1" stop-color="${trim}"/></linearGradient></defs>`+R(0,0,576,680,"url(#wall)")+P("M0 642L576 642V1024H0Z","url(#floor)")+R(0,632,576,11,trim)+P("M0 642L72 605H504L576 642","none",trim,3);
 const boards=(c)=>Array.from({length:11},(_,i)=>P(`M${288+(i-5)*39} 642L${288+(i-5)*126} 1024`,"none",c,1.5)).join("")+[687,747,838,956].map(y=>P(`M0 ${y}H576`,"none",c,1.4)).join("");
 const frame=(x,y,w,h,c)=>R(x+4,y+5,w,h,"#232b3430",2)+R(x,y,w,h,"#67594c",2)+R(x+5,y+5,w-10,h-10,c,1);
 const window=(x,y,w,h,night)=>frame(x,y,w,h,night?"#48647d":"#b8d9e0")+P(`M${x+5} ${y+h-20}L${x+w*.3} ${y+h*.52}L${x+w*.6} ${y+h*.74}L${x+w-5} ${y+h*.42}V${y+h-5}H${x+5}Z`,night?"#31475e":"#739a9c")+R(x+w/2-2,y+4,4,h-8,"#796d5b")+R(x+4,y+h/2-2,w-8,4,"#796d5b")+R(x-9,y+h,w+18,9,"#a99b81",2);
 const shelf=(x,y,w)=>R(x+4,y+4,w,136,"#36414a25")+R(x,y,w,134,"#886a50",2)+R(x+6,y+7,w-12,119,"#584b40")+Array.from({length:12},(_,i)=>R(x+10+i*(w-22)/12,y+32+i%3*8,(w-28)/12,88-i%3*8,["#b88862","#658493","#8e9d7c","#ae7364","#d2b27e"][i%5],1)).join("")+R(x,y+122,w,11,"#b19674");
 lib.files["set_study.svg"]=svg(base("#c7b49a","#9c9e91","#a98e73","#796653")+boards("#8f796650")+shelf(56,113,210)+window(355,107,159,230,false)+frame(343,390,142,105,"#d6c49f")+P("M358 472L395 425L420 448L469 416","none","#76918c",3)+R(44,371,96,235,"#8c775f",3)+R(52,383,80,70,"#ad9879",2)+R(52,463,80,70,"#ad9879",2)+R(52,544,80,54,"#ad9879",2)+E(92,417,3,3,"#594b3a")+E(92,497,3,3,"#594b3a")+E(92,569,3,3,"#594b3a"));
 lib.files["set_bedroom.svg"]=svg(base("#a4b6bd","#627a8e","#847c78","#596777")+boards("#55606a45")+window(68,103,160,254,true)+P("M58 90Q82 180 65 380L28 380V90Z","#8c7680")+P("M239 90Q218 188 239 380H267V90Z","#796d7d")+R(318,376,187,135,"#735c53",9)+R(302,475,206,146,"#7c6860",8)+P("M310 479H502L524 619H286Z","#a8a9ae")+R(319,488,80,35,"#e1d6c4",7)+R(409,488,80,35,"#d3c9bf",7)+P("M301 537Q404 562 510 535L524 619H286Z","#6b879c")+P("M301 570Q404 594 516 568","none","#a0b2bc",2)+R(300,619,15,34,"#594d4c")+R(500,619,15,34,"#594d4c")+R(38,603,139,41,"#796a60",3)+R(48,644,13,44,"#63594f")+R(153,644,13,44,"#63594f"));
 lib.files["set_interview.svg"]=svg(base("#c5d1d0","#9cabb0","#a6aeb1","#778b91")+boards("#82939a65")+R(94,111,388,231,"#687d88",4)+R(103,120,370,213,"#57717f",2)+P("M104 122H372L104 302Z","#e8f1ed38")+P("M390 122H467V180L310 330H237Z","#e9f2ed20")+R(86,341,405,9,"#e4dccc",2)+R(48,408,480,12,"#90a0a2")+Array.from({length:4},(_,i)=>R(68+i*123,435,2,180,"#a3b0b0")).join("")+R(174,53,228,19,"#84979b",4)+R(180,57,216,11,"#f5f5e7",3));
 lib.files["set_hall.svg"]=svg(base("#c4c6bd","#899fa2","#a8ac9e","#748383")+boards("#7f8f8e65")+P("M0 0L164 145V642L0 815Z","#9aa9a9")+P("M576 0L412 145V642L576 815Z","#8b9fa2")+R(177,170,222,471,"#647880",3)+R(188,182,200,459,"#859e9e",2)+R(202,200,172,197,"#acc0bb",3)+R(202,409,172,210,"#789394",3)+E(354,445,7,7,"#d4ba8e")+R(34,243,92,220,"#687f85",4)+R(44,253,72,170,"#b5c7c6")+R(441,237,95,68,"#e5dbbf",4)+R(452,250,73,7,"#768c8b")+R(452,266,51,6,"#9ba9a2")+R(208,61,160,15,"#f5efe0",3));
 for(const id of ["study","bedroom","interview","hallway"]){const st=lib.sets[id];if(st){st.lights=[];st.artLighting=lightingFor(id);}}
 return lib;
}

function drawAtmosphere(g,w,h,lighting){
 if(!lighting||!lighting.ambient)return;const x=lighting.direction<0?w*.17:w*.83,y=h*.23;
 const grd=g.createRadialGradient(x,y,0,x,y,h*.74);const rgba=(hex,a)=>`rgba(${parseInt(hex.slice(1,3),16)},${parseInt(hex.slice(3,5),16)},${parseInt(hex.slice(5,7),16)},${a})`;
 grd.addColorStop(0,rgba(lighting.key,Math.min(.18,lighting.ambient)));grd.addColorStop(1,rgba(lighting.fill,Math.min(.12,lighting.ambient*.58)));g.fillStyle=grd;g.fillRect(0,0,w,h);
}
export {artProfiles,lightingFor,mixColor,litCast,redrawStages,drawAtmosphere};
