import {pointsPath} from './set_perspective.mjs';

// Screen-space measurements are taken on the closest face. A single vanishing
// point projects every back corner, including feet and the tops of tall pieces.
function volumeCorners({x,ground,width,height,depth,vanishing=[288,355]}){
 const rear=([px,py])=>[px+(vanishing[0]-px)*depth,py+(vanishing[1]-py)*depth];
 const front={left:[x,ground],right:[x+width,ground],topLeft:[x,ground-height],topRight:[x+width,ground-height]};
 const back=Object.fromEntries(Object.entries(front).map(([key,value])=>[key,rear(value)]));
 return {front,back};
}

function roomVolume({P,E},spec){
 const {front:f,back:b}=volumeCorners(spec);
 const [vx]=spec.vanishing??[288,355];
 const {x,width,ground,depth,top,face,side,edge="#948574",ink="#141d22"}=spec;
 const polygon=(p,fill)=>P(pointsPath(p,true),fill,ink,1.25);
 const line=(p,stroke,w)=>P(pointsPath(p),"none",stroke,w);
 const visibleSide=x+width<vx?[f.right,b.right,b.topRight,f.topRight]:
  x>vx?[b.left,f.left,f.topLeft,b.topLeft]:null;
 const shadow=E(x+width*.52,ground-2,width*.62,Math.max(12,(ground-b.left[1])*.35),"url(#contact-shadow)");
 const faces=(visibleSide?polygon(visibleSide,side)+line([visibleSide[1],visibleSide[2]],edge+"5b",1):"")
  +polygon([f.left,f.topLeft,f.topRight,f.right],face)
  +polygon([f.topLeft,b.topLeft,b.topRight,f.topRight],top)
  +line([f.topLeft,f.topRight],edge+"b0",Math.max(.9,depth*6));
 return {art:(spec.shadow===false?"":shadow)+faces,front:f,back:b};
}

function roomFurnishings(shapes){
 const {R,P,E}=shapes,volume=spec=>roomVolume(shapes,{vanishing:[316,366],...spec});
 const bed=()=>{
  const base=volume({x:20,ground:702,width:222,height:97,depth:.35,face:"#293238",side:"#34404a",top:"#53606a"});
  const mattress=volume({x:17,ground:636,width:229,height:45,depth:.36,face:"url(#fabric)",side:"#4b5861",top:"#607079",edge:"#9fa7a0",shadow:false});
  return base.art+mattress.art
   +P("M31 643Q100 655 233 644M41 655Q133 669 220 657","none","#8b9d9f48",1.25)
   +P("M32 611L106 520L263 520L233 611Q141 629 32 611Z","#4b5a65")
   +P("M42 606L110 522L259 522M56 613Q153 626 226 613","none","#a4aaaa69",1.15)
   +P("M54 612Q57 621 45 635M199 620Q200 629 209 639","none","#202c355c",2)
   +R(32,687,14,16,"#151c24",1)+R(222,687,12,16,"#151c24",1);
 };
 const sofa=()=>{
  const body=volume({x:26,ground:697,width:269,height:113,depth:.17,face:"url(#fabric)",side:"#344652",top:"#5c6b6c",edge:"#a1a79c"});
  return body.art+P("M45 584L91 544H242L275 583Q165 602 45 584Z","#546771","#283740",1.5)
   +P("M57 579Q169 590 268 579M129 584L145 549M207 586L201 549","none","#a9b8af66",1.5)
   +P("M31 552L72 507L84 518L61 599L37 622ZM265 590L247 516L264 504L297 551L295 635L268 632Z","#4d5a60","#1f292e",1.5)
   +P("M64 626Q160 641 263 625M59 676Q155 686 267 673","none","#9ca8a452",1.3)
   +R(47,686,12,11,"#1e2122",1)+R(267,686,11,11,"#1e2122",1);
 };
 const worktop=()=>{
  const counter=volume({x:11,ground:683,width:549,height:174,depth:.22,face:"url(#wood)",side:"#293238",top:"url(#steel)",edge:"#b0b0a0"});
  return counter.art+P("M18 535H552M18 654H552","none","#121b2175",4)
   +P("M174 535V670M350 535V670M556 529H17","none","#1a2127b0",2)
   +R(389,551,139,80,"#242f34",2)+R(401,568,115,50,"url(#glass)",3)+R(406,556,102,5,"#959a90",2)
   +P("M31 546H155M196 546H331M26 665H539","none","#9c98814a",1.3)
   +P("M97 492L115 473H170L160 493L137 499Z","#2d3a41","#191f21",2)
   +P("M104 491L119 478H164","none","#aab1ad83",1.25);
 };
 const desk=()=>{
  const top=volume({x:194,ground:709,width:362,height:116,depth:.36,face:"url(#wood)",side:"#252b2c",top:"#69645a",edge:"#b9a283"});
  // Return panels and a recessed footwell remain behind the front legs.
  return top.art+P("M219 620H532V704H219Z","#252827")
   +P("M219 620H532L505 651H246Z","#353530")
   +R(205,611,14,98,"#484239")+R(532,610,13,99,"#3b3731")
   +P("M223 615H529","none","#ad9c756f",1.15)
   +P("M258 581L305 562L352 568L314 593Z","#ad9e82","#433b30",1.25)
   +P("M273 580L313 568M281 584L321 574M290 587L328 579","none","#5a5145",.82);
 };
 const vanity=()=>{
  const base=volume({x:303,ground:741,width:248,height:119,depth:.24,face:"#313d43",side:"#273238",top:"url(#ceramic)",edge:"#a7ada4"});
  return base.art+R(324,648,206,63,"#273239",2)+P("M327 646H527M326 711H530","none","#9eaaa146",1)
   +P("M317 728H536M424 650V710","none","#172026",1.6)
   +E(417,611,45,6,"#27343b")+E(417,611,31,3.1,"#15242b");
 };
 return {bed,sofa,worktop,desk,vanity};
}

export {volumeCorners,roomVolume,roomFurnishings};
