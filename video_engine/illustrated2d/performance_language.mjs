import {depthStrip,materialPlane} from './set_perspective.mjs';
function gesturePose(a,f){
 const action=a.action||"idle",t=Math.max(0,(f-(a.actionStart??0))/30),speed=a.actionSpeed??1;
 const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 const idle={leftHand:[-44,118],rightHand:[44,118],headTilt:0};
 const targets={shrug:{leftHand:[-78,54],rightHand:[78,54],headTilt:-6},celebrate:{leftHand:[-58,-2],rightHand:[58,-2],headTilt:-4,expression:"smile"},despair:{leftHand:[-21,14],rightHand:[21,14],headTilt:12,expression:"sad"},drink:{rightHand:[19,18],headTilt:-7},wave:{rightHand:[56,10]},radio:{rightHand:[22,38],headTilt:5},drive:{leftHand:[-26,78],rightHand:[26,78],headTilt:0,seated:true},wait:a.seated||a.seat?{leftHand:[-26,111],rightHand:[26,111],headTilt:7,seated:true}:{leftHand:[-43,117],rightHand:[43,117],headTilt:2}};
 const goal=targets[action];if(!goal)return null;
 const p={...a},ramp=ease(t*3*speed),release=Number.isFinite(a.actionDuration)?ease(Math.max(0,a.actionDuration-t)*4):1,k=ramp*release;
 for(const [key,def] of Object.entries(idle)){if(a[key]!==undefined)continue;const end=goal[key]??def;p[key]=Array.isArray(end)?def.map((x,i)=>x+(end[i]-x)*k):def+(end-def)*k;}
 if(action==="wave"&&a.rightHand===undefined)p.rightHand=[p.rightHand[0]+Math.sin(t*10)*9*k,p.rightHand[1]];
 if(action==="radio"&&a.talk===undefined)p.talk=.2+.65*Math.abs(Math.sin(t*11));
 if(goal.expression&&a.expression===undefined)p.expression=goal.expression;
 if(goal.seated&&a.seated!==false)p.seated=true;
 return p;
}

