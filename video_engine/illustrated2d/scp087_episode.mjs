import {projector,pointsPath} from './set_perspective.mjs';

const svg=(w,h,body)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w*2}" height="${h*2}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
const rgba=c=>c.length===9?[`#${c.slice(1,7)}`,parseInt(c.slice(7),16)/255]:[c,1];
const shape=(path,fill,stroke='none',width=1)=>{
 const [color,a]=rgba(fill),[edge,e]=rgba(stroke);
 return `<path d="${path}" fill="${color}" fill-opacity="${a}" stroke="${edge}" stroke-opacity="${e}" stroke-width="${width}" stroke-linejoin="round"/>`;
};
const rect=(x,y,w,h,c)=>shape(`M${x} ${y}h${w}v${h}h${-w}Z`,c);
const STEP_COUNT=13;
const depth=1.88,tread=.315,rise=.246,w=1.03;
function stairwell(i){
 const view={x:i===1?254:i===2?315:288,y:219,focal:605,eye:2.44},p=projector(view),side=i===1?-1:1;
 const plane=(a,c,s='none',n=1)=>shape(pointsPath(a.map(p),true),c,s,n);
 const wire=(a,c,n=1)=>shape(pointsPath(a.map(p)),'none',c,n);
 const ground=(j=-1)=>-rise*Math.max(0,j);
 const point=(j,x)=>[x,ground(j),depth+j*tread];
 const slot=(j,x)=>{const [px,gy]=p(point(j,x));const scale=Math.min(2.02,view.focal/(depth+j*tread)*1.73/230);return {x:px,y:gy-208*scale,groundY:gy,scale};};
 const projectedDoor=p([0,ground(STEP_COUNT)+1.1,6.45]);
 const presets=[
  {left:'#333938',right:'#242b30',tread:'#3c423f',key:'#64665a',palette:'#202724'},
  {left:'#292d2e',right:'#192429',tread:'#343a38',key:'#515a53',palette:'#151e24'},
  {left:'#292d30',right:'#202a30',tread:'#424943',key:'#616c66',palette:'#152025'}
 ];
 const tone=presets[i];
 let image=`<defs>
 <linearGradient id="l" x2="100%" y2="22%"><stop offset="0" stop-color="${tone.left}"/><stop offset="1" stop-color="#10191c"/></linearGradient>
 <linearGradient id="r" x2="76%" y2="92%"><stop offset="0" stop-color="#11181a"/><stop offset=".75" stop-color="${tone.right}"/><stop offset="1" stop-color="#26312e"/></linearGradient>
 <radialGradient id="b"><stop offset="0" stop-color="#394541"/><stop offset="1" stop-color="#101518"/></radialGradient>
 <radialGradient id="torch"><stop offset="0" stop-color="#a5b4a5" stop-opacity=".25"/><stop offset=".47" stop-color="#667e7c" stop-opacity=".16"/><stop offset="1" stop-color="#475956" stop-opacity="0"/></radialGradient>
 </defs>`+rect(0,0,576,1024,'url(#b)');
 // Switchback landing, deep retaining wall and the darker second flight beyond the turn.
 image+=plane([[-w,ground(STEP_COUNT),5.99],[w,ground(STEP_COUNT),5.99],[w,ground(STEP_COUNT),7.54],[-w,ground(STEP_COUNT),7.54]],'#293132','#10181d',2)
 +plane([[-w,ground(STEP_COUNT),7.54],[w,ground(STEP_COUNT),7.54],[w,3,7.54],[-w,3,7.54]],tone.palette)
 +plane([[side*.10,-3.3,7.48],[side*.93,-3.3,7.48],[side*.93,-.64,7.48],[side*.10,-.64,7.48]],'#0a1116','#414a44',2)
 +wire([[-w,-3.24,7.5],[w,-3.24,7.5]],'#75807950',2)
 +wire([[side*.12,-3.23,7.5],[side*.91,-3.23,7.5]],'#809a974f',1.3);
 for(const dir of [-1,1]){
  image+=plane([[dir*w,ground(STEP_COUNT),6.1],[dir*w,ground(STEP_COUNT),7.65],[dir*w,2.85,7.65],[dir*w,2.85,.68],[dir*w,0,.68]],dir<0?'url(#l)':'url(#r)');
  for(let k=0;k<9;k++){
   const z=1.4+k*.74,low=ground(Math.min(13,Math.round((z-depth)/tread)));
   image+=wire([[dir*w,low,z],[dir*w,2.7,z]],dir<0?'#99a19019':'#65736d1d',1.1);
  }
  for(let k=0;k<16;k++){
   const z=1.16+k*.37,low=ground(Math.min(STEP_COUNT,Math.round((z-depth)/tread)));
   image+=plane([[dir*w,low+1.27+(k%3)*.10,z],[dir*w,low+1.32+(k%3)*.10,z+.28],
    [dir*w,low+1.65+(k%3)*.14,z+.25],[dir*w,low+1.88,z+.09]],k%2?'#8b8f7520':'#111b2030');
  }
  for(const y of [.13,1.24])image+=wire([[dir*w,ground(STEP_COUNT)+y,6],[dir*w,y,depth],[dir*w,y,.9]],'#7380793b',y>.6?1.45:2);
 }
 for(let j=STEP_COUNT-1;j>=0;j--){
  const k=j+1,nearL=point(j,-w),nearR=point(j,w),farL=[-w,ground(j),depth+k*tread],farR=[w,ground(j),depth+k*tread];
  image+=plane([farL,farR,point(k,w),point(k,-w)],j%2?'#171e20':'#1b2326')
   +plane([nearL,nearR,farR,farL],j%3===0?tone.tread:'#353c3b','#212728',1)
   +wire([nearL,nearR],j<3?'#95938470':tone.key,Math.max(.65,2.2-j*.13));
  for(let k=0;k<21;k++){
   const x=-.97+((k*71+j*53)%181)/92,z=depth+j*tread+.03+((k*43+j*11)%25)/100;
   image+=wire([[x,ground(j)+.004,z],[x+.02+(k%5)*.014,ground(j)+.004,z+.006]],k%2?'#a0a18f3f':'#171f22a0',.68);
  }
  if(j%2===0){
   const a=[-.68,ground(j)+.002,depth+j*tread+.08],b=[.67,ground(j)+.002,depth+j*tread+.14];
   image+=wire([a,b],'#202a2960',.76);
  }
 }
 for(const dir of [-1,1]){
  const x=dir*.87,rungs=[0,3,6,9,12,13].map(j=>[x,ground(j)+.91,depth+j*tread]);
  image+=wire(rungs,'#11181c',9.4)+wire(rungs.map(([a,b,c])=>[a,b+.013,c]),'#69776b9c',2.3);
  for(const [a,b,c] of rungs)image+=wire([[a,b-.91,c],[a,b,c]],'#2b3434',3.8);
 }
 image+=`<g transform="translate(${view.x} 736) scale(${i===0?258:215} 247)"><circle cx="0" cy="0" r="1" fill="url(#torch)"/></g>`;
 for(let j=0;j<440;j++){
  const x=(53+j*131.7)%576,y=(37+j*76.67)%1024;
  image+=rect(x,y,.5+j%3*.39,.55,j%2===0?'#a7a99b26':'#090e122e');
 }
 return {image,slot,face:[projectedDoor[0]-10,projectedDoor[1]+11],focus:{landing:[projectedDoor[0],746,1.54],stairs:[view.x,642,1.12],turn:[projectedDoor[0]+side*36,709,1.45],empty:[view.x,572,1.08]}};
}


