import {depthStrip,materialPlane,roomEnvelope,renderCorridor} from './set_perspective.mjs';
function detailedStages(lib){
 const R=(x,y,w,h,fill,rx=0,stroke="none")=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" rx="${rx}" stroke="${stroke}"/>`;
 const P=(d,fill,stroke="none",sw=1)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
 const E=(x,y,rx,ry,fill)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
 const text=(x,y,v,size=12,color="#3e5055")=>`<text x="${x}" y="${y}" font-family="sans-serif" font-weight="bold" font-size="${size}" fill="${color}">${v}</text>`;
 const svg=b=>`<svg xmlns="http://www.w3.org/2000/svg" width="1152" height="2048" viewBox="0 0 576 1024">${b}</svg>`;
 const wall=(colors,material="wood")=>{
  const [wall,shade,floor,trim]=colors;
  return R(0,0,576,650,wall)+R(0,650,576,374,floor)+materialPlane(P,{material,ink:trim+"98"})
   +roomEnvelope(P,{left:51,right:523,wall:shade,ceiling:shade,trim})
   +R(0,930,576,94,trim+"25");
 };
 const framed=(x,y,w,h,b)=>R(x+4,y+6,w,h,"#23343c25",2)+R(x,y,w,h,"#56666a",2)+R(x+5,y+5,w-10,h-10,"#e5e0cf",1)+b;
 const window=(x,y,w,h,night)=>framed(x,y,w,h,R(x+8,y+8,w-16,h-16,night?"#3c536a":"#b7d2d9")+P(`M${x+8} ${y+h-9}V${y+h*.68}L${x+w*.38} ${y+h*.45}L${x+w*.62} ${y+h*.66}L${x+w-8} ${y+h*.44}V${y+h-9}Z`,night?"#283d50":"#769c9d")+R(x+w/2-2,y+7,4,h-14,"#737d79")+R(x+7,y+h/2-2,w-14,4,"#737d79")+P(`M${x+9} ${y+12}L${x+w*.4} ${y+12}L${x+9} ${y+h*.53}Z`,"#ffffff24"))+R(x-8,y+h,w+16,9,"#aaa08c",2);
 const cabinet=(x,y,w,h)=>R(x+4,y+6,w,h,"#28343b25",3)+R(x,y,w,h,"#667c81",3)+Array.from({length:3},(_,i)=>R(x+6,y+7+i*(h-12)/3,w-12,(h-22)/3,"#a9b5b1",2,"#61767c")+R(x+w*.42,y+20+i*(h-12)/3,w*.16,4,"#506368",1)).join("");
 const plant=(x,y)=>R(x-19,y,38,39,"#ac7956",3)+P(`M${x} ${y+2}Q${x-12} ${y-45} ${x-28} ${y-65}M${x} ${y+2}Q${x+18} ${y-40} ${x+34} ${y-67}M${x} ${y}V${y-85}`,"none","#58755b",3)+E(x-24,y-59,19,9,"#708a67")+E(x+27,y-61,20,10,"#81966e")+E(x,y-79,15,21,"#5d806a");
 const deskShelf=(x,y,w)=>R(x,y,w,198,"#65594b",3)+R(x+5,y+5,w-10,188,"#887866",2)+[0,1,2].map(j=>R(x+6,y+62+j*62,w-12,5,"#554b42")+Array.from({length:7},(_,i)=>R(x+11+i*(w-23)/7,y+13+j*62+(i%3)*5,(w-28)/7,47-i%3*5,["#78939b","#c3a779","#a56f5c","#84916e","#c0bbb0"][i%5],1)).join("")).join("");
 const study=night=>wall(night?["#828d91","#475968","#716964","#4f5259"]:["#d9cbbb","#a3ada7","#b39a7d","#81715f"])+deskShelf(37,108,191)+window(335,104,183,238,night)+framed(340,382,158,87,R(350,392,138,67,"#c0c6b2")+P("M350 449L382 414L405 438L443 404L488 443V459H350Z","#82968a"))+cabinet(42,383,101,221)+plant(516,574)+P("M12 641V410M564 641V410","none","#655c5140",9)+R(164,611,242,9,"#c8b8a0",2);
 const interview=warm=>wall(warm?["#d3c7b5","#9c9b8d","#a6a093","#827e74"]:["#c4d2d2","#839ba5","#a1acaf","#677e86"])+framed(94,112,388,226,R(102,120,372,210,"#56737f")+P("M103 121H349L103 296Z","#e9f5ee38")+P("M399 121H473V173L319 329H246Z","#ffffff24"))+R(88,340,400,11,"#aab5af",2)+R(0,394,576,7,"#849a9e")+Array.from({length:5},(_,i)=>R(16+i*127,410,1,220,"#91a4a8")).join("")+R(148,44,280,24,"#52686f",5)+R(157,50,262,11,warm?"#f8e2b8":"#eff6ed",3)+R(474,374,69,47,"#65777c",2)+R(481,381,55,32,"#c5d1cc")+text(488,401,"REC",10,"#4d6167")+E(528,397,3,3,"#9a574e")+R(40,452,28,40,"#b1bdb7",2)+R(49,462,10,16,"#71818a",1);
 const corridors={hallway:renderCorridor({R,P,E},{style:"day"}),hallway_old:renderCorridor({R,P,E},{style:"old"})};
 const street=night=>{const sky=night?"#344c65":"#b5d4dc",road=night?"#3d4d59":"#7c9095",ground=night?"#526560":"#a2b39b";let b=R(0,0,576,1024,sky)+E(460,122,39,39,night?"#e1e4db":"#f7e5b6")+P("M0 400L100 220L220 340L320 200L450 335L576 265V640H0Z",night?"#40576a":"#91aeb3")+R(0,550,576,474,ground);
 for(let i=0;i<4;i++){const x=-34+i*166,y=306+i%2*42,w=152,h=240;b+=P(`M${x-10} ${y}L${x+w/2} ${y-68}L${x+w+10} ${y}Z`,night?"#3d4b59":"#687f85")+R(x,y,w,h,night?"#7a8487":"#bcb4a0",1)+R(x+19,y+30,43,58,night?"#d2bd8d":"#adcbd1",2)+R(x+90,y+30,43,58,night?"#ac9e7b":"#adcbd1",2)+R(x+57,y+126,42,114,night?"#455761":"#778684",2)+P(`M${x+40} ${y+30}V${y+88}M${x+111} ${y+30}V${y+88}`,"none","#5d737a",2);}
 b+=P("M0 604L576 604V678H0Z",night?"#727d7b":"#c9c7b5")+R(0,678,576,346,road)+P("M0 682H576M0 930H576","none","#dbd6c1",3)+Array.from({length:5},(_,i)=>R(i*137,810,80,5,"#e3ddc5")).join("")+R(47,385,8,235,"#465d64")+P("M51 385Q55 357 87 359","none","#465d64",7)+E(87,360,17,7,night?"#f0d79e":"#d1d6ce")+plant(536,596);return b+materialPlane(P,{seam:685,material:"asphalt",vanish:426,ink:"#2b3d464f"})
  +depthStrip(P,{far:[[447,686],[485,686]],near:[[538,1024],[668,1024]],fill:night?"#526265":"#a0abaa",edge:"#c2b69b74",joint:"#43575c8a",rows:5});};
 const designs=[["study","study",study(false)],["study_night","study",study(true)],["interview","interview",interview(false)],["interview_warm","interview",interview(true)],["hallway","hallway",corridors.hallway.art],["hallway_old","hallway",corridors.hallway_old.art],["street","street",street(false)],["street_night","street",street(true)]];
 for(const [id,base,body] of designs){const old=lib.sets[base],asset="set_detail_"+id;lib.assets[asset]="art/"+asset+".svg";lib.files[asset+".svg"]=svg(body);lib.sets[id]={...old,background:asset,slots:Object.fromEntries(Object.entries(old.slots).map(([k,v])=>[k,{...v}])),props:old.props.map(p=>[...p]),focus:{...old.focus},lights:[]};}
 for(const id of ["hallway","hallway_old"]){
  const stage=lib.sets[id];stage.edgeGround=960;stage.practicalFixture=corridors[id].fixture;stage.focus.corridor_axis=[288,512,1.06];
 }
 return lib;
}
export {detailedStages};