function transportStages(lib){
 const R=(x,y,w,h,c,rx=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${c}"/>`;
 const P=(d,c,stroke="none",sw=1)=>`<path d="${d}" fill="${c}" stroke="${stroke}" stroke-width="${sw}"/>`;
 const E=(x,y,rx,ry,c)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"/>`;
 const put=(id,w,h,b)=>{lib.assets[id]="art/"+id+".svg";lib.files[id+".svg"]=`<svg xmlns="http://www.w3.org/2000/svg" width="${w*2}" height="${h*2}" viewBox="0 0 ${w} ${h}">${b}</svg>`};
 const skyline=(night)=>R(0,0,576,1024,night?"#314d63":"#b5d8dc")+Array.from({length:8},(_,i)=>{const h=135+i%3*40,x=i*79-24;return R(x,385-h,72,h,night?"#536572":"#a3b8b9")+Array.from({length:6},(_,j)=>R(x+9+j%3*21,395-h+Math.floor(j/3)*42,13,25,night?(j%2?"#dfba77":"#334d60"):"#d5e2e0")).join("")}).join("")+R(0,385,576,639,night?"#59626b":"#c0b9a8")+P("M0 725H576V1024H0Z",night?"#3e454e":"#7a8586")+materialPlane(P,{seam:727,material:"asphalt",vanish:392,ink:"#26364160"})+P("M0 752H576","none","#e0d5b7",6)+P("M0 953H576","none","#e0d5b7",6)
  +depthStrip(P,{far:[[135,670],[209,670]],near:[[-90,1024],[43,1024]],fill:night?"#49565d":"#8f9997",edge:"#c4bb9d91",joint:"#45515680",rows:7});
 put("set_city_day",576,1024,skyline(false));put("set_city_night",576,1024,skyline(true));
 const bus=R(12,21,340,131,"#3e7c83",14)+R(21,29,322,70,"#cad9d7",6)+Array.from({length:5},(_,i)=>R(31+i*58,37,49,53,"#496871",4)).join("")+R(14,108,336,15,"#e4cda3")+R(296,30,44,119,"#43636b",5)+R(305,38,26,48,"#9dc2c4",4)+E(77,151,23,23,"#28333a")+E(77,151,11,11,"#a5b0b0")+E(282,151,23,23,"#28333a")+E(282,151,11,11,"#a5b0b0")+R(338,110,12,13,"#f6dd9c",3);
 put("prop_bus",365,185,bus);
 put("set_bus_interior",576,1024,R(0,0,576,1024,"#6b9398")+R(0,76,576,80,"#c1d4cd")+P("M0 164H576V512H0Z","#abc7c7")+Array.from({length:3},(_,i)=>R(28+i*190,173,160,310,"#476e7d",8)+R(37+i*190,185,142,285,"#90b5be",5)+P(`M${37+i*190} 425L${179+i*190} 320V470H${37+i*190}Z`,"#7c969c")).join("")+R(0,512,576,130,"#527c83")+P("M0 640H576V1024H0Z","#8e9693")+materialPlane(P,{seam:640,material:"concrete",ink:"#526566b0"})+depthStrip(P,{far:[[213,650],[358,650]],near:[[124,1024],[438,1024]],fill:"#67777a",edge:"#bdc1ab80",joint:"#49565a75"})
  +P("M0 112L138 155H438L576 112M145 160H430","none","#52767a",4)+R(22,159,9,720,"#e0b65d")+R(545,159,9,720,"#e0b65d"));
 put("prop_bus_seat",135,215,R(18,2,100,129,"#315c76",15)+R(24,11,88,108,"#52819a",11)+P("M12 126H122L134 154H1Z","#638fa1","#334e60",2)+R(15,154,9,59,"#444e52")+R(111,154,9,59,"#444e52"));
 put("prop_radio",64,115,R(24,0,7,25,"#35474d",2)+R(5,23,54,90,"#303b42",8)+R(12,31,40,24,"#8eafaa",3)+Array.from({length:4},(_,i)=>R(14,65+i*6,36,2,"#77878b")).join("")+E(31,99,6,6,"#a5b4a8"));
 const slots={left:{x:145,y:450,scale:1.2},center:{x:288,y:450,scale:1.25},right:{x:431,y:450,scale:1.2}};
 for(const key of ["day","night"])lib.sets["city_"+key]={background:"set_city_"+key,slots,focus:{street:[288,590,1.15]},props:[],lights:[]};
 lib.sets.bus_interior={background:"set_bus_interior",slots:{left:{x:147,y:446,scale:1.2},center:{x:288,y:446,scale:1.2},right:{x:429,y:446,scale:1.2}},focus:{window:[288,330,1.4]},props:[["seat_l","prop_bus_seat",65,525,162,258,-1],["seat_r","prop_bus_seat",348,525,162,258,-1]],lights:[]};
 return lib;
}

function objectiveLayers(spec,from,to){
 const items=spec.items||[];if(!items.length||items.length>6)throw Error("Objectives require 1–6 items");
 const layers=[{id:"board",type:"rect",x:0,y:0,w:576,h:1024,color:"#e5d7b6"},{id:"heading",type:"text",x:48,y:132,w:480,font:"bold 36px sans-serif",color:"#39362f",text:String(spec.title||"OBJECTIVES").slice(0,50)}];
 for(const [i,item] of items.entries()){const y=250+i*95,done=item.doneAt===0;layers.push({id:"box-"+i,type:"rect",x:53,y,w:35,h:35,color:"#c4b58f",stroke:"#74664e",lineWidth:2},{id:"goal-"+i,type:"text",x:107,y:y-1,w:418,font:"bold 25px sans-serif",text:String(item.label).slice(0,60),color:"#423c33"});
 if(item.doneAt!==undefined){if(!Number.isInteger(item.doneAt)||item.doneAt<0||from+item.doneAt>to)throw Error("Objective completion out of shot");layers.push({id:"tick-"+i,type:"line",points:[[59,y+17],[68,y+27],[84,y+7]],stroke:"#3b795d",lineWidth:5,from:from+item.doneAt,opacity:1});}}
 return {layers,graphic:true};
}
export {gesturePose,transportStages,objectiveLayers};