const campus=`<defs>
 <linearGradient id="wall"><stop offset="0" stop-color="#201d1a"/><stop offset=".57" stop-color="#676056"/><stop offset="1" stop-color="#292e30"/></linearGradient>

 <linearGradient id="floor" x2="0" y2="1"><stop offset="0" stop-color="#333c3b"/><stop offset="1" stop-color="#1d2323"/></linearGradient>

 </defs>
 <path fill="url(#wall)" d="M0 0H576V745L0 933Z"/><path fill="url(#floor)" d="M0 933L576 745V1024H0Z"/>
 <path d="M0 875L576 718V744L0 932Z" fill="#343730"/><path d="M0 270L576 352M0 477L576 490M0 651L576 599" fill="none" stroke="#221f1c" stroke-opacity=".38" stroke-width="2"/>
 <path d="M261 280L438 319V790L261 844Z" fill="#151d20" stroke="#222d2d" stroke-width="20"/>
 <path d="M283 311L417 341V773L283 814Z" fill="#141b1e"/><path d="M296 766L402 732M293 782L406 746M289 799L413 761" fill="none" stroke="#48534c" stroke-width="2"/>
 <path d="M75 699L96 696V732L75 738Z" fill="#393a32"/><path d="M80 716L90 714" stroke="#868273" stroke-width="3"/>
 <path d="M0 157L164 190L174 211L0 187Z" fill="#bcb198"/>
 <path d="M0 972L576 777M159 1024L576 838M424 1024L576 923" stroke="#808074" stroke-opacity=".27"/>
 <path d="M31 911L152 877L210 888L94 931ZM296 844L396 812L492 828L394 866Z" fill="#141a1b" opacity=".32"/>`;
