function expandResources(input,art,stages){
 const spec=input.generated||{},report={characters:[],objects:[],scenarios:[]};
 const idCheck=id=>{if(!/^[a-z][a-z0-9_]{0,63}$/.test(id)||["constructor","prototype","__proto__"].includes(id))throw Error("Invalid generated resource ID: "+id);};
 const color=(x,def)=>{if(x===undefined)return def;if(!/^#[0-9a-f]{6}$/i.test(x))throw Error("Expected hex color");return x;};
 const num=(x,def,min,max)=>{if(x===undefined)return def;if(!Number.isFinite(x)||x<min||x>max)throw Error("Generated dimension outside bounds");return x;};
 const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c])).slice(0,100);
 const svg=(w,h,b)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w*3}" height="${h*3}" viewBox="0 0 ${w} ${h}">${b}</svg>`;
 const R=(x,y,w,h,c,rx=0,stroke="none")=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${c}" stroke="${stroke}"/>`;
 const E=(x,y,rx,ry,c)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"/>`;
 const P=(d,c,stroke="none",sw=1)=>`<path d="${d}" fill="${c}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
 const put=(id,body,w,h)=>{idCheck(id);if(art.assets[id]||stages.assets[id])throw Error("Generated resource would overwrite "+id);stages.assets[id]="art/"+id+".svg";stages.files[id+".svg"]=svg(w,h,body);};
 const originals=new Set(Object.keys(art.cast));
 for(const [id,c] of Object.entries(spec.characters||{})){
  idCheck(id);if(art.cast[id]||!originals.has(c.base))throw Error("Invalid character base or duplicate "+id);
  const base=art.cast[c.base],out={...base};
  for(const k of ["skin","shade","hair","highlight","shirt","dark","pants"])out[k]=color(c[k],base[k]);
  for(const k of ["bodyWidth","headWidth","headHeight"])out[k]=num(c[k],base[k]||1,.78,1.22);
  if(c.hairStyle&&!["short","swept","long","curly","buzz","bun","receding","bob"].includes(c.hairStyle))throw Error("Unsupported hairstyle "+id);
  if(c.wardrobe&&!["sweater","jacket","suit","blouse","hoodie","tshirt"].includes(c.wardrobe))throw Error("Unsupported wardrobe "+id);
  out.handScale=num(c.handScale,base.handScale??1,.85,1.15);out.sleeveWidth=num(c.sleeveWidth,base.sleeveWidth??15,12,18);out.ageDetail=num(c.ageDetail,base.ageDetail??0,0,1);if(c.glasses&&!["none","round","rect"].includes(c.glasses))throw Error("Unsupported glasses "+id);out.glasses=c.glasses??base.glasses??"none";out.frameColor=color(c.frameColor,base.frameColor??"#34454d");out.hairStyle=c.hairStyle||base.hairStyle;out.wardrobe=c.wardrobe||base.wardrobe;out.beard=c.beard===undefined?base.beard:!!c.beard;out.seed=Array.from(id).reduce((v,x)=>(v*31+x.charCodeAt(0))%997,1);
  art.cast[id]=out;report.characters.push({id,base:c.base});
 }
 for(const [id,o] of Object.entries(spec.objects||{})){
  const main=color(o.color,"#718b95"),accent=color(o.accent,"#d1b98b"),ink="#35414a",label=esc(o.label);let w=96,h=96,b="";
  switch(o.kind){
   case "key":w=100;h=48;b=E(23,24,19,19,main)+E(23,24,8,8,"#e9dfce")+P("M39 20H91V27H82V35H73V27H63V32H55V27H39Z",main,ink,1.5);break;
   case "badge":w=72;h=90;b=P("M8 8H64L60 58Q36 83 12 58Z",main,ink,2)+E(36,36,19,19,accent)+P("M36 18L41 30H54L44 39L48 52L36 44L24 52L28 39L18 30H31Z","#f0e1bc",ink,.8);break;
   case "bag":w=110;h=100;b=P("M33 26V16Q55 -2 77 16V26","none",ink,6)+R(8,24,94,68,main,8,ink)+P("M9 45Q55 62 101 45","none",accent,3)+R(48,48,14,14,accent,2,ink);break;
   case "bottle":w=56;h=120;b=R(18,2,20,14,accent,2,ink)+P("M18 16H38V31Q51 41 51 56V112Q28 121 5 112V56Q5 41 18 31Z",main,ink,1.5)+R(7,63,42,29,"#e7dfcc",2);break;
   case "box":w=110;h=84;b=P("M3 17L55 3L107 17V70L55 82L3 70Z",main,ink,1.5)+P("M3 17L55 30L107 17M55 30V82","none",ink,1.4)+P("M44 6L67 6L78 24L65 27Z",accent);break;
   case "envelope":w=120;h=80;b=R(3,5,114,70,main,3,ink)+P("M4 8L60 45L116 8M4 74L43 38M116 74L77 38","none",ink,1.5)+E(60,44,7,7,accent);break;
   case "card":w=110;h=70;b=R(2,2,106,66,main,6,ink)+R(9,9,27,32,accent,3)+E(22,20,7,7,"#846b55")+R(12,28,21,11,"#4e5d63",3)+R(43,12,56,5,"#e6dec8")+R(43,23,42,3,"#e6dec8")+R(43,32,51,3,"#e6dec8");break;
   case "screen":w=120;h=86;b=R(2,2,116,72,ink,5)+R(7,7,106,60,main,2)+P("M12 55L32 38L50 44L67 20L92 33L108 15","none",accent,3)+R(51,74,18,8,ink)+R(36,81,48,4,ink,2);break;
   case "folder":w=120;h=92;b=P("M3 12H48L57 23H116V88H3Z",main,ink,1.5)+P("M3 35H116V88H3Z",accent,ink,1.2);break;
   case "watch":w=54;h=110;b=R(17,1,20,108,main,6)+E(27,55,25,25,ink)+E(27,55,20,20,accent)+P("M27 42V55L36 60","none",ink,2);break;
   default:throw Error("Unsupported generated object kind "+o.kind+" for "+id);
  }
  if(label)b+=`<text x="${w/2}" y="${h-8}" font-family="sans-serif" font-weight="bold" font-size="8" text-anchor="middle" fill="${ink}">${label}</text>`;
  put(id,b,w,h);report.objects.push({id,kind:o.kind,w,h});
 }
 const stageOriginal=new Set(Object.keys(stages.sets));
 for(const [id,sc] of Object.entries(spec.scenarios||{})){
  idCheck(id);if(stages.sets[id]||!stageOriginal.has(sc.base))throw Error("Invalid scenario base or duplicate "+id);
  const base=stages.sets[sc.base],file=stages.files[base.background+".svg"];if(!file)throw Error("Base scene art unavailable");
  const palette=sc.palette||{};let body=file.slice(file.indexOf(">")+1,file.lastIndexOf("</svg>"));
  for(const [from,to] of Object.entries(palette)){color(from);color(to);body=body.replace(new RegExp(from+"(?![0-9a-fA-F])","gi"),to);}
  const overlay=sc.sign?`<rect x="168" y="76" width="240" height="46" rx="5" fill="#e3d8bd" stroke="#625b50"/><text x="288" y="106" font-family="sans-serif" font-size="18" font-weight="bold" fill="#394b55" text-anchor="middle">${esc(sc.sign)}</text>`:"";
  const background="generated_set_"+id;
  idCheck(background);if(stages.assets[background]||art.assets[background])throw Error("Generated background collision");
  stages.assets[background]="art/"+background+".svg";stages.files[background+".svg"]=`<svg xmlns="http://www.w3.org/2000/svg" width="1152" height="2048" viewBox="0 0 576 1024">${body}${overlay}</svg>`;
  const props=(sc.keepProps===false?[]:base.props).map(p=>[...p]);
  const seen=new Set(props.map(p=>p[0]));
  for(const p of sc.props||[]){idCheck(p.id);if(seen.has(p.id)||!stages.assets[p.asset]&&!art.assets[p.asset])throw Error("Missing or duplicate scenario prop "+p.id);seen.add(p.id);props.push([p.id,p.asset,num(p.x,0,0,576),num(p.y,0,0,1024),num(p.w,70,1,576),num(p.h,70,1,1024),num(p.depth,1,-9,9)]);}
  const slots=Object.fromEntries(Object.entries(base.slots).map(([k,v])=>[k,{...v}]));
  for(const [k,v] of Object.entries(sc.slots||{})){idCheck(k);slots[k]={x:num(v.x,288,30,546),y:num(v.y,420,60,800),scale:num(v.scale,1.2,.4,2.4)};}
  stages.sets[id]={...base,background,props,slots,focus:{...base.focus}};report.scenarios.push({id,base:sc.base,background});
 }
 return {art,stages,report};
}
export {expandResources};
