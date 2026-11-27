import {depthStrip,materialPlane} from './set_perspective.mjs';
import {objectiveLayers} from './performance_language.mjs';
function simulationLayers(spec,from,to){if(spec.kind==='objectives')return objectiveLayers(spec,from,to);
 const safe=(s)=>String(s??"").slice(0,75);
 const layers=[],add=(l)=>layers.push({depth:2,...l});
 const rect=(id,x,y,w,h,color)=>add({id,type:"rect",x,y,w,h,color});
 const text=(id,value,x,y,size=24,color="#edf1ed",align="left",w=470)=>add({id,type:"text",text:safe(value),x,y,w,font:`bold ${size}px sans-serif`,color,align});
 const palette={blue:["#132b40","#77bdd3","#edf3f5"],warm:["#392b25","#d2a360","#fff0d9"],light:["#dedbd0","#317d70","#26383a"]};
 const [bg,accent,ink]=palette[spec.palette]||palette.blue;
 rect("sim-bg",0,0,576,1024,bg);text("sim-title",spec.title||"SCENARIO",48,140,34,ink);
 if(spec.kind==="inventory"){
  const items=spec.items||[];if(!items.length||items.length>6)throw Error("Inventory requires 1–6 items");
  items.forEach((item,i)=>{const x=48+(i%2)*246,y=225+Math.floor(i/2)*218;rect("tile-"+i,x,y,234,198,"#ffffff15");text("label-"+i,item.label,x+12,y+18,20,ink,"left",210);if(!Number.isFinite(item.count)||item.count<0)throw Error("Invalid inventory count");text("count-"+i,String(item.count),x+12,y+60,48,accent,"left",210);if(item.unit)text("unit-"+i,item.unit,x+12,y+125,18,ink,"left",210);});
 }else if(spec.kind==="diagram"){
  const nodes=spec.nodes||[];if(!nodes.length||nodes.length>8)throw Error("Diagram requires 1–8 nodes");const ids=new Map();nodes.forEach((n,i)=>{if(!n.id||ids.has(n.id))throw Error("Duplicate diagram node");const x=52+(i%2)*246,y=230+Math.floor(i/2)*160;ids.set(n.id,{x:x+110,y:y+55});rect("node-"+i,x,y,220,110,"#ffffff18");text("node-label-"+i,n.label,x+110,y+40,23,ink,"center",200);});
  for(const [i,edge] of (spec.links||[]).entries()){const a=ids.get(edge[0]),b=ids.get(edge[1]);if(!a||!b)throw Error("Unknown diagram node");add({id:"link-"+i,type:"line",points:[[a.x,a.y],[b.x,b.y]],stroke:accent,lineWidth:3,depth:0,tracks:{opacity:[{f:from,v:0},{f:Math.min(to,from+12),v:1}].filter((x,i,a)=>!i||x.f>a[i-1].f)}});}
 }else if(spec.kind==="decision"){
  const options=spec.options||[];if(options.length<2||options.length>4)throw Error("Decision requires 2–4 alternatives");options.forEach((o,i)=>{const y=235+i*145;rect("option-"+i,48,y,480,120,i===spec.selected?accent:"#ffffff16");text("option-label-"+i,o,72,y+36,27,i===spec.selected?bg:ink,"left",432);});
 }else throw Error("Unknown simulation scene "+spec.kind);
 text("fiction-label",spec.footer||"FICTIONAL SCENARIO",48,900,19,ink);
 return {layers,graphic:true};
}

function meterLayers(spec,from,to){const label=String(spec.label||"SCENARIO STATUS").slice(0,32);const start=Number(spec.start??spec.value),end=Number(spec.end??spec.value);if(!Number.isFinite(start)||!Number.isFinite(end)||start<0||start>100||end<0||end>100)throw Error("Meter value must be 0–100");const k=(v,w)=>[{f:from,v},{f:to,v:w}].filter((x,i,a)=>!i||x.f>a[i-1].f);return [
 {id:"meter-panel",type:"rect",x:348,y:70,w:180,h:93,color:"#182630",opacity:.94},
 {id:"meter-label",type:"text",text:label,x:358,y:80,w:160,font:"bold 13px sans-serif",color:"#e9ece9"},
 {id:"meter-track",type:"rect",x:358,y:139,w:160,h:8,color:"#43505b"},
 {id:"meter-fill",type:"rect",x:358,y:139,w:160*start/100,h:8,color:"#70c7a0",tracks:{w:k(160*start/100,160*end/100)}},
 {id:"meter-number",type:"counter",x:358,y:98,w:160,font:"bold 32px sans-serif",color:"#e5f1e9",value:start,suffix:"/100",tracks:{value:k(start,end)}}
 ];}