const doorPanel=`<defs><linearGradient id="steel" x2="100%" y2="100%"><stop offset="0" stop-color="#6b7065"/><stop offset=".72" stop-color="#49534e"/><stop offset="1" stop-color="#273133"/></linearGradient></defs><g transform="translate(-261 -280)">
 <path d="M273 294L428 328V781L273 831Z" fill="url(#steel)" stroke="#70736a" stroke-width="3"/>
 <path d="M283 309L419 338V773L283 815Z" fill="none" stroke="#8b8a77" stroke-opacity=".43" stroke-width="2"/>
 <path d="M276 365L268 367V392L276 389ZM276 676L268 679V706L276 702Z" fill="#a9a18b"/>
 <path d="M398 568L421 566V603L398 607Z" fill="#262e2e"/><path d="M402 584L419 581" stroke="#a6a08a" stroke-width="5" stroke-linecap="round"/>
 <path d="M315 375L389 385V411L315 404Z" fill="#9c957e"/><path d="M324 388L380 394" stroke="#484538" stroke-width="3" stroke-dasharray="8 2 4 3"/>
</g>`;
function landingArt(){
 const treads=[178,322].map(x=>Array.from({length:STEP_COUNT},(_,i)=>{
  const y=398+i*35;
  return `<path d="M${x} ${y}h76v34h-76Z" fill="${i%3===0?'#424844':'#333a38'}" stroke="#182122"/><path d="M${x+2} ${y+2}h72" stroke="#7c8272" stroke-opacity=".59"/>`;
 }).join('')).join('');
 return `<defs><radialGradient id="vault"><stop offset="0" stop-color="#4c554e"/><stop offset=".7" stop-color="#252d2d"/><stop offset="1" stop-color="#11191d"/></radialGradient></defs>
 <rect width="576" height="1024" fill="#131b1e"/>
 <path d="M139 923V395C139 194 437 194 437 395V923Z" fill="url(#vault)" stroke="#5f6860" stroke-width="5"/>
 <path d="M157 924V397C157 226 419 226 419 397V924" fill="none" stroke="#151c1f" stroke-width="19"/>
 <path d="M169 397C169 242 407 242 407 397M178 398H398M180 369H396M194 333H382" fill="none" stroke="#899084" stroke-opacity=".37" stroke-width="2"/>
 ${treads}<path d="M276 856V397Q288 381 300 397V856" fill="#10191c" stroke="#616961" stroke-width="8"/>
 <path d="M280 861V397M297 861V397" stroke="#2e3a39" stroke-width="2"/>`;
}
const cameraArt=`<defs><linearGradient id="case"><stop offset="0" stop-color="#54564b"/><stop offset=".35" stop-color="#1b242a"/><stop offset="1" stop-color="#10181b"/></linearGradient>
 <radialGradient id="lens"><stop offset="0" stop-color="#55716e"/><stop offset=".38" stop-color="#253940"/><stop offset="1" stop-color="#101518"/></radialGradient></defs>
 <path d="M4 17L18 5H59L70 13V39L61 49H11L4 39Z" stroke="#68716a" stroke-width="2" fill="url(#case)"/>
 <path d="M12 20H37V40H12Z" fill="#607b73" stroke="#101817" stroke-width="3"/><path d="M16 34L23 28L34 34" fill="none" stroke="#a8bcaa"/><circle cx="52" cy="25" r="15" fill="url(#lens)" stroke="#788780" stroke-width="3"/><circle cx="49" cy="21" r="4" fill="#76938a" opacity=".63"/><circle cx="16" cy="12" r="2" fill="#c76e57"/>`;
