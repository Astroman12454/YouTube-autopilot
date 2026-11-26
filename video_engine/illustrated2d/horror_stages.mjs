// Original flat, front-elevation nocturnal sets for the horror production profile.
function horrorStages(lib){
 const R=(x,y,w,h,c,rx=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${c}"/>`;
 const P=(d,c,stroke="none",sw=1)=>`<path d="${d}" fill="${c}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>`;
 const E=(x,y,rx,ry,c)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"/>`;
 const put=(id,w,h,b)=>{if(lib.assets[id])throw Error("Duplicate horror asset "+id);lib.assets[id]="art/"+id+".svg";lib.files[id+".svg"]=`<svg xmlns="http://www.w3.org/2000/svg" width="${w*2}" height="${h*2}" viewBox="0 0 ${w} ${h}">${b}</svg>`;};
 const noise=(seed)=>Array.from({length:340},(_,i)=>{const x=(i*137.507+seed*41)%576,y=(i*83.81+seed*33)%1024;return R(x,y,1+i%4,.5+i%2,i%3===0?"#89919712":"#00000023");}).join("");
 const wall=(seed)=>`<defs><linearGradient id="wall" x1="0%" y1="0%" x2="0%" y2="100%"><stop stop-color="#10171c"/><stop offset=".57" stop-color="#313b40"/><stop offset="1" stop-color="#1d2629"/></linearGradient><radialGradient id="moon"><stop stop-color="#7893a2" stop-opacity=".28"/><stop offset="1" stop-color="#1d2629" stop-opacity="0"/></radialGradient></defs>`+R(0,0,576,650,"#30393e")+R(0,0,576,145,"#20292e")+R(0,565,576,85,"#293338")+R(0,650,576,374,"#242829")+R(0,641,576,13,"#13191c")+R(0,0,576,65,"#0b1014")+[705,782,875,984].map(y=>P(`M0 ${y}H576`,"none","#171b1d",3)).join("")+P("M22 104l12 41-8 21 20 29-5 49M511 79l-9 58 17 27-12 46M418 420l12 41-5 31","none","#11191c",1.5)+noise(seed);
 const window=R(34,125,169,217,"#11171d",2)+R(44,135,149,197,"#344652")+R(113,135,7,197,"#141b21")+R(44,223,149,6,"#141b21")+P("M44 135H92L44 207Z","#a3b4bf14")+P("M23 112H69L58 354H20ZM167 112H218V353H177Z","#202326")+R(27,341,183,10,"#11171b")+P("M44 135H192L329 638H91Z","#93aeb012");
 const cabinet=R(345,195,190,455,"#111618",3)+R(355,205,170,435,"#363b3c",1)+R(360,215,78,415,"#272f31")+R(442,215,78,415,"#202729")+P("M365 225V614M515 225V614","none","#4b5050",2)+E(426,438,4,7,"#777978")+E(452,438,4,7,"#777978");
 const bed=R(32,430,210,223,"#12171b",4)+R(41,446,192,129,"#454849",4)+R(49,461,80,38,"#778086",5)+R(141,461,81,38,"#626b70",5)+R(35,505,204,129,"#313d46",4)+P("M35 530Q140 544 239 528M35 595Q120 580 239 597","none","#4a5359",2)+R(45,634,14,19,"#101518")+R(211,634,14,19,"#101518");
 const door=(x,closed=true)=>R(x,154,154,496,"#0a0f12",2)+R(x+8,162,138,480,closed?"#2a3032":"#090d10")+ (closed?R(x+18,176,118,191,"#333b3c")+R(x+18,377,118,248,"#242a2d")+E(x+125,436,5,6,"#777d79"):P(`M${x+13} 162H${x+40}V642H${x+13}Z`,"#22282b"));
 const hall=wall(5)+door(42)+door(385)+door(211,false)+R(0,401,576,3,"#151c20")+R(244,58,88,10,"#829096")+P("M244 69H332L410 640H165Z","#a1b7bd0b");
 const slots={left:{x:157,y:478,scale:1.15},center:{x:288,y:478,scale:1.15},right:{x:425,y:478,scale:1.15}};
 const set=(id,b,props=[],edgeAccess=[])=>{const asset="set_"+id;put(asset,576,1024,b);lib.sets[id]={background:asset,slots:Object.fromEntries(Object.entries(slots).map(([k,v])=>[k,{...v}])),focus:{center:[288,512,1.2],closet:[439,428,1.3]},props,lights:[],edgeAccess};};
 set("horror_bedroom",wall(3)+window+bed+cabinet);
 set("horror_hall",hall,[],["left","right"]);
 // Wardrobe opening stays on a flat frontal plane; only the door surface moves.
 const open=R(345,195,190,455,"#111618")+R(354,204,172,438,"#090e11")+R(366,288,148,5,"#454849")+P("M368 298V580M382 298L399 317V588M486 298L464 317V570","none","#252c2f",5)+R(360,604,160,6,"#343b3e");
 put("prop_horror_closet_panel",172,438,R(0,0,172,438,"#22292b")+R(7,9,158,420,"#343b3b")+R(17,22,138,394,"#242b2e")+E(30,354,5,8,"#858b88"));
 set("horror_closet",wall(3)+window+bed+open);
 return lib;
}
export {horrorStages};