function marketStage(lib){const svg=(w,h,body)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w*2}" height="${h*2}" viewBox="0 0 ${w} ${h}">${body}</svg>`;const P=(d,c,stroke,sw)=>`<path d="${d}" fill="${c}" stroke="${stroke}" stroke-width="${sw}"/>`;const R=(x,y,w,h,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;let shelves="";const colors=["#c25b55","#e0b34f","#4d8b91","#669a73","#e5dfc7"];for(let row=0;row<5;row++){for(let col=0;col<9;col++){const x=col*32+8,y=row*64+10,h=34+(col+row)%3*5;shelves+=R(x,y,23,h,colors[(row*3+col)%colors.length])+R(x+3,y+11,17,12,"#f2e8d9")+R(x+5,y+15,13,3,"#52616a");}shelves+=R(0,row*64+57,300,7,"#899da0");}const aisle=R(0,0,576,650,"#d5d6d0")+R(0,650,576,374,"#c0c7c2")+R(0,643,576,7,"#aab4af")+R(0,0,576,80,"#e7e9e4")+R(166,105,244,60,"#90a6a5")+R(178,117,220,24,"#497f83")+`<g transform="translate(10 190) scale(.88 1.35)">${shelves}</g><g transform="translate(300 190) scale(.88 1.35)">${shelves}</g>`;const stock=R(0,0,576,1024,"#c5c9c6")+R(0,665,576,359,"#aab4b2")+R(343,240,190,425,"#839395")+Array.from({length:11},(_,i)=>R(348,247+i*37,180,2,"#6b7a80")).join("")+Array.from({length:4},(_,i)=>R(36,170+i*120,260,9,"#c18b4d")+Array.from({length:3},(_,j)=>R(45+j*79,181+i*120,67,92,["#bf976a","#d3b18a","#a88665"][(i+j)%3])+R(65+j*79,189+i*120,24,10,"#e2cba7")).join("")).join("")+R(32,150,9,520,"#677b88")+R(292,150,9,520,"#677b88");const add=(id,w,h,b)=>{lib.files[id+".svg"]=svg(w,h,b);lib.assets[id]="art/"+id+".svg";};add("set_market_aisle",576,1024,aisle+materialPlane(P,{seam:650,material:"tile",ink:"#61757c66"})
 +depthStrip(P,{far:[[253,658],[327,658]],near:[[92,1024],[489,1024]],fill:"#abb9b4",edge:"#60778187",joint:"#778f909a"}));add("set_stockroom",576,1024,stock+materialPlane(P,{seam:669,material:"concrete",ink:"#53666d72"})
 +P("M34 669H318L386 728H13Z","#6076764d","none",1)+P("M343 665L550 659L576 704L350 705Z","#637a7953","none",1));add("prop_product_shelf",300,320,R(0,0,300,320,"#c5cccb")+shelves);add("prop_cart",110,100,`<path d="M8 12H24L40 70H94L105 25H30" fill="#b5c2bf" stroke="#4b6269" stroke-width="4"/><path d="M36 35H100M40 48H98M46 25V70M65 25V70M84 25V70" stroke="#72878a" stroke-width="2"/><circle cx="48" cy="85" r="9" fill="#35464d"/><circle cx="91" cy="85" r="9" fill="#35464d"/>`);add("prop_box",100,90,R(2,5,96,83,"#b98e62")+R(40,5,20,83,"#d9bb92")+R(10,24,30,15,"#e0c9a8"));const slots={left:{x:145,y:438,scale:1.15},center:{x:288,y:431,scale:1.25},right:{x:431,y:438,scale:1.15},rearLeft:{x:228,y:350,scale:.61},rearRight:{x:350,y:350,scale:.61}};lib.sets.market={background:"set_market_aisle",slots,focus:{shelf:[105,427,2.1],center:[288,512,1.3]},props:[["cart","prop_cart",320,690,130,118,1]],lights:[]};lib.sets.stockroom={background:"set_stockroom",slots,focus:{shelf:[170,385,1.8]},props:[["box","prop_box",60,735,130,117,1]],lights:[]};return lib;}
export {simulationLayers,meterLayers,marketStage};