const lampArt=`<defs><linearGradient id="case"><stop offset="0" stop-color="#6b624d"/><stop offset=".4" stop-color="#383a36"/><stop offset="1" stop-color="#131a1b"/></linearGradient></defs><g transform="rotate(180 31 31)">
 <path d="M10 27V15Q10 6 20 6H42Q51 6 51 15V27H43V17Q43 13 39 13H23Q18 13 18 19V27Z" fill="url(#case)" stroke="#898170" stroke-width="2"/>
 <path d="M6 26H56L60 59H1Z" fill="url(#case)" stroke="#736c59" stroke-width="2"/><path d="M7 28H55L57 52H4Z" fill="#c0c8a6" stroke="#272f2e" stroke-width="4"/>
 <path d="M11 33H51M9 39H53M8 45H55" stroke="#747866" stroke-width="2"/></g>`;
const silhouette=`<defs><radialGradient id="beam"><stop offset="0" stop-color="#d0d7ab" stop-opacity=".5"/><stop offset="1" stop-color="#d0d7ab" stop-opacity="0"/></radialGradient></defs>
 <path d="M41 48L4 105Q45 131 82 104L56 47Z" fill="url(#beam)"/><ellipse cx="45" cy="48" rx="28" ry="20" fill="#11191a" opacity=".57"/>
 <path d="M22 46Q27 23 44 25Q62 22 68 44L65 62Q50 73 26 63Z" fill="#756951" stroke="#aba084" stroke-width="2"/>
 <path d="M31 50H58L57 65H32Z" fill="#3b4038" stroke="#a19577" stroke-width="2"/><ellipse cx="45" cy="35" rx="12" ry="13" fill="#9f8769"/>
 <path d="M33 30Q45 17 56 29L56 37H34Z" fill="#2c2d2c"/><path d="M28 35H35M56 35H62" stroke="#1a2222" stroke-width="5"/>
 <path d="M57 48L67 45" stroke="#dbd5a9" stroke-width="6"/>`;
