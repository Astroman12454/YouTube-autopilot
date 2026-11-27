import {horrorStages} from './horror_stages.mjs';
import {productionStages} from './production_stages.mjs';
import {detailedStages} from './detailed_stages.mjs';
import {expandedStages} from './expanded_stages.mjs';
import {redrawStages} from './art_direction.mjs';
import {transportStages} from './performance_language.mjs';
import {marketStage} from './simulation_language.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
function svg(w,h,body){return `<svg xmlns="http://www.w3.org/2000/svg" width="${w*2}" height="${h*2}" viewBox="0 0 ${w} ${h}">${body}</svg>`}

function rect(x,y,w,h,fill,stroke="none",rx=0){return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${stroke}"/>`}

function path(d,fill,stroke="none",sw=1){return `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>`}

function ellipse(x,y,rx,ry,fill,stroke="none"){return `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}"/>`}

function line(x,y,x2,y2,c,w=1){return path(`M${x} ${y}L${x2} ${y2}`,"none",c,w)}

function room(wall,floor,trim,{tile=false,wood=false,window=true,door=true}={}){let s=`<defs><linearGradient id="wall" x2="0" y2="1"><stop stop-color="${wall}"/><stop offset="1" stop-color="#22252b"/></linearGradient><linearGradient id="floor" x2="0" y2="1"><stop stop-color="${floor}"/><stop offset="1" stop-color="#252124"/></linearGradient><linearGradient id="night" x2="0" y2="1"><stop stop-color="#162633"/><stop offset="1" stop-color="#627079"/></linearGradient></defs>`;s+=rect(0,0,576,700,"url(#wall)")+path("M0 0H83V680L0 748Z","#25272c")+path("M576 0H493V680L576 748Z","#2a292d")+path("M0 748L83 680H493L576 748V1024H0Z","url(#floor)")+path("M0 736L83 668H493L576 736","none",trim,9);for(let y=120;y<670;y+=75){if(tile)s+=line(84,y,492,y,"#535452",1.5);else s+=line(87,y,490,y+3,"#ffffff08")}if(tile)for(let x=84;x<493;x+=67)s+=line(x,70,x,668,"#535452",1.5);for(let i=-6;i<=6;i++)s+=line(288+i*37,683,288+i*130,1024,wood?"#3b302b":"#37373b",1.8);for(const y of [715,755,815,895,997])s+=line(0,y,576,y,"#363337",1.2);if(window){s+=rect(320,125,146,219,"#241f21","#75695e",3)+rect(328,133,130,203,"url(#night)");s+=path("M330 287L354 248L380 273L409 218L457 274V336H330Z","#25333e");s+=line(393,133,393,336,"#5d554e",6)+line(328,231,458,231,"#5d554e",6)+rect(309,340,168,11,trim);s+=path("M313 115Q350 134 338 190L319 348H298L302 115Z","#53474a")+path("M470 115Q440 139 450 192L469 348H489L482 115Z","#53474a")}if(door){s+=rect(101,234,139,437,"#302b29",trim,2)+rect(108,240,125,428,"#504239","#242228");s+=rect(119,256,102,164,"#5f4d40","#372d2b",4)+rect(119,435,102,216,"#59493f","#372d2b",4)+ellipse(213,453,5,5,"#baa47b","#382e25")}return s}

// SVG colors with inline alpha are not interpreted consistently by native rasterizers.
function normalizeStageAlpha(svg){
 return svg.replace(/<[^>]*\s(?:fill|stroke|stop-color)="#[0-9a-f]{8}"[^>]*>/gi,tag=>{
  const matches=[...tag.matchAll(/\s(fill|stroke|stop-color)="#([0-9a-f]{6})([0-9a-f]{2})"/gi)];
  for(const [attribute,kind,rgb,alpha] of matches){
   const opacity=kind==="stop-color"?"stop-opacity":kind+"-opacity";
   const attributeOpacity=new RegExp(`\\s${opacity}="([.\\d]+)"`);
   const own=attributeOpacity.exec(tag);
   const value=Number((parseInt(alpha,16)/255*(own?Number(own[1]):1)).toFixed(4));
   if(own)tag=tag.replace(own[0],` ${opacity}="${value}"`);
   tag=tag.replace(attribute,` ${kind}="#${rgb}"${own?"":` ${opacity}="${value}"`}`);
  }
  return tag;
 });
}

function buildStageCatalog(){
 const files={},assets={},sets={};const add=(id,w,h,s)=>{files[id+".svg"]=svg(w,h,s);assets[id]="art/"+id+".svg";return id};
 add("set_bath",576,1024,room("#7e817b","#555c5e","#73716b",{tile:true,window:false,door:false})+rect(95,165,135,285,"#3d4b51","#9d9385",8)+path("M110 178L217 178L117 305Z","#68777d")+rect(105,457,115,9,"#b0a99a")+rect(100,470,132,173,"#595d59","#242b2c")+path("M109 485H223M109 540H223M109 599H223","none","#303738",2)+ellipse(210,510,4,4,"#c8b89b")+rect(365,365,123,228,"#777872","#3c4042",5)+path("M377 367V582M391 367V582M405 367V582M419 367V582M433 367V582M447 367V582M461 367V582M475 367V582","none","#969890",1.5));
 add("set_bedroom",576,1024,room("#6d625e","#625047","#76645a",{wood:true})+rect(291,366,179,96,"#3a3334","#82756c",6)+rect(276,455,214,161,"#5d5357","#26262a",8)+path("M281 462L484 462L498 626L265 626Z","#8d8582","#4b4548")+rect(301,469,75,37,"#c4b8a6","#6c6460",8)+rect(387,469,75,37,"#b7ab9a","#6c6460",8)+path("M272 520Q387 542 492 520L498 626H265Z","#625f6c","#373641")+line(280,547,487,547,"#85808a",2)+rect(280,628,14,44,"#302a29")+rect(467,628,14,44,"#302a29"));
 add("set_study",576,1024,room("#75665c","#5a4940","#807165",{wood:true})+rect(90,100,174,118,"#2e2724","#817066")+rect(98,106,158,104,"#43362d")+Array.from({length:13},(_,i)=>rect(105+i*11,126+i%3*6,8,79-i%3*6,["#856b54","#5d6565","#704c4a","#958577"][i%4],"#302b2a")).join("")+rect(104,210,145,8,"#8b745a")+rect(325,360,138,130,"#55483d","#88745d")+path("M334 371H454V478H334Z","#b3a486","#382f2a")+line(345,398,436,398,"#8d7c68")+line(345,425,442,425,"#8d7c68")+line(345,452,423,452,"#8d7c68"));
 add("set_hall",576,1024,room("#6e7072","#4d4543","#706765",{window:false,door:false})+path("M0 0L185 165V693L0 902Z","#3f4145")+path("M576 0L391 165V693L576 902Z","#484548")+rect(185,165,206,528,"#26272c","#7f7770",3)+rect(200,179,177,508,"#494448","#232429")+rect(215,195,148,237,"#5a5254","#39353a",3)+rect(215,450,148,218,"#51494b","#373339",3)+ellipse(344,473,6,6,"#a88f68")+path("M0 902L185 693M576 902L391 693","none","#82756b",5)+path("M245 0L288 170L331 0Z","#b79f7833"));
 add("set_interview",576,1024,room("#696f71","#525356","#78736b",{window:false,door:false})+rect(130,135,316,234,"#292f35","#9b9890",4)+rect(139,144,298,216,"#394650")+path("M145 151H429L145 316Z","#87939b20")+rect(165,410,246,10,"#938c7f")+rect(177,421,222,98,"#47494c","#2a2c30")+line(188,455,388,455,"#73716e")+line(188,485,388,485,"#73716e"));
 add("set_street",576,1024,`<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#121a2c"/><stop offset="1" stop-color="#56616a"/></linearGradient></defs>`+rect(0,0,576,1024,"url(#sky)")+path("M0 85L159 166V656L0 823Z","#35343d")+path("M576 108L415 178V656L576 823Z","#3b363b")+path("M159 166L232 240V656H159Z","#45444a")+path("M415 178L343 240V656H415Z","#454046")+rect(232,240,111,416,"#2a303a")+Array.from({length:8},(_,i)=>rect(20+(i%2)*70,210+Math.floor(i/2)*100,36,51,i%3===0?"#d1ae70":"#242f39","#696269",2)+rect(455+(i%2)*65,230+Math.floor(i/2)*100,32,47,"#333e47","#716369",2)).join("")+path("M159 656H415L576 1024H0Z","#44424b")+path("M232 656H343L488 1024H88Z","#292d35")+path("M288 660V1024","none","#847e71",3)+path("M40 823L159 656M536 823L415 656","none","#91847c",4)+rect(95,416,7,385,"#1f252b")+path("M98 420Q100 395 129 395H142","none","#272b32",7)+ellipse(142,401,16,9,"#d9b579"));
 add("prop_table",300,200,path("M16 30L258 30L291 67L0 67Z","#77665a","#302b2b",2)+rect(0,67,291,16,"#423734","#29262a")+path("M19 83H35L32 192H20ZM258 83H274L280 192H266Z","#55443b","#282629",2)+line(24,47,269,48,"#a18b71",1.3));
 add("prop_chair",100,190,rect(19,8,61,89,"#5a4c44","#2b2628",8)+rect(28,18,43,65,"#78695d","#403636",5)+path("M12 94H87L96 112H4Z","#807064","#342c2d")+path("M14 114H24L22 187H12ZM76 114H86L92 187H81Z","#4a3d37","#2f292b"));
 add("prop_phone",42,76,rect(2,1,38,74,"#22262d","#8b8990",6)+rect(5,8,32,55,"#57636b","#10151b",3)+rect(12,4,18,2,"#8a8b8c")+ellipse(21,69,3,3,"#85858b"));
 add("prop_flashlight",24,58,rect(6,13,12,43,"#343d42","#1a2328",3)+path("M4 3H20L22 9L18 17H6L2 9Z","#555f61","#232c31")+rect(4,3,16,4,"#d9dfc7","#60685f",1)+rect(9,20,6,5,"#747e77","#283338",2)+line(8,31,8,52,"#697375",1));
 add("prop_book",96,74,path("M3 5L48 9L93 5V68L48 72L3 68Z","#554039","#241f23",2)+path("M8 4Q28 2 48 10Q68 2 88 4V64Q68 61 48 69Q28 61 8 64Z","#cbb995","#796e5c")+line(48,11,48,68,"#877867")+Array.from({length:5},(_,i)=>line(15,20+i*7,40,22+i*7,"#8e7d64",.7)+line(55,22+i*7,80,20+i*7,"#8e7d64",.7)).join(""));
 add("prop_letter",78,100,path("M2 2L75 4V96L3 98Z","#c9b995","#736554")+Array.from({length:8},(_,i)=>line(10,14+i*9,65-i%3*5,15+i*9,"#80715e",.8)).join(""));
 add("prop_photo",96,112,rect(1,1,94,110,"#c9c3b7","#71685c",1)+rect(7,8,82,82,"#777f81")+path("M7 66L31 42L48 63L67 34L89 61V90H7Z","#454c55")+ellipse(47,45,12,15,"#b49987")+path("M29 87L31 67L47 57L63 67L67 87Z","#4b4447"));
 add("prop_clock",84,84,ellipse(42,42,40,40,"#51443c","#211f22")+ellipse(42,42,34,34,"#c3b69a","#95866e")+Array.from({length:12},(_,i)=>line(42+Math.sin(i*Math.PI/6)*27,42-Math.cos(i*Math.PI/6)*27,42+Math.sin(i*Math.PI/6)*31,42-Math.cos(i*Math.PI/6)*31,"#4e443a",1.5)).join("")+line(42,42,31,21,"#343033",3)+line(42,42,60,46,"#343033",2)+ellipse(42,42,2,2,"#343033"));
 add("prop_lamp",105,160,ellipse(52,149,35,9,"#53483e","#242125")+rect(49,58,6,91,"#8d775b")+path("M25 3H79L102 67H3Z","#aa8c65","#524238",2)+path("M25 4L16 66M43 4L40 66M62 4L65 66M79 4L88 66","none","#c6aa83",1));
 add("prop_mug",70,64,path("M12 10H50V49Q32 63 12 49Z","#767c7b","#30373a",2)+path("M50 20Q68 12 68 33Q68 50 49 44","none","#767c7b",6)+ellipse(31,10,19,5,"#3d3431","#30373a"));
 add("prop_pen",12,68,path("M4 2H8L10 53L6 67L2 53Z","#353840","#14171b")+rect(4,7,4,15,"#b7aa90"));
 const configs={
 bathroom:{background:"set_bath",slots:{center:{x:300,y:422,scale:1.45},left:{x:155,y:450,scale:1.15},right:{x:435,y:450,scale:1.15}},focus:{mirror:[165,305,1.55],center:[300,510,1.25]},props:[]},
 bedroom:{background:"set_bedroom",slots:{center:{x:250,y:445,scale:1.25},left:{x:140,y:435,scale:1.2},right:{x:422,y:445,scale:1.2}},focus:{bed:[380,534,1.45],center:[250,510,1.25]},props:[["lamp","prop_lamp",62,470,85,130,0],["clock","prop_clock",250,100,70,70,0]]},
 study:{background:"set_study",slots:{center:{x:285,y:427,scale:1.25},left:{x:160,y:430,scale:1.2},right:{x:423,y:435,scale:1.2}},focus:{desk:[290,655,1.45],center:[285,520,1.25]},props:[["chair","prop_chair",248,540,95,180,-1],["table","prop_table",145,650,290,193,1],["lamp","prop_lamp",320,525,85,130,2],["book","prop_book",195,655,70,54,2]]},
 hallway:{background:"set_hall",slots:{center:{x:288,y:420,scale:1.3},left:{x:145,y:480,scale:1.15},right:{x:428,y:480,scale:1.15}},focus:{door:[288,465,1.25]},props:[]},
 interview:{background:"set_interview",slots:{center:{x:288,y:435,scale:1.2},left:{x:170,y:435,scale:1.2},right:{x:405,y:435,scale:1.2}},focus:{table:[288,650,1.35],left:[170,490,1.65],right:[405,490,1.65]},props:[["chair_l","prop_chair",121,555,95,180,-1],["chair_r","prop_chair",357,555,95,180,-1],["table","prop_table",114,650,348,232,1],["book","prop_book",250,660,65,50,2]]},
 street:{background:"set_street",slots:{center:{x:288,y:470,scale:1.1},left:{x:155,y:490,scale:1.05},right:{x:425,y:490,scale:1.05}},focus:{street:[288,520,1.2]},props:[]}};
 for(const [id,c] of Object.entries(configs)){sets[id]={...c,lights:id==="street"?[{x:142,y:401,radius:180,color:"rgba(236,187,105,.16)"}]:[{x:385,y:230,radius:320,color:"rgba(240,192,133,.13)"}]};}
 const catalog=productionStages(detailedStages(expandedStages(redrawStages(transportStages(marketStage({files,assets,sets}))))));
 const views={bedroom:{room_left:[190,460,1.42],room_right:[389,480,1.42]},study:{room_left:[165,460,1.45],room_right:[408,480,1.45]},living_room:{room_left:[174,465,1.4],room_right:[398,480,1.4]},office:{room_left:[175,475,1.4],room_right:[401,475,1.4]},interview:{room_left:[177,495,1.4],room_right:[399,495,1.4]},hallway:{room_left:[172,480,1.4],room_right:[404,480,1.4]},warehouse:{room_left:[175,475,1.4],room_right:[401,475,1.4]},reception_lobby:{room_left:[175,475,1.4],room_right:[401,475,1.4]},bathroom:{room_left:[173,475,1.4],room_right:[403,475,1.4]},street:{room_left:[175,510,1.4],room_right:[401,510,1.4]}};
 for(const [id,st] of Object.entries(catalog.sets)){const family=id.replace(/_(night|warm|old)$/,"");if(views[family])st.focus={...st.focus,...views[family]};}
 // Open frame edges for corridors and exterior circulation spaces. These are not hinged doors.
 for(const id of ["hallway","hallway_old","hospital_corridor","parking_garage","street","street_night","motel_exterior","motel_exterior_night"]){if(catalog.sets[id]){const st=catalog.sets[id];st.edgeAccess=["left","right"];if(["hallway","hallway_old","hospital_corridor","parking_garage"].includes(id)){st.slots=Object.fromEntries(Object.entries(st.slots).map(([name,v])=>[name,{...v,y:480,scale:1.15}]));}}}
 horrorStages(catalog);
 for(const asset of new Set(Object.values(catalog.sets).map(stage=>stage.background))){
  const key=asset+".svg";
  catalog.files[key]=normalizeStageAlpha(catalog.files[key]);
 }
 return catalog;
}

function composeStage(catalog,id,actors=[],extras=[]){const s=catalog.sets[id];if(!s)throw Error("Unknown set "+id);const layers=[{id:"background",type:"image",asset:s.background,x:0,y:0,w:576,h:1024,depth:-10,...(s.ambientMotion?{ambientMotion:s.ambientMotion}:{}),...(s.surfaceProfile?{surfaceProfile:s.surfaceProfile}:{})}];for(const [name,asset,x,y,w,h,depth] of s.props)layers.push({id:name,type:"image",asset,x,y,w,h,depth,...(s.anchors?.[name]||{})});for(const a of actors){const pos=s.slots[a.slot||"center"];if(!pos)throw Error("Unknown stage slot");layers.push({...pos,...a,id:a.id,type:"actor",depth:a.depth??0});}layers.push(...extras);for(const [i,l] of s.lights.entries())layers.push({...l,type:"light",id:"ambient_"+i,depth:10});layers.sort((a,b)=>(a.depth??0)-(b.depth??0));if(new Set(layers.map(l=>l.id)).size!==layers.length)throw Error("Duplicate stage layer");return {layers,slots:s.slots,focus:s.focus,foreground:s.foreground};}

function cameraFor(stage,focus="wide"){if(focus==="wide")return {x:288,y:512,zoom:1};const f=stage.focus[focus];if(!f)throw Error("Unknown focus "+focus);return {x:f[0],y:f[1],zoom:f[2]};}
export {buildStageCatalog,composeStage,cameraFor};
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){const dir=resolve(process.argv[2]||'.');const lib=buildStageCatalog();await mkdir(join(dir,'art'),{recursive:true});for(const [file,data] of Object.entries(lib.files))await writeFile(join(dir,'art',file),data);await writeFile(join(dir,'stage-library.json'),JSON.stringify({sets:lib.sets,assets:lib.assets},null,2));console.log('Generated '+Object.keys(lib.files).length+' stage and prop assets');}
