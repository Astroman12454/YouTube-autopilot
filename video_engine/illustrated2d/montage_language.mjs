function directMontage({frames:n,intent,primary,secondary,insert,actors=[],sounds=[],line={},previousShot=""}){
 const opts=line.montage||{},min=opts.minFrames??21;
 if(!Number.isInteger(min)||min<15||min>90)throw Error("Invalid montage minimum");
 const one=(focus,framing,role,extra={})=>({focus,framing,role,movement:"hold",follow:focus!=="wide",...extra});
 const group=()=>one("wide","full","establish",{group:actors.map(a=>a.id),follow:true});
 const timeline=(cuts)=>{let p=0;return cuts.map(({at,...shot},i)=>{const end=i===cuts.length-1?n:cuts[i+1].at;const frames=end-at;if(at!==p||frames<1)throw Error("Invalid montage coverage");p=end;return {...shot,frames};});};
 const use=(segments)=>{const cuts=segments.map(([at,shot])=>({at,...shot}));if(cuts.some((c,i)=>i&&c.at-cuts[i-1].at<min)||n-cuts.at(-1).at<min)return null;return timeline(cuts);};
 const a=actors.find(a=>a.id===primary),b=actors.find(a=>a.id===secondary);
 const reaction=(id,kind="portrait")=>one(id,kind,"reaction",{composition:{lead:0,headroom:.05}});
 if(intent==="conversation"&&a&&b){
 const turns=(line.groupPerformance?.turns||[]).filter(t=>actors.some(a=>a.id===t.speaker)).sort((a,b)=>a.from-b.from);
 if(turns.length){
  const speakerShot=id=>one(id,"medium","dialogue_turn",{composition:{lookToward:actors.find(q=>q.id!==id)?.id,lead:.12,headroom:.06}});
  const boundaries=[0,...new Set(turns.filter(t=>t.from>0&&t.from<n).map(t=>t.from))].sort((a,b)=>a-b);
  if(boundaries.some((f,i)=>(boundaries[i+1]??n)-f<min))return [{...group(),role:"dialogue_group_short_turns",frames:n}];
  const shots=boundaries.map((from,i)=>{
   const speaker=turns.find(t=>t.from===from)?.speaker;
   return {...(speaker?speakerShot(speaker):group()),frames:(boundaries[i+1]??n)-from};
  });
  const first=shots[0];
  if(shots.length===2&&first.focus!=="wide"&&first.frames>=min*2){
   const establishFirst=previousShot.startsWith(first.focus+"/");
   const context={...group(),frames:min};
   const opening={...first,frames:first.frames-min};
   shots.splice(0,1,...(establishFirst?[context,opening]:[opening,context]));
  }
  return shots;
 }
 const firstSpeaker=primary,listener=secondary;
 const dialogue=(id,other)=>one(id,"medium","dialogue",{composition:{lookToward:other,lead:.14,headroom:.06}});
 if(n>=min*3){
 const turn=turns.find(t=>t.from>=min&&t.from<=n-min&&t.speaker!==firstSpeaker);
 const trigger=(line.emotionalEvents||[]).find(e=>e.actors?.includes(listener)&&Number.isInteger(e.from));
 const second=Math.max(min,Math.min(n-min*2,Math.round(n*.24)));
 const third=Math.max(second+min,Math.min(n-min,turn?.from??(trigger?trigger.from+Math.min(trigger.attack??8,8):Math.round(n*.68))));
 const opener=actors.length>2||b.action&&b.action!=="listen"||previousShot.startsWith(firstSpeaker+"/")?group():dialogue(firstSpeaker,listener);
 const middle=opener.group?dialogue(firstSpeaker,listener):group();
 return use([[0,opener],[second,middle],[third,turn?dialogue(turn.speaker,turn.speaker===primary?secondary:primary):reaction(listener,b.action&&b.action!=="listen"?"medium":"portrait")]])||[ {...dialogue(firstSpeaker,listener),frames:n} ];
 }
 if(n>=min*2){const cut=Math.max(min,Math.min(n-min,Math.round(n*.6)));return use([[0,actors.length>2||b.action&&b.action!=="listen"?group():dialogue(firstSpeaker,listener)],[cut,reaction(listener,b.action&&b.action!=="listen"?"medium":"portrait")]]);}
 return [{...(actors.length>2||b.action&&b.action!=="listen"?group():dialogue(firstSpeaker,listener)),frames:n}];
 }
 if(insert&&n>=min*2){
 const cue=sounds.find(s=>["lift","paper","pen","sip","tap"].includes(s.type)),hit=cue?.frame??Math.round(n*.35);
 const at=Math.max(min,Math.min(n-min,hit-4));
 const detail=one(insert,"detail","action_detail",{composition:{lead:0,headroom:0}});
 const reveal=one(primary,"medium","action_context");
 if(intent==="phone")return use([[0,detail],[Math.max(min,Math.min(n-min,hit+7)),reveal]]);
 if(n>=min*3&&at+min<=n-min)return use([[0,reveal],[at,detail],[Math.max(at+min,Math.min(n-min,at+Math.round(n*.3))),reaction(primary)]]);
 return use([[0,detail],[Math.max(min,Math.min(n-min,hit+min)),reveal]]);
 }
 if(intent==="reaction"&&n>=min*2){
 const cut=Math.max(min,Math.min(n-min,Math.round(n*.42)));return use([[0,one(primary,"medium","reaction_context")],[cut,{...reaction(primary,"close"),movement:n>=90?"push":"hold"}]]);
 }
 if(["walk","run","stairs_up","stairs_down","carry","transfer"].includes(intent)&&n>=min*3){
 // Do not hide the action's completion or change sides of the scene.
 const cut=Math.max(min,Math.min(n-min,Math.round(n*.30)));
 const opening=intent==="transfer"&&secondary?group():one("wide","full","movement_context");
 const end=intent==="transfer"&&secondary?one(secondary,"medium","handover",{composition:{lookToward:primary,lead:.1}}):one(primary,"full","movement_follow",{movement:"follow",composition:{motionLead:.12}});
 return use([[0,opening],[cut,end]]);
 }
 return null;
}

function composeCamera(camera,subject,posed,composition,frame){
 if(!composition||!subject)return camera;
 const w=576/(camera.zoom||1),h=1024/(camera.zoom||1),other=posed.get(composition.lookToward);
 const sign=other?Math.sign(other.x-subject.x):subject.facing===-1?-1:1;
 const lead=Math.max(-.2,Math.min(.2,composition.lead??composition.motionLead??0));
 const headroom=Math.max(-.12,Math.min(.12,composition.headroom??0));
 return {...camera,x:camera.x+sign*w*lead,y:camera.y-h*headroom};
}
export {directMontage,composeCamera};