const light={key:"#aebcac",fill:"#131822",strength:.24,ambient:.075,direction:-1,shadowStrength:.24};
const faceKey='scp087_pale_face';
const props=[
 {id:'survey_camera',asset:'scp087_camcorder',holder:'a',side:'left',w:46,h:35,angle:-13,gripAnchor:[-.30,.12],gripOverlay:true},
 {id:'floodlamp',asset:'scp087_floodlamp',holder:'a',side:'right',w:43,h:45,angle:155,gripAnchor:[0,.30],gripOverlay:true}
];
const actor=(spec={})=>({id:'a',slot:'center',expression:'doubt',action:'look',view:'threeQuarter',facing:1,adultAnatomy:true,leftGrip:'grip',rightGrip:'grip',...spec});
const cry=(frame)=>({type:'distant_cry',frame,gain:.82,pan:-.1,source:'stairwell_below'});
const torch=(aim,reach=440)=>({
 kind:'flashlight_search',sourceProp:'floodlamp',radius:145,aim,reach,level:[[0,.83],[1,.83]]
});
const keys=(values,n)=>values.map((v,i)=>({f:Math.round((n-1)*i/(values.length-1)),v}));
const cut=(n,specs)=>{
 let used=0;
 return specs.map(([portion,focus,role,opts={}],i)=>{
  const frames=i===specs.length-1?n-used:Math.round(n*portion);
  used+=frames;
  return {frames,focus,role,movement:'hold',...opts};
 });
};
function registerStages(stages){
 const install=(id,w,h,body)=>{
  stages.assets[id]='art/'+id+'.svg';
  stages.files[id+'.svg']=svg(w,h,body);
 };
 const sets={};
 for(const [i,id] of ['upper','lower','end'].entries()){
  const set=stairwell(i),key='scp087_'+id;
  install(key,576,1024,set.image);
  stages.sets[key]={background:key,props:[],lights:[],focus:set.focus,slots:{center:set.slot(1,-.49),mid:set.slot(5,-.38)}};
  sets[key]=set;
 }
 install('scp087_campus',576,1024,campus);
 install('scp087_steel_door',177,564,doorPanel);
 install('scp087_landing',576,1024,landingArt());
 install('scp087_overhead_explorer',88,123,silhouette);
 install('scp087_camcorder',74,54,cameraArt);
 install('scp087_floodlamp',62,62,lampArt);
 stages.sets.scp087_campus={background:'scp087_campus',props:[],lights:[],
  focus:{door:[326,565,1.17],gear:[224,626,1.95]},
  slots:{center:{x:203,y:480,groundY:847,scale:1.69}}};
 stages.sets.scp087_landing={background:'scp087_landing',props:[],lights:[],focus:{turn:[288,546,1.12]},slots:{}};
install(faceKey,126,174,`<defs>
 <radialGradient id="skin" cx="39%" cy="28%" r="71%"><stop offset="0" stop-color="#c4c9b4"/><stop offset=".53" stop-color="#a0ab9d"/><stop offset=".83" stop-color="#667976"/><stop offset="1" stop-color="#1f3136" stop-opacity=".84"/></radialGradient>
 
 </defs><path d="M20 47Q23 14 54 8C80 6 106 26 108 56L106 94Q104 128 83 148Q68 164 49 154Q18 137 15 103Q9 78 20 47Z" fill="url(#skin)"/>
 <path d="M20 68Q39 48 58 63L54 80Q35 88 23 79ZM65 63Q83 48 103 64L100 78Q81 83 65 76Z" fill="#365056" opacity=".37"/><path d="M23 74Q39 84 54 71M65 72Q82 78 99 68" stroke="#31484b" stroke-opacity=".46" fill="none" stroke-width="4"/>
 <path d="M25 72Q38 58 53 67Q48 75 26 76ZM64 68Q76 57 96 66Q82 75 65 74Z" fill="#afb8a5" opacity=".87"/>
 <path d="M25 71Q37 59 51 65M65 67Q77 59 95 65" fill="none" stroke="#3b5154" stroke-opacity=".78" stroke-width="2.1"/>
 <path d="M56 72Q62 87 54 112Q61 116 67 107M27 108Q36 139 57 146" fill="none" stroke="#697f7a" stroke-opacity=".44" stroke-width="2.4"/>`);
 return sets;
}

function buildScp087Episode(input,stages){
 if(input.lines?.length!==8||input.lines.some(row=>!Number.isInteger(row.frames)||row.frames<48))throw Error('SCP-087 needs eight timed narration lines');
 const sets=registerStages(stages);
 const [n0,n1,n2,n3,n4,n5,n6,n7]=input.lines.map(row=>row.frames);
 const step=(stage,n,from,to,{up=false,run=false}={})=>{
  const points=Array.from({length:9},(_,i)=>sets[stage].slot(from+(to-from)*i/8,-.48+Math.sin(i*.32)*.12));
  const tracks=Object.fromEntries(['x','y','scale'].map(key=>[key,keys(points.map(point=>point[key]),n)]));
  return actor({action:up?'stairs_up':'stairs_down',view:up?'threeQuarter':'back',expression:'fear',
   actionSpeed:run?1.81:.95,tracks,frontFacing:false});
 };
 const beat=(stage,frames,opts)=>({stage,frames,audio:{mood:'tension',surface:'concrete',ambience:'horror_hall',ambientGain:.53},
  lighting:light,...opts});
 const pov={pointOfView:'a'};
 const follow={follow:true};
 const facePoint=sets.scp087_end.face;
 const [fx,fy]=facePoint;
 const entity=(n,first=0,jerk=null)=>({
  id:'pale_face',type:'image',asset:faceKey,lightReveal:true,x:fx-52,y:fy-85,w:104,h:143,from:first,to:n-1,depth:-1,
  ...(jerk===null?{}:{tracks:{
   y:[{f:0,v:fy-85},{f:jerk,v:fy-85},{f:jerk+5,v:fy-115},{f:jerk+13,v:fy-114}],
   x:[{f:0,v:fx-52},{f:jerk,v:fx-52},{f:jerk+5,v:fx-70}],
   w:[{f:0,v:104},{f:jerk,v:104},{f:jerk+5,v:140}],
   h:[{f:0,v:143},{f:jerk,v:143},{f:jerk+5,v:193}]
  }})
 });
 const landingRoute=[[217,778,176],[217,545,180],[221,399,192],[245,353,247],[288,336,270],[336,354,315],[359,408,358],[360,540,360]];
 const landingFrames=Math.round(n2*.56),stairsFrames=n2-landingFrames;
 const ascentFrames=Math.round(n6*.77),scareFrames=n6-ascentFrames;
 const jerk=Math.max(3,Math.round(scareFrames*.23));
 const lastCry=Math.max(0,Math.round(ascentFrames*.24));
 const closedDoor={id:'steel_door',type:'image',asset:'scp087_steel_door',x:261,y:280,w:177,h:564,depth:-3};
 const openDoor={...closedDoor,w:38};
 const hallFrames=Math.round(n1*.29),beamFrames=n1-hallFrames;
 const gearFrames=Math.round(n0*.40),doorFrames=n0-gearFrames;
 const beats=[
  beat('scp087_campus',gearFrames,{location:'campus',actors:[actor({leftHand:[-33,84],rightHand:[36,98],lookAt:[350,580]})],props,
   effects:[closedDoor],lighting:{...light,key:'#c8b590',ambient:.17},
   shots:[{frames:gearFrames,focus:'gear',role:'exploration_kit'}]}),
  beat('scp087_campus',doorFrames,{location:'campus_entry',actors:[actor({view:'back',action:'walk',tracks:{
   x:keys([204,238,293,347],doorFrames),y:keys([480,470,452,437],doorFrames),scale:keys([1.69,1.63,1.55,1.46],doorFrames)
  }})],props,effects:[{...closedDoor,tracks:{w:keys([177,177,40,38],doorFrames)}}],
   sounds:[{type:'latch',frame:Math.round(doorFrames*.30),gain:.70,source:'steel_door'},{type:'door',frame:Math.round(doorFrames*.43),gain:.63,source:'steel_door'}],
   lighting:{...light,key:'#c8b590',ambient:.17},
   shots:[{frames:doorFrames,focus:'door',role:'campus_service_door'}]}),
  beat('scp087_upper',beamFrames,{location:'first_flight',actors:[actor({view:'back',rightHand:[38,85],lookAt:[300,747]})],props,
   practicalMotion:torch([[0,[288,701]],[.60,[300,746]],[1,[290,759]]],305),
   sounds:[{type:'switch',frame:Math.round(beamFrames*.10),source:'floodlamp',gain:.73}],
   shots:cut(beamFrames,[[.38,'a','floodlamp_in_hand',{...follow,framing:'gesture'}],[0,'stairs','beam_stops_short',pov]])}),
  beat('scp087_campus',hallFrames,{location:'hallway_comparison',actors:[actor({view:'back',rightHand:[38,74]})],props,effects:[closedDoor],
   lighting:{...light,ambient:.10},
   practicalMotion:torch([[0,[432,412]],[1,[362,424]]],650),
   shots:[{frames:hallFrames,focus:'door',role:'same_lamp_lights_hallway',...pov}]}),
  beat('scp087_upper',stairsFrames,{location:'first_flight',actors:[step('scp087_upper',stairsFrames,0,10)],props,
   practicalMotion:torch([[0,[288,730]],[1,[282,815]]],337),
   shots:[{frames:stairsFrames,focus:'a',role:'thirteen_steps',framing:'full',...follow}]}),
  beat('scp087_landing',landingFrames,{location:'curved_landing',depthSettings:{shadows:false},effects:[{
   id:'overhead_explorer',type:'image',asset:'scp087_overhead_explorer',w:53,h:74,depth:1,
   tracks:{x:keys(landingRoute.map(p=>p[0]-26),landingFrames),y:keys(landingRoute.map(p=>p[1]-27),landingFrames),
    angle:keys(landingRoute.map(p=>p[2]),landingFrames)}
  }],sounds:[cry(Math.round(landingFrames*.50))],
   shots:[{frames:landingFrames,focus:'turn',role:'semicircular_switchback'}]}),
  beat('scp087_lower',n3,{location:'deep_flights',actors:[step('scp087_lower',n3,1,9)],props,
   practicalMotion:torch([[0,[312,741]],[1,[305,830]]],365),sounds:[cry(Math.round(n3*.20)),cry(Math.round(n3*.68))],
   shots:cut(n3,[[.34,'a','further_descent',{...follow,framing:'full'}],[.34,'turn','same_distant_cry',pov],[0,'landing','fifty_flights',{...pov,movement:'push'}]])}),
  beat('scp087_end',n4,{location:'lowest_seen_flight',actors:[actor({slot:'mid',lookAt:facePoint,expression:'fear'})],props,
   practicalMotion:torch([[0,[fx-192,fy-88]],[.32,[fx,fy-20]],[1,[fx,fy-20]]],510),
   effects:[entity(n4,Math.round(n4*.22))],
   shots:cut(n4,[[.22,'a','examines_darkness',{...follow,framing:'portrait'}],[.25,'landing','lamp_reveals_face',{...pov,movement:'push'}],[0,'face','missing_features',pov]])}),
  beat('scp087_end',n5,{location:'lowest_seen_flight',actors:[actor({slot:'mid',lookAt:facePoint,expression:'shock'})],props,
   practicalMotion:torch([[0,[fx,fy-20]],[1,[fx+3,fy-19]]],510),effects:[entity(n5)],
   sounds:[cry(Math.round(n5*.35))],
   shots:cut(n5,[[.72,'face','face_stays_still',pov],[0,'face','cry_beyond_face',{...pov,movement:'push'}]])}),
  beat('scp087_end',scareFrames,{location:'lowest_seen_flight',actors:[actor({slot:'mid',lookAt:facePoint,expression:'shock'})],props,
   practicalMotion:torch([[0,[fx,fy-20]],[.38,[fx,fy-23]],[1,[fx+225,fy+83]]],510),
   effects:[entity(scareFrames,0,jerk)],
   sounds:[{type:'tension_hit',frame:jerk+3,gain:.64,source:'face_motion'}],
   shots:[{frames:scareFrames,focus:'face',role:'face_lunges',...pov}]}),
  beat('scp087_upper',ascentFrames,{location:'upper_return',actors:[step('scp087_upper',ascentFrames,10,.4,{up:true,run:true})],props,
   practicalMotion:torch([[0,[313,760]],[1,[164,445]]],305),sounds:[{...cry(lastCry),durationFrames:Math.min(60,Math.round(ascentFrames*.34))}],
   shots:cut(ascentFrames,[[.71,'a','flee_upstairs',{...follow,framing:'full'}],[0,'stairs','cry_stops_last_flight',{...pov,movement:'pull'}]])}),
  beat('scp087_campus',n7,{location:'campus_return',actors:[actor({action:'lie_down',view:'threeQuarter',expression:'shock',actionSpeed:1.42,
   tracks:{x:keys([313,278,257],n7),y:keys([440,466,487],n7)}})],props,effects:[openDoor],
   sounds:[{type:'soft_impact',frame:Math.round(n7*.17),source:'floor',gain:.82}],
   lighting:{...light,key:'#c8b590',ambient:.17},
   shots:cut(n7,[[.64,'a','collapse_at_exit',{...follow,framing:'full'}],[0,'door','no_face_at_exit',{...pov,movement:'pull'}]])})
 ];
 stages.sets.scp087_end.focus.face=[fx,fy-13,2.45];
 return {id:input.id,visualStyle:'noir',cast:{a:'field_explorer'},beats};
}
export {buildScp087Episode};
